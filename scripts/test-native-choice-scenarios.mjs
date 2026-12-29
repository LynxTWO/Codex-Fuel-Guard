// Optional offline boundary matrix. Each SQLite store belongs to this run.
// Never open an installed profile or send a question to a Codex client.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import {observe,doctor,changeAllowance} from '../src/plugin.mjs';
import {nativeEvent,nativePreview} from '../src/native-choice.mjs';
import {daily,localDay} from '../src/allowance.mjs';

const parent=fileURLToPath(new URL('../.local',import.meta.url));
const version=JSON.parse(fs.readFileSync(new URL('../package.json',import.meta.url))).version;
const owner='synthetic-owner',other='synthetic-neighbor',tool='request_user_input_async';
const at=Date.parse('2026-10-23T10:00:00Z'),until='2026-11-06T08:00:00Z';
const reset=at/1000+7*86400;
const zones=['America/New_York','America/St_Johns','Australia/Lord_Howe','Pacific/Chatham',
  'Asia/Kathmandu','America/Mexico_City','Pacific/Pago_Pago','Asia/Kolkata','Europe/Berlin','UTC'];
const event={session_id:owner,turn_id:'fixture-turn',permission_mode:'default'};
const dispatch=(tool_input,tool_use_id)=>({...event,hook_event_name:'PostToolUse',tool_name:tool,
  tool_use_id,tool_input,tool_response:'{"accepted":true}'});
function reply(q,key,mode){
  const questionItemId=JSON.stringify([tool,mode==='other-id'?'call_other':key,0]);
  const question=mode==='altered'?q.title.replace(/All chats and workers|This chat only/,'Any chat'):q.title;
  const answer=q.options[mode==='keep'?0:1];
  return {...event,hook_event_name:'UserPromptSubmit',
    prompt:(mode==='quote'?'> ':'')+'<send_user_message_question_reply>\n'+
      JSON.stringify([{questionItemId,question,answer}])+'\n</send_user_message_question_reply>'};
}

async function fixture(zone,run){
  process.env.TZ=zone;
  const data=fs.mkdtempSync(path.join(parent,'choice-scenarios-'));
  try{
    const active={id:'fuel-guard-preview@fixture',version,data};
    const read=async()=>({accountId:'fixture',rateLimits:{planType:'pro',limitId:'codex',
      primary:{windowDurationMins:10080,usedPercent:30,resetsAt:reset}}});
    const feed=(input,now=at)=>observe(input,{dir:data,active,now:()=>now,read,deliver:async()=>{}});
    await feed({...event,hook_event_name:'UserPromptSubmit'});
    const init=changes=>changeAllowance(data,{issuer:owner,authorized:true,date:localDay(at),...changes},at);
    init({operation:'configure',changes:{dailyLimit:15}});
    init({operation:'reconcile',scope:'shared',baseline:74,used:4,low:70,reset});
    await run({active,feed,data});
  }finally{
    if(path.dirname(data)===parent&&path.basename(data).startsWith('choice-scenarios-'))
      fs.rmSync(data,{recursive:true,force:true,maxRetries:3});
  }
}

let cases=0,unchanged=0,boundaries=0;
function matrix({active,data}){
  const db=new DatabaseSync(path.join(data,'shadow.sqlite'),{readOnly:true});
  let stored;
  try{stored=db.prepare('SELECT body FROM cache WHERE id=1').get().body;}
  finally{db.close();}
  for(const scope of ['thread','shared'])for(const [value,total] of [
    ['16',16],['100',100],['floor=0',74],['floor=58',16],[until,null]
  ])for(const mode of ['keep','change','duplicate','altered','quote','other-id','expired']){
    const r=JSON.parse(stored),session={},prior=r.day.policyRevision;
    const spec=[value===until?'waiver':'override',scope,value].join(' ');
    const p=nativePreview(r,active,owner,spec,at),key='call_matrix_'+cases;
    const apply=(e,now)=>nativeEvent(r,active,e,session,now);
    const shown=dispatch(p,key),message=reply(p.questions[0],key,mode);
    assert.equal(apply(shown,at),'pending');
    const when=at+(mode==='expired'?300000:2);
    const result=apply(message,when);
    if(mode==='duplicate'){
      apply(shown,when);
      apply(message,when);
    }
    const selected=mode==='change'||mode==='duplicate';
    assert.equal(result==='applied',selected,[process.env.TZ,spec,mode].join(' '));
    assert.equal(r.day.policyRevision,prior+Number(selected));
    for(const id of [owner,other]){
      const d=daily(r,r.state,at+2,id),applies=selected&&(id===owner||scope==='shared');
      assert.equal(d.used,4);
      assert.equal(d.limit,applies&&total!==null?total:15);
      assert.equal(d.status==='waived',applies&&value===until);
    }
    cases++;
    if(!selected)unchanged++;
  }
}

fs.mkdirSync(parent,{recursive:true});
for(const zone of zones)await fixture(zone,matrix);
for(const ms of [1,14999,15000,89999,90000,299999,300000,300001]){
  for(const body of ['override thread 20','waiver shared '+until]){
    await fixture('Europe/Berlin',async({active,feed,data})=>{
      const p=doctor(data,at,owner,{proposal:{active,kind:'popup',body}}).preview;
      const key='call_boundary';
      await feed(dispatch(p,key));
      assert.equal(doctor(data,at,owner).observation.nativeChoice?.state,'pending');
      await feed(reply(p.questions[0],key,'change'),at+ms);
      const result=doctor(data,at+ms,owner);
      assert.equal(result.observation.nativeChoice?.state,ms<300000?'applied':'expired',body+' '+ms);
      assert.equal(result.daily.used,4);
      boundaries++;
    });
  }
}
assert.deepEqual([cases,unchanged,boundaries],[700,500,16]);
console.log('PASS',cases,'cases across',zones.length,'zones including',unchanged,
  'no-change paths and',boundaries,'additional SQLite refresh and expiry checks.');
