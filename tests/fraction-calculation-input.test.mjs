import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import '../shared-src/site/economy-core.js';
import { checkInput, createDeck, GAME, gradeAnswer } from '../shared-src/site/fraction-calculation-input-model.js';
import { backendConfig } from '../tools/site-environment.mjs';

const economy = globalThis.ManabiEconomyCore;
const parse = ({ whole = '', top = '', bottom = '' }) => checkInput({ whole, top, bottom });
const denominator = text => /\/(\d+)/.exec(text)?.[1];
function scaled(text, d) {
  if (!text.includes('/')) return Number(text) * d;
  const [top, bottom] = text.split('/');
  assert.equal(Number(bottom), d);
  const [whole, numerator] = top.includes('と') ? top.split('と').map(Number) : [0, Number(top)];
  if (whole) assert.ok(numerator > 0 && numerator < d);
  return whole * d + numerator;
}

test('20,000 generated questions have exact operands, answers and prescribed forms', () => {
  let seed = 73461;
  const deck = createDeck(() => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
  const forms = new Set(), operands = new Set(), seenD = new Set(), combinations = new Set();
  let plus = 0, minus = 0, carry = 0, borrow = 0, zero = 0, integerAndFraction = 0;
  for (let i = 0; i < 20000; i++) {
    const q = deck.next();
    const { d } = q.scorePrompt;
    seenD.add(d);
    assert.ok(Number.isInteger(d) && d >= 2 && d <= 9);
    const [a, b] = q.prompt.split(/ [＋－] /);
    assert.ok(denominator(a) || denominator(b), q.prompt);
    combinations.add(q.left.form + ':' + q.operation + ':' + q.right.form);
    const left = scaled(a, d), right = scaled(b, d);
    assert.equal(q.scorePrompt.left, left);
    assert.equal(q.scorePrompt.right, right);
    const add = q.prompt.includes('＋');
    assert.equal(q.operation, add ? 'add' : 'subtract');
    const answer = add ? left + right : left - right;
    assert.ok(answer >= 0);
    assert.equal(scaled(q.answer, d), answer);
    const prompt = economy.canonicalPrompt(GAME, q.scorePrompt);
    assert.ok(economy.correct(GAME, prompt, q.answer));
    if (answer % d === 0) {
      forms.add('integer');
      assert.equal(denominator(q.answer), undefined);
      assert.equal(economy.correct(GAME, prompt, answer + '/' + d), false);
    } else {
      assert.equal(Number(denominator(q.answer)), d);
      forms.add(answer < d ? 'proper' : 'improper');
      if (answer > d) {
        forms.add('mixed');
        assert.ok(economy.correct(GAME, prompt, Math.floor(answer / d) + 'と' + answer % d + '/' + d));
      }
    }
    if (add) {
      plus++;
      if (left % d + right % d >= d) carry++;
    } else {
      minus++;
      if (left % d < right % d) borrow++;
    }
    if (!answer) zero++;
    if (Boolean(denominator(a)) !== Boolean(denominator(b))) integerAndFraction++;
    operands.add(q.left.form);
    operands.add(q.right.form);
  }
  assert.equal(plus + minus, 20000);
  assert.ok(Math.abs(plus - minus) <= 2);
  for (const combination of ['integer:add:proper','proper:add:integer','integer:subtract:proper',
    'improper:subtract:integer','mixed:add:mixed','mixed:subtract:mixed']) {
    assert.ok(combinations.has(combination), combination);
  }
  assert.deepEqual([...seenD].sort(), [2,3,4,5,6,7,8,9]);
  assert.deepEqual([...forms].sort(), ['improper','integer','mixed','proper']);
  assert.deepEqual([...operands].sort(), ['improper','integer','mixed','proper']);
  assert.ok(carry && borrow && zero && integerAndFraction);
});

test('format errors do not produce a gradable value', () => {
  for (const values of [{}, {whole:'2', top:'1'}, {bottom:'5'}, {top:'3'}, {top:'3', bottom:'0'},
    {whole:'0', top:'3', bottom:'5'}, {top:'0', bottom:'5'}, {whole:'2', top:'0', bottom:'5'},
    {whole:'2', top:'5', bottom:'5'}, {whole:'2', top:'6', bottom:'5'}]) {
    assert.equal(parse(values).value, undefined);
    assert.ok(parse(values).message);
  }
  assert.equal(parse({whole:'0'}).value, '0');
  assert.match(parse({whole:'2',top:'5',bottom:'5'}).message, /分母より小さい/);
});

test('exact result and original denominator determine the accepted answer formats', () => {
  const cases = [
    [6,1,1,'2/6',['2/6'],['1/3','0と2/6','1']],
    [4,4,4,'2',['2'],['8/4','4/2','2と0/4']],
    [4,3,3,'6/4',['6/4','1と2/4'],['3/2','2と2/4','1']],
    [6,4,4,'8/6',['8/6','1と2/6'],['4/3','1と1/3']],
    [8,4,4,'1',['1'],['8/8','4/4']],
    [5,3,3,'0',['0'],['0/5','0と0/5']],
  ];
  for (const [d,left,right,answer,good,bad] of cases) {
    const scorePrompt = {d,left,right,operation:answer === '0' ? 'subtract' : 'add'};
    const question = {answer, left:{form:'proper'}, right:{form:'proper'}, scorePrompt};
    for (const value of good) assert.equal(gradeAnswer(question, value).correct, true);
    for (const value of bad) assert.equal(gradeAnswer(question, value).correct, false);
    assert.match(gradeAnswer(question, '3/1').explanation, /分母は問題と同じ/);
  }
  assert.match(gradeAnswer({answer:'2',scorePrompt:{d:4}},'8/4').explanation, /整数で答え/);
  const subtract = {operation:'subtract',d:5,left:10,right:3};
  assert.ok(economy.correct(GAME, subtract,'1と2/5'));
  assert.ok(economy.correct(GAME, subtract,'7/5'));
  assert.equal(economy.correct(GAME, subtract,'1と2/6'),false);
  assert.throws(() => economy.canonicalPrompt(GAME, {...subtract,left:1}));
});

test('independent game wallet and preview visibility do not change other game records', () => {
  const read = file => JSON.parse(readFileSync(new URL('../environments/' + file + '.json', import.meta.url)));
  const preview = backendConfig(read('preview')), production = backendConfig(read('production'));
  assert.ok(preview.staticLocalGameIds.includes(GAME));
  assert.ok(preview.managedVisibilityGameIds.includes(GAME));
  assert.ok(!production.staticLocalGameIds.includes(GAME) && !production.gameIds.includes(GAME));
  assert.ok(!preview.rankingGameIds.includes(GAME));
  let wallet = economy.initial();
  for (let i = 0; i < 55; i++) wallet = economy.reward(wallet, GAME, true, '2026-11-30').wallet;
  wallet = economy.reward(wallet, 'fractionTransformInput', true, '2026-11-30').wallet;
  assert.equal(wallet.daily.games[GAME], 50);
  assert.equal(wallet.daily.games.fractionTransformInput, 1);
  assert.equal(wallet.balances.math, 51);
});

test('official titles preserve existing IDs and use the five 512 px transparent PNGs', () => {
  const read = path => readFileSync(new URL('../' + path, import.meta.url));
  const context = { window: {} };
  vm.runInNewContext(read('shared-src/site/profile-catalog.js').toString(), context);
  const game = context.window.ManabiProfileCatalog.find(entry=>entry.id===GAME);
  const expected = [
    [3,'分数計算ルーキー','badge_01_rookie.png'], [5,'分数計算ハンター','badge_02_hunter.png'],
    [10,'分数計算マスター','badge_03_master.png'], [15,'分数計算の達人','badge_04_expert.png'],
    [25,'分数計算の覇王','badge_05_emperor.png'],
  ];
  assert.deepEqual(Array.from(game.titles, title=>[title.id,title.at,title.name,title.image, title.standalone]),
    expected.map(([at,name,file])=>[GAME+':'+at,at,name,'assets/fraction-calculation-input-titles/'+file,true]));
  for (const { image } of game.titles) {
    const png = read('shared-src/site/' + image);
    assert.equal(png.subarray(1,4).toString(),'PNG');
    assert.equal(png.readUInt32BE(16),512);
    assert.equal(png.readUInt32BE(20),512);
    assert.equal(png[25],6);
    assert.deepEqual(read('preview/' + image),png);
  }
});
