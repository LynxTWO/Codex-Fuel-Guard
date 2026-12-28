import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {project} from '../src/forecast.mjs';
import {waiverChange} from '../src/allowance.mjs';
import {freshEvidence,exportHandoff,previewHandoff,applyHandoff} from '../src/handoff.mjs';
import child from 'node:child_process';
import {observe,doctor,changeAllowance,requestPolicy} from '../src/plugin.mjs';
import {summary,shareReport} from '../src/diagnostics.mjs';

process.env.TZ='UTC';
const start=Date.parse('2026-12-10T12:00Z'),week=start/1000+86400,short=start/1000+10000;
const owner='fixture-owner',other='fixture-other';
const reading=(weekly,five=50,balance='30.00',accountId='fixture-profile',reset=week)=>({
  accountId,rateLimits:{limitId:'codex',planType:'plus',
    primary:five===null?null:{usedPercent:100-five,windowDurationMins:300,resetsAt:short},
    secondary:weekly===null?null:{usedPercent:100-weekly,windowDurationMins:10080,resetsAt:reset},
    credits:{balance,unlimited:false,hasCredits:true}}
});

function fixture(t,base=start,initialize=true){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'fg-forecast-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true,maxRetries:4}));
  const active={id:'fuel-guard-preview@fixture',version:'0.9.4',data:dir};
  let time=base,reads=0;
  const report=(id=owner,body)=>doctor(dir,time,id,body?{proposal:{active,body}}:{});
  const calls=[];
  const send=(seconds,raw,id=owner,extra={},deliver=async m=>calls.push(m.hookSpecificOutput.additionalContext))=>{
    time=base+seconds*1000;
    return observe({hook_event_name:'PostToolUse',session_id:id,...extra},{
      dir,initialize,active,now:()=>time,deliver,
      read:async()=>{reads++;if(!raw)throw Error('offline');return raw;}
    });
  };
  const config=(forecast,changes={})=>changeAllowance(dir,{operation:'configure',issuer:owner,
    date:report().daily.date,authorized:true,changes:{forecast,...changes}},time);
  const inspect=()=>{
    const db=new DatabaseSync(path.join(dir,'shadow.sqlite'),{readOnly:true});
    try{return JSON.parse(db.prepare('SELECT body FROM cache WHERE id=1').get().body);}
    finally{db.close();}
  };
  return {send,report,calls,config,inspect,dir,reads:()=>reads,now:()=>time};
}

test('forecast opt-in uses the settings preview, survives restart and leaves rollback settings readable',async t=>{
  const f=fixture(t);
  await f.send(0,reading(98));
  assert.equal(f.report().forecast,undefined);
  assert.equal(f.inspect().runway,undefined);
  for(const arg of ['yes','1','status forecast=alerts','STATUS','on','off extra=1']){
    assert.equal(f.report(owner,'forecast='+arg).preview,undefined);
  }
  const p=f.report(owner,'forecast=status').preview;
  assert.equal(p.after.forecast,'status');
  const submit={hook_event_name:'UserPromptSubmit',prompt:p.confirmation};
  await f.send(1,null,other,submit);
  assert.equal(f.report().forecast,undefined);
  await f.send(2,null,owner,submit);
  assert.equal(f.report().settings.forecast,'status');
  assert.equal(f.inspect().day.settings.forecast,undefined);
  assert.equal(f.report().forecast.binding,null);
  f.calls.length=0;
  await f.send(60,reading(97,49,'24'));
  await f.send(120,reading(96,48,'23'));
  await f.send(180,reading(95,47,'22'));
  const r=f.report();
  assert.equal(r.forecast.binding,'daily');
  assert.deepEqual(r.forecast.estimates.daily.minutes,[12,12]);
  assert.deepEqual(r.forecast.estimates.credits.minutes,[22,22]);
  assert.deepEqual(r.forecast.estimates.fiveHour.minutes,[47,47]);
  assert.deepEqual(r.forecast.estimates.weekly.minutes,[95,95]);
  assert.deepEqual(summary(r).forecast,r.forecast);
  assert.ok(!JSON.stringify(shareReport(r)).includes('forecast'));
  assert.ok(!f.calls.join().includes('estimate'));
  assert.equal(f.reads(),4);
  f.config('off');
  assert.equal(f.inspect().runway,undefined);
  assert.equal(f.report().forecast,undefined);
  assert.equal(f.report().daily.used,3);
});

