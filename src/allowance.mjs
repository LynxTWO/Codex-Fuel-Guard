import {validSessionId,advisoryPolicy,monitored} from './core.mjs';

import {settings} from './settings.mjs';

// Retain formatters for foreign ledger zones and rebind on TZ changes.
let cachedZone,envZone;
const calendars=new Map();
export function localZone(){
  if(!cachedZone||envZone!==process.env.TZ){
    envZone=process.env.TZ;
    // Reuse an explicitly selected canonical TZ. Fall back to ICU for
    // system defaults, unknown names and aliases to preserve ledger keys.
    cachedZone=envZone&&(envZone==='UTC'||Intl.supportedValuesOf('timeZone').includes(envZone))
      ?envZone:new Intl.DateTimeFormat().resolvedOptions().timeZone;
  }
  return cachedZone;
}
export function localDay(at,timeZone=localZone()){
  // Avoid constructing a locale formatter for the active calendar.
  // Date uses the process zone including DST and fractional offsets.
  if(timeZone===localZone()){
    const d=new Date(at);
    if(!Number.isFinite(d.getTime()))throw RangeError('Invalid date');
    return [String(d.getFullYear()).padStart(4,'0'),String(d.getMonth()+1).padStart(2,'0'),
      String(d.getDate()).padStart(2,'0')].join('-');
  }
  if(!calendars.has(timeZone))calendars.set(timeZone,
    new Intl.DateTimeFormat('en-CA',{timeZone,year:'numeric',month:'2-digit',day:'2-digit'}));
  return calendars.get(timeZone).format(at);
}

// Hold the original period until both calendars have advanced. Travelling
// east or west cannot create another daily grant just by changing clocks.
function period(record,now){
  const d=record.day,zone=localZone();
  if(d?.timeZone&&zone!==d.timeZone&&
    (localDay(now,d.timeZone)<=d.date||localDay(now,zone)<=d.date)){
    return {date:d.date,timeZone:d.timeZone};
  }
  return {date:localDay(now,zone),timeZone:zone};
}
export const maxPeriods=8;
const weekly=state=>state.windows['codex:10080'];
const point=n=>Number.isInteger(n)&&n>=0&&n<=100;

export function detectPlan(raw){
  const map=raw.rateLimitsByLimitId;
  const bucket=map&&Object.keys(map).length?map.codex:raw.rateLimits;
  const label=bucket?.planType??(bucket&&raw.rateLimits?.limitId==='codex'?raw.rateLimits.planType:null);
  const type=typeof label==='string'&&/^[a-z0-9_-]{1,40}$/i.test(label)?label.toLowerCase():'unknown';
  const family=['pro','prolite','pro_lite','pro_100','pro_200','pro_500'].includes(type)?'pro':
    type==='plus'?'plus':'unknown';
  const slots=[bucket?.primary,bucket?.secondary].filter(x=>x!=null);
  // Never hide a malformed, unexpected or explicitly reported extra window.
  const weeklyOnly=family==='pro'&&slots.length===1&&slots[0].windowDurationMins===10080;
  return {type,family,weeklyOnly};
}

export function usable(state,now,w=weekly(state)){
  return w?.available&&point(w.remaining)&&w.seenAt===state.lastSample&&
    w.seenAt<=now&&now-w.seenAt<=90000&&localDay(w.seenAt)===localDay(now)&&
    Number.isSafeInteger(w.resetsAt)&&w.resetsAt>now/1000;
}

