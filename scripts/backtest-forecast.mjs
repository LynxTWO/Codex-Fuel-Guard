// Frozen synthetic holdout. The estimator only receives the observed prefix.
// The scorer alone sees the future. No Codex, SQLite, profiles or timers.
import assert from 'node:assert/strict';
import {forecast,forecastNotice} from '../src/forecast.mjs';

const minutes=60000,at0=1800000000000;
const profiles={
  steady:(_,rate)=>rate,
  lumpy:(i,rate,random)=>Math.floor(random()*rate*2.2),
  pause:(i,rate)=>i<=9?rate*2:0,
  accelerate:(i,rate)=>i<8?1:rate*2,
  slow:(i,rate)=>i<=8?rate*2:1,
  lateBurst:(i,rate)=>i<11?0:rate*6,
  credits:(_,rate)=>rate/4
};
let seed=0x9374af19;
const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/2**32);
const results=[];
for(const [profile,burn] of Object.entries(profiles)){
  const name=profile==='credits'?'credits':'weekly',period='holdout';
  const until=name==='credits'?null:at0+180*minutes;
  const cache={account:'synthetic',[name]:{period}};
  const errors=[],leads=[];
  let depleted=0,misses=0,alerts=0,falseAlerts=0,inside=0;
  for(let run=0;run<24;run++){
    const rate=2+run%4;
    let value=65+Math.floor(random()*31);
    if(name==='credits')value/=4;
    const history=[value];
    for(let i=1;i<=120;i++)history.push(Math.max(0,history.at(-1)-burn(i,rate,random)));
    const end=history.indexOf(0);
    if(end!==-1)depleted++;
    const rows=[],receipt={};
    let warned=false;
    for(let i=0;i<=110&&history[i]>0;i++){
      const at=at0+i*minutes;
      const observed=name==='credits'?String(history[i]):history[i];
      rows.push({at,value:observed,period,until});
      if(rows.length>64)rows.shift();
      const r=forecast({[name]:rows},at,true);
      if(r.binding&&end!==-1){
        const [low,high]=r.estimates[name].minutes;
        errors.push(Math.abs((low+high)/2-(end-i)));
        if(low<=end-i&&end-i<=high)inside++;
      }
      if(forecastNotice(r,receipt,cache,at)){
        alerts++;
        if(end===-1||end-i>10)falseAlerts++;
        else if(!warned){warned=true;leads.push(end-i);}
      }
    }
    if(end!==-1&&!warned)misses++;
  }
  const mean=xs=>xs.length?Number((xs.reduce((a,b)=>a+b,0)/xs.length).toFixed(2)):null;
  results.push({profile,depleted,estimates:errors.length,inside,midpointMAE:mean(errors),
    alerts,falseAlerts,misses,meanLead:mean(leads)});
}
console.table(results);
for(const row of results.filter(r=>['steady','credits'].includes(r.profile))){
  assert.equal(row.alerts,24);
  assert.equal(row.falseAlerts+row.misses,0);
  assert.ok(row.midpointMAE<=1&&row.meanLead>=9);
}
assert.ok(results.find(r=>r.profile==='pause').falseAlerts>0);
console.log('PASS 168 synthetic histories');
