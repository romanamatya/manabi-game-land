import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {BANK,PAIRS,TYPES,HINTS,createDeck,canonicalPrompt,question,grade,GAME} from '../shared-src/site/connecting-words-model.js';
test('all 90 curated questions have one exclusive answer with correct relation and hint',()=>{
 assert.equal(BANK.length,90);assert.equal(new Set(BANK.map(x=>x.text)).size,90);
 for(const r of BANK){assert.equal(r.text.split('（　　　）').length,2);assert.ok(PAIRS[r.kind].includes(r.answer));assert.equal(r.hint,HINTS[r.answer]);assert.ok(r.hint&&!r.hint.includes('正解は'));
 for(const pos of [0,1]){const q=question(r,pos);assert.equal(q.choices[pos],r.answer);assert.equal(new Set(q.choices).size,2);assert.equal(q.choices.filter(a=>grade(q.prompt,a)).length,1);}
 if(r.kind===0)assert.ok(!r.text.includes('。（　　　）'));if([1,2,3,4,6].includes(r.kind))assert.ok(r.text.includes('。（　　　）、'));if(r.kind===5)assert.match(r.text,/どちらか|一つ|一日|一回|一色/);if(r.kind===6)assert.match(r.text,/からです。$/);
 }
 assert.equal(grade({id:'bad'},'ので'),false);assert.throws(()=>canonicalPrompt({id:'bad'}));assert.equal(grade({id:BANK[0].id,answer:'ので'},'ので'),false);
});
test('20,000 generated questions preserve exact 25/25/10/10/10/10/10 proportions and unbiased position',()=>{
 let last;const deck=createDeck();
 for(let cycle=0;cycle<1000;cycle++){const counts=Array(7).fill(0),positions=[0,0];for(let i=0;i<20;i++){const q=deck.next();assert.notEqual(q.id,last);last=q.id;counts[q.kind]++;positions[q.choices.indexOf(q.answer)]++;}assert.deepEqual(counts,[5,5,2,2,2,2,2]);assert.deepEqual(positions,[10,10]);}
});
test('shared wallet canonical grading, wrong answer, 50 point cap, double campaign and other subjects preserved',()=>{
 const ctx={window:{},structuredClone,ManabiConnectingWordsQuestions:{canonicalPrompt,grade}};vm.runInNewContext(fs.readFileSync('shared-src/site/economy-core.js','utf8'),ctx);const c=ctx.window.ManabiEconomyCore||ctx.ManabiEconomyCore;let w=c.initial();w.balances.math=77;w.owned=['icon-005'];
 for(const q of BANK){assert.equal(c.correct(GAME,c.canonicalPrompt(GAME,q),q.answer),true);assert.equal(c.correct(GAME,q,PAIRS[q.kind].find(s=>s!==q.answer)),false)}
 for(let i=0;i<60;i++)w=c.reward(w,GAME,true,'2026-12-18',{multiplier:2,cap:50}).wallet;
 assert.equal(w.balances.japanese,50);assert.equal(w.balances.math,77);assert.deepEqual(w.owned,['icon-005']);assert.equal(w.daily.games[GAME],50);
 assert.equal(c.reward(w,GAME,false,'2026-12-19').granted,0);assert.equal(c.reward(w,GAME,true,'2026-12-19').granted,1);
 assert.throws(()=>c.canonicalPrompt(GAME,{id:'x'}));
});
test('approved title images are 512px RGBA and preview and released production registration',()=>{
 const ctx={window:{}};vm.runInNewContext(fs.readFileSync('shared-src/site/profile-catalog.js','utf8'),ctx);const g=ctx.window.ManabiProfileCatalog.find(g=>g.id===GAME);assert.equal(g.subject,'japanese');assert.equal(g.rankingEnabled,false);assert.deepEqual(Array.from(g.titles,t=>t.at),[3,5,10,15,25]);for(const t of g.titles){const b=fs.readFileSync('shared-src/site/'+t.image);assert.equal(b.readUInt32BE(16),512);assert.equal(b.readUInt32BE(20),512);assert.equal(b[25],6);assert.deepEqual(b,fs.readFileSync('preview/'+t.image))}
 const config=JSON.parse(fs.readFileSync('environments/preview.json'));assert.equal(config.projectId,'manabi-game-landcheck');assert.ok(config.staticLocalGameIds.includes(GAME));assert.ok(config.visibilityGameIds.includes(GAME));const prod=JSON.parse(fs.readFileSync('environments/production.json'));assert.ok(![...prod.gameIds,...prod.staticLocalGameIds].includes(GAME));assert.equal(fs.existsSync('games/connectingWords.html'),true);
});
test('preview settings fail closed, local campaign and analysis are isolated, no Firebase requests',()=>{
 const data=new Map();const win={MANABI_BACKEND_CONFIG:{mode:'preview',expectedProjectId:'manabi-game-landcheck',staticLocalGameIds:[GAME]},addEventListener(){},removeEventListener(){},dispatchEvent(){}};
 const ctx={window:win,localStorage:{getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)},location:{href:'https://example.test/preview/games/connectingWords.html'},URL,Date,Event};
 vm.runInNewContext(fs.readFileSync('shared-src/site/connecting-words-preview.js','utf8'),ctx);const a=win.ManabiConnectingWordsPreview;assert.equal(a.status(),'hidden');a.setPublished(true);assert.equal(a.status(),'published');a.setCampaign(true);assert.equal(a.policy().multiplier,2);a.setCampaign(false);assert.equal(a.policy().multiplier,1);a.record(0,false);a.record(0,true);a.play();assert.equal(a.analysis()[0].attempts,2);assert.equal(a.analysis()[0].correct,1);assert.equal(a.analysis().plays,1);assert.ok([...data.keys()].every(k=>k.startsWith('manabi_public_preview:connectingWords:')));
 const bad={...ctx,window:{MANABI_BACKEND_CONFIG:{...win.MANABI_BACKEND_CONFIG,mode:'production'}}};vm.runInNewContext(fs.readFileSync('shared-src/site/connecting-words-preview.js','utf8'),bad);assert.equal(bad.window.ManabiConnectingWordsPreview,undefined);
});

