import test from 'node:test';
import assert from 'node:assert/strict';
import {daily,track,temporaryChange,resetNotice,localDay} from '../src/allowance.mjs';
import {preview,commitDecision} from '../src/confirmation.mjs';
import {approvalText} from '../src/approval.mjs';

process.env.TZ='America/New_York';
const owner='owner-fixture',peer='second-fixture';
const source={id:'fixture',version:'0.9.8',data:'isolated'};
const base=Date.parse('2026-12-29T14:00Z'),expiry='2026-12-29T23:00:00Z';
const until=Date.parse(expiry),reset=base/1000+604800;
function sample(r,t,n,end=reset){
  const w={remaining:n,available:true,resetsAt:end,seenAt:t};
  r.state={account:'A',lastSample:t,windows:{'codex:10080':w}};
  track(r,r.state,t,true);
  return daily(r,r.state,t,owner);
}
function fixture(t=base,end=reset){
  const r={accountObserved:true,bucketObserved:true};
  sample(r,t,87,end);
  sample(r,t+1,51,end);
  return r;
}
const set=(r,body,now=base+2,kind='override')=>temporaryChange(r,owner,body,now,kind,true);
const status=(r,t=base+2,id=owner)=>daily(r,r.state,t,id);

test('timed legacy overlap retirement is atomic and carries no prior deadline',()=>{
  const r=fixture(),d=r.day;
  d.overrides.push({date:d.date,scope:'shared',issuer:peer,at:base,revision:1,limit:84,floor:3});
  d.waivers=[{at:base,until,scope:'shared',issuer:peer}];
  const body='shared floor=3',now=base+2;
  const p=preview(r,source,owner,body,now,now,'override');
  assert.equal(p.replaced.length,2);
  assert.equal(p.until,'2026-12-30T05:00:00.000Z');
  assert.equal(p.resetPolicy,'stop');
  assert.match(approvalText(source,owner,p),/Replaces 84 points.*waiver/);
  assert.equal(status(r).status,'waived');
  commitDecision(r,source,owner,'override',body,now,now,p);
  assert.equal(status(r).status,'active');
  assert.equal(status(r).floor,3);
  assert.equal(status(r).left,48);
  assert.equal(status(r).used,36);
  assert.equal(status(r,now,peer).floor,3);
  assert.throws(()=>commitDecision(r,source,owner,'override',body,now,now,p));
  set(r,'shared revoke');
  assert.equal(status(r).status,'limit-reached');
  assert.equal(status(r).floor,72);
  assert.equal(r.day.waivers.length,0);
  assert.equal(r.day.overrides.at(-1).limit,null);
});

test('timed DST midnight means next calendar boundary for floors and waivers',()=>{
  for(const [start,hours] of [['2027-03-14T05:00Z',23],['2027-11-07T04:00Z',25]]){
    const at=Date.parse(start),end=at/1000+604800;
    for(const [kind,body] of [['override','shared floor=3'],['waiver','thread midnight']]){
      const r=fixture(at,end);
      const p=set(r,body,at+2,kind);
      const boundary=at+hours*3600000;
      assert.equal(Date.parse(p.until),boundary);
      assert.equal(sample(r,boundary-1,50,end).policies.length,1);
      const d=sample(r,boundary,49,end);
      assert.equal(d.policies,undefined);
      assert.equal(d.date,localDay(boundary));
    }
  }
});

test('timed floor continues across days and multiple resets only by explicit selection',()=>{
  const t=Date.parse('2026-12-30T05:00Z');
  const r=fixture(base,t/1000+60);
  set(r,'shared floor=3 until=2027-01-16T18:00:00Z reset=continue');
  assert.equal(sample(r,t,46,t/1000+60).left,43);
  const next=t/1000+60+604800;
  const fresh=sample(r,t+60000,99,next);
  assert.equal(fresh.left,96);
  assert.equal(fresh.used,1);
  assert.equal(sample(r,next*1000,94,next+604800).floor,3);
  assert.equal(sample(r,Date.parse('2027-01-16T18:00Z'),86,next+1209600).policies,undefined);
});

test('timed reset coinciding with expiry never queues a renewal',()=>{
  const r=fixture(base,until/1000);
  set(r,'shared floor=3 until='+expiry+' reset=ask');
  const d=sample(r,until,96,reset);
  assert.equal(d.used,40);
  assert.equal(d.status,'limit-reached');
  assert.equal(resetNotice(r,owner,until),undefined);
});

test('timed explicit expiry is not inherited by a replacement and old reviews become stale',()=>{
  const r=fixture(),now=base+2;
  set(r,'shared floor=3 until='+expiry+' reset=continue');
  const pending=preview(r,source,owner,'shared floor=5',now,now,'override');
  const p=set(r,'shared floor=3');
  assert.equal(p.replaced[0].until,until);
  assert.equal(p.resetPolicy,'stop');
  assert.throws(()=>commitDecision(r,source,owner,'override','shared floor=5',now,now,pending));
  assert.equal(sample(r,until,50).floor,3);
  assert.equal(status(r,until).used,37);
});

test('timed reset uncertainty suspends temporary authority without inventing a grant',()=>{
  const r=fixture();
  set(r,'shared floor=3 reset=continue');
  const w=r.state.windows['codex:10080'];
  w.observation={...w,resetsAt:reset+3600,seenAt:base+5000};
  r.state.lastSample=base+5000;
  track(r,r.state,base+5000,true);
  const d=status(r,base+5000);
  assert.equal(d.status,'provisional');
  assert.equal(d.temporarySuspended,true);
  assert.equal(d.policies,undefined);
  assert.equal(d.left,null);
  assert.equal(d.used,36);
  assert.throws(()=>set(r,'shared floor=2',base+5000));
});
