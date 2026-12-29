import {createHash} from 'node:crypto';
import {validSessionId,monitored} from './core.mjs';
import {daily,override,usable,temporaryChange} from './allowance.mjs';
import {configure,parseChanges,settings} from './settings.mjs';

// The save grammar is limited to settings and reconciliation.
function optionsFor(body,date,issuer){
  const base={authorized:true,issuer,date};
  const ledger=/^reconcile baseline=(\d+) used=(\d+) reset=(\d+) low=(\d+)$/.exec(body);
  if(ledger){
    const [baseline,used,reset,low]=ledger.slice(1).map(Number);
    return {...base,operation:'reconcile',scope:'shared',baseline,used,reset,low};
  }
  return {...base,operation:'configure',changes:parseChanges(body.split(' '))};
}

const desktop=Symbol('local desktop approval');
export function applyPolicy(record,options,now,approval){
  const prior=settings(record.day).dailyLimit;
  const next=options.changes?.dailyLimit;
  if(options.operation==='configure'&&prior!==null&&(next===null||next>prior)&&approval!==desktop)
    throw Error('Use request-limit --profile to raise or disable the daily limit');
  const weekly=record.state.windows['codex:10080'];
  if(options.operation==='configure'&&(record.failed||!record.day||!usable(record.state,now)||
     record.day.seen!==weekly.seenAt||Math.abs(record.day.reset-weekly.resetsAt)>60))
    throw Error('A fresh weekly reading with reset time is required. Run a prompt or tool with trusted hooks first.');
  if(options.operation==='configure'&&Object.hasOwn(options.changes,'dailyLimit')&&
     options.changes.dailyLimit!==settings(record.day).dailyLimit&&(record.day.waivers?.some(w=>w.until>now)||record.day.timed?.some(o=>o.until>now)))
    throw Error('Remove active temporary policies before changing the daily limit');
  const result=options.operation==='configure'?
    configure(record,options,daily(record,record.state,now,options.issuer).date):override(record,options,now);
  record.day.policyRevision=(record.day.policyRevision??0)+1;
  return result;
}

export function replacementText(p){
  const items=p.replaced.map(o=>{
    const label=o.type==='floor'?o.value+'% floor':o.type==='waiver'?'waiver':o.value+' points';
    return label+' until '+new Date(o.until).toISOString().replace('.000Z','Z')+' (reset '+o.resetPolicy+')';
  });
  return (p.resetPolicy?'Replaces ':'Removes ')+items.join(' and ')+'.';
}

// Freshness and routing only. Never evidence of human approval.
function checksum(fields){
  return createHash('sha256').update(JSON.stringify(fields)).digest('hex').slice(0,24);
}

// The user supplies a total from an independent ledger. Only the native
// approval path may accept the displayed epoch and retire the local gap.
function reconcileGap(record,id,body,now,commit=false){
  const d=record.day,current=daily(record,record.state,now,id);
  const anchor=record.state.windows['codex:10080'],w=monitored(anchor);
  const total=Number(body);
  if(current.status!=='provisional'||!d.account||!record.accountObserved||!record.bucketObserved||
     d.account!==record.state.account||!w?.verifiedOpening||d.unverified||
     !/^(0|[1-9]\d{0,2})$/.test(body)||total<current.used||total>200)
    throw Error('Fresh matching provisional evidence and a ledger total from observed usage through 200 required');
  if(commit){
    if(anchor.observation){
      Object.assign(anchor,anchor.observation);
      delete anchor.observation;
      delete anchor.pendingReset;
      delete anchor.resetBlock;
      delete anchor.refill;
      delete anchor.early;
      d.reset=anchor.resetsAt;
      d.start=d.low=anchor.remaining;
    }
    d.carry=total-(d.start-d.low);
    d.reconciled={issuer:id,at:now,used:total,reset:d.reset};
    delete d.provisional;
    delete d.pendingReset;
    delete d.closed;
    d.policyRevision=(d.policyRevision??0)+1;
  }
  return {action:'reconcile',scope:'shared',total,remaining:w.remaining,reset:w.resetsAt,
    left:Math.max(0,current.limit-total)};
}

