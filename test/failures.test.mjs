import test from 'node:test';
test('Windows TAP reports only bounded launcher codes and numeric data',()=>{
  assert.deepEqual(failures("not ok 2 - x\r\n    actual: 5\r\n    error: FG_LAUNCH_1 private\r\n  ...\r\n"),
    [{locations:[],actual:5,launcher:'FG_LAUNCH_1'}]);
});
import assert from 'node:assert/strict';
import {failures,burstReport} from '../scripts/failures.mjs';
test('CI failure details preserve locations without private TAP content',()=>{
  assert.deepEqual(failures("not ok 7 - secret\n  ---\n    location: 'C:\\Users\\private\\test\\stress\\x.mjs:23:1'\n    code: 'ERR_ASSERTION'\n    actual: 42\n    expected: 'secret'\n    stack: /private/src/core.mjs:2:4\n  ...\n"),[
    {locations:['test/stress/x.mjs:23:1','src/core.mjs:2:4'],code:'ERR_ASSERTION',actual:42}]);
});

test('CI timeout categories preserve safe errors across TAP indentation without exposing paths',()=>{
  const rows=failures("not ok 1 - private\r\n  ---\r\n  duration_ms: 2203.52\r\n  error: 'budget-exhausted'\r\n  ...\r\n"+
    "not ok 2 - private\n    error: lock-timeout\n  ...\nnot ok 3 - private\n  error: 'lock-timeout personal'\n  ...\n"+
    "not ok 4 - x\n  error: 'refresh-wait'\n  ...\nnot ok 5 - x\n  error: 'output-timeout'\n  ...\n");
  assert.deepEqual(rows,[{locations:[],duration_ms:2203.52,reason:'budget-exhausted'},
    {locations:[],reason:'lock-timeout'},{locations:[]},{locations:[],reason:'refresh-wait'},
    {locations:[],reason:'output-timeout'}]);
});

test('CI burst summaries require both bounded numeric lines exactly once',()=>{
  const tap='# slow-copy-ms 101 212 278 230 0 48 121 0 0 8\r\n# slow-copy-detail 3 10 5 1 271 0 0 0 0 48\r\n';
  const report=burstReport(tap,'slow-copy');
  assert.equal(report.commitMaxMs,5);
  assert.equal(report.deliveredOnce,48);
  assert.equal(report.delayedReaders,48);
  for(const bad of [tap+tap,tap.replace('212','secret'),tap.replace('278','123456789'),tap.split('\r')[0]])
    assert.equal(burstReport(bad,'slow-copy'),null);
  assert.equal(burstReport(tap),null);
});

test('CI overload data requires a distinct deferred count with exact replay and no repeats',()=>{
  const tap='# overload-ms 2031 2300 2400 2220 20 28 1405 0 20 10\n'+
    '# overload-detail 521 1100 35 29 2200 0 0 0 0 28\n# overload-replay 20 20 0 1\n';
  assert.equal(burstReport(tap,'overload').replayed,20);
  assert.equal(burstReport(tap,'overload').lateReturns,1);
  assert.equal(burstReport(tap.replace('20 20 0 1','20 20 0 29'),'overload'),null);
  for(const bad of [tap+tap,tap.replace('20 20 0','20 20 1'),tap.replace('20 20 0','20 19 0'),
    tap.replace(' 20 28 ',' 20 27 '),tap.replace(' 0 28\n',' 0 27\n'),tap.replace('20 20 0','private')])
    assert.equal(burstReport(bad,'overload'),null);
  assert.equal(burstReport(tap),null);
});

test('CI failure samples never include raw labels, unbounded times or extra fields',()=>{
  const tap='# burst-ms 1401 2800 2801 2230 2 46 1404 0 2 8\n# burst-detail 707 1402 9 22 2212 0 0 0 0 0\n';
  const valid='# burst-failure receipt lock-timeout 707 1402 9 22 2212 0\n';
  assert.deepEqual(burstReport(tap+valid).failureSamples,[{phase:'receipt',reason:'lock-timeout',
    writerWaitMs:707,refreshWaitMs:1402,commitMs:9,busyRetries:22,hookMs:2212,remainingMs:0}]);
  assert.equal(burstReport(tap+valid.repeat(6)).failureSamples.length,3);
  for(const bad of [valid.replace('lock-timeout','private'),valid.replace('receipt','private'),
    valid.replace('707','1234567'),valid.replace('1402','1402 0')])
    assert.equal(burstReport(tap+bad).failureSamples,undefined);
});
