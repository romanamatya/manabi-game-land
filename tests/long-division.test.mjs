import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createDivisionPlan,createDivisionState} from '../shared-src/site/long-division-model.js';
test('648÷24: right-to-left calculation, carry, same-row bring, retry and no leading zero',()=>{
 const p=createDivisionPlan(648,24);
 assert.deepEqual(p.steps.map(s=>s.answer),['2','8','4','6','1','8','7','28','16','0']);
 const s=createDivisionState(p),press=x=>s.press(x);
 assert.match(press('3').message,/24×3＝72/);
 assert.equal(s.snapshot().index,0);
 for(const k of '2846187')press(k);
 const before=s.snapshot(),step=p.steps[before.index];assert.equal(step.carryId,'carry-4-2');
 assert.equal(press('2').status,'pending');assert.deepEqual(s.snapshot().values,before.values);
 press('delete');press('2');assert.equal(press('6').status,'wrong');assert.deepEqual(s.snapshot().values,before.values);
 press('2');press('8');assert.equal(s.snapshot().values[step.carryId],'2');assert.equal(s.snapshot().values['product-4-2'],'8');
 press('1');press('6');assert.equal(press('0').status,'complete');
 assert.equal(s.snapshot().values['remainder-5-2'],'0');
 assert.equal(p.cells.find(c=>c.role==='bring').row,p.rows[0].remainderRow);
});
test('all 98,901 positive divisions: quotient, remainder, multiplication place values and no hidden answer',()=>{
 for(let n=1;n<=999;n++)for(let d=1;d<=99;d++){
  const p=createDivisionPlan(n,d),s=createDivisionState(p);
  assert.equal(p.quotient,Math.floor(n/d));assert.equal(p.remainder,n%d);
  assert(p.cells.filter(c=>c.role!=='dividend').every(c=>c.value===''));
  for(const step of p.steps){for(const digit of step.answer)s.press(digit)}
  const state=s.snapshot();assert(state.complete);
  for(const role of ['quotient','product','remainder']){
   for(const row of [...new Set(p.cells.filter(c=>c.role===role).map(c=>c.row))]){
    const v=p.cells.filter(c=>c.role===role&&c.row===row).sort((a,b)=>a.col-b.col).map(c=>state.values[c.id]).join('');
    const expected=role==='quotient'?p.quotient:role==='product'?p.rows.find(x=>x.productRow===row).product:p.rows.find(x=>x.remainderRow===row).r;
    assert.equal(v,String(expected),'n='+n+' d='+d+' '+role);
   }
  }
 }
});
test('specified zero quotient, single quotient and remaining-number cases',()=>{
 for(const [n,d] of [[527,23],[816,27],[936,36],[672,24],[735,24],[742,26],[315,42]]){const p=createDivisionPlan(n,d),s=createDivisionState(p);for(const st of p.steps)for(const digit of st.answer)s.press(digit);assert(s.snapshot().complete);assert.equal(p.remainder,n%d)}
 assert.deepEqual(createDivisionPlan(816,27).steps.filter(s=>s.kind==='quotient').map(s=>s.answer),['3','0']);
 assert.deepEqual(createDivisionPlan(315,42).steps.filter(s=>s.kind==='quotient').map(s=>s.answer),['7']);
});
