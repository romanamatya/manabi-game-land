import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import * as M from '../shared-src/site/holiday-quest-core.js';
import {questions as rows} from '../shared-src/site/holiday-quest-questions.js';
const t=Date.parse('2026-12-24T00:00:00+09:00'),start=t,day=n=>t+n*86400000;
const play=(s,group,correct=true,now=t)=>M.transition(s,{mode:'bingo',group,id:M.currentBingo(s,group),correct,now,start});
const spirit=(s,now,correct=true)=>M.transition(s,{mode:'spirit',id:M.currentSpirit(s,now),correct,now,start});
test('all 180 IDs, hints, answers, options and audio target IDs',()=>{assert.equal(rows.length,180);assert.equal(new Set(rows.map(r=>r.id)).size,180);assert.equal(rows.filter(r=>r.audio).length,18);for(const q of rows){assert(q.hint&&q.answer&&q.prompt);assert.equal(new Set(q.choices||[]).size,q.choices?.length||0);const input=q.fractions?Object.fromEntries(['whole','num','den'].map((k,i)=>[k,q.fractions[0][i]??''])):q.answer;assert.equal(M.score(q,input).status,'correct',q.id);if(q.choices)for(const c of q.choices.slice(1))assert.equal(M.score(q,c).status,'incorrect',q.id)}});
test('B120 verified calculation',()=>assert.equal(Number(rows.find(r=>r.id==='B120').answer),12*90-47));
test('four correct then one wrong resets only selected cell; other cells persist',()=>{let s=M.fresh();s=play(s,1);for(let i=0;i<4;i++)s=play(s,0);assert.equal(s.bingo[0],4);s=play(s,0,false);assert.deepEqual(s.bingo.slice(0,2),[0,1]);assert(M.validate(s))});
test('all cells, FREE diagonal, all 12 lines and only 4 bingo rewards',()=>{let s=M.fresh();for(const i of [0,6,17,23])for(let j=0;j<5;j++)s=play(s,i);assert(M.completeLines(s).includes(10));for(let i=0;i<24;i++)for(let j=0;j<5;j++)s=play(s,i);assert.equal(M.completeLines(s).length,12);assert.equal(M.unlocked(s),24);assert.deepEqual(s.rewards,['bingo-1','bingo-3','bingo-6','bingo-complete']);assert.equal(play(s,0),s);assert(M.validate(s))});
test('spirit across midnight, incorrect, same-day lock, nonconsecutive days and exact dates',()=>{let s=M.fresh();for(let i=0;i<19;i++)s=spirit(s,day(0));assert.equal(s.spirit.correct.length,19);s=spirit(s,day(1),false);assert.equal(s.spirit.correct.length,19);s=spirit(s,day(1));assert.equal(s.spirit.dates[0],'2026-12-25');assert.equal(spirit(s,day(1)),s);for(let i=0;i<20;i++)s=spirit(s,day(3));assert.equal(s.spirit.dates[1],'2026-12-27');for(let i=0;i<20;i++)s=spirit(s,day(7));assert.equal(s.spirit.dates[2],'2026-12-31');assert.deepEqual(s.rewards,['spirit-complete']);assert(M.validate(s));assert.equal(spirit(s,day(7)),s);});
test('Dec29–31 completion and deadline closure',()=>{let s=M.fresh();for(let d=5;d<=7;d++)for(let i=0;i<20;i++)s=spirit(s,day(d));assert.equal(M.stage(s),3);assert.equal(M.active(M.END-1,start),true);assert.equal(M.active(M.END,start),false);assert.equal(play(s,0,true,M.END),s);assert.deepEqual(s.rewards,['spirit-complete'])});
test('fraction forms B004 B005 S045, invalid reduced denominator, missing and zero',()=>{for(const [id,valids] of [['B004',[{whole:'2',num:'3',den:'4'}]],['B005',[{whole:'1',num:'3',den:'6'},{num:'9',den:'6'}]],['S045',[{whole:'1',num:'2',den:'6'},{num:'8',den:'6'}]]]){const q=rows.find(r=>r.id===id);for(const x of valids)assert.equal(M.score(q,x).status,'correct');assert.equal(M.score(q,{num:'2'}).status,'incomplete');assert.equal(M.score(q,{num:'2',den:'0'}).status,'incorrect');}assert.equal(M.score(rows.find(r=>r.id==='B005'),{whole:'1',num:'1',den:'2'}).status,'incorrect')});
test('independent storage and failed writes',()=>{const data=new Map();const d={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};M.persist(d,'a',s=>play(s,0));assert.equal(M.persist(d,'a',s=>s).next.bingo[0],1);assert.equal(M.persist(d,'b',s=>s).next.bingo[0],0);assert.throws(()=>M.persist({...d,setItem:()=>{}},'a',s=>play(s,0)),/save failed/);});
test('all compound fraction expressions render as stacked fraction parts without LaTeX',()=>{
 for(const q of rows)for(const value of [q.prompt,q.answer,q.hint]){
  const parts=M.mathParts(value);
  assert(!parts.some(p=>p.text?.includes('\\frac')||p.text?.includes('$')),q.id);
  assert.equal(parts.filter(p=>'num' in p).length,(value.match(/\\frac/g)||[]).length,q.id);
 }
 assert.deepEqual(M.mathParts(rows.find(x=>x.id==='B005').prompt),[{whole:'2',num:'1',den:'6'},{text:'-'},{whole:'',num:'4',den:'6'}]);
});
test('replacement curriculum prompts and consistent lowercase language',()=>{
 const q=id=>rows.find(r=>r.id===id);
 assert.equal(q('B013').answer,'埼玉県');assert.equal(q('B018').answer,'気温が低くなるから');
 for(const [i,letter] of [...'ABMR'].entries())assert.equal(q('S0'+(17+i)).prompt,letter+' の小文字は何？');
});
test('long division focus follows computation rather than visual rows',async()=>{
 const {divisionSteps,divisionInputOrder}=await import('../shared-src/site/holiday-quest-diagrams.js');
 for(let n=51;n<=55;n++){const d=divisionSteps('B0'+n),order=divisionInputOrder(d);assert.equal(new Set(order).size,d.correct.length);assert.equal(order[0],0);assert.equal(order[1],2);assert.equal(order[order.indexOf(1)-1],2+d.rows[2].length+d.rows[3].length-1);}
});
