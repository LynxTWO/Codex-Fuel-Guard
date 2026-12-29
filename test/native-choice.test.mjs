import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fork} from 'node:child_process';
import {once} from 'node:events';
import os from 'node:os';
import {DatabaseSync} from 'node:sqlite';
import {observe,doctor,changeAllowance} from '../src/plugin.mjs';
import {localDay} from '../src/allowance.mjs';
import {shareReport,summary} from '../src/diagnostics.mjs';

// Windows Node retains an ICU override when TZ is deleted. Use a known
// zone for both the test and its child processes, even after zone switches.
process.env.TZ='America/New_York';
const base=Date.parse('2026-12-14T15:30Z');
const reset=base/1000+604800;
const owner='native-owner',other='native-neighbor',call='call_disposable_001';
const end='2026-12-16T19:00:00Z';
const proposal='override shared 20';
const utc=n=>new Date(n).toISOString().slice(0,19)+'Z';
const reply=(q,answer=1,tool=call)=>'<send_user_message_question_reply>\n'+JSON.stringify([{
  questionItemId:JSON.stringify(['request_user_input_async',tool,0]),
  question:q.title,answer:typeof answer==='string'?answer:q.options[answer]
}])+'\n</send_user_message_question_reply>';
const submitted=(q,answer,tool)=>({hook_event_name:'UserPromptSubmit',prompt:reply(q,answer,tool)});
const shown=(q,tool=call)=>({hook_event_name:'PostToolUse',tool_name:'request_user_input_async',
  tool_use_id:tool,tool_input:{questions:[q]},tool_response:{accepted:true}});

async function fixture(t,weeklyEnd=reset){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'fg-choice-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true,maxRetries:3}));
  const active={id:'fuel-guard-preview@fixture',version:'0.9.8',data:dir};
  const reading={accountId:'choice-sample',rateLimits:{limitId:'codex',planType:'plus',
    primary:{windowDurationMins:300,usedPercent:21,resetsAt:reset},
    secondary:{windowDurationMins:10080,usedPercent:30,resetsAt:weeklyEnd}}};
  const send=(event,at=base,extra={})=>observe({session_id:owner,turn_id:'turn_fixture_01',
    permission_mode:'default',...event},{now:()=>at,active,dir,deliver:async()=>{},read:async()=>reading,...extra});
  const report=(at=base,id=owner)=>doctor(dir,at,id);
  const view=(body=proposal,at=base,id=owner)=>doctor(dir,at,id,{proposal:{active,kind:'popup',body}});
  const question=(...args)=>{
    const r=view(...args);
    assert.ok(r.preview?.questions?.length===1,r.previewError??'Expected one native question');
    return r.preview.questions[0];
  };
  const configure=(changes,at=base)=>changeAllowance(dir,{issuer:owner,authorized:true,date:localDay(at),
    operation:'configure',changes},at);
  await send({hook_event_name:'UserPromptSubmit',prompt:'start'});
  configure({dailyLimit:15});
  changeAllowance(dir,{issuer:owner,authorized:true,scope:'shared',date:localDay(base),
    operation:'reconcile',baseline:74,used:4,reset:weeklyEnd,low:70},base);
  return {active,dir,reading,report,send,view,question,configure};
}

test('native preview is read-only and excludes permanent policy and reconciliation',async t=>{
  const {report,question,view}=await fixture(t);
  const before=report();
  const q=question();
  assert.match(q.title,/All chats and workers/);
  assert.match(q.title,/20 points/);
  assert.match(q.title,/4 of 15/);
  assert.match(q.title,/54%/);
  assert.match(q.title,/midnight/);
  assert.deepEqual(q.options,['Keep current setting','Apply change']);
  const w=question('waiver thread '+end);
  assert.match(w.title,/This chat only/);
  assert.ok(w.title.includes(end)&&w.title.includes(before.daily.timeZone));
  assert.deepEqual(Object.keys(view().preview),['questions']);
  for(const body of ['limit off','reconcile 0','save dailyLimit=99','override shared 20 --approve',
    'override thread 10','waiver shared '+utc(base),'waiver shared forever','override other 20'])
    assert.equal(view(body).preview,undefined,body);
  assert.deepEqual(report().daily,before.daily);
});

