import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {DatabaseSync} from 'node:sqlite';
import {observe,doctor,changeAllowance} from '../src/plugin.mjs';
import {localDay} from '../src/allowance.mjs';

const base=new Date(2026,10,18,12).getTime();
const event={session_id:'audit-recipient',hook_event_name:'PostToolUse'};
const snapshot=(remaining,reset=base/1000+86400)=>({
  accountId:'fixture-account',rateLimits:{limitId:'codex',planType:'pro',
    primary:{windowDurationMins:10080,usedPercent:100-remaining,resetsAt:reset}}
});
function profile(t){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'fg-concurrency-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true,maxRetries:3}));
  return dir;
}
function withWriter(dir,fn){
  const db=new DatabaseSync(path.join(dir,'shadow.sqlite'));
  try{return fn(db);}finally{db.close();}
}
function configure(dir,changes,at){
  changeAllowance(dir,{operation:'configure',changes,authorized:true,
    issuer:event.session_id,date:localDay(at)},at);
}
// Interleave a real second SQLite connection immediately after the hook's
// observation commit. No timer races, background network activity or production seams.
function betweenPhases(t,fn){
  const exec=DatabaseSync.prototype.exec;
  const prepare=DatabaseSync.prototype.prepare;
  let writer,done=false;
  t.mock.method(DatabaseSync.prototype,'prepare',function(sql,...args){
    if(sql.startsWith('INSERT OR REPLACE INTO cache'))writer=this;
    return prepare.call(this,sql,...args);
  });
  t.mock.method(DatabaseSync.prototype,'exec',function(sql,...args){
    const result=exec.call(this,sql,...args);
    if(!done&&writer===this&&sql==='COMMIT'){
      done=true;
      fn();
    }
    return result;
  });
  t.after(()=>assert.ok(done,'expected a committed first phase'));
}

for(const boundary of ['reset','midnight','ttl']){
  test('cache age starts at observation across '+boundary+' even if bookkeeping finishes later',async t=>{
    const dir=profile(t);
    const edge=boundary==='midnight'?new Date(2026,10,19).getTime():base;
    const observed=edge-1,reset=boundary==='reset'?edge/1000:edge/1000+86400;
    let wall=observed,reads=0,sampled=false;
    const options={dir,initialize:true,now:()=>{
      const at=wall;
      if(sampled)wall=edge+2;
      return at;
    },read:async()=>{
      if(++reads===1){sampled=true;return snapshot(52,reset);}
      return snapshot(51,edge/1000+86400);
    }};
    await observe(event,options);
    sampled=false;
    if(boundary==='ttl'){
      wall=observed+14999;
      await observe(event,options);
      assert.equal(reads,1);
      wall++;
    }
    await Promise.all(Array.from({length:6},()=>observe(event,options)));
    const report=doctor(dir,wall);
    assert.equal(reads,2,'one shared refresh on the first eligible boundary');
    assert.equal(report.coverage.weekly,'fresh');
    assert.equal(report.windows[0].remaining,51);
    assert.equal(report.daily.baseline,boundary==='ttl'?52:51);
  });
}

test('failed cold read survives lost outage output and concurrent retries',async t=>{
  const dir=profile(t);
  let wall=base,reads=0;
  const messages=[];
  const opts={dir,initialize:true,now:()=>wall,read:async()=>{
    reads++;
    if(wall<base+15000)throw Error('fixture offline');
    return snapshot(60);
  },deliver:async msg=>messages.push(msg.hookSpecificOutput.additionalContext)};
  await assert.rejects(observe(event,{...opts,deliver:async()=>{throw Error('lost pipe');}}),/lost pipe/);
  wall+=1;
  await Promise.all(Array.from({length:8},()=>observe(event,opts)));
  assert.equal(reads,1);
  assert.equal(messages.length,1);
  assert.match(messages[0],/quota unavailable/);
  wall=base+15000;
  await observe(event,opts);
  assert.equal(reads,2);
  assert.match(messages[1],/Monitoring restored/);
  assert.equal(doctor(dir,wall).daily.baseline,60);
});