test('released production uses the approved 90 questions, art, and canonical wallet without Firebase writes',()=>{
 for(const file of ['connecting-words-model.js','connecting-words.css',...[3,5,10,15,25].map(n=>'assets/connecting-words-titles/'+n+'.png')])assert.deepEqual(fs.readFileSync(file),fs.readFileSync('shared-src/site/'+file));
 const ctx={window:{},structuredClone,ManabiConnectingWordsQuestions:{canonicalPrompt,grade}};
 vm.runInNewContext(fs.readFileSync('economy-core.js','utf8'),ctx);const c=ctx.window.ManabiEconomyCore||ctx.ManabiEconomyCore;let w=c.initial();w.balances.math=83;w.balances.japanese=41;w.owned=['icon-005'];
 for(let i=0;i<60;i++){const q=BANK[i%BANK.length];w=c.reward(w,GAME,c.correct(GAME,c.canonicalPrompt(GAME,q),q.answer),'2026-12-18',{multiplier:1,cap:50}).wallet}
 assert.equal(w.balances.japanese,91);assert.equal(w.balances.math,83);assert.deepEqual(w.owned,['icon-005']);assert.equal(w.daily.games[GAME],50);
 const win={};vm.runInNewContext(fs.readFileSync('environment.js','utf8'),{window:win,location:{pathname:'/'}});assert.ok(win.MANABI_BACKEND_CONFIG.staticLocalGameIds.includes(GAME));assert.ok(!win.MANABI_BACKEND_CONFIG.managedVisibilityGameIds.includes(GAME));assert.equal(win.MANABI_BACKEND_CONFIG.expectedProjectId,'manabi-game-land');
 const data=new Map();win.manabiStorage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)};
 vm.runInNewContext(fs.readFileSync('connecting-words-production.js','utf8'),{window:win});const set=win.ManabiConnectingWordsProduction;set.subscribe(s=>assert.equal(s,'published'));assert.equal(set.policy().multiplier,1);set.record(5,false);set.record(5,true);set.play();assert.deepEqual(JSON.parse(data.get('connectingWords:analysis')),{5:{attempts:2,correct:1},plays:1});
});
