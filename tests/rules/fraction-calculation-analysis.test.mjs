import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { initializeTestEnvironment, assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import * as F from 'firebase/firestore';

const rules = readFileSync(new URL('../../firebase/preview-current.rules', import.meta.url), 'utf8');
test('only signed-in preview players may record one graded response while published, and only admins can read the aggregate', async () => {
  const env = await initializeTestEnvironment({ projectId: 'demo-fraction-calculation-analysis', firestore: { rules } });
  const anon = id => env.authenticatedContext(id, {firebase:{sign_in_provider:'anonymous'},auth_time:100}).firestore();
  const player = anon('tester'), other = anon('other');
  const admin = env.authenticatedContext('admin', {firebase:{sign_in_provider:'password'},auth_time:100}).firestore();
  const data = db => F.collection(db, 'previewSpark/v1/fractionCalculationAnalysis');
  const counts = (addTotal, addCorrect, subtractTotal, subtractCorrect) => ({addTotal,addCorrect,subtractTotal,subtractCorrect});
  const write = (db, uid, ...steps) => F.setDoc(F.doc(data(db), uid), counts(...steps.map(F.increment)), {merge:true});
  try {
    await assertFails(write(player, 'tester', 1, 1, 0, 0));
    await env.withSecurityRulesDisabled(async ctx => {
      const db = ctx.firestore();
      await F.setDoc(F.doc(db,'previewSpark/v1/private/admin'), {uid:'admin',enabled:true});
      await F.setDoc(F.doc(db,'previewSpark/v1/private/revocation'), {after:F.Timestamp.fromMillis(0)});
      await F.setDoc(F.doc(db,'previewSpark/v1/gameSettings/fractionCalculationInput'), {status:'published'});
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
    await assertSucceeds(F.setDoc(F.doc(admin,'previewSpark/v1/gameSettings/fractionCalculationInput'),
      {status:'hidden',updatedAt:F.serverTimestamp()}));
    await assertFails(write(player, 'tester', 1, 0, 0, 0));
  } finally { await env.cleanup(); }
});
