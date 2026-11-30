import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import { createDeck, DENOMINATORS, GAME, position, SIGNS } from '../shared-src/site/fraction-compare-model.js';
import { backendConfig } from '../tools/site-environment.mjs';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const ctx = vm.createContext({ structuredClone });
vm.runInContext(read('shared-src/site/economy-core.js'), ctx);
const economy = ctx.ManabiEconomyCore;

test('all 2,025 ordered true-fraction pairs agree with the common 2520ths scale', () => {
  const fractions = DENOMINATORS.flatMap(d => Array.from({ length: d - 1 }, (_, index) => [index + 1, d]));
  assert.equal(fractions.length, 45);
  for (const left of fractions) {
    for (const right of fractions) {
      const prompt = { left, right };
      if (left === right) {
        assert.throws(() => economy.canonicalPrompt(GAME, prompt));
        assert.ok(SIGNS.every(sign => !economy.correct(GAME, prompt, sign)));
        continue;
      }
      const difference = left[0] * (2520 / left[1]) - right[0] * (2520 / right[1]);
      const valid = SIGNS.filter(sign => economy.correct(GAME, prompt, sign));
      assert.deepEqual(valid, [SIGNS[Math.sign(difference) + 1]]);
      assert.equal(Math.sign(position(...left) - position(...right)), Math.sign(difference));
    }
  }
  for (const left of [[0, 2], [10, 10], [1, 11], [1.5, 3], ['1', 2], [1]]) {
    assert.throws(() => economy.canonicalPrompt(GAME, { left, right: [2, 3] }));
  }
});

test('20,001 generated comparisons stay balanced and avoid recent pairs in either direction', () => {
  let state = 70013;
  const deck = createDeck(() => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 2 ** 32);
  const counts = Object.fromEntries(SIGNS.map(sign => [sign, 0]));
  const recent = [];
  let previous, bothDifferent = 0;
  for (let i = 0; i < 20001; i++) {
    const { answer, scorePrompt: prompt } = deck.next();
    const { left, right } = prompt;
    assert.notEqual(answer, previous);
    previous = answer;
    const pair = [left.join('/'), right.join('/')].sort().join(':');
    assert.ok(!recent.includes(pair));
    recent.push(pair);
    if (recent.length > 12) recent.shift();
    assert.ok(economy.correct(GAME, economy.canonicalPrompt(GAME, prompt), answer));
    if (left[0] !== right[0] && left[1] !== right[1]) bothDifferent++;
    if (answer === '＝') assert.notEqual(left[1], right[1]);
    counts[answer]++;
  }
  assert.deepEqual(Object.values(counts), [6667, 6667, 6667]);
  assert.ok(bothDifferent > 10000);
});

test('preview registration, badge thresholds and daily cap remain scoped to the game', () => {
  const preview = backendConfig(JSON.parse(read('environments/preview.json')));
  const production = backendConfig(JSON.parse(read('environments/production.json')));
  assert.ok(preview.staticLocalGameIds.includes(GAME) && preview.managedVisibilityGameIds.includes(GAME));
  for (const ids of [preview.rankingGameIds, production.gameIds, production.staticLocalGameIds, production.managedVisibilityGameIds]) {
    assert.ok(!ids.includes(GAME));
  }
  const { window } = vm.createContext({ window: {} });
  vm.runInNewContext(read('shared-src/site/profile-catalog.js'), { window });
  const game = window.ManabiProfileCatalog.find(game => game.id === GAME);
  assert.equal(game.subject, 'math');
  assert.equal(game.rankingEnabled, false);
  assert.deepEqual(Array.from(game.titles, title => title.at), [3, 5, 10, 15, 25]);
  assert.equal(new Set(game.titles.map(title => title.image)).size, 5);
  for (const title of game.titles) {
    const png = Buffer.from(readFileSync(new URL('../shared-src/site/' + title.image, import.meta.url)));
    assert.equal(png.readUInt32BE(16), 768);
    assert.equal(png.readUInt32BE(20), 768);
    assert.equal(png[25], 6);
  }
  let wallet = economy.initial();
  for (let i = 0; i < 52; i++) wallet = economy.reward(wallet, GAME, true, '2026-11-30').wallet;
  wallet = economy.reward(wallet, 'fractionTransform', true, '2026-11-30').wallet;
  assert.equal(wallet.daily.games[GAME], 50);
  assert.equal(wallet.daily.games.fractionTransform, 1);
  assert.equal(wallet.balances.math, 51);
});
