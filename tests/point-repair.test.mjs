import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { planRecovery, recoveryEvidence } from '../support/point-repair.js';
const context = { structuredClone, Date };
vm.createContext(context);
for (const path of ['economy-core.js', 'storage-adapters.js']) vm.runInContext(fs.readFileSync(new URL('../' + path, import.meta.url), 'utf8'), context);
const core = context.ManabiEconomyCore;
export function fixture() {
  const wallet = core.initial();
  wallet.balances = { japanese: 20, math: 80, social: 30, science: 10, english: 40 };
  wallet.legacyMirror = { math: 80, japanese: 20 };
  wallet.legacyJapaneseImported = true;
  wallet.daily = { date: core.dayKey(), games: { kotowaza: 5 } };
  wallet.claimed = Array.from({ length: 209 }, (_, index) => 'paid-' + index);
  wallet.owned = ['icon-005', 'frame-11'];
  wallet.custom = { title: 'retain' };
  const japanese = { version: 1, balance: 20, date: wallet.daily.date, used: 5,
    claims: Array.from({ length: 21736 }, (_, index) => 'paid-' + (index % 209)) };
  const values = new Map([
    ['mgl_economy_v1', JSON.stringify(wallet)], ['mgl_points', '80'],
    ['mgl_kotowaza_points_v1', JSON.stringify(japanese)],
    ['mgl_economy_commit_v2', JSON.stringify({ beforeWallet: JSON.stringify(wallet),
      nextWallet: JSON.stringify({ ...wallet, claimed: wallet.claimed.slice(-128) }),
      beforeMath: '80', nextMath: '80', beforeJapanese: 'old-bytes',
      nextJapanese: JSON.stringify({ ...japanese, claims: japanese.claims.slice(-128) }) })],
    ['mgl_economy_outbox_v1', JSON.stringify([{ id: 'paid-0', game: 'alphabet', prompt: 'A', answer: 'a' }])],
    ['mgl_verticalParallel', '{"best":25}'], ['mgl_profile', '{"icon":"icon-005"}'],
  ]);
  const storage = { getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)), removeItem: key => values.delete(key),
    get length() { return values.size; }, key: index => [...values.keys()][index] };
  return { wallet, japanese, values, storage };
}