test('credit-only forecasts require direct finite balances and keep percentage coverage unknown',async t=>{
  const f=fixture(t);
  await f.send(0,reading(60));
  f.config('status');
  for(const s of [60,120,180])await f.send(s,reading(null,null,String(10-s/60)));
  const r=f.report().forecast;
  assert.equal(r.binding,'credits');
  assert.deepEqual(r.unknown,['daily','weekly','fiveHour']);
  assert.deepEqual(r.estimates.credits.minutes,[7,7]);
  const noBalance=reading(null,null,null);
  await f.send(240,noBalance);
  assert.equal(f.report().forecast.binding,null);
});

async function warm(t,mode='status'){
  const f=fixture(t);
  await f.send(0,reading(80));
  f.config(mode);
  for(const i of [1,2,3])await f.send(i*60,reading(80-i,50-i,String(30-i)));
  assert.equal(f.report().forecast.binding,'daily');
  return f;
}
test('forecast continuity rejects missing identity, outages, stale, flat or tentative snapshots',async t=>{
  for(const bad of [null,reading(76,46,'26',null),reading(76,46,'26','switched'),
    reading(77,47,'27'),{...reading(76),rateLimits:{...reading(76).rateLimits,limitId:null}}]){
    const f=await warm(t);
    await f.send(240,bad);
    assert.equal(f.report().forecast.binding,null);
  }
  const f=await warm(t);
  assert.equal(doctor(f.dir,start+270001,owner).forecast.binding,null);
  await f.send(240,reading(75,46,'28','fixture-profile',week+800));
  const gap=f.report();
  assert.equal(gap.daily.status,'provisional');
  assert.deepEqual(gap.forecast.unknown,['daily','weekly','credits']);
  assert.equal(gap.forecast.binding,'fiveHour');
  await f.send(360,reading(74,45,'27'));
  assert.equal(f.report().forecast.binding,null);
});
test('forecast daily policy respects grant scope, withdrawal and waiver expiry without touching weekly',async t=>{
  const f=await warm(t);
  const display=process.env.DISPLAY;
  process.env.DISPLAY=':fixture';
  t.after(()=>{if(display===undefined)delete process.env.DISPLAY;else process.env.DISPLAY=display;});
  t.mock.method(child,'spawnSync',()=>({status:0,stdout:'Approved'}));
  const active={id:'fuel-guard-preview@fixture',version:'0.9.4',data:f.dir};
  const ask=body=>requestPolicy(active,owner,'override',body,f.now);
  await ask('thread 25');
  assert.equal(f.report().forecast.estimates.daily,undefined);
  assert.deepEqual(f.report(other).forecast.estimates.daily?.minutes,[12,12]);
  for(const i of [4,5,6])await f.send(i*60,reading(80-i));
  assert.deepEqual(f.report().forecast.estimates.daily.minutes,[19,19]);
  assert.deepEqual(f.report(other).forecast.estimates.daily?.minutes,[9,9]);
  const r=f.inspect(),when=f.now();
  const view=(id,time=when)=>project(r,r.state,time,id);
  waiverChange(r,owner,'thread 2026-12-10T12:06:30Z',when,true);
  assert.equal(view(owner).estimates.daily,undefined);
  assert.ok(view(other).estimates.daily);
  assert.ok(view(owner).estimates.weekly);
  assert.equal(view(owner,when+30000).estimates.daily,undefined);
  waiverChange(r,owner,'thread withdraw',when+1,true);
  assert.equal(view(owner,when+1).estimates.daily,undefined);
  assert.ok(view(other,when+1).estimates.daily);
  await ask('thread revoke');
  assert.equal(f.report().forecast.estimates.daily,undefined);
  assert.ok(f.report().forecast.estimates.weekly);
});
test('verified device import resets daily rate history and exposes no forecast samples in portable data',async t=>{
  const f=await warm(t),r=f.inspect(),at=f.now();
  const fresh=freshEvidence(reading(77),at);
  const active={id:'fixture',version:'0.9.4',data:f.dir};
  const code=exportHandoff(r,fresh,at);
  assert.doesNotMatch(Buffer.from(code.split('.')[1],'base64url').toString(),/runway|forecast|points/);
  const p=previewHandoff(r,active,fresh,code,at);
  applyHandoff(r,active,fresh,code,p.confirmation,at);
  const result=project(r,r.state,at,owner);
  assert.equal(result.estimates.daily,undefined);
  assert.ok(result.estimates.weekly);
});
test('scheduled reset and local midnight invalidate only their corresponding periods',async t=>{
  const f=fixture(t);
  const end=start/1000+240;
  await f.send(0,reading(90,50,'30','fixture-profile',end));
  f.config('status');
  for(const i of [1,2,3])await f.send(i*60,reading(90-i,50-i,String(30-i),'fixture-profile',end));
  assert.deepEqual(f.report().forecast.unknown,['daily','weekly']);
  await f.send(240,reading(100,46,'26'));
  assert.deepEqual(f.report().forecast.unknown,['daily','weekly']);
  assert.equal(f.inspect().runway.weekly.points.length,1);
  const g=fixture(t,start+12*3600000-240000);
  await g.send(0,reading(90));
  g.config('status');
  for(const i of [1,2,3,4])await g.send(i*60,reading(90-i));
  assert.equal(g.report().daily.used,0);
  assert.equal(g.report().settings.forecast,'status');
  assert.ok(g.report().forecast.estimates.weekly);
  assert.equal(g.report().forecast.estimates.daily,undefined);
});

