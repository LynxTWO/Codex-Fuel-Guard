import {daily,localZone} from './allowance.mjs';
import {decimal} from './credits.mjs';

// The parser caps balances at 80 characters. A common scale keeps decimal
// drops and the exact ten-minute alert boundary free of binary rounding.
const scale=10n**80n;
function units(value){
  const d=decimal(value);
  return d?d.units*(scale/d.scale):null;
}

// Pure estimate over compatible observations. The caller owns sampling
// and supplies a stable account/window/policy key and millisecond times.
const constraints=['daily','weekly','fiveHour','credits'];
const freshness=90000;

function estimate(name,rows,now){
  if(!Array.isArray(rows)||rows.length<3||rows.length>64)return;
  const last=rows.at(-1),credit=name==='credits';
  if(typeof last?.period!=='string'||!last.period.trim())return;
  const horizon=last.until;
  if(!(credit&&horizon===null)&&(!Number.isSafeInteger(horizon)||horizon<=now))return;
  let first,prior,drops=0,recent;
  for(const row of rows){
    if(row?.period!==last.period||row.until!==horizon||
       !Number.isSafeInteger(row.at)||row.at<0||row.at>now)return;
    if(!credit&&(!Number.isInteger(row.value)||row.value<0||row.value>100))return;
    const value=credit?units(row.value):BigInt(row.value);
    if(value===null||credit&&value>BigInt(Number.MAX_SAFE_INTEGER)*scale)return;
    if(prior){
      const gap=row.at-prior.at,fall=prior.value-value;
      if(gap<=0||gap>freshness||fall<0)return;
      if(fall>0)drops++;
      recent=fall?{drop:fall,interval:gap}:null;
    }
    prior={at:row.at,value};
    first??=prior;
  }
  const span=prior.at-first.at,age=now-prior.at;
  if(age>freshness||span<120000||drops<2||!recent||!prior.value)return;
  const ranges=[];
  for(const {drop,interval} of [recent,{drop:first.value-prior.value,interval:span}]){
    const left=prior.value*BigInt(interval)-BigInt(age)*drop;
    if(left<=0n||left>BigInt(Number.MAX_SAFE_INTEGER)*drop)return;
    const minute=60000n*drop;
    ranges.push([Number(left/minute),Number((left+minute-1n)/minute)]);
  }
  const minutes=[Math.min(ranges[0][0],ranges[1][0]),Math.max(ranges[0][1],ranges[1][1])];
  if(horizon!==null&&now+minutes[1]*60000>horizon)return;
  return {minutes,ageSeconds:Math.ceil(age/1000),unit:credit?'credits':'points'};
}

export function forecast(streams,now,enabled=false){
  if(enabled!==true)return null;
  const estimates={},unknown=[];
  let binding=null;
  for(const name of constraints){
    const value=Number.isSafeInteger(now)&&estimate(name,streams?.[name],now);
    if(!value){unknown.push(name);continue;}
    estimates[name]=value;
    if(!binding||value.minutes[0]<estimates[binding].minutes[0])binding=name;
  }
  return {shared:true,binding,estimates,unknown};
}

// Store one compact series per constraint in the existing SQLite row.
// Daily samples are usage, never a grant belonging to the observing chat.
function add(cache,name,at,value,until,period){
  let series=cache[name];
  const prior=Array.isArray(series?.points)?series.points.at(-1):null;
  if(!Array.isArray(series?.points)||!Array.isArray(prior)||series.period!==period||
     series.until!==until||at<=prior[0]||at-prior[0]>freshness||
     (name==='daily'?value<prior[1]:name==='credits'?units(value)>units(prior[1]):value>prior[1])){
    series=cache[name]={until,period,points:[]};
  }
  series.points.push([at,value]);
  if(series.points.length>64)series.points=series.points.slice(-64);
}

function identified(record,state){
  return !record.failed&&state.account&&record.accountObserved&&record.bucketObserved;
}