test('threshold change between writer phases suppresses the superseded crossing',async t=>{
  const dir=profile(t);
  let wall=base,reads=0;
  const out=[];
  const opts={dir,initialize:true,now:()=>wall,read:async()=>{reads++;return snapshot(15);},
    deliver:async msg=>out.push(msg.hookSpecificOutput.additionalContext)};
  betweenPhases(t,()=>configure(dir,{weeklyThresholds:[20,15,10,5]},++wall));
  await observe(event,opts);
  wall+=2;
  await Promise.all(Array.from({length:6},()=>observe(event,opts)));
  const report=doctor(dir,wall);
  assert.deepEqual(report.settings.weeklyThresholds,[20,15,10,5]);
  assert.equal(reads,2);
  assert.deepEqual(report.history.map(x=>x.threshold),[15]);
  assert.equal(out.length,1);
});

test('doctor reads the cache and recipient trace from one SQLite snapshot',async t=>{
  const dir=profile(t);
  await observe(event,{dir,initialize:true,now:()=>base,read:async()=>snapshot(60)});
  const prepare=DatabaseSync.prototype.prepare;
  let changed=false;
  t.mock.method(DatabaseSync.prototype,'prepare',function(sql,...args){
    if(!changed&&sql.includes("name='recipients'")){
      changed=true;
      withWriter(dir,db=>{
        db.exec('BEGIN IMMEDIATE');
        db.prepare("UPDATE cache SET body=json_set(body,'$.counts.PostToolUse',2) WHERE id=1").run();
        db.prepare("UPDATE recipients SET body=json_set(body,'$.trace.at',?) WHERE id=?").run(base+1,event.session_id);
        db.exec('COMMIT');
      });
    }
    return prepare.call(this,sql,...args);
  });
  const first=doctor(dir,base+1,event.session_id);
  assert.ok(changed);
  assert.deepEqual([first.counts.PostToolUse,first.observation.at],[1,base]);
  const next=doctor(dir,base+1,event.session_id);
  assert.deepEqual([next.counts.PostToolUse,next.observation.at],[2,base+1]);
});

test('doctor rechecks a recovery mismatch once across a concurrent policy commit',async t=>{
  const dir=profile(t);
  await observe(event,{dir,initialize:true,now:()=>base,read:async()=>snapshot(60)});
  const original=fs.readFileSync;
  let changed=false;
  t.mock.method(fs,'readFileSync',function(file,...args){
    if(!changed&&file===path.join(dir,'daily-recovery.json')){
      changed=true;
      configure(dir,{dailyLimit:12},base+1);
    }
    return original.call(this,file,...args);
  });
  const report=doctor(dir,base+1);
  assert.ok(changed);
  assert.equal(report.recovery,'backed-up');
  assert.equal(report.settings.dailyLimit,12);
});

test('same tick invalidation retries after time advances without accepting a duplicate sample',async t=>{
  const dir=profile(t);
  let wall=base,reads=0;
  const opts={dir,initialize:true,now:()=>wall,read:async()=>snapshot(++reads===1?70:64)};
  await observe(event,opts);
  configure(dir,{creditStep:5},base);
  await observe(event,opts);
  const stuck=doctor(dir,wall);
  assert.equal(stuck.sample,base);
  assert.equal(stuck.reason,'clock-regression');
  wall+=1;
  await Promise.all(Array.from({length:6},()=>observe(event,opts)));
  const current=doctor(dir,wall);
  assert.equal(current.sample,wall);
  assert.equal(current.daily.used,6);
  assert.equal(reads,3);
});

test('future quota and credit receipts are deferred if time retreats between writer phases',async t=>{
  const dir=profile(t);
  let wall=base,reads=0;
  const out=[];
  const opts={dir,initialize:true,now:()=>wall,read:async()=>{
    const first=++reads===1;
    const raw=snapshot(first?22:19);
    raw.rateLimits.credits={balance:first?'26':'24',hasCredits:true,unlimited:false};
    return raw;
  },deliver:async msg=>out.push(msg.hookSpecificOutput.additionalContext)};
  await observe(event,opts);
  wall+=16000;
  betweenPhases(t,()=>{wall-=5;});
  await observe(event,opts);
  const premature=doctor(dir,wall);
  assert.deepEqual(premature.history.map(x=>x.key),[]);
  wall+=6;
  await observe(event,opts);
  await observe(event,opts);
  assert.deepEqual(doctor(dir,wall).history.map(x=>x.key),['codex:10080','credits:codex']);
  assert.equal(out.filter(x=>x.includes('Weekly')).length,1);
  assert.equal(reads,2);
});

