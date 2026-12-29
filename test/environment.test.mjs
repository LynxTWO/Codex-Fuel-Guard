import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {discoverCodex} from '../src/discovery.mjs';
test('discovery survives removed pinned App version without PATH or config mutation',{skip:process.platform!=='win32'},t=>{
  const root=fs.mkdtempSync(path.join(os.tmpdir(),'fg-discovery-'));
  t.after(()=>fs.rmSync(root,{recursive:true,force:true,maxRetries:3}));
  // Keep the simulated project separate from installed tools even when
  // the test runner's TEMP directory lives inside this repository.
  const cwd=path.join(root,'project');
  const installed=path.join(root,'AppData');
  const file=path.join(installed,'OpenAI','Codex','bin','new-build','codex.exe');
  fs.mkdirSync(cwd);
  fs.mkdirSync(path.dirname(file),{recursive:true});
  fs.writeFileSync(file,'test-only');
  const env={LOCALAPPDATA:installed,PATH:''};
  assert.equal(discoverCodex({cwd,configured:path.join(installed,'old','codex.exe'),env}),file);
  assert.equal(env.PATH,'');
  assert.throws(()=>discoverCodex({cwd,env:{LOCALAPPDATA:path.join(root,'missing'),PATH:''}}),{code:'CODEX_NOT_FOUND'});
  assert.throws(()=>discoverCodex({cwd:root,env}),{code:'CODEX_NOT_FOUND'});
});