test('native choices are single use and the first option preserves the policy',async t=>{
  const {report,question,send}=await fixture(t);
  const before=report().daily,q=question();
  await send(shown(q));
  assert.equal(report().observation.nativeChoice.state,'pending');
  assert.deepEqual(report().daily,before);
  await send(submitted(q,0));
  assert.equal(report().observation.nativeChoice.state,'kept');
  await send(shown(q));
  await send(submitted(q));
  assert.deepEqual(report().daily,before);
  const next=question(proposal,base+1);
  await send(shown(next,'call_disposable_002'),base+1);
  const result=await send(submitted(next,1,'call_disposable_002'),base+2);
  assert.match(result.advice.join(),/applied/i);
  const after=report(base+3);
  assert.equal(after.observation.nativeChoice.state,'applied');
  assert.equal(after.daily.policyRevision,before.policyRevision+1);
  assert.equal(after.daily.limit,20);
  assert.equal(after.daily.left,16);
  assert.equal(after.daily.used,4);
  assert.equal(report(base+3,other).daily.sharedGrant,20);
  await send(submitted(next,1,'call_disposable_002'),base+4);
  assert.deepEqual(report(base+4).daily,after.daily);
});

test('native delivery check correlates the reference without disclosing replies or changing usage',async t=>{
  const {report,question,send,dir}=await fixture(t);
  const before=report(),q=question('test'),ref=q.title.split(' Review ').at(-1);
  assert.equal(q.options[1],'Verify delivery');
  await send({...shown(q),tool_name:'functions.request_user_input_async',tool_response:'{"accepted":true}'});
  assert.equal(report().observation.nativeChoice.reference,ref);
  const answer=submitted(q);
  answer.prompt=answer.prompt.replaceAll('\n','\r\n')+'\r\n';
  const out=await send(answer);
  assert.match(out.advice.join(),/check received/);
  const done=report();
  assert.equal(done.observation.nativeChoice.state,'verified');
  assert.deepEqual(summary(done).observation.nativeChoice,done.observation.nativeChoice);
  assert.deepEqual(done.daily,before.daily);
  assert.deepEqual(done.settings,before.settings);
  const db=new DatabaseSync(path.join(dir,'shadow.sqlite'),{readOnly:true});
  try{
    const stored=JSON.stringify([db.prepare('SELECT body FROM cache').all(),db.prepare('SELECT body FROM recipients').all()]);
    for(const value of [q.title,call,'send_user_message_question_reply','Verify delivery'])
      assert.ok(!stored.includes(value));
  }finally{db.close();}
  for(const data of [JSON.stringify(shareReport(done)),fs.readFileSync(path.join(dir,'daily-recovery.json'),'utf8')])
    assert.ok(!data.includes(ref)&&!data.includes('nativeChoice')&&!data.includes(call));
});

