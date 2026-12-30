import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {DatabaseSync} from 'node:sqlite';
import {observe,doctor,changeAllowance} from '../src/plugin.mjs';
import {Guard} from '../src/core.mjs';
import {dailyWarning,localDay,track,temporaryChange,resetNotice} from '../src/allowance.mjs';
import {fieldReady} from '../scripts/gates.mjs';

const base=new Date(2026,10,18,12).getTime(),week=604800000,reset=base+30000;
const owner='audit-owner',peer='audit-other',idle='audit-idle';
const quota=(n,end=base+week,minutes=10080)=>({accountId:'fixture-account',rateLimits:{
  planType:'pro',limitId:'codex',primary:{windowDurationMins:minutes,usedPercent:100-n,resetsAt:end/1000}}});

function setup(t){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'fg-continuity-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true,maxRetries:4}));
  const messages=[];
  const send=(at,n,id=owner,options={})=>observe({session_id:id,hook_event_name:'PostToolUse'},{
    dir,initialize:true,now:()=>at,read:async()=>quota(n),
    deliver:async m=>messages.push([id,m.hookSpecificOutput.additionalContext]),...options});
  const open=(file='shadow.sqlite')=>new DatabaseSync(path.join(dir,file));
  return {dir,messages,send,open,report:at=>doctor(dir,at,owner)};
}

for(const blocked of [false,true])test('pre-reset debit survives '+(blocked?'a delayed publication':'normal publication'),async t=>{
  const f=setup(t);
  await f.send(base,80,owner,{read:async()=>quota(80,reset)});
  let clock=reset-35,release;
  const measure={};
  await f.send(clock,68,owner,{now:()=>clock,measure,read:async()=>{
    if(blocked){
      const db=f.open();
      db.exec('BEGIN IMMEDIATE');
      release=new Promise(done=>setTimeout(()=>{
        clock=reset+30;
        db.exec('ROLLBACK');db.close();done();
      },60));
    }
    return quota(68,reset);
  }});
  await release;
  if(blocked){
    assert.ok(measure.busyRetries>0);
    assert.equal(f.report(clock).daily.left,null,'expired balance must be withheld');
  }
  const recovery=JSON.parse(fs.readFileSync(path.join(f.dir,'daily-recovery.json'),'utf8'));
  for(const id of [owner,peer,owner])
    await f.send(reset+500,99,id,{read:async()=>quota(99,reset+week)});
  const d=f.report(reset+500).daily;
  assert.deepEqual([recovery.day.low,d.used,d.left,d.floor],[68,13,2,97]);
});

test('late pre-midnight debit cannot open the next day or carry usage into it',async t=>{
  const f=setup(t),midnight=new Date(2026,10,19).getTime();
  await f.send(midnight-30000,80);
  let observed=false,clock=midnight-1;
  await f.send(clock,68,owner,{now:()=>{
    const before=clock;
    if(observed)clock=midnight+1;
    return before;
  },read:async()=>{observed=true;return quota(68)}});
  assert.equal(f.report(clock).daily.left,null);
  const prior=JSON.parse(fs.readFileSync(path.join(f.dir,'daily-recovery.json'),'utf8')).day;
  await f.send(clock+100,67);
  const d=f.report(clock+100).daily;
  assert.deepEqual([prior.date,prior.low,d.date,d.baseline,d.used],[localDay(midnight-1),68,localDay(midnight),67,0]);
});

