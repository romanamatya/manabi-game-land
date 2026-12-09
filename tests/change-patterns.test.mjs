import assert from 'node:assert/strict';
import test from 'node:test';
import {createDeck, changeChoices, equationStatus, gradeStage} from '../shared-src/site/change-patterns-model.js';

test('3種類を順に出題し、20,001題の表と変化量と適用問題が一致する', () => {
  const deck = createDeck();
  for (let index = 0; index < 20_001; index++) {
    const problem = deck.next();
    assert.equal(problem.kind, index % 3);
    assert.equal(problem.table.length, 5);
    if (problem.kind === 2) assert.deepEqual(problem.table.map(([x]) => x), [1, 2, 3, 4, 5]);
    assert.ok(problem.target > problem.table[4][0]);
    const amount = problem.scorePrompt.amount;
    const value = x => [amount - x, x + amount, x * amount][problem.kind];
    assert.equal(problem.answer, value(problem.target));
    const choices = changeChoices(problem);
    assert.equal(new Set(choices.map(choice => choice.label)).size, 4);
    const correct = choices.filter(({value}) => gradeStage(problem, 1, {choice: value}) === 'correct');
    assert.deepEqual(correct.map(choice => choice.label),
      [['1ずつ減る', amount + 'ちがう', amount + 'ずつ増える'][problem.kind]]);
    for (const [i, [x, y]] of problem.table.entries()) {
      assert.equal(x, problem.table[0][0] + i);
      assert.equal(y, value(x));
      if (i) assert.equal(y - problem.table[i - 1][1], problem.slope);
    }
  }
});

test('等価な関係式を演算の順番と分数の正確な評価で判定する', () => {
  const deck = createDeck(() => 0);
  const [sum, difference, multiple] = Array.from({length: 3}, () => deck.next());
  for (const [problem, equations] of [
    [sum, ['□＋○＝8', '8−○＝□', '○＝8−□', '□÷2＋○÷2＝4']],
    [difference, ['□＋2＝○', '○−□＝2', '○÷2＝□÷2＋1']],
    [multiple, ['□×2＝○', '○÷□＝2', '2×□＝○', '○÷2＝□']],
  ]) {
    for (const equation of equations) assert.equal(equationStatus(equation, problem), 'correct', equation);
  }
});

test('誤った式、関係を示さない式、ゼロ除算、未完成を区別する', () => {
  const problem = createDeck(() => 0).next();
  for (const equation of ['□＋○＝9', '□＋○＝□＋○', '5＝5', '□÷0＋○＝8', '□×○＝8', '□＋○×0＝8']) {
    assert.equal(equationStatus(equation, problem), 'wrong', equation);
  }
  assert.equal(equationStatus('□○＝8', problem), 'invalid');
  assert.equal(equationStatus('□＋○＝', problem), 'incomplete');
});

test('4段階の回答を判定し、入力途中では採点しない', () => {
  const problem = createDeck(() => 0).next();
  assert.equal(gradeStage(problem, 0, {cells: ['6', '5', '4', '']}), 'incomplete');
  assert.equal(gradeStage(problem, 0, {cells: ['6', '5', '4', '3']}), 'correct');
  assert.equal(gradeStage(problem, 1, {choice: null}), 'incomplete');
  assert.equal(gradeStage(problem, 1, {choice: 1}), 'wrong');
  assert.equal(gradeStage(problem, 1, {choice: -1}), 'correct');
  assert.equal(gradeStage(problem, 2, {equation: '○＝8−□'}), 'correct');
  assert.equal(gradeStage(problem, 3, {value: ''}), 'incomplete');
  assert.equal(gradeStage(problem, 3, {value: '3'}), 'wrong');
  assert.equal(gradeStage(problem, 3, {value: '2'}), 'correct');
});