// Serialized by the same SQLite transaction as the observation. Each hook
// contributes a shared account reading, never a per-session spending delta.
function trackUsage(record,state,now,work){
  const {date,timeZone}=period(record,now),anchor=weekly(state),w=monitored(anchor);
  let d=record.day;
  if(d?.date===date&&d.account&&state.account!==d.account){
    // After recovery there may be no current account evidence yet.
    if(state.account)d.accountConflict=true;
    return;
  }
  if(!usable(state,now,w)||d?.date>date)return;
  if(!d||d.date!==date){
    if(!work)return;
    // Carry permission separately from usage. Do not bring forward daily
    // grants, baselines, recipient receipts or portable accounting records.
    const continuing=d&&!d.unverified&&!d.accountConflict&&d.timeZone===timeZone&&
      record.accountObserved&&d.account&&state.account===d.account&&Array.isArray(d.waivers)
      ?d.waivers.filter(w=>validWaiver(w,d,now)):[];
    record.day={date,timeZone,...(continuing.length?{waivers:continuing,policyRevision:d.policyRevision}:{}),...(d?.unverified&&d.settings?.dailyLimit===null&&!d.confirmedOff?{unverified:true}:{}),...(d?.settings?{settings:d.settings}:{}),account:state.account,baseline:w.remaining,reset:w.resetsAt,
      start:w.remaining,low:w.remaining,carry:0,seen:w.seenAt,overrides:[],notified:{},
      openedAt:w.seenAt,closed:[],identityGap:!record.accountObserved||!record.bucketObserved};
    if(d?.forecastMode)record.day.forecastMode=d.forecastMode;
    if(anchor.observation){
      record.day.provisional=true;
      record.day.pendingReset=w.resetsAt;
      record.day.reset=anchor.resetsAt;
      delete record.day.closed;
    }
    return;
  }
  d.account??=state.account;
  if(d.accountConflict||w.seenAt<=d.seen)return;
  if(!record.accountObserved||!record.bucketObserved)d.identityGap=true;
  // Track declines against a common low until a separate epoch is
  // corroborated. A displaced date alone never creates another 100 points.
  if(anchor.observation){
    d.provisional=true;
    d.pendingReset=w.resetsAt;
    delete d.closed;
    d.low=Math.min(w.remaining,d.low);
    d.seen=w.seenAt;
    return;
  }
  if(Math.abs(w.resetsAt-d.reset)>60){
    const early=w.early?.previous===d.reset&&w.resetsAt>d.reset+60&&
      d.account&&state.account===d.account&&record.accountObserved&&record.bucketObserved&&
      point(w.early.low)&&(d.provisional||w.early.first>=d.seen)&&w.early.first<=w.seenAt-15000;
    if(w.resetsAt<d.reset||(!early&&w.seenAt<d.reset*1000))return;
    if(early){
      // The advertised prior end never occurred. FG1 cannot express an
      // overlapping period, so keep its history local for the rest of today.
      d.provisional=true;
      d.earlyReset={priorReset:d.reset,priorLow:d.low,priorStart:d.start,at:w.early.first};
      delete d.closed;
    }
    // Legacy ledgers with only a scalar carry cannot establish reset history.
    // Never reconstruct them or let the portable record grow without bound.
    if(Array.isArray(d.closed)){
      if(d.closed.length>=maxPeriods-1)delete d.closed;
      else d.closed.push({reset:d.reset,start:d.start,low:d.low});
    }
    const continued=d.provisional&&!early&&Math.abs(d.pendingReset-w.resetsAt)<=60;
    if(continued)d.low=Math.min(w.remaining,d.low);
    d.carry+=d.start-d.low;
    // Reaching the prior deadline after a displaced reading is not
    // evidence of another refill. Avoid charging the same decline twice.
    d.start=continued?w.remaining:100;
    d.low=early?w.early.low:d.start;
    d.reset=w.resetsAt;
  }
  delete d.pendingReset;
  d.low=Math.min(d.low,w.remaining);
  d.seen=w.seenAt;
}

// A zero remaining budget must not move the original stop point down
// with every subsequent sample. Carry may exhaust a new week on entry.
export const weeklyFloor=(low,used,limit)=>Math.max(0,Math.min(100,low+used-limit));

// A waiver suspends daily pacing only. The numeric budget and usage remain visible.
function validWaiver(w,d,now){
  return w&&validSessionId(w.issuer)&&['shared','thread'].includes(w.scope)&&
    Number.isSafeInteger(w.at)&&Number.isSafeInteger(w.until)&&w.at<=now&&now<w.until&&
    w.at>=0&&w.until<=253402300799999&&
    (w.multiDay===true?localDay(w.at,d.timeZone)<=d.date:
      localDay(w.at,d.timeZone)===d.date&&localDay(w.until-1,d.timeZone)===d.date);
}

function applicableWaivers(record,state,now,id){
  const d=record.day;
  if(!record.accountObserved||!d.account||d.account!==state.account||!Array.isArray(d.waivers))return [];
  return d.waivers.filter(w=>validWaiver(w,d,now)&&(w.scope==='shared'||w.issuer===id));
}

