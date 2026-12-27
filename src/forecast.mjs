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
    if(credit){
      if(typeof row.value!=='string'||row.value.length>80||!/^\d+(?:\.\d+)?$/.test(row.value))return;
    }else if(!Number.isInteger(row.value)||row.value>100)return;
    const value=Number(row.value);
    if(!Number.isFinite(value)||value<0||value>Number.MAX_SAFE_INTEGER)return;
    if(prior){
      const gap=row.at-prior.at,fall=prior.value-value;
      if(gap<=0||gap>freshness||fall<0)return;
      if(fall>0)drops++;
      recent=fall/gap;
    }
    prior={at:row.at,value};
    first??=prior;
  }
  const span=prior.at-first.at,age=now-prior.at;
  if(age>freshness||span<120000||drops<2||!recent||!prior.value)return;
  const full=(first.value-prior.value)/span;
  const fast=prior.value/Math.max(full,recent)-age;
  const slow=prior.value/Math.min(full,recent)-age;
  if(fast<=0||!Number.isFinite(slow)||slow>Number.MAX_SAFE_INTEGER)return;
  const minutes=[Math.floor(fast/60000),Math.ceil(slow/60000)];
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