test('native pairing ignores workers, injected submissions, unrelated tools and altered questions',async t=>{
  const {report,question,send}=await fixture(t);
  const initial=report().daily,q=question();
  const baseEvent=shown(q);
  for(const patch of [
    {tool_name:'Bash'},{tool_name:'request_user_input'},{tool_name:'mcp__example__request_user_input_async'},
    {tool_use_id:undefined},{tool_response:{accepted:false}},{tool_response:{action:'accept'}},
    {tool_response:{accepted:true,automatic:true}},{tool_response:'not-json'},
    {tool_response:'{"accepted":false,"accepted":true}'},{parent_tool_use_id:'call_outer'},
    {tool_input:{questions:[q,q]}},{tool_input:{questions:[q],extra:'yes'}},
    {tool_input:{questions:[{...q,options:[...q.options].reverse()}]}},
    {tool_input:{questions:[{...q,options:['No','Apply change']}]}},
    {tool_input:{questions:[{...q,title:q.title.replace('20 points','40 points')}]}},
    {tool_input:{questions:[{...q,title:q.title.replace('All chats and workers','This chat only')}]}},
    {tool_input:{questions:[{...q,title:q.title+' extra'}]}},
    {agent_id:owner},{agent_id:'worker-fixture'},{agent_type:'reviewer'},{thread_id:other},
    {permission_mode:'plan'},{permission_mode:'unknown'},{permission_mode:undefined}
  ]){
    await send({...baseEvent,...patch});
    assert.notEqual(report().observation.nativeChoice?.state,'pending');
    await send(submitted(q));
    assert.deepEqual(report().daily,initial);
  }
  await send(baseEvent);
  for(const patch of [{agent_id:owner},{agent_id:'worker-fixture'},{thread_id:other},{session_id:other},
      {permission_mode:'plan'},{agent_type:'worker'},{hook_event_name:'PostToolUse'},
      {parent_tool_use_id:'call_outer'},{agent_id:owner,hook_event_name:'SessionStart'}]){
    await send({...submitted(q),...patch});
    assert.deepEqual(report().daily,initial);
  }
  assert.equal(report().observation.nativeChoice.state,'pending');
});

test('native malformed, generic and mismatched replies cannot substitute for the displayed selection',async t=>{
  const {report,question,send}=await fixture(t);
  const before=report().daily;
  const invalid=[
    q=>'Apply change',q=>'Approved',q=>'> '+reply(q),q=>reply(q)+' extra',q=>reply(q)+'\n\n',
    q=>reply(q,'Yes'),q=>reply(q,'apply change'),
    q=>reply({...q,title:q.title.replace('54%','44%')}),q=>reply(q).replace('async','other'),
    q=>reply(q).replace(',0]',',1]'),q=>reply(q).replace('[{','[{}, {'),
    q=>reply(q).replace('"answer":','"answer":"No","answer":'),
    q=>reply(q).replace('"answer":','"extra":0,"answer":'),q=>reply(q).replace('[{','[{!'),
    q=>reply(q).repeat(6),q=>JSON.stringify({action:'accept',content:{answer:q.options[1]}})
  ];
  for(const [i,make] of invalid.entries()){
    const at=base+i,q=question(proposal,at);
    await send(shown(q),at);
    assert.equal(report(at).observation.nativeChoice.state,'pending');
    await send({hook_event_name:'UserPromptSubmit',prompt:make(q)},at);
    await send(submitted(q),at);
    assert.deepEqual(report(at).daily,before,'case '+i);
  }
});

test('native grants, floors, waivers and removal stay scoped to their issuer',async t=>{
  const {report,question,view,send}=await fixture(t);
  let at=base;
  async function choose(body,who=owner){
    const q=question(body,++at,who);
    await send({...shown(q),session_id:who},at);
    await send({...submitted(q),session_id:who},at);
    assert.equal(report(at,who).observation.nativeChoice.state,'applied');
  }
  await choose('override thread floor=54');
  assert.equal(report(at).daily.threadGrant,20);
  assert.equal(report(at,other).daily.limit,15);
  const masked=question('override shared 18',at+1);
  assert.match(masked.title,/Grant total 18, grant floor 56%/);
  assert.match(masked.title,/This chat 20 total, weekly floor 54%/);
  await choose('override shared 18');
  assert.equal(report(at,other).daily.limit,18);
  assert.equal(view('override shared revoke',at,other).preview,undefined);
  await choose('override thread revoke');
  assert.equal(report(at).daily.limit,18);
  await choose('waiver shared '+end);
  assert.equal(report(at,other).daily.status,'waived');
  assert.equal(view('waiver shared withdraw',at,other).preview,undefined);
  await choose('waiver shared withdraw');
  assert.equal(report(at).daily.status,'active');
  assert.equal(report(at).daily.sharedGrant,null);
  assert.equal(view('override shared revoke',at).preview,undefined);
  await choose('override shared 19');
  await choose('override shared revoke');
  assert.equal(report(at).daily.limit,15);
  assert.equal(report(at).daily.used,4);
});

