#!/usr/bin/env node
// Read-only inventory of source-backed pages and the currently committed Pages root.
// A mismatch is informational only: legacy root output may be intentionally different.
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';

export async function listRelativeFiles(dir) {
  const files = [];
  async function visit(current, rel='') {
    let entries;
    try { entries = await fs.readdir(current, {withFileTypes:true}); }
    catch (e) { if (e.code === 'ENOENT') return; throw e; }
    for (const entry of entries) {
      const next = path.posix.join(rel,entry.name);
      if (entry.isDirectory()) await visit(path.join(current,entry.name),next);
      else if (entry.isFile()) files.push(next);
    }
  }
  await visit(dir);
  return files.sort();
}
const digest = bytes=>crypto.createHash('sha256').update(bytes).digest('hex');

export async function compareSiteRoots(repoRoot) {
  const sourceRoot = path.join(repoRoot,'shared-src','site');
  const source = await listRelativeFiles(sourceRoot);
  const sourceRootStats = {sourceFiles:source.length,rootFilesPresent:0,identical:0,different:0,missingInRoot:0};
  const samples = {missingInRoot:[],different:[]};
  for (const relative of source) {
    const left = await fs.readFile(path.join(sourceRoot,relative));
    let right;
    try { right=await fs.readFile(path.join(repoRoot,relative)); }
    catch(e) {
      if (e.code !== 'ENOENT') throw e;
      sourceRootStats.missingInRoot++;
      if(samples.missingInRoot.length<15)samples.missingInRoot.push(relative);
      continue;
    }
    sourceRootStats.rootFilesPresent++;
    if (digest(left)===digest(right)) sourceRootStats.identical++;
    else {
      sourceRootStats.different++;
      if(samples.different.length<15)samples.different.push(relative);
    }
  }
  return {kind:'informational-static-site-inventory',...sourceRootStats,samples,
    productionReleaseAuthorized:false,productionFilesModified:false,
    warning:'The live root may include legacy files and generated transforms. This is NOT a deploy approval, and hashes are not expected to match until a separate migration is reviewed.'};
}
if (process.argv[1] && import.meta.url === new URL('file://'+process.argv[1]).href) {
  const report=await compareSiteRoots(process.cwd());
  console.log(JSON.stringify(report,null,2));
  if(process.env.GITHUB_STEP_SUMMARY) {
    await fs.appendFile(process.env.GITHUB_STEP_SUMMARY,
      '## Production Pages root/source inventory (read-only)\n\n'+
      '| Item | Count |\n|---|---:|\n'+
      [['Source-backed files',report.sourceFiles],['Present in root',report.rootFilesPresent],
       ['Byte-identical',report.identical],['Different',report.different],
       ['Missing from root',report.missingInRoot]]
      .map(([k,v])=>`| ${k} | ${v} |`).join('\n')+
      '\n\nNo deployment, runtime change, Rules change, or data change was performed.\n');
  }
}
