import test from 'node:test';
import assert from 'node:assert/strict';
import {questions,START,END,active,answer,readState,shuffle,themes} from '../shared-src/site/santa-delivery-model.js';
test('all 100 distinct sequential questions have unique answer and hints',()=>{
 assert.equal(questions.length,100);assert.equal(themes.length,10);
 questions.forEach((q,i)=>{assert.equal(q.id,i+1);assert.equal(q.house,Math.floor(i/10)+1);assert.equal(q.choices.filter(c=>c===q.answer).length,1);assert.equal(new Set(q.choices).size,q.choices.length);assert.ok(q.hint&&q.explanation);assert.deepEqual(new Set(shuffle(q.choices)),new Set(q.choices))});
 assert.equal(questions[19].answer,'{3/5}m');assert.deepEqual(questions.slice(50,58).map(q=>q.answer),['北','南','東','西','北東','北西','南東','南西']);assert.equal(questions[58].answer,'南');assert.equal(questions[59].answer,'西');
});
test('wrong, duplicate and skipped answers never add progress; reward exactly at 100',()=>{let s=readState(null);for(const q of questions){assert.deepEqual(answer(s,q.id,'wrong',START),s);assert.deepEqual(answer(s,q.id+1,q.answer,START),s);s=answer(s,q.id,q.answer,START);assert.equal(s.correct.length,q.id);assert.equal(s.earned,q.id===100);assert.deepEqual(answer(s,q.id,q.answer,START),s);assert.deepEqual(readState(JSON.stringify(s)),s)}});
test('Japan midnight cutoff and corrupted progress rejection',()=>{assert.equal(active(START-1),false);assert.equal(active(START),true);assert.equal(active(END-1),true);assert.equal(active(END),false);assert.deepEqual(answer(readState(null),1,questions[0].answer,END),readState(null));for(const raw of [{version:1,correct:[1,1],earned:false},{version:1,correct:[2],earned:false},{version:1,correct:[],earned:true}])assert.throws(()=>readState(raw));});