test('native receipt survives a lost acknowledgement without resubmitting or refunding',async t=>{
  const {report,question,send}=await fixture(t);
  const q=question(),prior=report().daily.policyRevision;
  await send(shown(q));
  await assert.rejects(send(submitted(q),base+1,{deliver:async()=>{throw Error('fixture disconnect');}}),/fixture disconnect/);
  const recovered=report(base+2);
  assert.equal(recovered.daily.limit,20);
  assert.equal(recovered.recovery,'backed-up');
  assert.equal(recovered.observation.nativeChoice.state,'applied');
  await send(shown(q),base+3);
  await send(submitted(q),base+4);
  assert.equal(report(base+4).daily.policyRevision,prior+1);
  assert.equal(report(base+4).daily.used,4);

  // A test receipt changes no policy or ledger balance. Its consumption
  // still has to survive output loss on a completely cached read.
  const id='call_check_002',check=question('test',base+5);
  await send(shown(check,id),base+5);
  await assert.rejects(send(submitted(check,1,id),base+6,
    {deliver:async()=>{throw Error('receipt lost');}}),/receipt lost/);
  assert.equal(report(base+6).observation.nativeChoice.state,'verified');
  const repeat=await send(submitted(check,1,id),base+7);
  assert.doesNotMatch(repeat.advice.join(),/check received/);
  assert.equal(report(base+7).daily.policyRevision,prior+1);
});

test('native restart, expiry and policy changes invalidate outstanding reviews',async t=>{
  for(const mode of ['restart','another-question','policy','expiry','backwards','source','version','changed-account','missing-account','metering','reset','failure']){
    const {report,question,send,active,reading,configure}=await fixture(t);
    const q=question();
    await send(shown(q));
    let at=base+1,extra={};
    if(mode==='restart')await send({hook_event_name:'SessionStart'});
    if(mode==='another-question')await send(shown({title:'Unrelated',options:['A','B']},'call_other_111'));
    if(mode==='policy')configure({creditStep:5});
    if(mode==='expiry')at=base+300000;
    if(mode==='backwards')at=base-100;
    if(mode==='version')extra.active={...active,version:'0.9.9'};
    if(mode==='source')extra.active={...active,id:'fuel-guard-preview@second'};
    if(['changed-account','missing-account','metering','failure','reset'].includes(mode))at=base+16000;
    if(mode==='changed-account')reading.accountId='replacement-sample';
    if(mode==='missing-account')delete reading.accountId;
    if(mode==='metering')reading.rateLimits.secondary.usedPercent=32;
    if(mode==='reset')reading.rateLimits.secondary.resetsAt-=43200;
    if(mode==='failure')extra.read=async()=>{throw Error('offline');};
    await send(submitted(q),at,extra);
    const r=report(Math.max(base,at));
    assert.notEqual(r.daily.sharedGrant,20,mode);
    assert.notEqual(r.observation.nativeChoice?.state,'applied',mode);
    if(mode==='metering')assert.equal(r.daily.used,6);
    if(mode==='policy')assert.equal(r.settings.creditStep,5);
  }
});

test('native delayed answers and dispatch replays leave a newer review intact',async t=>{
  const {report,question,send}=await fixture(t);
  const first=question(),second=question('override thread 25',base+1),id='call_disposable_002';
  const before=report().daily;
  await send(shown(first));
  await send(shown(second,id),base+1);
  await send(shown(first),base+2);
  await send(submitted(first),base+3);
  await send(submitted(second,1,call),base+4);
  assert.deepEqual(report(base+4).daily,before);
  assert.equal(report(base+4).observation.nativeChoice.state,'pending');
  await send(submitted(second,1,id),base+5);
  assert.equal(report(base+5).daily.threadGrant,25);
  assert.equal(report(base+5).daily.policyRevision,before.policyRevision+1);
  assert.equal(report(base+5,other).daily.limit,15);
});