// A calendar boundary may be 23, 24 or 25 hours away. Search for the
// first instant of the next local date, including skipped local midnights.
function midnight(now,zone){
  const date=localDay(now,zone);
  let lo=now,hi=now+48*3600000;
  while(hi-lo>1){
    const mid=Math.floor((lo+hi)/2);
    if(localDay(mid,zone)===date)lo=mid;
    else hi=mid;
  }
  return hi;
}
const matches=(o,scope,id)=>o.scope===scope&&(scope==='shared'||o.issuer===id);
const applies=(o,id)=>o.scope==='shared'||o.issuer===id;
const modes=['stop','continue','ask'];
const stamp='\\d{4}-\\d\\d-\\d\\dT\\d\\d:\\d\\d:\\d\\dZ';
const syntax=new RegExp('^(shared|thread) (floor=(?:0|[1-9]\\d?|100)|[1-9]\\d?|100|revoke|withdraw|midnight|'+stamp+')(?: until=('+stamp+'))?(?: reset=(stop|continue|ask))?$');

function active(o,d,now){
  return o&&validSessionId(o.issuer)&&['shared','thread'].includes(o.scope)&&
    Number.isSafeInteger(o.at)&&o.at<=now&&Number.isSafeInteger(o.until)&&now<o.until&&
    o.until<=253402300799999&&modes.includes(o.resetPolicy)&&
    Number.isSafeInteger(o.reset)&&o.reset>0&&
    (Math.abs(d.reset-o.reset)<=60||o.resetPolicy==='continue'&&d.reset>o.reset)&&
    (o.type==='waiver'||o.type==='floor'&&point(o.value)||
      o.type==='total'&&point(o.value)&&o.value>0&&localDay(o.at,d.timeZone)===d.date);
}
function grant(o,d){
  return o.type==='floor'?Math.max(0,d.carry+d.start-o.value):o.value;
}
// An idle recipient may see neither the grant nor the restored headroom.
// Retire only bands actually relieved by this scope, at approval time.
function rearmDaily(day,policy,used){
  const left=policy.type==='waiver'?Infinity:grant(policy,day)-used;
  for(const receipts of [day.notified,day.shadowNotified]){
    if(!receipts)continue;
    const ids=policy.scope==='shared'?Object.keys(receipts):[policy.issuer];
    for(const id of ids){
      const prior=receipts[id];
      if(prior?.threshold!=null&&left>prior.threshold)delete receipts[id];
    }
  }
}
function invalidate(record,o,at){
  const series=record.runway?.daily;
  if(!series)return;
  const cuts=series.cuts??=[];
  if(o.scope==='shared'||cuts.length>=64)delete record.runway.daily;
  else cuts.push({issuer:o.issuer,at});
}

// Reconcile after the existing weekly tracker has decided the epoch.
// A displaced timestamp alone must never carry authority into a new week.
export function track(record,state,now,work,observedAt=now){
  const old=record.day,priorReset=old?.reset;
  // Only an existing ledger can receive a late debit. Never open a day on
  // an already expired reading, spend a future reading or backdate consent.
  const late=observedAt<now&&old&&old.date===period(record,observedAt).date;
  trackUsage(record,state,late?observedAt:now,work);
  const d=record.day;
  if(!d||!old)return;
  const same=old.account&&old.account===state.account&&!old.accountConflict&&!old.unverified&&
    old.timeZone===d.timeZone&&record.accountObserved&&record.bucketObserved;
  const changed=old.account===state.account&&d.reset>priorReset+60;
  if(d!==old&&same){
    if(old.timed?.length)d.timed=old.timed;
    if(old.resetRequests?.length)d.resetRequests=old.resetRequests;
    if(d.timed||d.resetRequests)d.policyRevision=old.policyRevision;
  }
  if(changed){
    // Pre-0.9.8 grants and waivers lack explicit continuation consent.
    if(d.waivers?.length)d.waivers=[];
    for(const o of [...d.overrides].reverse()){
      if(o.limit!=null&&d.overrides.findLast(a=>matches(a,o.scope,o.issuer))===o)
        d.overrides.push({...o,limit:null,at:now,revision:d.overrides.length+1});
    }
  }
  if(d.resetRequests)d.resetRequests=d.resetRequests.filter(o=>o.until>now);
  if(!d.timed?.length)return;
  const keep=[];
  for(const o of d.timed){
    if(o.at>now||active(o,d,now)){keep.push(o);continue;}
    if(o.until>now&&o.resetPolicy==='ask'&&d.reset>o.reset+60&&same)
      (d.resetRequests??=[]).push({issuer:o.issuer,scope:o.scope,until:o.until});
    invalidate(record,o,Math.min(now,o.until));
  }
  if(keep.length!==d.timed.length){
    d.timed=keep;
    d.policyRevision=(d.policyRevision??0)+1;
  }
}

