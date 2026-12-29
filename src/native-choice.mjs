// Temporary advisory choices only. The normal client and both hook invocations
// are trusted. Correlation is not proof of human identity.
import {createHash} from 'node:crypto';
import {validSessionId,monitored} from './core.mjs';
import {daily,localZone} from './allowance.mjs';
import {preview,commitDecision,replacementText} from './confirmation.mjs';

const tool='request_user_input_async';
const options=['Keep current setting','Apply change'];
const shared='All chats and workers',thread='This chat only';
const digest=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex').slice(0,24);
const exact=(obj,keys)=>!!obj&&typeof obj==='object'&&!Array.isArray(obj)&&
  Object.keys(obj).length===keys.length&&keys.every(k=>Object.hasOwn(obj,k));

// A read-only preview also works when the sandbox can only open a snapshot.
// Recreate the exact display at both hook boundaries, including its reference.
function review(record,active,id,spec,now,at){
  if(!active||!validSessionId(id)||!Number.isSafeInteger(at)||at>now||now-at>=300000)
    throw Error('A current preview for the main chat is required.');
  if(spec==='test'){
    const ref=at.toString(36)+'-'+digest([spec,at,active.id,active.data,active.version,id]).slice(0,16);
    const title='Fuel Guard | Check native choices? No settings or spending will change. Review '+ref;
    return {question:{title,options:[options[0],'Verify delivery']},ref};
  }
  const parts=typeof spec==='string'&&/^(override|waiver) (thread|shared) ([^ ]+)(.*)$/.exec(spec);
  if(!parts)throw Error('Use a current temporary grant or waiver preview.');
  const [,kind,scope,value,suffix]=parts,body=scope+' '+value+suffix;
  const d=record.day,w=monitored(record.state.windows['codex:10080']);
  const current=daily(record,record.state,now,id);
  if(record.failed||record.recovered||!record.recoveryDigest||!record.bucketObserved||
     !d||current.left===null||d.timeZone!==localZone()||!w?.available)
    throw Error('Check current weekly coverage, recovery and daily usage before a native choice.');
  const p=preview(record,active,id,body,now,at,kind);
  const floor=value.startsWith('floor=');
  const action=p.action==='grant'?(floor?'Set weekly floor to '+value.slice(6)+'%':'Set '+value+' points today'):
    p.action==='revoke'?'Revoke grant':p.action==='waive'?'Pause daily pacing until '+value:'Withdraw waiver';
  const offer=(floor||p.action==='waive')&&!suffix.includes(' reset=');
  const labels=offer?[options[0],'Apply and stop at weekly reset','Apply and continue through weekly resets',
    'Apply and ask at weekly reset']:[...options];
  const explanation=['Used '+p.used+' of '+p.limit+' points.'];
  if(kind==='override'){
    if(p.action==='grant')explanation.push('Grant total '+p.after.grant+
      (p.scopeFloor!==p.after.floor?', grant floor '+p.scopeFloor+'%':'')+'.');
    explanation.push('This chat '+p.after.limit+' total, weekly floor '+p.after.floor+'%.');
  }
  if(p.resetPolicy){
    const local=new Intl.DateTimeFormat('en-GB',{timeZone:p.timeZone,dateStyle:'medium',timeStyle:'long'});
    const midnight=kind==='override'&&!suffix.includes(' until=')||value==='midnight';
    explanation.push((midnight?'Local midnight ':'Local expiry ')+local.format(new Date(p.until))+
      ' ('+p.timeZone+'), '+p.until.replace('.000Z','Z')+'.',
      offer?'Choose weekly reset behavior.':'Weekly reset will '+p.resetPolicy+'.');
  }
  if(p.replaced.length)explanation.push(replacementText(p));
  if(p.otherWaiver)explanation.push('Another waiver still applies.');
  if(kind==='waiver')explanation.push('Metering and other limits continue.');
  const ref=at.toString(36)+'-'+digest([p.binding,w.remaining,w.resetsAt,current.waivers,labels]).slice(0,16);
  const title='Fuel Guard | '+(scope==='shared'?shared:thread)+' | '+action+'? '+
    explanation.join(' ')+' Review '+ref;
  return {question:{title,options:labels},ref,kind,body,proposal:p,offer};
}
export function nativePreview(record,active,id,spec,now){
  return {questions:[review(record,active,id,spec,now,now).question]};
}

// Decode just enough to rebuild the display. Only exact equality with the
// independently generated question and both choices can register a request.
function parseTitle(title){
  if(typeof title!=='string'||title.length>768)return;
  const test=/^Fuel Guard \| Check native choices\? .+ Review ([0-9a-z]{7,10})-[0-9a-f]{16}$/.exec(title);
  if(test)return {spec:'test',at:Number.parseInt(test[1],36)};
  const match=/^Fuel Guard \| (All chats and workers|This chat only) \| (Set (\d{1,3}) points today|Set weekly floor to (\d{1,3})%|Revoke grant|Pause daily pacing until (midnight|[0-9TZ:-]{20})|Withdraw waiver)\? (.+) Review ([0-9a-z]{7,10})-[0-9a-f]{16}$/.exec(title);
  if(!match)return;
  const [,label,action,total,floor,until,info,stamp]=match;
  const scope=label===shared?'shared':'thread';
  let spec=until||action==='Withdraw waiver'?'waiver '+scope+' '+(until??'withdraw'):
    'override '+scope+' '+(total??(floor?'floor='+floor:'revoke'));
  const end=/Local expiry .+?\), ([0-9TZ:-]{20})\./.exec(info);
  if(floor&&end)spec+=' until='+end[1];
  const policy=/Weekly reset will (stop|ask|continue)\./.exec(info);
  if((floor||until)&&policy)spec+=' reset='+policy[1];
  return {at:Number.parseInt(stamp,36),spec};
}
function accepted(result){
  if(typeof result==='string')return result==='{"accepted":true}';
  return exact(result,['accepted'])&&result.accepted===true;
}