export function preview(record,active,id,body,now,at=now,kind='save',testAt){
  if(!active||!validSessionId(id)||!Number.isSafeInteger(at)||typeof body!=='string'||body.length>240)
    throw Error('Current profile and main thread required');
  const context=[active.id,active.version,active.data,id,kind,body,at];
  const expiresAt=at+300000;
  if(kind==='test'&&['','gap'].includes(body)){
    if(testAt&&now-testAt<300000)throw Error('Check the existing test before requesting another');
    return {expiresAt,confirmation:'Fuel Guard test '+(body?body+' ':'')+at+'-'+checksum([...context,testAt])};
  }
  const d=record.day;
  if(!d||!/^[A-Za-z0-9=,: -]+$/.test(body))throw Error('Current work day and valid settings required');
  let details;
  if(kind==='limit'){
    if(!/^(?:off|[1-9]\d?|100)$/.test(body))throw Error('Use off or 1 to 100');
    const trial=structuredClone(record);
    applyPolicy(trial,optionsFor('dailyLimit='+body,d.date,id),now,desktop);
    details={action:'limit',scope:'shared',before:settings(d),after:settings(trial.day),revision:trial.day.policyRevision};
  }else if(kind==='waiver'||kind==='override'){
    details=temporaryChange(record,id,body,now,kind);
    context.push(details.replaced,details.until,record.state.windows['codex:10080']?.remaining);
  }else if(kind==='reconcile'){
    details=reconcileGap(record,id,body,now);
    context.push(d.seen,details);
  }else if(kind==='save'){
    const trial=structuredClone(record);
    applyPolicy(trial,optionsFor(body,d.date,id),now);
    details={action:'save',before:settings(d),after:settings(trial.day),revision:trial.day.policyRevision};
  }else throw Error('Invalid preview');
  if(['limit','override','waiver','reconcile'].includes(kind)){
    const current=daily(record,record.state,now,id);
    if((kind!=='reconcile'&&details.action!=='withdraw'&&current.left===null)||!record.accountObserved||!d.account||record.state.account!==d.account)
      throw Error('Fresh verified daily usage and account required');
    // For detecting changes during a dialog only. No input accepts this binding as consent.
    return {...details,approval:'desktop-only',day:d.date,timeZone:d.timeZone,used:current.used,limit:current.limit,
      binding:checksum([...context,d.date,d.timeZone,d.reset,d.account,d.policyRevision,settings(d),
        d.overrides,d.waivers,d.timed,d.baseline,d.start,d.low,d.carry]),expiresAt};
  }
  const digest=checksum([...context,d.date,d.timeZone,d.reset,d.account,d.policyRevision,
    settings(d),d.unverified,d.confirmedOff,d.overrides,d.baseline]);
  return {...details,expiresAt,confirmation:'Fuel Guard '+details.action+' '+body+' '+at+'-'+digest};
}

// The desktop request and the matched temporary native choice both commit
// inside the existing writer transaction. Only the desktop can use limit or reconcile.
export function commitDecision(record,active,id,kind,body,at,now,proposal){
  if(now<at||now>=proposal.expiresAt||!['limit','waiver','override','reconcile'].includes(kind)||
      proposal.binding!==preview(record,active,id,body,now,at,kind).binding)
    throw Error('Decision expired or state changed. Check status.');
  if(kind==='reconcile')reconcileGap(record,id,body,now,true);
  else if(kind==='limit')applyPolicy(record,optionsFor('dailyLimit='+body,record.day.date,id),now,desktop);
  else temporaryChange(record,id,body,now,kind,true);
  return {action:proposal.action,revision:record.day.policyRevision,day:record.day.date};
}

export function confirmPolicy(record,active,event,now,trace){
  if(!active||event?.hook_event_name!=='UserPromptSubmit'||event.agent_id!=null||
     (event.thread_id!=null&&event.thread_id!==event.session_id)||event.permission_mode==='plan'||
     typeof event.prompt!=='string'||event.prompt.length>300)return;
  // Desktop clients can append one transport newline. Preserve every
  // other character. Old temporary confirmations are never permission.
  const line=/^Fuel Guard (?:save|test) /.test(event.prompt)
    ?event.prompt.replace(/\r?\n$/,''):event.prompt;
  if(/^Fuel Guard (grant|revoke|waive|withdraw) /.test(line))return 'retired';
  const match=/^Fuel Guard (save|test)(?: ([A-Za-z0-9=,: -]+))? (\d{13})-([0-9a-f]{24})$/.exec(line);
  if(!match)return;
  try{
    const [,action,body='',time]=match,at=Number(time),id=event.session_id;
    if(now<at||now-at>=300000)return false;
    const kind=action;
    const expected=preview(record,active,id,body,now,at,kind,trace?.test?.at);
    if(expected.confirmation!==line)return false;
    if(kind==='test'){
      trace.test={at,source:active.id,version:active.version,...(body==='gap'?{scenario:'gap'}:{})};
      return 'armed';
    }
    const options=optionsFor(body,record.day.date,id);
    applyPolicy(record,options,now);
    return true;
  }catch{return false;}
}