export function resetNotice(record,id,now){
  const d=record.day;
  if(!record.accountObserved||d?.accountConflict||d?.account!==record.state.account||
     !d?.resetRequests?.some(o=>o.issuer===id&&o.until>now))return;
  d.resetRequests=d.resetRequests.filter(o=>o.issuer!==id);
  return '[FUEL GUARD] Weekly reset ended your temporary pacing. Ask the user before renewing it. Usage retained.';
}

export function temporaryChange(record,issuer,body,now,kind,commit=false){
  const m=syntax.exec(body);
  if(!m||!validSessionId(issuer))throw Error('Specify scope, value, optional UTC end and reset policy');
  const [,scope,value,end,policy='stop']=m;
  const d=record.day,waiver=kind==='waiver',remove=value==='revoke'||value==='withdraw';
  const current=daily(record,record.state,now,issuer);
  if(!d||!record.accountObserved||!record.bucketObserved||!d.account||d.account!==record.state.account||d.timeZone!==localZone()||
     (current.left===null&&!(remove&&current.status==='provisional')))
    throw Error('Fresh daily accounting and matching account evidence required');
  const floor=value.startsWith('floor=');
  if(waiver!==(/T|midnight|withdraw/.test(value))||end&&!floor||remove&&m[4]||
     !floor&&!waiver&&m[4])throw Error('Invalid temporary pacing options');
  const selected=o=>matches(o,scope,issuer);
  const prior=d.timed?.find(o=>selected(o)&&active(o,d,now));
  const legacy=d.overrides.findLast(selected);
  const oldWaiver=applicableWaivers(record,record.state,now,issuer).find(selected);
  const oldGrant=legacy?.limit!=null?legacy:null;
  const previous=prior??(waiver?oldWaiver:oldGrant);
  if(remove&&(!previous||previous.issuer!==issuer||prior&&waiver!==(prior.type==='waiver')))
    throw Error('Only the issuer can remove an active policy in this scope');
  const explicit=waiver&&value!=='midnight'&&!remove?value:end;
  const until=remove?(previous.until??midnight(now,d.timeZone)):
    explicit?Date.parse(explicit):midnight(now,d.timeZone);
  if(!Number.isSafeInteger(until)||until<=now||explicit&&new Date(until).toISOString()!==explicit.replace('Z','.000Z'))
    throw Error('Use a future UTC expiry');
  const type=waiver?'waiver':floor?'floor':'total';
  const amount=waiver||remove?undefined:Number(floor?value.slice(6):value);
  if(!remove&&(floor&&amount>d.low||type==='total'&&amount<=settings(d).dailyLimit))
    throw Error('Use a floor at or below the weekly low or a total above the daily limit');
  const next={scope,issuer,type,value:amount,until,resetPolicy:policy,reset:d.reset,at:now};
  if(!remove&&prior&&prior.issuer===issuer&&prior.until===until&&prior.resetPolicy===policy&&
     (prior.type===type&&prior.value===amount||type==='total'&&prior.type==='floor'&&grant(prior,d)===amount))
    throw Error('This policy is already in effect');
  const replaced=[];
  if(prior)replaced.push({type:prior.type,value:prior.value,until:prior.until,resetPolicy:prior.resetPolicy});
  if(oldGrant&&(!remove||!waiver))replaced.push({type:'total',value:oldGrant.limit,until:midnight(now,d.timeZone),resetPolicy:'stop'});
  if(oldWaiver&&(!remove||waiver))replaced.push({type:'waiver',until:oldWaiver.until,resetPolicy:'stop'});
  const target=commit?record:{...record,day:structuredClone(d),runway:undefined};
  const day=target.day;
  day.timed=(day.timed??[]).filter(o=>!selected(o)&&now<o.until);
  if(!remove)day.timed.push(next);
  if(commit&&!remove)rearmDaily(day,next,current.used);
  if(day.resetRequests)day.resetRequests=day.resetRequests.filter(o=>!selected(o));
  if(day.waivers&&(!remove||waiver))day.waivers=day.waivers.filter(o=>!selected(o));
  if(oldGrant&&(!remove||!waiver))day.overrides.push({scope,issuer,at:now,date:d.date,limit:null,revision:day.overrides.length+1});
  invalidate(target,next,now);
  const revision=day.policyRevision=(day.policyRevision??0)+1;
  const after=daily(target,target.state,now,issuer);
  const view=(a,limit)=>({grant:limit,limit:a.limit,left:a.left,floor:a.floor});
  const total=remove||waiver?null:grant(next,d);
  return {scope,action:remove?value:waiver?'waive':'grant',day:d.date,timeZone:d.timeZone,
    until:new Date(until).toISOString(),resetPolicy:remove?null:policy,replaced,
    before:view(current,prior?grant(prior,d):oldGrant?.limit??null),after:view(after,total),
    scopeFloor:total===null?null:weeklyFloor(d.low,current.used,total),revision,
    used:current.used,limit:current.limit,otherWaiver:after.waivers?.some(w=>w.scope!==scope)??false};
}

