import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {compareSiteRoots} from '../tools/production-site-inventory.mjs';

test('inventory reports identical, different, and missing files without modifying roots',async()=>{
 const root=await mkdtemp(path.join(os.tmpdir(),'manabi-inventory-'));
 try {
  await mkdir(path.join(root,'shared-src/site/games'),{recursive:true});
  await mkdir(path.join(root,'games'),{recursive:true});
  await writeFile(path.join(root,'shared-src/site','identical.js'),'same');
  await writeFile(path.join(root,'identical.js'),'same');
  await writeFile(path.join(root,'shared-src/site','different.js'),'new');
  await writeFile(path.join(root,'different.js'),'old');
  await writeFile(path.join(root,'shared-src/site/games','missing.html'),'<p>new</p>');
  const r=await compareSiteRoots(root);
  assert.deepEqual([r.sourceFiles,r.identical,r.different,r.missingInRoot],[3,1,1,1]);
  assert.equal(r.productionReleaseAuthorized,false);
  assert.equal(r.productionFilesModified,false);
 } finally {await rm(root,{recursive:true,force:true});}
});