// Called exactly once per successful uncached refresh, before output.
export function recordReading(record,state){
  if(!['alerts','status'].includes(record.day?.forecastMode)||!identified(record,state)){
    delete record.runway;
    return;
  }
  const at=state.lastSample;
  if(record.runway?.account!==state.account||record.runway.plan!==record.plan?.type)
    record.runway={account:state.account,plan:record.plan?.type};
  const cache=record.runway;
  const current=w=>w?.available&&w.seenAt===at;
  for(const [name,key] of [['weekly','codex:10080'],['fiveHour','codex:300']]){
    const w=state.windows[key];
    if(current(w)&&!w.observation&&w.resetsAt*1000>at)
      add(cache,name,at,w.remaining,w.resetsAt*1000,String(w.resetsAt));
    else delete cache[name];
  }
  const c=state.credits.codex;
  if(current(c)&&c.unlimited===false&&c.hasCredits===true&&typeof c.balance==='string')
    add(cache,'credits',at,c.balance,null,'credits');
  else delete cache.credits;

  const d=daily(record,state,at);
  if(cache.weekly&&d.timeZone===localZone()&&d.left!==null&&!d.waivers){
    const midnight=new Date(at).setHours(24,0,0,0);
    const until=Math.min(midnight,cache.weekly.until);
    add(cache,'daily',at,d.used,until,d.date+'/'+d.timeZone+'/'+d.reset);
  }else delete cache.daily;
}

// Recompute daily headroom for the requesting recipient. No interpolation
// across a change to the applicable ledger, permission or accounting period.
export function project(record,state,now,id,d=daily(record,state,now,id)){
  const cache=record.runway,streams={};
  if(!identified(record,state)||cache?.account!==state.account||cache.plan!==record.plan?.type)
    return forecast({},now,true);
  for(const name of constraints){
    const s=cache[name];
    if(!Array.isArray(s?.points)||s.points.length>64||s.points.at(-1)?.[0]!==state.lastSample)continue;
    let since=-1;
    if(name==='daily'){
      if(d.status!=='active'||d.timeZone!==localZone()||d.left===null)continue;
      since=Math.max(record.day.handoff?.appliedAt??0,d.reconciled?.at??0);
      if(Array.isArray(s.cuts))for(const cut of s.cuts)if(cut?.issuer===id)since=Math.max(since,cut.at);
      const applies=o=>o.scope==='shared'||o.issuer===id;
      for(const o of d.overrides)if(applies(o))since=Math.max(since,o.at);
      for(const o of record.day.timed??[])if(applies(o))
        since=Math.max(since,o.until<=now?o.until:o.at);
      for(const w of record.day.waivers??[])if(applies(w))since=Math.max(since,w.until);
    }
    if(!s.points.every(p=>Array.isArray(p)&&p.length===2&&Number.isSafeInteger(p[0])&&
      (name!=='daily'||Number.isSafeInteger(p[1]))))continue;
    streams[name]=s.points.filter(([at])=>at>since).map(([at,value])=>({
      at,value:name==='daily'?d.limit-value:value,until:s.until,period:s.period
    }));
  }
  return forecast(streams,now,true);
}

// These thresholds are intentionally separate from account warning levels.
// Persist the latch with the recipient under the existing delivery transaction.
const labels={daily:'daily allowance',weekly:'weekly',fiveHour:'5-hour',credits:'credit balance'};
export function forecastNotice(result,receipt,cache,at){
  for(const name of constraints){
    const latch=receipt[name];
    if(!latch)continue;
    const series=cache[name];
    if(latch.account!==cache.account||series&&latch.period!==series.period){
      delete receipt[name];
      continue;
    }
    if(latch.at===at)continue; // A cache hit cannot corroborate recovery.
    const left=result.estimates[name]?.minutes[0];
    if(left>=15&&latch.recovering&&at>latch.at&&at-latch.at<=freshness){
      delete receipt[name];
    }else{
      latch.recovering=left>=15;
      latch.at=at;
    }
  }
  const name=result.binding;
  if(!name||receipt[name])return;
  const {minutes:[low,high],ageSeconds}=result.estimates[name];
  if(high>10)return;
  receipt[name]={account:cache.account,period:cache[name].period,at,recovering:false};
  const range=low===high?String(high):low+'–'+high;
  return {key:'forecast-'+name,threshold:10,
    text:'Shared '+labels[name]+' estimate '+range+' min at recent pace (sample '+ageSeconds+'s old).'};
}