for(const mode of ['expire','stop','ask','continue','revoke','thread','waiver']){
  test('daily guidance resumes after '+mode+' exactly once even for idle recipients',()=>{
    const r={accountObserved:true,bucketObserved:true};
    const resets=['stop','ask','continue'].includes(mode);
    const sample=(at,n,end=resets?reset:base+week)=>{
      const w={remaining:n,available:true,resetsAt:end/1000,seenAt:at};
      r.state={account:'fixture',lastSample:at,windows:{'codex:10080':w}};
      track(r,r.state,at,true);
    };
    const warn=(at,id,shadow=false)=>dailyWarning(r,r.state,at,id,shadow);
    sample(base,80);
    sample(base+1000,65);
    for(const id of [owner,peer,idle]){
      assert.equal(warn(base+1000,id)?.threshold,0);
      assert.equal(warn(base+1000,id,true)?.threshold,0);
    }
    const expires=base+60000,iso=new Date(expires).toISOString().replace('.000Z','Z');
    const scope=mode==='thread'?'thread':'shared';
    const policy=resets?mode:'stop';
    if(mode==='waiver')temporaryChange(r,owner,'shared '+iso,base+2000,'waiver',true);
    else temporaryChange(r,owner,scope+' floor=20 until='+iso+' reset='+policy,base+2000,'override',true);
    // This chat runs during the grant. The others have no hooks until after it ends.
    assert.equal(warn(base+2500,owner)?.key,mode==='waiver'?'daily-waiver':undefined);
    if(mode==='revoke')temporaryChange(r,owner,'shared revoke',base+3000,'override',true);
    if(resets){
      sample(reset+100,99,reset+week);
      if(mode==='continue')assert.equal(warn(reset+100,peer),undefined);
      assert.equal(!!resetNotice(r,owner,reset+100),mode==='ask');
      assert.equal(resetNotice(r,owner,reset+100),undefined);
    }
    const at=resets&&mode!=='continue'?reset+200:expires;
    sample(at,resets?99:64,resets?reset+week:base+week);
    for(const id of [owner,peer,idle])for(const shadow of [false,true]){
      const expected=id===owner||scope==='shared'?0:undefined;
      assert.equal(warn(at,id,shadow)?.threshold,expected,id);
      assert.equal(warn(at+1,id,shadow),undefined);
    }
  });
}

test('same-band edits preserve receipts, delayed debits never extend a floor',()=>{
  const r={accountObserved:true,bucketObserved:true};
  const sample=(n,seen,now=seen)=>{
    r.state={account:'fixture',lastSample:seen,windows:{'codex:10080':{
      remaining:n,available:true,resetsAt:(base+week)/1000,seenAt:seen}}};
    track(r,r.state,now,true,seen);
  };
  sample(80,base);sample(65,base+1000);
  assert.equal(dailyWarning(r,r.state,base+1000,owner).threshold,0);
  const until=base+20000,iso=new Date(until).toISOString().replace('.000Z','Z');
  temporaryChange(r,owner,'shared floor=65 until='+iso,base+1000,'override',true);
  assert.equal(dailyWarning(r,r.state,base+1000,owner),undefined);
  temporaryChange(r,owner,'shared floor=20 until='+iso,base+1200,'override',true);
  sample(63,until-1,until+1);
  assert.equal(r.day.low,63);
  assert.deepEqual(r.day.timed,[]);
  assert.equal(dailyWarning(r,r.state,until+1,owner).threshold,0);
});

for(const minutes of [300,10080])test('partial recovery keeps a pending crossing for '+minutes+' minutes',()=>{
  let g=new Guard(),at=base;
  for(const id of [owner,peer,idle])g.attach(id,'fixture');
  const update=n=>g.update(quota(n,base+week,minutes),at+=16000);
  const take=(id,shadow=false)=>{
    const events=g.pending(id,at,shadow);
    g.acknowledge(id,events,shadow);
    return events.map(e=>e.threshold);
  };
  update(50);update(4);
  assert.deepEqual(take(owner),[5]);
  update(9);
  assert.deepEqual(take(owner),[]);
  assert.deepEqual(take(peer),[10]);
  assert.deepEqual(take(peer),[]);
  update(4); // A single recovery reading has not rearmed 5.
  assert.deepEqual(take(owner),[]);
  assert.deepEqual(take(peer),[5]);
  update(9);update(9);
  g=new Guard(JSON.parse(JSON.stringify(g.state)));
  assert.deepEqual(take(owner),[]);
  assert.deepEqual(take(peer),[]);
  assert.deepEqual(take(idle,true),[10]);
  assert.deepEqual(take(idle),[10]);
  assert.deepEqual(take(idle),[]);
  update(4);
  assert.deepEqual(take(owner),[5]);
  assert.deepEqual(take(idle),[5]);
});

test('old single-event receipts suppress repeats but still cover a new recipient',()=>{
  const g=new Guard();
  g.update(quota(4),base);
  g.attach(owner,'fixture');
  g.acknowledge(owner,g.pending(owner,base));
  const saved=structuredClone(g.state);
  delete saved.windows['codex:10080'].crossings;
  delete saved.sessions[owner].delivered.levels;
  const upgraded=new Guard(saved);
  upgraded.attach(peer,'other');
  upgraded.update(quota(9),base+16000);
  upgraded.update(quota(9),base+32000);
  assert.deepEqual(upgraded.pending(owner,base+32000),[]);
  const pending=upgraded.pending(peer,base+32000);
  assert.deepEqual(pending.map(e=>e.threshold),[10]);
  upgraded.acknowledge(peer,pending);
  assert.deepEqual(upgraded.pending(peer,base+32000),[]);
});

