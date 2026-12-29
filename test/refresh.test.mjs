import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {DatabaseSync} from 'node:sqlite';
import {observe,doctor,changeAllowance} from '../src/plugin.mjs';
import {localDay} from '../src/allowance.mjs';

const base=new Date(2026,10,18,12).getTime();
const sample=remaining=>({accountId:'account-fixture',rateLimits:{limitId:'codex',planType:'pro',
  primary:{windowDurationMins:10080,usedPercent:100-remaining,resetsAt:base/1000+604800}}});

async function setup(t){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'fg-reader-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true,maxRetries:4}));
  const id='fixture-main',out=[];
  let wall=base;
  const send=(read,who=id,extra={})=>observe({session_id:who,hook_event_name:'PostToolUse'},{
    dir,initialize:true,now:()=>wall,read,deliver:async m=>out.push([who,m.hookSpecificOutput.additionalContext]),...extra});
  await send(async()=>sample(40));
  wall+=16000;
  function sql(fn){
    const db=new DatabaseSync(path.join(dir,'shadow.sqlite'));
    try{db.exec('PRAGMA busy_timeout=0');return fn(db);}finally{db.close();}
  }
  const report=()=>doctor(dir,wall,id);
  return {dir,id,out,send,sql,report,advance:()=>++wall};
}

// The read is deliberately suspended until the interleaving completes.
// A writer held over the provider call must fail immediately, never hang the test.
function paused(f,who){
  const started=Promise.withResolvers(),result=Promise.withResolvers();
  const done=f.send(()=>{started.resolve();return result.promise;},who);
  return {ready:Promise.race([started.promise,done]),resume:result.resolve,done};
}

test('refresh reservation releases the writer and reloads concurrent settings and receipts',async t=>{
  const f=await setup(t),owner=paused(f);
  await owner.ready;
  try{
    f.sql(db=>db.exec('BEGIN IMMEDIATE; ROLLBACK'));
    const at=f.advance();
    changeAllowance(f.dir,{operation:'configure',changes:{dailyLimit:14,weeklyThresholds:[32,10,5]},
      authorized:true,issuer:f.id,date:localDay(at)},at);
    f.sql(db=>db.prepare("UPDATE recipients SET body=json_set(body,'$.trace.maxHookGapMs',98765) WHERE id=?").run(f.id));
    f.advance();
  }finally{
    owner.resume(sample(32));
    await owner.done;
  }
  const r=f.report();
  assert.equal(r.daily.used,8);
  assert.equal(r.daily.limit,14);
  assert.equal(r.observation.maxHookGapMs,98765);
  assert.deepEqual(r.history.map(h=>h.threshold),[32]);
  assert.equal(f.out.length,1);
  assert.equal(r.recovery,'backed-up');
});

test('refresh wait has a separate deadline without a busy lock or duplicate read',async t=>{
  const f=await setup(t),owner=paused(f);
  await owner.ready;
  let reads=0;
  const read=async()=>{reads++;return sample(12);};
  try{
    await assert.rejects(f.send(read,'waiting-peer',{budget:140}),/refresh-wait/);
    assert.equal(reads,0);
    assert.equal(f.report().daily.used,0);
  }finally{
    owner.resume(sample(19));
    await owner.done;
  }
  const failed=f.report().reliability.today.failures;
  assert.equal(failed['refresh-wait'],1);
  assert.equal(failed['lock-timeout'],undefined);
  await f.send(read,'waiting-peer');
  await f.send(read,'waiting-peer');
  assert.equal(reads,0);
  assert.equal(f.out.filter(([id,text])=>id==='waiting-peer'&&text.includes('Weekly')).length,1);
});