test('native consumption rechecks local date, zone and waiver expiry',async t=>{
  const tz=process.env.TZ;
  try{
    for(const mode of ['local-day','timezone','expired-waiver']){
      // 15:30 UTC is 23:30 on the same day in Singapore.
      process.env.TZ='Asia/Singapore';
      const {report,question,send}=await fixture(t);
      const at=mode==='local-day'?Date.parse('2026-12-14T15:59:59.000Z'):base;
      if(at!==base)await send({hook_event_name:'PostToolUse'},at);
      const q=question('waiver shared '+(mode==='expired-waiver'?utc(at+1000):end),at);
      await send(shown(q),at);
      assert.equal(report(at).observation.nativeChoice.state,'pending',mode);
      if(mode==='timezone')process.env.TZ='Asia/Kathmandu';
      await send(submitted(q),at+1000);
      const result=report(at+1000);
      assert.notEqual(result.observation.nativeChoice.state,'applied',mode);
      assert.notEqual(result.daily.status,'waived',mode);
    }
  }finally{process.env.TZ=tz;}
});

async function compete(active,reading,events){
  const children=events.map(()=>fork(new URL('./fixtures/native-choice-worker.mjs',import.meta.url),
    {execArgv:[],windowsHide:true,timeout:12000}));
  try{
    const finish=children.map(c=>once(c,'exit').then(([code])=>code));
    await Promise.all(children.map(c=>once(c,'message').then(([m])=>assert.equal(m,'ready'))));
    const responses=children.map(c=>once(c,'message').then(([m])=>m));
    children.forEach((c,i)=>c.send({active,reading,at:base+1,event:{permission_mode:'default',
      turn_id:'turn_fixture_01',session_id:owner,...events[i]}}));
    assert.deepEqual(await Promise.all(finish),children.map(()=>0));
    return await Promise.all(responses);
  }finally{for(const c of children)if(c.exitCode===null)c.kill();}
}

test('native competing writers commit one answer across duplicated and conflicting threads',async t=>{
  for(const sameThread of [true,false]){
    const {report,question,send,active,reading}=await fixture(t);
    const before=report().daily;
    const first=question();
    await send(shown(first));
    const second=question('override shared 24',base,other),id='call_disposable_003';
    if(!sameThread)await send({...shown(second,id),session_id:other});
    const events=Array.from({length:6},(_,i)=>sameThread||i%2===0?submitted(first):
      {...submitted(second,1,id),session_id:other});
    const results=await compete(active,reading,events);
    assert.equal(results.filter(Boolean).length,1);
    const current=report(base+2);
    assert.equal(current.daily.policyRevision,before.policyRevision+1);
    assert.equal(current.daily.used,4);
    assert.equal(current.recovery,'backed-up');
    assert.ok(current.daily.limit===20||(!sameThread&&current.daily.limit===24));
    if(!sameThread){
      const peer=report(base+2,other);
      assert.deepEqual([current,peer].map(x=>x.observation.nativeChoice.state).sort(),['applied','rejected']);
      assert.equal(current.daily.limit,peer.daily.limit);
    }
  }
});

test('timed floor replaces an earlier waiver, defaults to midnight and never resurrects it',async t=>{
  const {question,send,report,view}=await fixture(t);
  const first=question('waiver shared 2026-12-14T23:00:00Z reset=continue');
  await send(shown(first));
  await send(submitted(first));
  assert.equal(report().daily.status,'waived');
  const q=question('override shared floor=3',base+1);
  assert.match(q.title,/Replaces waiver until 2026-12-14T23:00:00Z .*continue/);
  assert.match(q.title,/Local midnight .*2026-12-15T05:00:00Z/);
  assert.equal(q.options.length,4);
  await send(shown(q),base+1);
  await send(submitted(q),base+2);
  const s=report(base+2,other).daily;
  assert.equal(s.floor,3);
  assert.equal(s.left,67);
  assert.equal(s.status,'active');
  assert.deepEqual(s.policies,[{scope:'shared',type:'floor',value:3,resetPolicy:'stop',
    until:Date.parse('2026-12-15T05:00:00Z')}]);
  assert.equal(view('waiver shared withdraw',base+3).preview,undefined);
  const revoke=question('override shared revoke',base+3);
  await send(shown(revoke),base+3);
  await send(submitted(revoke),base+4);
  assert.equal(report(base+4).daily.status,'active');
  assert.equal(report(base+4).daily.limit,15);
});