test('forecast alert coalesces with an exact 5% crossing, deduplicates per recipient and never polls',async t=>{
  const f=fixture(t,start,false);
  await f.send(0,reading(30));
  f.config('alerts',{dailyLimit:null});
  await f.send(60,reading(25));
  await f.send(120,reading(21));
  f.calls.length=0;
  await f.send(180,reading(5));
  assert.equal(f.calls.length,1);
  assert.match(f.calls[0],/5% remaining.*handoff.*Shared weekly estimate/);
  assert.equal(f.calls[0].match(/\[FUEL GUARD\]/g).length,1);
  assert.equal(f.inspect().history.filter(x=>x.key==='codex:10080').at(-1).threshold,5);
  const peer='other-worker';
  await f.send(181,null);
  await f.send(182,null,owner,{agent_id:peer});
  await f.send(183,null,owner,{agent_id:peer});
  await f.send(220,reading(4));
  assert.equal(f.calls.length,2);
  assert.match(f.calls[1],/Shared weekly estimate/);
  assert.equal(f.reads(),5);
  assert.equal(f.report().daily.status,'disabled');
});
test('forecast advisory can precede static thresholds and retries only on failed output',async t=>{
  const f=fixture(t,start,false);
  await f.send(0,reading(100));
  f.config('alerts',{dailyLimit:null});
  await f.send(60,reading(95));
  await f.send(120,reading(80));
  const fail=async()=>{throw Error('lost pipe');};
  await assert.rejects(f.send(180,reading(65),owner,{},fail),/lost pipe/);
  assert.equal(f.report().forecast.binding,'weekly');
  await f.send(181,null);
  assert.match(f.calls.at(-1),/Shared weekly estimate.*min/);
  assert.equal(f.reads(),4);
  const n=f.calls.length;
  await f.send(182,null);
  await f.send(240,reading(50));
  assert.equal(f.calls.length,n);
  await f.send(300,reading(20));
  assert.match(f.calls.at(-1),/20% remaining/);
  assert.doesNotMatch(f.calls.at(-1),/estimate/);
});
test('status mode keeps a rapid burn silent and caps each local series at 64 real reads',async t=>{
  const f=fixture(t,start,false);
  await f.send(0,reading(100));
  f.config('status',{dailyLimit:null});
  f.calls.length=0;
  for(let i=1;i<=68;i++)await f.send(i*16,reading(100-i));
  assert.deepEqual(f.report().forecast.estimates.weekly.minutes,[8,9]);
  assert.equal(f.calls.length,0);
  assert.equal(f.reads(),69);
  assert.equal(f.inspect().runway.weekly.points.length,64);
});