test('exhausted budget before reacquisition is distinguished from an actual SQLite lock',async t=>{
  const dir=profile(t);
  let exhausted=false,reads=0;
  const opts={dir,initialize:true,now:()=>base,read:async()=>{reads++;throw Error('offline');},
    deliver:async()=>assert.fail('no budget for output')};
  const clock=t.mock.method(performance,'now',()=>exhausted?3000:1);
  betweenPhases(t,()=>{exhausted=true;});
  await assert.rejects(observe(event,opts),/budget-exhausted/);
  clock.mock.restore();
  const {failures}=doctor(dir,base).reliability.today;
  assert.equal(failures['lock-timeout'],undefined);
  assert.equal(failures['budget-exhausted'],1);
  assert.equal(failures['quota-read'],1);
  const out=[];
  await observe(event,{...opts,deliver:async msg=>out.push(msg)});
  assert.equal(out.length,1);
  assert.equal(reads,1);
});

test('tentative weekly observation does not hide expiry of the accepted epoch',async t=>{
  const dir=profile(t),end=base/1000+24;
  let reads=0;
  const send=(at,n,reset)=>observe(event,{dir,initialize:true,now:()=>at,
    read:async()=>{reads++;return snapshot(n,reset);}});
  await send(base,26,end);
  await send(base+16000,9);
  assert.equal(doctor(dir,base+16000).daily.status,'provisional');
  await send(base+23999,8);
  assert.equal(reads,2);
  await Promise.all(Array.from({length:4},()=>send(base+24000,8)));
  assert.equal(reads,3);
  const report=doctor(dir,base+24000);
  assert.equal(report.daily.used,18);
  assert.equal(report.daily.status,'provisional');
  assert.equal(report.history.filter(x=>x.key==='codex:10080').length,1);
});

test('older cache with a late write marker respects the actual observation and explicit invalidation',async t=>{
  const dir=profile(t);
  let wall=base-1,reads=0;
  const opts={dir,initialize:true,now:()=>wall,read:async()=>{
    if(++reads===1)return snapshot(62,base/1000);
    return snapshot(99);
  }};
  await observe(event,opts);
  withWriter(dir,db=>db.prepare("UPDATE cache SET body=json_set(body,'$.at',?) WHERE id=1").run(base));
  wall=base;
  await observe(event,opts);
  assert.equal(reads,2);
  assert.equal(doctor(dir,wall).daily.used,1);
  configure(dir,{creditStep:5},++wall);
  await observe(event,opts);
  assert.equal(reads,3);
  await observe(event,opts);
  assert.equal(reads,3);
});

test('credit-only invalidation cannot postpone an unrelated urgent weekly advisory',async t=>{
  const dir=profile(t);
  let wall=base,reads=0;
  const out=[];
  const opts={dir,initialize:true,now:()=>wall,read:async()=>{reads++;return snapshot(4);},
    deliver:async msg=>out.push(msg.hookSpecificOutput.additionalContext)};
  betweenPhases(t,()=>configure(dir,{creditStep:5},++wall));
  await observe(event,opts);
  assert.equal(out.length,1);
  assert.match(out[0],/Weekly.*4%/);
  assert.deepEqual(doctor(dir,wall).history.map(x=>x.threshold),[5]);
  wall++;
  await observe(event,opts);
  assert.equal(out.length,1);
  assert.equal(reads,2);
});

test('doctor retries one brief SQLite lock but still reports a persistent writer',async t=>{
  const dir=profile(t);
  await observe(event,{dir,initialize:true,now:()=>base,read:async()=>snapshot(60)});
  const writer=new DatabaseSync(path.join(dir,'shadow.sqlite'));
  const file=writer.location();
  const close=DatabaseSync.prototype.close;
  let attempts=0;
  t.mock.method(DatabaseSync.prototype,'close',function(...args){
    const pin=this!==writer&&this.location()===file;
    const value=close.call(this,...args);
    if(pin&&++attempts===1)writer.exec('COMMIT');
    return value;
  });
  try{
    writer.exec('PRAGMA journal_mode=DELETE; BEGIN EXCLUSIVE');
    const fresh=doctor(dir,base);
    assert.equal(fresh.health,'healthy');
    assert.equal(fresh.daily.baseline,60);
    assert.equal(attempts,2);
    writer.exec('BEGIN EXCLUSIVE');
    const held=doctor(dir,base);
    assert.equal(held.reason,'busy');
    assert.equal(held.daily,undefined);
    assert.equal(attempts,4);
  }finally{writer.close();}
});
