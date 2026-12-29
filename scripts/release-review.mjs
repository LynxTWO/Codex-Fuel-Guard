// Local release review only. No publication, signing, profile access or network.
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {pickerName} from './beta-kit.mjs';
import {targets} from './targets.mjs';

const validVersion=x=>typeof x==='string'&&/^(0|[1-9]\d{0,5})(\.(0|[1-9]\d{0,5})){2}$/.test(x);
const digest=x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x);
const names=Object.keys(targets);
const labels={'windows-x64':'Windows x64','macos-arm64':'macOS Apple Silicon',
  'linux-x64':'Linux x64','linux-arm64':'Linux ARM64'};
const manual={
  'windows-x64':'Check PowerShell and standard Node in a normal GUI session. Record prompts and verify concurrent hook receipts.',
  'macos-arm64':'Check native arm64 Node, bundled CLI discovery, executable permissions, quarantine and GUI launch. Do not bypass OS protections.',
  'linux-x64':'Check a native x64 GUI session, Node, shell substitution and mount permissions.',
  'linux-arm64':'Check on native ARM64 hardware with a GUI, Node and launcher permissions. x64 results do not count.'
};

export function artifact(dir,version,target,variant,sha256){
  if(!names.includes(target)||!validVersion(version)||!digest(sha256)||
    !(['picker','universal'].includes(variant)||variant==='catalog'&&target==='windows-x64'))return null;
  const file=variant==='catalog'?'fuel-guard-'+version+'-windows.zip':
    pickerName(version,variant==='universal'?'universal':target);
  const archive=path.join(dir,file),sidecar=archive+'.sha256';
  try{
    if(!fs.lstatSync(dir).isDirectory()||!fs.lstatSync(archive).isFile()||!fs.lstatSync(sidecar).isFile()||
       fs.readFileSync(sidecar,'utf8')!==sha256+'  '+file+'\n')return null;
    if(createHash('sha256').update(fs.readFileSync(archive)).digest('hex')!==sha256)return null;
    return {file,sha256};
  }catch{return null;}
}
function previous(dir,version,target,row){
  if(row?.verified!==true||row.target!==target||!validVersion(version)||!validVersion(row.version))return null;
  const old=row.version.split('.').map(Number),next=version.split('.').map(Number);
  const i=next.findIndex((n,i)=>n!==old[i]);
  if(i<0||old[i]>=next[i])return null;
  return artifact(dir,row.version,target,row.variant,row.sha256);
}
export const reviewFallback=(...args)=>!!previous(...args);

// Called from the qualifier with its freshly computed matrix. Never infer
// promotion from an adjacent checksum or an uploaded tester form.
export function releaseDraft(report,review,dir){
  const {version,variant,commit}=report;
  if(!validVersion(version)||!['picker','catalog','universal'].includes(variant))
    throw Error('Invalid release snapshot');
  const reviewable=report.clean===true&&report.status==='passed'&&typeof commit==='string'&&
    /^[a-f0-9]{40}$/.test(commit)&&commit===review?.commit&&review.version===version&&
    !version.startsWith('0.')&&report.gates.alpha===true;
  const matrix={},files=new Map();
  for(const target of names){
    const source=report.gates.matrix[target],hash=report.hashes[target];
    const candidate=artifact(dir,version,target,variant,hash);
    const approval=review?.targets?.[target];
    const bound=!!candidate&&review?.commit===commit&&review?.version===version&&
      approval?.target===target&&approval.variant===variant&&approval.sha256===hash;
    const fallback=bound?previous(dir,version,target,approval?.fallback):null;
    const blockers=[...source.blockers];
    if(!candidate&&!blockers.includes('missing-artifact'))blockers.push('artifact-mismatch');
    const allowed=reviewable&&candidate&&fallback&&source.stable===true&&source.level==='stable'&&
      source.target===target&&source.version===version&&source.variant===variant&&source.sha256===hash&&
      (!report.selected||report.selected===target)&&blockers.length===0;
    if(!allowed&&source.stable)blockers.push('withheld');
    matrix[target]={level:!candidate?'unavailable':!allowed&&source.stable?'withheld':source.level,
      candidate,fallback,blockers};
    if(!allowed)continue;
    // The universal file may carry several separately qualified targets.
    const row=files.get(candidate.file)??{...candidate,targets:[]};
    row.targets.push(target);
    files.set(candidate.file,row);
  }
  return {version,variant,matrix,assets:[...files.values()]};
}

export function renderNotes(draft){
  const lines=['# Fuel Guard '+draft.version+' support review','',
    'Local draft for the '+draft.variant+' package. No publishing action has been taken.','',
    '| Target | Highest level | Blockers |','|---|---|---|'];
  for(const [name,row] of Object.entries(draft.matrix))
    lines.push('| '+labels[name]+' | '+row.level+' | '+(row.blockers.join(', ')||'None')+' |');
  lines.push('','## Stable asset candidates','');
  if(!draft.assets.length)lines.push('No stable assets. Withhold release.');
  for(const asset of draft.assets)lines.push('- '+asset.file+' for '+asset.targets.map(t=>labels[t]).join(', ')+
    ' only. SHA-256 `'+asset.sha256+'`.');
  lines.push('','## Rollback','');
  for(const [name,row] of Object.entries(draft.matrix)){
    if(!row.candidate)continue;
    const f=row.fallback;
    lines.push('- '+labels[name]+' — '+(f?f.file+' with SHA-256 `'+f.sha256+'`':'no independently verified fallback supplied'));
  }
  lines.push('','## Known limits','',
    'Requires local Node 24 with SQLite. Warnings are advisory and can be delayed between hooks. Forecasts are optional. Worker reports require a cooperating supervisor. Use matching backups for rollback and recheck usage since the backup before resuming.','');
  return lines.join('\n');
}

export function reviewKit(draft,target){
  const row=draft.matrix[target];
  if(!names.includes(target)||!row?.candidate)throw Error('No candidate for this target');
  const {file,sha256}=row.candidate;
  const source=draft.variant==='catalog'?'Use the local catalog instructions. Picker approval does not cover this archive.':
    'Use the matching picker in the private kit. Import and installation are separate actions. Verify the digest against a trusted source.';
  return ['# Private review for '+labels[target]+' · '+draft.version+' '+draft.variant,'',
    file,'','SHA-256 `'+sha256+'`','',source,'',manual[target],'',
    '## Independent Desktop review','',
    'Use the paired checklist and evidence form on this target. Review three hooks and four skills, permissions, configuration, quota comparison, second project, restart, warning receipt in both ordinary and persistent modes, upgrade, rollback and uninstall. Record mode, receipt and user decision separately.',
    'Count only ordinary refreshes on the isolated candidate. Require 100 attempts over at least two active local days, at least 99% success, no current outage and no missed writes. Preserve failed attempts. Never generate traffic for this test.','',
    '## Privacy and rollback','',
    'Use the private EVIDENCE.md form for a picker or docs/beta-evidence.md from the matching source for a catalog. Keep prompts, identifiers, paths, usage values and raw logs private. Retain the previous archive and a matched backup. Reconcile intervening usage before restoring a prior pair. Stop if the old version, snapshot or user approval is uncertain.',
    row.fallback?'Reviewed fallback '+row.fallback.file+' with SHA-256 `'+row.fallback.sha256+'`.':
      'No reviewed fallback is attached. Limit testing to an isolated profile.',''].join('\n');
}
