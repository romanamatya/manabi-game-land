import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createEnglishSpeech} from '../shared-src/site/english-speech.js';
import {questions} from '../shared-src/site/holiday-quest-questions.js';
function fake(voices=[{lang:'ja-JP'},{lang:'en-US',localService:true}]){
 const events=[], utterances=[], timers=new Map();let id=0,cancelled=0;
 const synthesis={getVoices:()=>voices,cancel:()=>cancelled++,resume(){},speak:u=>utterances.push(u)};
 const controller=createEnglishSpeech({synthesis,Utterance:class{constructor(text){this.text=text}},schedule:(fn,ms)=>{timers.set(++id,{fn,ms});return id},unschedule:k=>timers.delete(k),notify:s=>events.push(s)});
 const flush=ms=>{const entry=[...timers].find(([,v])=>v.ms===ms);assert(entry,'timer '+ms);timers.delete(entry[0]);entry[1].fn()};
 return {controller,utterances,events,timers,flush,cancelCount:()=>cancelled};
}
test('18 specific listening IDs use script only, no files',()=>{
 const expected=['B021','B022','B023','B024','B025','B071','B072','B073','B074','B075','S037','S038','S039','S040','S057','S058','S059','S060'];
 const q=questions.filter(q=>q.audio);assert.deepEqual(q.map(x=>x.id),expected);
 for(const x of q){assert.equal(x.audio,true);assert.match(x.script,/^[A-Za-z][A-Za-z ,.!?']*$/);const f=fake();f.controller.play(x.script);
 const sent=[];let index=0;
 while(index<f.utterances.length){const u=f.utterances[index++];sent.push(u.text);assert.equal(u.lang,'en-US');assert.equal(u.rate,.8);assert.equal(u.volume,1);u.onstart();u.onend();if(f.timers.size)f.flush(500)}
 assert.equal(sent.join(' '),x.script);assert.equal(f.events.at(-1),'ended')}
});
test('conversation gap, no overlapping replay, stale errors ignored',()=>{
 const f=fake();f.controller.play('Do you have a pen? Yes, I do.');const first=f.utterances[0];first.onstart();first.onend();assert.equal(f.utterances.length,1);f.flush(500);assert.equal(f.utterances[1].text,'Yes, I do.');
 f.controller.play('Monday');assert.equal(f.cancelCount(),2);first.onerror({error:'interrupted'});assert.notEqual(f.events.at(-1),'error');
 const last=f.utterances.at(-1);f.controller.stop();last.onend();assert.equal(f.timers.size,0);
});
test('failure, no English voice, absent API, timed-out voice, retry',()=>{
 const f=fake();f.controller.play('apple');f.utterances[0].onerror({error:'not-allowed'});assert.equal(f.events.at(-1),'error');f.controller.play('apple');f.utterances[1].onstart();f.utterances[1].onend();assert.equal(f.events.at(-1),'ended');
 const g=fake([{lang:'ja-JP'}]);g.controller.play('apple');assert.equal(g.events.at(-1),'unavailable');assert.equal(g.utterances.length,0);
 const h=fake([]);h.controller.play('apple');h.flush(4500);assert.equal(h.events.at(-1),'error');assert.equal(h.timers.size,0);
 const invalid=[];createEnglishSpeech({synthesis:null,Utterance:null,notify:x=>invalid.push(x)}).play('Monday');assert.deepEqual(invalid,['unavailable']);
});