function choiceReply(prompt){
  if(typeof prompt!=='string'||prompt.length>1400)return;
  const envelope=/^<send_user_message_question_reply>\r?\n(\[.*\])\r?\n<\/send_user_message_question_reply>(?:\r?\n)?$/.exec(prompt);
  if(!envelope)return;
  try{
    const list=JSON.parse(envelope[1]);
    if(!Array.isArray(list)||list.length!==1||JSON.stringify(list)!==envelope[1])return;
    const row=list[0];
    if(!exact(row,['questionItemId','question','answer'])||typeof row.questionItemId!=='string')return;
    const key=JSON.parse(row.questionItemId);
    if(!Array.isArray(key)||key.length!==3||key[0]!==tool||key[2]!==0||
       !validSessionId(key[1])||JSON.stringify(key)!==row.questionItemId)return;
    return {call:digest(key[1]),title:row.question,answer:row.answer};
  }catch{return;}
}

function eligible(event){
  return validSessionId(event.session_id)&&event.parent_tool_use_id==null&&
    ['default','acceptEdits','dontAsk','bypassPermissions'].includes(event.permission_mode);
}

// Only called inside the hook writer transaction. No UI, tool invocation,
// inference or database access here. Store a single short-lived proposal
// outside the exported trace, never a prompt, tool result or raw call ID.
export function nativeEvent(record,active,event,session,now){
  const old=session.nativeChoice;
  const pending=old?.state==='pending';
  const name=event.hook_event_name;
  const finish=state=>{
    session.nativeChoice={at:old.at,ref:old.ref,state,revision:record.day?.policyRevision};
    return state;
  };
  if(event.agent_id!=null||event.agent_type!=null||
      (event.thread_id!=null&&event.thread_id!==event.session_id))return;
  if(pending&&name==='SessionStart')return finish('expired');
  if(!eligible(event))return;
  const id=event.session_id;
  if(name==='PostToolUse'&&[tool,'functions.'+tool].includes(event.tool_name)){
    const input=event.tool_input,q=input?.questions?.[0];
    const parsed=parseTitle(q?.title);
    if(!parsed)return pending?finish('expired'):undefined;
    const {at,spec}=parsed;
    if(old&&at<=old.at)return;
    if(!exact(input,['questions'])||!Array.isArray(input.questions)||input.questions.length!==1||
       !exact(q,['title','options'])||!Array.isArray(q.options)||![2,4].includes(q.options.length)||
       !validSessionId(event.tool_use_id)||!accepted(event.tool_response))
      return pending?finish('expired'):undefined;
    try{
      const r=review(record,active,id,spec,now,at);
      if(r.question.title!==q.title||r.question.options.length!==q.options.length||!r.question.options.every((label,i)=>q.options[i]===label))
        return pending?finish('expired'):undefined;
      session.nativeChoice={at,ref:r.ref,state:'pending',spec,call:digest(event.tool_use_id),title:digest(q.title)};
      return 'pending';
    }catch{return pending?finish('expired'):undefined;}
  }
  if(!pending)return;
  if(now<old.at||now-old.at>=300000)return finish('expired');
  if(name!=='UserPromptSubmit')return;

  const answer=choiceReply(event.prompt);
  if(!answer)return finish('expired');
  // A late async answer for an earlier call must not cancel its successor.
  if(answer.call!==old.call)return;
  if(typeof answer.title!=='string'||digest(answer.title)!==old.title)
    return finish('rejected');
  if(answer.answer===options[0])return finish('kept');
  try{
    const r=review(record,active,id,old.spec,now,old.at);
    const index=r.question.options.indexOf(answer.answer);
    if(r.question.title!==answer.title||index<1)return finish('rejected');
    if(old.spec==='test')return finish('verified');
    // Isolate even a partial failure while generating the new policy.
    const trial={...record,day:structuredClone(record.day),runway:structuredClone(record.runway)};
    const body=r.body+(r.offer&&index>1?' reset='+(index===2?'continue':'ask'):'');
    const decision=body===r.body?r.proposal:preview(record,active,id,body,now,old.at,r.kind);
    commitDecision(trial,active,id,r.kind,body,old.at,now,decision);
    record.day=trial.day;
    record.runway=trial.runway;
    return finish('applied');
  }catch{return finish('rejected');}
}

// Deliberately exclude even the internal correlations from local status.
export function nativeStatus(choice,now){
  if(!choice||!Number.isSafeInteger(choice.at)||
     !/^[0-9a-z]{7,10}-[0-9a-f]{16}$/.test(choice.ref)||
     !['pending','kept','rejected','expired','applied','verified'].includes(choice.state))return;
  const {at,state,revision}=choice;
  const expired=now<at||now-at>=300000;
  return {requestedAt:at,reference:choice.ref,state:state==='pending'&&expired?'expired':state,
    ...(Number.isSafeInteger(revision)?{revision}:{})};
}