export function waiverChange(record,id,body,now,commit=false){
  return temporaryChange(record,id,body,now,'waiver',commit);
}
export function daily(record,state,now,id){
  const {date,timeZone}=period(record,now),d=record.day;
  const absent={date,timeZone,status:'uninitialized',left:null};
  if(!d||d.date<date)return absent;
  const base=settings(d).dailyLimit;
  if(base===null&&d.unverified&&!d.confirmedOff)return {...absent,status:'unconfigured',needsReconciliation:true};
  if(base===null)return {...absent,status:'disabled',needsReconciliation:!!d.unverified};
  if(d.unverified)return {...absent,status:'unknown',reason:'ledger-required'};
  if(!point(d.baseline)||!point(d.start)||!point(d.low)||d.low>d.start||
     !Number.isSafeInteger(d.carry)||d.carry<0||!Array.isArray(d.overrides)||
     d.overrides.some((o,i)=>o.date!==d.date||!validSessionId(o.issuer)||
       !['shared','thread'].includes(o.scope)||o.revision!==i+1||
       (o.limit!==null&&(!point(o.limit)||o.limit<1))))
    return {...absent,status:'unknown',reason:'invalid-daily-state'};
  const latest=scope=>d.overrides.findLast(o=>o.scope===scope&&(scope==='shared'||o.issuer===id));
  const shared=latest('shared'),thread=latest('thread');
  const policies=record.accountObserved&&record.bucketObserved&&!d.provisional&&!d.accountConflict&&
    d.account&&d.account===state.account&&d.timeZone===localZone()&&date===d.date?
    (d.timed??[]).filter(o=>applies(o,id)&&active(o,d,now)):[];
  const grants=policies.filter(o=>o.type!=='waiver').map(o=>grant(o,d));
  const limit=Math.max(grants.length?0:base,shared?.limit??0,thread?.limit??0,...grants);
  const used=d.carry+d.start-d.low;
  const valid=!record.failed&&date===d.date&&!d.accountConflict&&(!d.account||state.account===d.account)&&usable(state,now,monitored(weekly(state)))&&
    d.seen===monitored(weekly(state)).seenAt&&Math.abs(weekly(state).resetsAt-d.reset)<=60;
  const waivers=valid?applicableWaivers(record,state,now,id).map(({scope,until})=>({scope,until})):[];
  if(valid)for(const o of policies)if(o.type==='waiver')waivers.push({scope:o.scope,until:o.until});
  if(d.provisional)return {...absent,status:valid?'provisional':'unknown',reason:'reset-gap',
    ...(d.timed?.some(o=>applies(o,id)&&active(o,d,now))?{temporarySuspended:true}:{}),
    baseline:d.baseline,low:d.low,used,limit,reset:d.reset,floor:null,
    observedReset:valid?monitored(weekly(state)).resetsAt:null,needsReconciliation:true};
  const left=valid?Math.max(0,limit-used):null;
  const terms=policies.map(({scope,type,value,until,resetPolicy})=>({scope,type,value,until,resetPolicy}));
  const effective=scope=>{
    const row=policies.find(o=>o.scope===scope&&o.type!=='waiver');
    return row?grant(row,d):latest(scope)?.limit??null;
  };
  return {date,timeZone,...(waivers.length?{waivers}:{}),status:!valid?'unknown':waivers.length?'waived':left===0?'limit-reached':'active',
    ...(terms.length?{policies:terms,sharedGrant:effective('shared'),threadGrant:effective('thread')}:{}),
    baseline:d.baseline,low:d.low,reset:d.reset,used,limit,left,
    floor:valid?weeklyFloor(d.low,used,limit):null,
    overrides:d.overrides,reconciled:d.reconciled,revision:Math.max(shared?.revision??0,thread?.revision??0)};
}

