import test from 'node:test';
import assert from 'node:assert/strict';
import {START,END,active,answer,readState,advanceMission,questions} from '../santa-delivery-model.js';
import fs from 'node:fs';
test('production launch boundary exactly 2026-12-24 08:00 JST, event close boundary and progression',()=>{
 assert.equal(START,Date.parse('2026-12-23T23:00:00Z'));
 assert.equal(END,Date.parse('2026-12-31T15:00:00Z'));
 assert.equal(active(START-1),false);assert.equal(active(START),true);assert.equal(active(END-1),true);assert.equal(active(END),false);
 let s=readState(null);assert.deepEqual(answer(s,1,questions[0].answer,START-1),s);
 for(const q of questions)s=answer(s,q.id,q.answer,START);
 assert.equal(s.correct.length,99);assert.equal(s.mission,1);
 assert.deepEqual(advanceMission(s,'star',null,START-1),s);
 s=advanceMission(s,'star',null,START);s=advanceMission(s,'letter',null,START);s=advanceMission(s,'chest','179',START);assert.equal(s.earned,false);
 assert.deepEqual(advanceMission(s,'deliver',null,END),s);s=advanceMission(s,'deliver',null,END-1);assert.equal(s.earned,true);assert.equal(s.correct.length,100);
});
test('production assets match approved preview by byte, gate is separate from preview',()=>{
 for(const f of ['illustrations.png','reward.png','village.webp','mission-icons.webp'])assert.deepEqual(fs.readFileSync('assets/christmas-delivery/'+f),fs.readFileSync('preview/assets/christmas-delivery/'+f));
 assert.match(fs.readFileSync('santa-delivery.html','utf8'),/id="mapView" hidden/);assert.match(fs.readFileSync('christmas-plaza.html','utf8'),/id="deliveryEntry"[^>]+hidden/);
 assert.match(fs.readFileSync('santa-delivery-storage.js','utf8'),/preview===false/);assert.match(fs.readFileSync('preview/santa-delivery-storage.js','utf8'),/preview===true/);
});
