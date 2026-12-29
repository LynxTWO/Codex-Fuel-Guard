// Preloaded in disposable Windows hook children only. Keep real stdin,
// startup, hook deadlines and SQLite. No CLI, account or network is used.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {setTimeout as delay} from 'node:timers/promises';
import {AppServer} from '../../src/protocol.mjs';

const dir=process.env.PLUGIN_DATA;
assert.equal(dir,process.env.CODEX_HOME);
assert.ok(path.basename(dir).startsWith('fg-stress-'));
assert.equal(process.env.PATH,path.join(dir,'bin'));
AppServer.prototype.connect=async function(){};
AppServer.prototype.close=function(){};
AppServer.prototype.rpc=async function(method){
  assert.equal(method,'account/rateLimits/read');
  fs.appendFileSync(path.join(dir,'reads'),'x');
  await delay(1400);
  return {rateLimits:{limitId:'codex',planType:'prolite',
    primary:{usedPercent:46,windowDurationMins:10080,resetsAt:Number(process.env.FIXTURE_RESET)}}};
};