test('stale journal with 21,736 old claims is planned without changing balances, purchases, titles, profile or pending answers', () => {
  const { storage, values, wallet } = fixture();
  const before = [...values];
  const plan = planRecovery(storage);
  assert.deepEqual([...values], before);
  assert.equal(plan.receipts.length, 209);
  const next = JSON.parse(plan.entries.find(row => row.key === 'mgl_economy_v1').after);
  assert.equal(next.claimed.length, 128);
  const { claimed, ...retained } = next;
  const { claimed: ignored, ...expected } = wallet;
  assert.deepEqual(retained, JSON.parse(JSON.stringify(expected)));
  assert.equal(JSON.parse(plan.entries.find(row => row.key === 'mgl_kotowaza_points_v1').after).claims.length, 128);
  assert(!plan.entries.some(row => /outbox|profile|verticalParallel/.test(row.key)));
});
test('a different journal balance without a matching pending answer is refused', () => {
  const { storage, values } = fixture();
  const journal = JSON.parse(storage.getItem('mgl_economy_commit_v2'));
  const next = JSON.parse(journal.nextWallet);
  next.balances.math++;
  journal.nextWallet = JSON.stringify(next);
  journal.nextMath = '81';
  values.set('mgl_economy_commit_v2', JSON.stringify(journal));
  const before = [...values];
  assert.throws(() => planRecovery(storage), /journal-state-different/);
  assert.deepEqual([...values], before);
});
test('a verified queued reward can finish an interrupted commit exactly once', () => {
  const { storage, values, wallet, japanese } = fixture();
  const item = { id: 'pending-new', game: 'alphabet', prompt: 'A', answer: 'a', policy: { multiplier: 1, cap: 50 } };
  const next = core.reward(wallet, 'alphabet', true, wallet.daily.date, item.policy).wallet;
  next.claimed = [...wallet.claimed, item.id].slice(-128);
  const journal = JSON.parse(storage.getItem('mgl_economy_commit_v2'));
  journal.nextWallet = JSON.stringify(next);
  journal.nextJapanese = JSON.stringify({ ...japanese, claims: next.claimed });
  values.set('mgl_economy_commit_v2', JSON.stringify(journal));
  values.set('mgl_point_pending:economy:pending-new', JSON.stringify(item));
  const plan = planRecovery(storage, undefined, core);
  const after = JSON.parse(plan.entries.find(row => row.key === 'mgl_economy_v1').after);
  assert.equal(after.balances.english, 41);
  assert.equal(after.balances.math, 80);
  assert(plan.receipts.includes(item.id));
  item.answer = 'wrong';
  values.set('mgl_point_pending:economy:pending-new', JSON.stringify(item));
  assert.throws(() => planRecovery(storage, undefined, core), /unverified-pending-answer/);
});
test('failed journal persistence cannot update the Japanese balance ahead of the wallet', () => {
  const { storage, values, wallet } = fixture();
  values.delete('mgl_economy_commit_v2');
  const original = storage.setItem;
  const before = [...values];
  storage.setItem = (key, value) => { if (key === 'mgl_economy_commit_v2') throw Error('quota'); original(key, value); };
  const adapter = context.ManabiStorageAdapters.create(storage, core, 'production');
  const next = core.reward(wallet, 'kotowaza', true, wallet.daily.date).wallet;
  assert.throws(() => adapter.commit(next), /quota/);
  assert.deepEqual([...values], before);
});
test('an interrupted multi-key commit replays only the recorded before and after values', () => {
  for (const failedKey of ['mgl_economy_v1', 'mgl_points', 'mgl_kotowaza_points_v1']) {
    const { storage, values, wallet } = fixture();
    values.delete('mgl_economy_commit_v2');
    const original = storage.setItem;
    storage.setItem = (key, value) => { if (key === failedKey) throw Error('interrupted'); original(key, value); };
    const adapter = context.ManabiStorageAdapters.create(storage, core, 'production');
    assert.throws(() => adapter.commit(core.reward(wallet, 'kotowaza', true, wallet.daily.date).wallet));
    storage.setItem = original;
    assert.equal(context.ManabiStorageAdapters.create(storage, core, 'production').snapshot().balances.japanese, 21);
    assert.equal(JSON.parse(storage.getItem('mgl_kotowaza_points_v1')).balance, 21);
    assert.equal(storage.getItem('mgl_economy_commit_v2'), null);
  }
});

test('legacy IDs without confirmation in the completed wallet are never treated as already paid', () => {
  const { storage, values, japanese } = fixture();
  japanese.claims.push('uncertain-reward');
  values.set('mgl_kotowaza_points_v1', JSON.stringify(japanese));
  const before = [...values];
  assert.throws(() => planRecovery(storage), /legacy-claims-not-confirmed/);
  assert.deepEqual([...values], before);
});