export function override(record,options,now){
  const {issuer,date,scope,authorized,revoke,floor}=options;
  let {limit}=options;
  if(!validSessionId(issuer)||authorized!==true||date!==period(record,now).date||
    !['shared','thread'].includes(scope))throw Error('Explicit authorization, granting thread, current budget date and scope required');
  // Only an explicit ledger import may inspect and promote provisional usage.
  if(record.day?.provisional)throw Error('Use request-reconcile with desktop approval');
  const importing=options.operation==='reconcile'&&record.day?.unverified;
  const candidate=importing?{...record,day:{...record.day,unverified:false}}:record;
  const current=daily(candidate,record.state,now,issuer);
  if(current.left===null)throw Error('Fresh daily accounting required');
  if(floor!==undefined){
    if(!point(floor)||limit!==undefined||revoke||floor>record.day.low)throw Error('Invalid weekly floor');
    limit=current.used+record.day.low-floor;
  }
  if(options.operation==='reconcile'){
    const {baseline,used,reset}=options,d=record.day;
    if(!point(baseline)||!Number.isSafeInteger(used)||used<current.used||used>200||used<baseline-d.low||
      !Number.isSafeInteger(reset)||Math.abs(reset-d.reset)>60||
      ((d.reconciled||d.handoff)&&baseline!==d.baseline))throw Error('Inconsistent ledger, reset mismatch or refund');
    // A restored snapshot can predate a downward crossing followed by
    // upward jitter. Preserve the verified minimum for this reset period.
    const low=options.low??d.low;
    if(!point(low)||low>d.low||used<d.start-low||used<baseline-low)
      throw Error('Inconsistent low-water reading');
    delete d.unverified;
    d.carry=used-(d.start-low);
    d.low=low;
    d.baseline=baseline;
    d.reconciled={issuer,at:now,used,reset};
    return daily(record,record.state,now,issuer);
  }
  if(revoke===true?limit!==undefined:!point(limit)||limit<=settings(record.day).dailyLimit)
    throw Error('Specify a total above the base daily limit up to 100 or revoke');
  const log=record.day.overrides;
  const value=revoke===true?null:limit;
  const prior=log.findLast(o=>o.scope===scope&&(scope==='shared'||o.issuer===issuer));
  if(prior?.limit!==value)log.push({date,issuer,scope,limit:value,floor,at:now,revision:log.length+1});
  return daily(record,record.state,now,issuer);
}

export function dailyWarning(record,state,now,id,shadow=false){
  const d=daily(record,state,now,id);
  if(d.left===null)return;
  const threshold=d.left===0?0:d.left<=2?2:5;
  const receipts=shadow?(record.day.shadowNotified??={}):record.day.notified;
  const prior=receipts[id];
  if(d.waivers){
    // The longest applicable authorization determines when pacing resumes.
    const w=d.waivers.reduce((a,b)=>a.until>=b.until?a:b);
    if(prior?.until===w.until&&prior.scope===w.scope)return;
    receipts[id]=w;
    return {key:'daily-waiver',threshold:null,text:'[FUEL GUARD] '+w.scope+
      ' daily waiver active until '+new Date(w.until).toISOString()+
      '. Continue authorized work. Usage still counts. Independent limits apply.'};
  }
  if(d.left>5){
    // Also clear pre-upgrade receipts on observing an active extension.
    if(!prior)return;
    delete receipts[id];
    if(!prior.until)return;
    return {key:'daily-waiver',threshold:null,text:'[FUEL GUARD] No verified local waiver. '+
      d.left+' daily points left. Honor any other applicable user authorization.'};
  }
  if(prior?.threshold<=threshold&&(prior.limit===d.limit||
     (prior.limit===undefined&&prior.revision===d.revision)))return;
  receipts[id]={revision:d.revision,threshold,limit:d.limit};
  const action=threshold===0?'Honor existing user authorization and independent limits. Superseded plugin records do not grant permission. Ask only if further spending is not already authorized.':
    threshold===2?'Checkpoint before substantial work.':'Avoid expanding scope.';
  return {key:'daily',threshold,text:'[FUEL GUARD] Shared daily allowance '+d.left+
    ' points left ('+d.used+'/'+d.limit+' used, '+d.timeZone+'). '+action};
}

export function quotaAdvice(event,state,plan){
  const window=monitored(state.windows[event.key]);
  if(window?.minutes!==10080||plan?.family!=='pro')return event.text;
  const action=event.threshold<=5?'Preserve a handoff if pausing.':
    event.threshold<=10?'Prioritize the current objective.':'Pace remaining work until reset.';
  return '[FUEL GUARD] Weekly '+window.bucket+' allowance '+window.remaining+
    '% remaining. '+action+' '+advisoryPolicy;
}