test('adding a weaker level during an active crossing cannot repeat a stronger receipt',()=>{
  let g=new Guard(undefined,{thresholds:[20,5]});
  for(const id of [owner,peer])g.attach(id,'fixture');
  g.update(quota(4),base);
  g.acknowledge(owner,g.pending(owner,base));
  g=new Guard(g.state,{thresholds:[20,15,5]});
  g.update(quota(4),base+1);
  g.update(quota(13),base+2);
  assert.deepEqual(g.pending(owner,base+2),[]);
  const pending=g.pending(peer,base+2);
  assert.deepEqual(pending.map(e=>e.threshold),[15]);
  g.acknowledge(peer,pending);
  g.update(quota(4),base+3);
  assert.deepEqual(g.pending(peer,base+3).map(e=>e.threshold),[5]);
  assert.deepEqual(g.pending(owner,base+3),[]);
});

for(const edit of [false,true])test('missed quota output survives '+(edit?'threshold removal':'a rebound'),async t=>{
  const f=setup(t);
  await f.send(base,50,peer,{initialize:false});
  const settings=(at,changes)=>changeAllowance(f.dir,{issuer:owner,operation:'configure',
    date:localDay(at),changes,authorized:true},at);
  settings(base,{dailyLimit:null});
  f.messages.length=0;
  await f.send(base+16000,4);
  await assert.rejects(f.send(base+16001,4,peer,{deliver:async()=>{throw Error('lost output')}}),/lost output/);
  if(edit)settings(base+16002,{weeklyThresholds:[20,10]});
  const n=edit?4:9;
  await f.send(base+32000,n);
  await f.send(base+48000,n);
  await f.send(base+48001,n,peer);
  await f.send(base+48002,n,peer);
  assert.deepEqual(f.messages.map(([id])=>id),[owner,peer]);
  assert.match(f.messages[1][1],/Prioritize/);
});

test('dual writer contention cannot qualify a missing refresh as a perfect history',async t=>{
  const f=setup(t);
  await f.send(base,80);
  const db=f.open(),metrics=f.open('reliability.sqlite');
  const measure={};
  try{
    await assert.rejects(f.send(base+16000,65,owner,{budget:350,measure,read:async()=>{
      db.exec('BEGIN IMMEDIATE');
      metrics.exec('BEGIN IMMEDIATE');
      return quota(65);
    }}),/lock-timeout/);
    assert.equal(measure.step,'publish');
    db.exec('ROLLBACK; UPDATE refresh SET expires=0');
  }finally{db.close();metrics.close();}
  await f.send(base+17000,65);
  const report=f.report(base+17001),m=report.reliability;
  assert.equal(report.daily.used,15);
  assert.equal(m.today.attempts,2);
  assert.equal(m.today.successes,2);
  assert.equal(m.status,'incomplete');
  assert.equal(m.today.successPercent,null);
  assert.ok(m.missedRefreshWrites>0);
  const field={source:'native-workload',reviewed:true,consecutiveFailures:0,missedRefreshWrites:m.missedRefreshWrites,
    days:[{date:localDay(base-86400000),attempts:98,successes:97},m.today]};
  assert.equal(fieldReady(field),false);
  assert.equal(fieldReady({...field,missedRefreshWrites:0}),false);
  assert.equal(fieldReady({...field,missedRefreshWrites:0,days:field.days.map(({date,attempts,successes})=>({date,attempts,successes}))}),true);
});

test('publishing a missed count must survive rollback of the accounting writer',async t=>{
  const f=setup(t);
  await f.send(base,80);
  const db=f.open(),metrics=f.open('reliability.sqlite');
  try{
    db.exec("CREATE TRIGGER abort_publish BEFORE INSERT ON cache BEGIN SELECT RAISE(ABORT,'fixture rollback'); END");
    metrics.exec('BEGIN IMMEDIATE');
    await assert.rejects(f.send(base+16000,62),/fixture rollback/);
    db.exec('DROP TRIGGER abort_publish; UPDATE refresh SET expires=0');
  }finally{db.close();metrics.close();}
  const m=f.report(base+16001).reliability;
  assert.equal(m.today.attempts,1);
  assert.equal(m.missedRefreshWrites,1);
  assert.equal(m.missedByBuild[0].lowerBound,true);
  assert.equal(m.status,'incomplete');
  await f.send(base+18000,62);
  assert.equal(f.report(base+18000).reliability.today.successPercent,null);
});