test('a superseded reward journal confirmed by current receipts cannot roll current balances or daily caps back', () => {
  const { storage, values, wallet, japanese } = fixture();
  const before = structuredClone(wallet);
  before.balances.english = 38;
  before.claimed = before.claimed.slice(0, 207);
  before.daily = { date: core.dayKey(Date.now() - 86400000), games: { kotowaza: 0 } };
  const next = core.reward(before, 'alphabet', true, before.daily.date).wallet;
  next.claimed.push('paid-207');
  values.set('mgl_economy_commit_v2', JSON.stringify({ beforeWallet: JSON.stringify(before),
    nextWallet: JSON.stringify(next), nextMath: '80',
    nextJapanese: JSON.stringify({ ...japanese, date: before.daily.date, used: 0, claims: next.claimed }) }));
  const plan = planRecovery(storage, undefined, core);
  const repaired = JSON.parse(plan.entries.find(row => row.key === 'mgl_economy_v1').after);
  assert.deepEqual(repaired.balances, JSON.parse(JSON.stringify(wallet.balances)));
  assert.deepEqual(repaired.daily, JSON.parse(JSON.stringify(wallet.daily)));
  assert.deepEqual(repaired.owned, wallet.owned);
});
test('a stale-looking unfinished purchase is never retired using an unrelated receipt', () => {
  const { storage, values, wallet } = fixture();
  const before = { ...wallet, balances: { ...wallet.balances, math: 180 },
    legacyMirror: { math: 180, japanese: 20 }, owned: [] };
  const next = core.purchase(before, core.catalog.find(item => item.id === 'icon-005'), 'math');
  next.legacyMirror.math = next.balances.math;
  values.set('mgl_economy_commit_v2', JSON.stringify({ beforeWallet: JSON.stringify(before),
    nextWallet: JSON.stringify(next), nextMath: String(next.balances.math) }));
  const original = [...values];
  assert.throws(() => planRecovery(storage, undefined, core), /journal-state-different/);
  assert.deepEqual([...values], original);
});
test('an old reward receipt absent from the current wallet remains unresolved', () => {
  const { storage, values, wallet } = fixture();
  const before = structuredClone(wallet);
  before.balances.english = 38;
  const next = core.reward(before, 'alphabet', true, wallet.daily.date).wallet;
  next.claimed.push('not-confirmed');
  values.set('mgl_economy_commit_v2', JSON.stringify({ beforeWallet: JSON.stringify(before),
    nextWallet: JSON.stringify(next), nextMath: '80' }));
  const original = [...values];
  assert.throws(() => planRecovery(storage, undefined, core), /journal-state-different/);
  assert.deepEqual([...values], original);
});


test('paid historical journals without the later Japanese migration metadata can be retired', () => {
  const { storage, values, wallet } = fixture();
  const before = structuredClone(wallet);
  delete before.legacyJapaneseImported;
  before.legacyMirror = { math: 80 };
  before.balances.japanese = 0;
  before.balances.english = 38;
  before.claimed = before.claimed.slice(0, 207);
  const next = core.reward(before, 'alphabet', true, before.daily.date).wallet;
  next.claimed.push('paid-207');
  values.set('mgl_economy_commit_v2', JSON.stringify({ beforeWallet: JSON.stringify(before),
    nextWallet: JSON.stringify(next), nextMath: '80' }));
  const plan = planRecovery(storage, undefined, core);
  const after = JSON.parse(plan.entries.find(row => row.key === 'mgl_economy_v1').after);
  assert.equal(after.legacyJapaneseImported, true);
  assert.equal(after.balances.japanese, 20);
  assert.equal(after.balances.english, 40);
});


test('a refused recovery reports only receipt counts and comparison results', () => {
  const { storage, values } = fixture();
  values.set('mgl_nickname', 'private-test-name');
  const report = recoveryEvidence(storage);
  assert(report.includes('128/128件確認'));
  assert(!report.includes('paid-'));
  assert(!report.includes('private-test-name'));
});