test('refresh takeover fences late owners without deleting a replacement or losing measured use',async t=>{
  const f=await setup(t),first=paused(f);
  await first.ready;
  let second;
  try{
    f.sql(db=>assert.equal(db.prepare('UPDATE refresh SET expires=0 WHERE id=1').run().changes,1));
    second=paused(f,'fixture-winner');
    await second.ready;
    first.resume(sample(1));
    await assert.rejects(first.done,/refresh-superseded/);
    assert.equal(f.sql(db=>db.prepare('SELECT count(*) AS n FROM refresh').get().n),1);
    assert.equal(f.report().daily.used,0);
    assert.equal(f.out.length,0);
  }finally{
    first.resume(sample(1));
    await first.done.catch(()=>{});
    if(second){second.resume(sample(17));await second.done;}
  }
  assert.equal(f.report().daily.used,23);
  assert.equal(f.sql(db=>db.prepare('SELECT count(*) AS n FROM refresh').get().n),0);
  assert.equal(f.out.length,1);
  assert.equal(f.out[0][0],'fixture-winner');
});

test('refresh owner must revalidate the accepted generation before publishing a delayed result',async t=>{
  const f=await setup(t),owner=paused(f);
  await owner.ready;
  try{
    f.sql(db=>db.prepare("UPDATE cache SET body=json_set(body,'$.state.lastSample',?) WHERE id=1").run(base+500));
  }finally{
    owner.resume(sample(1));
    await assert.rejects(owner.done,/refresh-superseded/);
  }
  assert.equal(f.report().sample,base+500);
  assert.equal(f.out.length,0);
  await f.send(async()=>sample(37));
  assert.equal(f.report().daily.used,3);
});

test('refresh abandoned reservation recovers once across a burst of duplicate identities',async t=>{
  const f=await setup(t);
  f.sql(db=>db.prepare("INSERT INTO refresh(id,owner,expires) VALUES(1,'orphan',?)").run(Date.now()+70));
  let reads=0;
  await Promise.all(Array.from({length:12},(_,i)=>f.send(async()=>{
    reads++;return sample(14);
  },'fixture-peer-'+i%4)));
  assert.equal(reads,1);
  assert.equal(f.out.length,4);
  assert.equal(new Set(f.out.map(([id])=>id)).size,4);
  assert.equal(f.report().daily.used,26);
  assert.equal(f.report().reliability.today.attempts,2);
});


test('refresh expiry rejects even an uncontested late result and permits a clean retry',async t=>{
  const f=await setup(t);
  await assert.rejects(f.send(async()=>{
    f.sql(db=>db.exec('UPDATE refresh SET expires=0'));
    return sample(1);
  }),/refresh-superseded/);
  assert.equal(f.out.length,0);
  assert.equal(f.report().daily.used,0);
  await f.send(async()=>sample(35));
  assert.equal(f.report().daily.used,5);
  assert.equal(f.report().recovery,'backed-up');
});

test('refresh rereads recovery after concurrent ledger replacement',async t=>{
  const f=await setup(t),copy=path.join(f.dir,'daily-recovery.json');
  const before=fs.readFileSync(copy);
  const owner=paused(f);
  await owner.ready;
  try{
    const at=f.advance();
    changeAllowance(f.dir,{operation:'configure',changes:{dailyLimit:12},authorized:true,
      issuer:f.id,date:localDay(at)},at);
    fs.writeFileSync(copy,before);
  }finally{
    owner.resume(sample(18));
    await assert.rejects(owner.done,/Daily recovery conflict/);
  }
  assert.equal(f.report().recovery,'conflict');
  assert.equal(f.report().daily.left,null);
  assert.ok(!f.out.some(([,text])=>text.includes('Weekly')));
});

test('refresh ownership survives failed output only as a committed reading and retryable receipt',async t=>{
  const f=await setup(t);
  let reads=0;
  const read=async()=>{reads++;return sample(15);};
  await assert.rejects(f.send(read,f.id,{deliver:async()=>{throw Error('fixture delivery failed');}}),/fixture delivery failed/);
  assert.equal(f.sql(db=>db.prepare('SELECT count(*) AS n FROM refresh').get().n),0);
  assert.equal(f.report().daily.used,25);
  await f.send(read);
  await f.send(read);
  assert.equal(f.out.length,1);
  assert.equal(reads,1);
});
