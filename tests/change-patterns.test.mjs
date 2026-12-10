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

test('3パターンの各段階でヒント・矢印・具体式が出題数値と一致する',async()=>{
 const {stageHint}=await import('../shared-src/site/change-patterns-model.js');
 const deck=createDeck();
 for(let i=0;i<300;i++){
  const p=deck.next(),amount=p.scorePrompt.amount;
  for(let stage=0;stage<4;stage++){
   const input={cells:['0','0','0','0']};
   const first=stageHint(p,stage,1,input),second=stageHint(p,stage,2,input),third=stageHint(p,stage,3,input);
   assert.ok(first.text);assert.equal(first.arrow,null);assert.ok(second.detail);assert.ok(third.detail);
   if(stage!==3){
    const horizontal=p.kind===0||p.kind===2&&stage===1;
    assert.equal(second.arrow.direction,horizontal?'horizontal':'vertical');
    assert.equal(second.arrow.label,p.kind===0?'−1':p.kind===1?'＋'+amount:horizontal?'＋'+amount:'×'+amount);
   }else assert.ok(third.detail.endsWith('＝'+p.answer));
   if(stage===0)assert.deepEqual(first.bad,[0,1,2,3]);
  }
 }
});
test('購入権、教科別決済、二重購入、旧方式・小問単位の共通採点',async()=>{
 await import('../shared-src/site/economy-core.js');
 const core=globalThis.ManabiEconomyCore;
 globalThis.ManabiChangePatternsQuestions={gradeStage};
 const item=core.catalog.find(x=>x.id==='genki-kun'),wallet=core.initial();
 wallet.balances.math=499;wallet.balances.english=500;
 assert.equal(core.genkiEligible({best:24},wallet),false);
 assert.equal(core.genkiEligible({titles:['changePatterns:25']},wallet),true);
 assert.throws(()=>core.purchase(wallet,item,'math',true),/insufficient-points/);
 assert.throws(()=>core.purchase(wallet,item,'english',true),/not-for-sale/);
 wallet.balances.math=500;
 assert.throws(()=>core.purchase(wallet,item,'math'),/not-for-sale/);
 const bought=core.purchase(wallet,item,'math',true);
 assert.equal(bought.balances.math,0);assert.ok(bought.owned.includes(item.id));
 assert.throws(()=>core.purchase(bought,item,'math',true),/already-owned/);
 const deck=createDeck(()=>0);
 for(let i=0;i<3;i++){
  const p=deck.next();
  const answers=[{cells:p.table.slice(1).map(([,y])=>String(y))},{choice:p.kind===1?p.intercept:p.slope},{equation:['□＋○＝'+p.intercept,'□＋'+p.intercept+'＝○','□×'+p.slope+'＝○'][p.kind]},{value:String(p.answer)}];
  for(let stage=0;stage<4;stage++){
   const prompt=core.canonicalPrompt('changePatterns',{...p.scorePrompt,first:p.table[0][0],stage});
   assert.ok(core.correct('changePatterns',prompt,answers[stage]));
   assert.equal(core.correct('changePatterns',prompt,{}),false);
  }
  assert.ok(core.correct('changePatterns',p.scorePrompt,p.answer));
 }
});
