import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import * as F from 'firebase/firestore';

const targets = [
  { name: 'preview', base: 'previewSpark/v1', file: 'preview-current.rules' },
  { name: 'production', base: 'productionAdmin/v1', file: 'production-fraction-calculation-release-candidate.rules' },
];
for (const { name, base, file } of targets) test(name + ': only signed-in players may record one graded response while published, and only admins can read the aggregate', async () => {
  const rules = readFileSync(new URL('../../firebase/' + file, import.meta.url), 'utf8');
  const env = await initializeTestEnvironment({ projectId: 'demo-fraction-calculation-' + name, firestore: { rules } });
  const anon = id => env.authenticatedContext(id, {firebase:{sign_in_provider:'anonymous'},auth_time:100}).firestore();
  const player = anon('tester'), other = anon('other');
  const admin = env.authenticatedContext('admin', {firebase:{sign_in_provider:'password'},auth_time:100}).firestore();
  const data = db => F.collection(db, base + '/fractionCalculationAnalysis');
  const counts = (addTotal, addCorrect, subtractTotal, subtractCorrect) => ({addTotal,addCorrect,subtractTotal,subtractCorrect});
  const write = (db, uid, ...steps) => F.setDoc(F.doc(data(db), uid), counts(...steps.map(F.increment)), {merge:true});
  try {
    await assertFails(write(player, 'tester', 1, 1, 0, 0));
    await env.withSecurityRulesDisabled(async ctx => {
      const db = ctx.firestore();
      await F.setDoc(F.doc(db,base + '/private/admin'), {uid:'admin',enabled:true});
      await F.setDoc(F.doc(db,base + '/private/revocation'), {after:F.Timestamp.fromMillis(0)});
      await F.setDoc(F.doc(db,base + '/gameSettings/fractionCalculationInput'), {status:'published'});
    });
    await assertFails(write(other, 'tester', 1, 1, 0, 0));
    await assertSucceeds(write(player, 'tester', 1, 1, 0, 0));
    await assertSucceeds(write(player, 'tester', 0, 0, 1, 0));
    await assertFails(write(player, 'tester', 0, 1, 1, 0));
    await assertFails(write(player, 'tester', 1, 0, 1, 0));
    await assertFails(write(player, 'tester', 1, -1, 0, 0));
    await assertFails(F.getDocFromServer(F.doc(data(player),'tester')));
    await assertFails(F.getAggregateFromServer(data(other), {total:F.sum('addTotal')}));
    const sums = {addTotal:F.sum('addTotal'),addCorrect:F.sum('addCorrect'),
      subtractTotal:F.sum('subtractTotal'),subtractCorrect:F.sum('subtractCorrect')};
    assert.deepEqual((await assertSucceeds(F.getAggregateFromServer(data(admin),sums))).data(), counts(1,1,1,0));
    await env.withSecurityRulesDisabled(async ctx => {
      await F.updateDoc(F.doc(ctx.firestore(), base + '/gameSettings/fractionCalculationInput'), {status:'hidden'});
    });
    await assertFails(write(player, 'tester', 1, 0, 0, 0));
  } finally { await env.cleanup(); }
});
