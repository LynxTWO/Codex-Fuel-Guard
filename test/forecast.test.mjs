import test from 'node:test';
import assert from 'node:assert/strict';
import {forecast,forecastNotice} from '../src/forecast.mjs';

const now=1800000;
const series=(values,until=now+3600000)=>values.map((value,i)=>({
  at:now-(values.length-1-i)*60000,value,until,period:'account-A:epoch-1'
}));
const check=(streams,at=now)=>forecast(streams,at,true);
test('shared forecasts are opt-in, bounded by freshness and require two observed drops',()=>{
  const weekly=series([30,29,27]);
  assert.equal(forecast({weekly},now),null);
  const r=check({weekly});
  assert.equal(r.shared,true);
  assert.equal(r.binding,'weekly');
  assert.deepEqual(r.estimates.weekly,{minutes:[13,18],ageSeconds:0,unit:'points'});
  for(const values of [[30],[30,29],[30,30,29],[31,30,30],[30,32,29],[30,null,29]]){
    assert.equal(check({weekly:series(values)}).binding,null);
  }
  assert.equal(check({weekly},now+90001).binding,null);
  assert.equal(check({weekly},now-1).binding,null);
  weekly[0].at++;
  assert.equal(check({weekly}).binding,null);
});
test('earliest plausible shared constraint wins without combining units',()=>{
  const result=check({daily:series([5,4,3]),weekly:series([21,20,19]),
    fiveHour:series([8,6,4]),credits:series(['11.5','11','10.5'],null)});
  assert.equal(result.binding,'fiveHour');
  assert.deepEqual(result.estimates.daily.minutes,[3,3]);
  assert.deepEqual(result.estimates.credits.minutes,[21,21]);
  assert.equal(result.estimates.credits.unit,'credits');
});
test('direct credit balances can stand alone and missing windows stay unknown',()=>{
  const r=check({credits:series(['2','1.5','1'],null)});
  assert.equal(r.binding,'credits');
  assert.deepEqual(r.unknown,['daily','weekly','fiveHour']);
  for(const value of [true,1,'','-1','1e-1',null])
    assert.equal(check({credits:series(['3','2',value],null)}).binding,null);
});
test('reset horizon, discontinuities and duplicate timestamps prevent extrapolation',()=>{
  for(const until of [now,now+599999,null]){
    assert.equal(check({weekly:series([12,11,10],until)}).binding,null);
  }
  for(const edit of [{at:now},{period:'different'},{until:now+8000000},{value:101}]){
    const weekly=series([12,11,10]);
    Object.assign(weekly[1],edit);
    assert.equal(check({weekly}).binding,null);
  }
});

test('an interrupted series is unknown even with recent positive consumption',()=>{
  const weekly=series([15,14,13,12]);
  weekly[0].at-=30001;
  assert.equal(check({weekly}).binding,null);
  const flat=series([15,14,13,13]);
  assert.equal(check({weekly:flat}).binding,null);
  assert.equal(check({weekly:series([15,14,13]),credits:series(['2','3','1'],null)}).binding,'weekly');
});
test('age reduces the range and an elapsed estimate cannot become a false deadline',()=>{
  const daily=series([5,4,3]);
  assert.deepEqual(check({daily},now+30000).estimates.daily,
    {unit:'points',minutes:[2,3],ageSeconds:30});
  assert.equal(check({daily:series([5,3,1])},now+30001).binding,null);
  assert.equal(check({daily:series([5,3,1])}).estimates.daily.minutes[0],0);
});

test('forecast latch requires two distinct healthy observations and survives reload and noisy estimates',()=>{
  const cache={account:'A',weekly:{period:'first'}};
  let receipt={};
  const notify=(seconds,low,high=low)=>{
    const estimates=low==null?{}:{weekly:{minutes:[low,high],ageSeconds:0,unit:'points'}};
    return forecastNotice({binding:low==null?null:'weekly',estimates},receipt,cache,seconds*1000);
  };
  assert.equal(notify(1,3,11),undefined);
  assert.ok(notify(20,4,10));
  receipt=JSON.parse(JSON.stringify(receipt));
  for(const pair of [[40,16],[40,16],[60,8],[80,15],[100,null],[120,20],[140,8],[160,15],[260,20],[280,9],[300,15],[320,16]]){
    assert.equal(notify(...pair),undefined);
  }
  assert.ok(notify(340,10));
  assert.equal(notify(360,6),undefined);
  cache.weekly.period='second';
  assert.ok(notify(380,6));
  cache.account='B';
  assert.ok(notify(400,6));
});

test('credit decimals at the ten-minute cutoff do not round a timely alert away',()=>{
  const c=values=>check({credits:series(values,null)}).estimates.credits.minutes;
  assert.deepEqual(c(['1.2','1.10','1.0000000000']),[10,10]);
  assert.deepEqual(c(['1.200000000000000001','1.100000000000000001','1.000000000000000001']),[10,11]);
  assert.deepEqual(c(['1.199999999999999999','1.099999999999999999','0.999999999999999999']),[9,10]);
});
