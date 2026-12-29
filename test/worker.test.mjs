import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
import {spawn,spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import os from 'node:os';
import path from 'node:path';
import {workerJournal} from '../src/worker.mjs';

const base=1800000000000;
function proof(n=1){
  const root={id:'root',sessionId:'root',parentThreadId:null,cwd:'parent-private'};
  const worker={id:'child-'+n,sessionId:root.sessionId,parentThreadId:root.id,model:'fixture-1',reasoningEffort:'high',
    source:{subAgent:{thread_spawn:{parent_thread_id:root.id,depth:1}}},cwd:'private-project'};
  const spawn={threadId:root.id,turnId:'parent-turn',item:{type:'collabAgentToolCall',tool:'spawnAgent',
    id:'spawn-'+n,status:'completed',senderThreadId:root.id,receiverThreadIds:[worker.id],
    model:'fixture-requested',reasoningEffort:'medium',prompt:'private-prompt'}};
  const started={threadId:worker.id,turn:{id:'turn-'+n,rootTurnId:spawn.turnId,status:'inProgress',startedAt:base/1000}};
  return {root,worker,spawn,started};
}
const recipient=k=>({threadId:k.workerThreadId,turnId:k.workerTurnId});
const counts=(inputTokens,cachedInputTokens=70,outputTokens=4)=>({inputTokens,cachedInputTokens,outputTokens});
const usage=(k,last,total=last)=>({method:'thread/tokenUsage/updated',
  params:{...recipient(k),tokenUsage:{last,total,modelContextWindow:500000}}});
const end=(k,status='completed')=>({method:'turn/completed',params:{threadId:k.workerThreadId,
  turn:{id:k.workerTurnId,rootTurnId:k.rootTurnId,status,durationMs:1250}}});
function fixture(t,file=false){
  const dir=file?fs.mkdtempSync(path.join(os.tmpdir(),'fg-worker-')):null;
  const dbs=[];
  t.after(()=>{
    for(const db of dbs)if(db.isOpen)db.close();
    if(dir)fs.rmSync(dir,{recursive:true,force:true,maxRetries:4});
  });
  function open(){
    const db=new DatabaseSync(file?path.join(dir,'private.sqlite'):':memory:');
    dbs.push(db);
    return workerJournal(db);
  }
  return {open,j:open(),db:dbs[0]};
}

test('worker identity needs native parent, spawn, worker and child turn agreement',t=>{
  const {j,db}=fixture(t);
  for(const edit of [
    p=>delete p.worker,p=>p.worker.id=p.root.id,p=>p.worker.sessionId='unrelated',
    p=>p.worker.source.subAgent.thread_spawn.depth=2,p=>delete p.worker.parentThreadId,
    p=>p.root.parentThreadId='grandparent',p=>p.worker.source.subAgent.thread_spawn.parent_thread_id='other',
    p=>p.spawn.item.receiverThreadIds.push('extra'),p=>p.spawn.item.tool='sendMessage',p=>p.spawn.item.status='failed',
    p=>p.spawn.item.senderThreadId='other',p=>p.spawn.threadId='other',p=>p.spawn.item.id='',
    p=>p.started.threadId='root',p=>p.started.turn.rootTurnId=null,p=>p.started.turn.status='completed',
    p=>p.started.turn.id=p.spawn.turnId,p=>p.worker.forkedFromId='unmetered'
  ]){
    const p=proof();edit(p);assert.throws(()=>j.bind(p,base));
  }
  assert.throws(()=>j.bind({session_id:'root',agent_id:'child-1',cwd:'private-project'},base));
  const p=proof(),key=j.bind(p,base);
  p.worker.cwd='other-private';p.root.cwd='other-private';
  assert.deepEqual(j.bind(p,base),key);
  const conflict=proof(2);conflict.spawn.item.id=p.spawn.item.id;
  assert.throws(()=>j.bind(conflict,base));
  const k2=j.bind(proof(2),base);
  for(const k of [k2,{...key,rootThreadId:'wrong'},{...key,taskId:'wrong'},{...key,workerTurnId:k2.workerTurnId}]){
    assert.throws(()=>j.record(k,usage(key,counts(80000)),base+20));
    assert.throws(()=>j.boundary(k,recipient(key),base+30));
  }
  assert.throws(()=>j.record(key,{method:'account/rateLimits/updated',params:{}},base+10));
  assert.doesNotMatch(JSON.stringify(db.prepare('SELECT * FROM fg_worker_packet_v1').all()),/private|cwd|prompt/i);
  assert.equal(j.report(k2,base+50).inputAppearances,null);
});

test('worker cumulative appearances never trigger context advice or count cached input twice',t=>{
  const {j}=fixture(t),k=j.bind(proof(),base);
  const metrics=counts(132770,110000,920);
  j.record(k,usage(k,null,metrics),base+10);
  const r=j.report(k,base+20);
  assert.equal(r.inputAppearances,132770);
  assert.equal(r.cachedInput,110000);
  assert.equal(r.output,920);
  assert.equal(r.lastRequestInput,null);
  assert.equal(r.peakRequestInput,null);
  assert.equal(r.retries,null);
  assert.equal(r.model,'fixture-1');
  assert.equal(r.reasoningEffort,'high');
  assert.equal(r.requestedModel,'fixture-requested');
  assert.equal(r.requestedReasoningEffort,'medium');
  assert.equal(r.workerDelivery,'unavailable');
  assert.deepEqual(r.interventions,[]);
  assert.equal(j.boundary(k,recipient(k),base+40),null);
  assert.doesNotMatch(JSON.stringify(r),/account|balance|credit|cost|quota|private|cwd/i);
});

test('worker concurrency isolates snapshots, replay, stale evidence and completion',t=>{
  const {j,open}=fixture(t,true),peer=open();
  const k=j.bind(proof(),base),p=proof(2);
  delete p.worker.model;delete p.worker.reasoningEffort;
  const k2=peer.bind(p,base);
  const e1=usage(k,counts(39000)),e2=usage(k,counts(35000),counts(74000,140,8));
  j.record(k,e1,base+10);peer.record(k,e2,base+20);
  j.record(k,e1,base+21);peer.record(k,e2,base+25);
  j.record(k,usage(k,counts(65000),counts(139000,210,12)),base+5);
  peer.record(k2,usage(k2,counts(25000)),base+21);
  assert.equal(j.report(k,base+30).inputAppearances,74000);
  assert.equal(j.report(k,base+30).peakRequestInput,39000);
  assert.equal(j.report(k,base+30).lastRequestInput,35000);
  assert.equal(j.report(k2,base+30).model,null);
  assert.equal(j.report(k2,base+30).reasoningEffort,null);
  assert.equal(j.boundary(k,recipient(k),base+40),null);
  const stale=j.report(k2,base+90022);
  assert.equal(stale.lastRequestInput,null);
  assert.equal(stale.stale,true);
  assert.equal(stale.peakRequestInput,25000);
  assert.equal(j.report(k,base+30).observedAt,base+20);
  j.record(k,end(k),base+1250);
  j.record(k,end(k),base+1300);
  j.record(k,usage(k,counts(99999)),base+1400);
  peer.annotate(k,{retries:2,work:{unit:'accepted bytes',value:987}});
  peer.annotate(k,{retries:2,work:{unit:'accepted bytes',value:987}});
  const r=j.report(k,base+2000);
  assert.equal(r.elapsedMs,1250);assert.equal(r.outcome,'completed');
  assert.equal(r.retries,2);assert.equal(r.inputAppearances,74000);
  assert.deepEqual(r.work,{unit:'accepted bytes',value:987});
  assert.equal(r.lastRequestInput,null);
  assert.equal(j.report(k2,base+2000).retries,null);
  for(const a of [{retries:-1},{retries:0.1},{work:{unit:'cost',value:8}},{work:{unit:'accepted bytes',value:-1}},{retries:1,enabled:false}])
    assert.throws(()=>j.annotate(k,a));
});

test('worker incomplete or inconsistent counters remain unknown',t=>{
  const {j}=fixture(t);
  for(const [i,metrics] of [null,{},counts('63200'),counts(-1),counts(70000,70001),counts(9e19)].entries()){
    const k=j.bind(proof(i),base);
    j.record(k,usage(k,metrics),base+20);
    const r=j.report(k,base+30);
    assert.equal(r.inputAppearances,null);
    assert.equal(r.lastRequestInput,null);
    assert.equal(j.boundary(k,recipient(k),base+25),null);
  }
  const k=j.bind(proof('gap'),base);
  j.record(k,usage(k,{inputTokens:1000}),base+10);
  const r=j.report(k,base+15);
  assert.equal(r.inputAppearances,1000);assert.equal(r.cachedInput,null);assert.equal(r.output,null);
  j.record(k,usage(k,counts(61000),counts(1500)),base+20);
  assert.equal(j.report(k,base+21).lastRequestInput,null);
  assert.equal(j.boundary(k,recipient(k),base+25),null);
});

test('worker crossings coalesce for only the active recipient and persist across restart',t=>{
  const {db,j,open}=fixture(t,true);
  const k=j.bind(proof(),base),other=j.bind(proof(2),base);
  const observe=(ms,input,total)=>j.record(k,usage(k,counts(input),counts(total)),base+ms);
  observe(10,39000,39000);observe(20,63000,102000);
  assert.throws(()=>j.boundary(k,recipient(other),base+25));
  assert.equal(j.boundary(other,recipient(other),base+30),null);
  db.close();
  const restarted=open();
  const hint=restarted.boundary(k,recipient(k),base+55);
  assert.equal(hint.level,'urgent');
  assert.equal(hint.limit,60000);
  assert.equal(hint.overshoot,3000);
  assert.equal(hint.delayMs,35);
  assert.match(hint.text,/checkpoint/i);
  assert.deepEqual(hint.identity,k);
  assert.equal(open().boundary(k,recipient(k),base+56),null);
  restarted.record(k,usage(k,counts(30770),counts(132770,120,21)),base+70);
  const report=restarted.report(k,base+80);
  assert.equal(report.peakRequestInput,63000);
  assert.equal(report.lastRequestInput,30770);
  assert.equal(report.inputAppearances,132770);
  assert.equal(report.interventions.length,1);
  assert.equal(report.interventions[0].route,'supervisor');
  assert.equal(restarted.boundary(k,recipient(k),base+90),null);
});
test('worker advisory levels, exact edges, user override, terminal and stale boundaries',t=>{
  const {j,open}=fixture(t,true),k=j.bind(proof(),base);
  let total=0,time=base;
  function add(input){
    j.record(k,usage(k,counts(input),counts(total+=input)),++time);
  }
  const next=()=>j.boundary(k,recipient(k),++time)?.level;
  add(39999);assert.equal(next(),undefined);
  add(40000);assert.equal(next(),'warning');
  add(49999);assert.equal(next(),undefined);
  add(50000);assert.equal(next(),'checkpoint');
  add(59999);assert.equal(next(),undefined);
  add(60000);assert.equal(next(),'urgent');
  add(39000);add(70000);assert.equal(next(),undefined);
  const k2=j.bind(proof(2),base,{levels:[5,10,15]});
  j.record(k2,usage(k2,counts(11,0)),base+10);
  j.override(k2,{enabled:false},base+11);
  assert.equal(open().boundary(k2,recipient(k2),base+15),null);
  j.override(k2,{enabled:true},base+16);
  assert.equal(j.boundary(k2,recipient(k2),base+17),null);
  j.record(k2,usage(k2,counts(17,0),counts(28,0)),base+20);
  assert.equal(j.boundary(k2,recipient(k2),base+21).limit,15);
  for(const invalid of [{enabled:1},{levels:[1,2,2]},{levels:[0,2,3]},{levels:[1,2]},{levels:[2,3,Infinity]},{floor:5}])
    assert.throws(()=>j.override(k2,invalid,base+22));
  const k3=j.bind(proof(3),base);
  j.record(k3,usage(k3,counts(65000)),base+20);
  assert.equal(j.boundary(k3,recipient(k3),base+90021),null);
  const k4=j.bind(proof(4),base);
  j.record(k4,usage(k4,counts(65000)),base+20);
  j.record(k4,end(k4,'interrupted'),base+1250);
  assert.equal(j.boundary(k4,recipient(k4),base+1300),null);
  const k5=j.bind(proof(5),base);
  j.record(k5,usage(k5,counts(42000)),base+20);
  j.record(k5,usage(k5,counts(51000),counts(93000)),base+40);
  assert.equal(j.boundary(k5,recipient(k5),base+41).level,'checkpoint');
  assert.equal(j.boundary(k5,recipient(k5),base+42),null);
});

function handoff(){
  return {requirements:['match the reference','preserve ABI'],
    sourceHashes:[{source:'input.c',sha256:'b'.repeat(64)}],
    candidate:'private-branch revision 03',checks:['build passed','check pending'],
    operations:[{system:'builder',reference:'compile-1',nativeId:'job-1',status:'running'},
      {system:'verifier',reference:'check-1',nativeId:null,status:'unknown'}]};
}
test('worker durable handoff preserves requirements, outstanding jobs and independent native session IDs',t=>{
  const {db,j,open}=fixture(t,true),k=j.bind(proof(),base);
  const content=handoff();
  assert.equal(j.checkpoint(k),null);
  assert.equal(j.saveCheckpoint(k,content,0),1);
  assert.equal(j.saveCheckpoint(k,content,0),1);
  j.record(k,end(k,'interrupted'),base+1250);
  db.close();
  const peer=open(),loaded=peer.checkpoint(k);
  assert.deepEqual(loaded,{identity:k,revision:1,...content});
  assert.doesNotMatch(JSON.stringify(peer.report(k)),/private-branch|ABI|compile-1|job-1|sha256/);
  assert.equal(peer.report(k).outcome,'interrupted');
  const job={system:'verifier',reference:'check-1',nativeId:'check100',status:'running'};
  assert.equal(peer.reconcile(k,job,1),2);
  assert.equal(open().reconcile(k,job,1),2);
  assert.throws(()=>peer.reconcile(k,{...job,nativeId:'unrelated'},2));
  assert.throws(()=>peer.reconcile(k,{...job,status:'succeeded'},1));
  assert.throws(()=>peer.saveCheckpoint(k,content,2));
  assert.throws(()=>peer.saveCheckpoint(k,{...content,operations:[]},2));
  assert.equal(peer.reconcile(k,{...job,status:'succeeded'},2),3);
  assert.throws(()=>peer.reconcile(k,{...job,status:'failed'},3));
  const done={...content.operations[0],status:'succeeded'};
  assert.equal(peer.reconcile(k,done,3),4);
  assert.equal(open().reconcile(k,done,3),4);
  const current=peer.checkpoint(k);
  assert.equal(current.operations.length,2);
  assert.deepEqual(current.operations.map(x=>x.status),['succeeded','succeeded']);
  assert.equal(peer.saveCheckpoint(k,{...content,operations:current.operations,candidate:'rev 4'},4),5);
  assert.throws(()=>peer.saveCheckpoint(k,{...content,operations:current.operations,candidate:'rev 3'},4));
  assert.equal(peer.checkpoint(k).candidate,'rev 4');
});
test('worker checkpoint rejects incomplete evidence, duplicate operations and unrelated responses',t=>{
  const {j}=fixture(t),k=j.bind(proof(),base),p=handoff(),op=p.operations[0];
  for(const edit of [
    {requirements:[]},{candidate:' '},{checks:null},{sourceHashes:[]},{operations:undefined},
    {sourceHashes:[{source:'x',sha256:'xyz'}]},{sourceHashes:[...p.sourceHashes,...p.sourceHashes]},
    {candidate:'x'.repeat(10000)},{notice:'extra prompt'},
    {operations:[op,op]},{operations:[op,{...op,reference:'second'}]},
    {operations:[{...op,nativeId:null}]},{operations:[{...op,status:'interrupt'}]},
    {operations:[{...op,action:'resubmit'}]}
  ])assert.throws(()=>j.saveCheckpoint(k,{...p,...edit},0));
  assert.equal(j.checkpoint(k),null);
  j.saveCheckpoint(k,p,0);
  const k2=j.bind(proof(2),base);
  assert.throws(()=>j.reconcile(k2,op,1));
  for(const edit of [{system:'elsewhere'},{reference:'new'},{nativeId:'other'},{nativeId:null},{status:'unknown'},{action:'cancel'}])
    assert.throws(()=>j.reconcile(k,{...op,...edit},1));
  assert.deepEqual(j.checkpoint(k).operations,p.operations);
});


test('worker concurrent supervisor claims commit once even with a lost response',async t=>{
  const {j,db}=fixture(t,true),k=j.bind(proof(),base);
  j.record(k,usage(k,counts(63000)),base+10);
  const file=db.prepare('PRAGMA database_list').get().file;
  const consumer=`
    import {DatabaseSync} from 'node:sqlite';
    import {workerJournal} from ${JSON.stringify(new URL('../src/worker.mjs',import.meta.url).href)};
    const db=new DatabaseSync(process.argv[1],{timeout:5000});
    const k=JSON.parse(process.argv[2]);
    const got=workerJournal(db).boundary(k,{threadId:k.workerThreadId,turnId:k.workerTurnId},${base+20});
    if(got)process.exit(7); // crash without acknowledging the committed claim
    db.close();
  `;
  const race=async()=>await Promise.all(Array.from({length:8},()=>new Promise((resolve,reject)=>{
    const p=spawn(process.execPath,['--input-type=module','-e',consumer,file,JSON.stringify(k)],
      {stdio:'ignore',timeout:10000,windowsHide:true});
    p.once('error',reject);p.once('exit',resolve);
  })));
  assert.deepEqual((await race()).sort(),[0,0,0,0,0,0,0,7]);
  assert.deepEqual(await race(),Array(8).fill(0));
  assert.equal(j.report(k,base+21).interventions.length,1);
});

test('worker reports do not expose raw messages, permit self-authorization or touch the profile on replay',t=>{
  const {j}=fixture(t),proof1=proof(),k=j.bind(proof1,base);
  const events=[{...usage(k,counts(49000)),at:base+10},{...end(k),at:base+1250}];
  const run=input=>spawnSync(process.execPath,[fileURLToPath(new URL('../src/worker.mjs',import.meta.url)),'--report'],
    {encoding:'utf8',input,windowsHide:true,timeout:5000});
  const bundle={evidence:proof1,events,boundAt:base,annotations:{retries:0}};
  const r=run(JSON.stringify(bundle));
  assert.equal(r.status,0,r.stderr);
  const out=JSON.parse(r.stdout);
  assert.equal(out.mode,'replay');
  assert.equal(out.outcome,'completed');
  assert.equal(out.retries,0);
  assert.equal(out.peakRequestInput,49000);
  assert.equal(out.interventions[0].route,'simulation');
  assert.doesNotMatch(r.stdout+r.stderr,/private|cwd|prompt/i);
  for(const input of ['private-invalid-json','private'.repeat(160000),
    JSON.stringify({...bundle,events:[{...events[0],method:'turn/steer'}]}),
    JSON.stringify({...bundle,events:[...events].reverse()}),
    JSON.stringify({...bundle,annotations:{enabled:true}})]){
    const fail=run(input);
    assert.equal(fail.status,2);
    assert.equal(fail.stdout,'');
    assert.doesNotMatch(fail.stderr,/private|cwd|prompt|\.mjs/i);
  }
});


test('worker evidence gaps invalidate outstanding hints without guessing from old counters',t=>{
  const {j}=fixture(t),k=j.bind(proof(),base);
  const e=usage(k,counts(51000,100));
  j.record(k,e,base+50);
  j.record(k,usage(k,null,null),base+60);
  assert.equal(j.boundary(k,recipient(k),base+70),null);
  const r=j.report(k,base+70);
  assert.equal(r.lastRequestInput,null);
  assert.equal(r.inputAppearances,null);
  assert.equal(r.output,null);
  assert.equal(r.peakRequestInput,51000);
  j.record(k,usage(k,counts(61000),counts(63000)),base+80);
  assert.equal(j.boundary(k,recipient(k),base+90),null);
  j.record(k,usage(k,counts(61000),counts(124000,240,12)),base+110);
  assert.equal(j.boundary(k,recipient(k),base+120).level,'urgent');
  assert.equal(j.report(k,base+125).inputAppearances,124000);
  j.record(k,end(k,'failed'),base+1250);
  assert.equal(j.report(k,base+1260).outcome,'failed');
});
test('worker interleaved replay bounds claims and rejects accidental context substitution',t=>{
  const {j}=fixture(t);
  const packets=Array.from({length:128},(_,i)=>({k:j.bind(proof(i),base),sum:0,peak:0,rank:-1,n:0}));
  let seed=392;
  for(let cycle=1;cycle<=24;cycle++){
    for(const [i,p] of packets.entries()){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const input=1000+seed%(i%3?72000:37999),at=base+cycle*100;
      const e=usage(p.k,counts(input),counts(p.sum+=input,cycle*70,cycle*4));
      j.record(p.k,e,at);j.record(p.k,e,at+1);
      const rank=input>=60000?2:input>=50000?1:input>=40000?0:-1;
      const claim=j.boundary(p.k,recipient(p.k),at+2);
      assert.equal(claim?.level??null,rank>p.rank?['warning','checkpoint','urgent'][rank]:null);
      if(claim)p.n++;
      p.rank=Math.max(p.rank,rank);p.peak=Math.max(p.peak,input);
    }
  }
  for(const p of packets){
    const r=j.report(p.k,base+2500);
    assert.equal(r.inputAppearances,p.sum);assert.equal(r.peakRequestInput,p.peak);
    assert.equal(r.interventions.length,p.n);assert.ok(p.n<=3);
  }
});