test('mirror mismatch without a journal preserves chosen balances, all historical receipts, pending records and existing rewards', async()=>{
 const {mirrorEvidence,planMirrorRecovery}=await import('../support/point-repair.js');
 for(const scenario of [{math:94,japanese:20,oldClaims:128,walletClaims:128,pending:654,oldPending:0},{math:80,japanese:37,oldClaims:1389,walletClaims:156,pending:1666,oldPending:538}]){
  const {storage,values,wallet,japanese}=fixture();values.delete('mgl_economy_commit_v2');
  wallet.claimed=Array.from({length:scenario.walletClaims},(_,i)=>'common-'+i);
  wallet.christmas2026={counts:{japanese:0,math:7,social:0,science:0,english:0},total:7,claims:{},days:{}};
  japanese.balance=scenario.japanese;japanese.claims=Array.from({length:scenario.oldClaims},(_,i)=>'old-'+i);
  values.set('mgl_economy_v1',JSON.stringify(wallet));values.set('mgl_kotowaza_points_v1',JSON.stringify(japanese));values.set('mgl_points',String(scenario.math));
  for(let i=0;i<scenario.pending;i++)values.set('mgl_point_pending:economy:pending-'+i,JSON.stringify({id:'pending-'+i,game:'alphabet',prompt:'A',answer:'a'}));
  values.set('mgl_economy_outbox_v1',JSON.stringify(Array.from({length:scenario.oldPending},(_,i)=>({id:'old-pending-'+i,game:'alphabet',prompt:'A',answer:'a'}))));
  const before=[...values],e=mirrorEvidence(storage),plan=planMirrorRecovery(storage,undefined,core,{...e,math:Math.max(...e.amounts.math),japanese:Math.max(...e.amounts.japanese)});
  assert.deepEqual([...values],before);assert.equal(plan.receipts.length,scenario.oldClaims+scenario.walletClaims);
  const next=JSON.parse(plan.entries.find(x=>x.key==='mgl_economy_v1').after);
  assert.equal(next.balances.math,scenario.math);assert.equal(next.balances.japanese,scenario.japanese);assert.equal(next.balances.social,30);
  assert.deepEqual(next.owned,wallet.owned);assert.deepEqual(next.christmas2026,wallet.christmas2026);assert.equal(next.claimed.length,128);
  assert.equal(JSON.parse(plan.entries.find(x=>x.key==='mgl_kotowaza_points_v1').after).claims.length,128);
  assert(!plan.entries.some(x=>/outbox|pending|profile|verticalParallel/.test(x.key)));
 }
});
test('mirror recovery refuses invented amounts, changed bytes, and a concurrent journal',async()=>{
 const {mirrorEvidence,planMirrorRecovery}=await import('../support/point-repair.js');
 const {storage,values}=fixture();values.delete('mgl_economy_commit_v2');values.set('mgl_points','91');
 const e=mirrorEvidence(storage),resolution={...e,math:91,japanese:20};
 assert.throws(()=>planMirrorRecovery(storage,undefined,core,{...resolution,math:1000}),/unverified-balance-choice/);
 values.set('mgl_points','92');assert.throws(()=>planMirrorRecovery(storage,undefined,core,resolution),/mirror-data-changed/);
 values.set('mgl_math_concepts_commit_v1','{}');assert.throws(()=>mirrorEvidence(storage),/pending-journal/);
});

test('mirror repair reconciles current event points from both daily stores without double counting',async()=>{
 const {mirrorEvidence,planMirrorRecovery}=await import('../support/point-repair.js');
 const {storage,values,wallet,japanese}=fixture();values.delete('mgl_economy_commit_v2');
 wallet.daily={date:'2026-12-23',games:{kotowaza:5,alphabet:10}};japanese.date='2026-12-23';japanese.used=10;
 values.set('mgl_economy_v1',JSON.stringify(wallet));values.set('mgl_kotowaza_points_v1',JSON.stringify(japanese));
 values.set('mgl_math_added_daily_v1',JSON.stringify({day:'2026-12-23',games:{multiplicationProperties:{count:15,ids:[]}}}));
 const eventCtx={};vm.runInNewContext(fs.readFileSync('christmas-event-core.js','utf8'),eventCtx);
 const e=mirrorEvidence(storage),plan=planMirrorRecovery(storage,undefined,core,{...e,math:80,japanese:20},eventCtx.ManabiChristmasCore,Date.parse('2026-12-23T10:00:00+09:00'));
 const next=JSON.parse(plan.entries.find(x=>x.key==='mgl_economy_v1').after);
 assert.equal(next.christmas2026.total,35);assert.equal(next.daily.games.kotowaza,10);
});