test('timed weekly reset policies consume one native decision and retain measured usage',async t=>{
  const rollover=base+60000;
  for(const action of ['override shared floor=3 until='+end,'waiver shared '+end]){
    for(const [index,policy] of [[1,'stop'],[2,'continue'],[3,'ask']]){
      const {question,send,report,reading}=await fixture(t,rollover/1000);
      const q=question(action);
      assert.match(q.options[index],new RegExp(policy));
      await send(shown(q));
      await send(submitted(q,index));
      assert.equal(report().daily.policies?.[0].resetPolicy,policy);
      reading.rateLimits.secondary={windowDurationMins:10080,usedPercent:7,resetsAt:reset};
      const worker=await send({hook_event_name:'PostToolUse',agent_id:other},rollover);
      assert.doesNotMatch(worker.advice.join(),/Weekly reset ended/);
      const after=report(rollover,other).daily;
      assert.equal(after.used,11);
      if(policy==='continue'){
        assert.equal(after.policies[0].until,Date.parse(end));
        if(action.startsWith('override')){
          assert.equal(after.floor,3);
          assert.equal(after.left,90);
          assert.equal(after.limit,101);
        }else assert.equal(after.status,'waived');
      }else{
        assert.equal(after.waivers,undefined);
        assert.equal(after.sharedGrant,null);
        assert.equal(after.left,4);
      }
      const ask=async n=>(await send({hook_event_name:'PostToolUse'},rollover+n)).advice.join();
      assert.equal((await ask(1)).includes('Weekly reset ended'),policy==='ask');
      assert.doesNotMatch(await ask(2),/Weekly reset ended/);
    }
  }
});

test('timed scope replacement revalidates expiry, issuer and explicit policy after restart',async t=>{
  const {question,send,report,view,dir}=await fixture(t);
  const expire=base+60000;
  const q=question('override shared floor=5 until='+utc(expire)+' reset=ask');
  assert.equal(q.options.length,2);
  assert.match(q.title,/Weekly reset will ask/);
  await send(shown(q));
  await send(submitted(q));
  assert.equal(report().daily.floor,5);
  const rival=question('override shared floor=10 until='+utc(expire)+' reset=continue',base+1,other);
  assert.match(rival.title,/Replaces 5% floor/);
  await send({...shown(rival),session_id:other},base+1);
  await send({...submitted(rival),session_id:other},base+2);
  assert.equal(report(base+2).daily.floor,10);
  assert.equal(view('override shared revoke',base+2).preview,undefined);
  fs.unlinkSync(path.join(dir,'shadow.sqlite'));
  await send({hook_event_name:'PostToolUse'},base+16000);
  assert.equal(report(base+16000).daily.floor,10);
  await send({hook_event_name:'PostToolUse'},expire-1);
  assert.equal(report(expire-1).daily.floor,10);
  assert.equal(report(expire).daily.floor,59);
  assert.equal(report(expire).daily.sharedGrant,null);
  await send({hook_event_name:'PostToolUse'},expire+1);
  assert.equal(report(expire+1).daily.used,4);
});

test('timed review rejects changed mode, invalid time, forged options and altered scope',async t=>{
  const {question,send,report,view}=await fixture(t);
  for(const spec of ['override thread floor=3 until='+utc(base),'override shared floor=9 reset=approve',
    'override shared 30 reset=continue','override shared floor=3 until=2026-12-32T19:00:00Z',
    'waiver shared midnight until='+end,'override shared floor=3 reset=ask reset=stop'])
    assert.equal(view(spec).preview,undefined,spec);
  const q=question('override shared floor=3');
  await send(shown({...q,options:q.options.slice(0,2)}));
  await send(submitted(q,2));
  assert.equal(report().daily.sharedGrant,null);
  await send(shown(q));
  await send(submitted(q,'Apply change'));
  assert.equal(report().daily.sharedGrant,null);
  assert.equal(report().observation.nativeChoice.state,'rejected');
});
