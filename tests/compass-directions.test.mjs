import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
import {GAME,ALL,CARDINAL,VECTORS,PLACES,createDeck,questionFrom,directionBetween,opposite,canonicalPrompt,grade,level} from '../shared-src/site/compass-directions-model.js';
function seeded(seed){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)}
test('all answers, opposites and exact directions, 20,000 randomized maps including noncentral origins',()=>{
 const rng=seeded(67),origins=new Set(),targets=new Set(),locations=new Set(),positions=[0,0,0,0];
 for(let i=0;i<20000;i++){const answer=i%8,q=questionFrom({kind:3,count:8,answer},rng),[a,b]=q.places;origins.add(a.place);targets.add(b.place);locations.add(a.x+','+a.y);assert.equal(directionBetween(a,b),answer);assert.deepEqual(canonicalPrompt(q),q);for(const d of ALL)assert.equal(grade(q,d),d===answer);positions[q.choices.indexOf(answer)]++}
 assert.equal(origins.size,PLACES.length);assert.equal(targets.size,PLACES.length);assert.equal(locations.size,25);assert.ok(positions.every(n=>n>4700&&n<5300));
 for(const count of [4,8])for(const answer of count===4?CARDINAL:ALL)for(const kind of [1,2,3,4]){const q=questionFrom({kind,count,answer},rng);assert.equal(grade(q,answer),true);assert.equal(grade(q,opposite(answer)),false);if(kind===4)assert.equal(opposite(q.given),answer)}
 assert.equal(directionBetween({x:0,y:0},{x:1,y:2}),-1);assert.equal(directionBetween({x:0,y:0},{x:0,y:0}),-1);
});
test('difficulty and balanced randomized mixed deck',()=>{
 const d=createDeck(seeded(2026));let last=-1;
 for(let i=0;i<10;i++){const q=d.next(i);assert.equal(q.count,i<5?4:8);assert.ok(q.kind<=2);assert.notEqual(q.answer,last);last=q.answer}
 assert.equal(level(10),0);const types=[0,0,0,0,0],dirs=Array(8).fill(0);
 for(let i=0;i<10000;i++){const q=d.next(10+i);assert.notEqual(q.answer,last);last=q.answer;types[q.kind]++;dirs[q.answer]++}
 assert.deepEqual(types,[0,3000,3000,3000,1000]);assert.ok(dirs.every(n=>n>500));const c=createDeck(seeded(5));assert.equal(new Set(Array.from({length:100},()=>c.next(0,true).kind)).size,4);
});
test('malformed map / ambiguous coordinate / forged opposite rejected',()=>{const q=questionFrom({kind:3,count:8,answer:1},seeded(1));assert.throws(()=>canonicalPrompt({...q,answer:5,choices:[5,1,2,3]}));assert.throws(()=>canonicalPrompt({...q,places:[q.places[0],q.places[0],...q.places.slice(2)]}));const o=questionFrom({kind:4,count:8,answer:3},seeded(1));assert.throws(()=>canonicalPrompt({...o,given:3}));});
test('preview and published root registration and approved transparent PNGs',()=>{const p=JSON.parse(fs.readFileSync('environments/preview.json')),prod=JSON.parse(fs.readFileSync('environments/production.json'));assert.ok(p.staticLocalGameIds.includes(GAME)&&p.visibilityGameIds.includes(GAME));assert.ok(!prod.gameIds.includes(GAME));assert.ok(fs.existsSync('games/compassDirections.html'));assert.match(fs.readFileSync('environment.js','utf8'),/"staticLocalGameIds":\[[^\]]*"compassDirections"/);assert.equal(fs.readFileSync('compass-directions-model.js','utf8'),fs.readFileSync('shared-src/site/compass-directions-model.js','utf8'));for(const at of [3,5,10,15,25]){const f=fs.readFileSync('shared-src/site/assets/compass-directions-titles/'+at+'.png');assert.equal(f.readUInt32BE(16),512);assert.equal(f.readUInt32BE(20),512);assert.equal(f[25],6);assert.deepEqual(fs.readFileSync('assets/compass-directions-titles/'+at+'.png'),f)}});
