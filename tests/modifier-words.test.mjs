import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {BANK,createDeck,canonicalPrompt,question,grade,hint,GAME} from '../shared-src/site/modifier-words-model.js';
test('102 authored sentences have distinct bunsetsu, exact dependency and progressive hints',()=>{
 assert.equal(BANK.length,102);assert.equal(new Set(BANK.map(q=>q.text)).size,102);
 for(const r of BANK){assert.ok([4,5].includes(r.parts.length));assert.equal(new Set(r.parts).size,r.parts.length);assert.equal(r.answer,r.parts[r.target]);const gap=r.target-r.modifier;assert.ok(r.kind===0?gap===1:r.kind===1?gap===2:r.kind===2?gap>=3:gap===1&&r.relation==='degree');assert.ok(r.kind!==3||r.parts[r.modifier].match(/とても|かなり/));
 for(let pos=0;pos<r.parts.length-1;pos++){const q=question(r,pos,()=>0.3);assert.equal(q.choices[pos],q.answer);assert.equal(new Set(q.choices).size,q.choices.length);assert.ok(!q.choices.includes(q.parts[q.modifier]));assert.equal(q.choices.filter(w=>grade(q.prompt,w)).length,1);assert.ok(hint(q,1).lines[0].includes(q.parts[q.modifier]));assert.equal(hint(q,2).lines.length,q.choices.length);assert.ok(hint(q,3).lines[0].includes(q.parts[q.modifier]+q.answer));}}
 assert.equal(grade({id:'fake'},'x'),false);assert.throws(()=>canonicalPrompt({id:'fake'}));
});
test('20,000 draws: exact 30/30/30/10 ratio and uniform position per number of choices, no repeat',()=>{
 let last;const deck=createDeck(),positions={3:[0,0,0],4:[0,0,0,0]},red=new Set(),target=new Set();
 for(let round=0;round<2000;round++){const count=[0,0,0,0];for(let i=0;i<10;i++){const q=deck.next();assert.notEqual(q.id,last);last=q.id;count[q.kind]++;positions[q.choices.length][q.choices.indexOf(q.answer)]++;red.add(q.modifier);target.add(q.target)}assert.deepEqual(count,[3,3,3,1]);}
 for(const a of Object.values(positions))assert.ok(Math.max(...a)-Math.min(...a)<=1);assert.ok(red.size>=3);assert.ok(target.size>=4);
});
test('wallet canonical grading, one-point and campaign cap, preserves other data',()=>{
 const ctx={window:{},structuredClone,ManabiModifierWordsQuestions:{canonicalPrompt,grade}};vm.runInNewContext(fs.readFileSync('shared-src/site/economy-core.js','utf8'),ctx);const c=ctx.window.ManabiEconomyCore||ctx.ManabiEconomyCore;let w=c.initial();w.balances.math=77;w.balances.japanese=21;w.owned=['icon-005'];
 for(const q of BANK){assert.equal(c.correct(GAME,c.canonicalPrompt(GAME,q),q.answer),true);assert.equal(c.correct(GAME,q,q.parts[q.modifier]),false)}
 for(let i=0;i<60;i++)w=c.reward(w,GAME,true,'2026-12-20',{multiplier:2,cap:50}).wallet;
 assert.equal(w.balances.japanese,71);assert.equal(w.balances.math,77);assert.deepEqual(w.owned,['icon-005']);assert.equal(w.daily.games[GAME],50);
 assert.equal(c.reward(w,GAME,false,'2026-12-21').granted,0);assert.equal(c.reward(w,GAME,true,'2026-12-21').granted,1);
});
test('five 512px RGBA approved images, review and approved production registry',()=>{
 const ctx={window:{}};vm.runInNewContext(fs.readFileSync('shared-src/site/profile-catalog.js','utf8'),ctx);const g=ctx.window.ManabiProfileCatalog.find(x=>x.id===GAME);assert.equal(g.subject,'japanese');assert.equal(g.rankingEnabled,false);assert.deepEqual(Array.from(g.titles,t=>t.at),[3,5,10,15,25]);for(const t of g.titles){const b=fs.readFileSync('shared-src/site/'+t.image);assert.equal(b.readUInt32BE(16),512);assert.equal(b.readUInt32BE(20),512);assert.equal(b[25],6);assert.deepEqual(b,fs.readFileSync('preview/'+t.image))}
 const config=JSON.parse(fs.readFileSync('environments/preview.json'));assert.equal(config.projectId,'manabi-game-landcheck');assert.ok(config.staticLocalGameIds.includes(GAME));assert.ok(config.visibilityGameIds.includes(GAME));const prod={window:{},location:{pathname:'/'}};vm.runInNewContext(fs.readFileSync('environment.js','utf8'),prod);assert.ok(prod.window.MANABI_BACKEND_CONFIG.staticLocalGameIds.includes(GAME));assert.equal(fs.existsSync('games/modifierWords.html'),true);
});
test('preview policy, hidden default and per-kind analysis isolate all data',()=>{
 const data=new Map();const win={MANABI_BACKEND_CONFIG:{mode:'preview',expectedProjectId:'manabi-game-landcheck',staticLocalGameIds:[GAME]},addEventListener(){},removeEventListener(){},dispatchEvent(){}};
 const ctx={window:win,localStorage:{getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v)},location:{href:'https://example.test/preview/games/modifierWords.html'},URL,Date,Event};
 vm.runInNewContext(fs.readFileSync('shared-src/site/modifier-words-preview.js','utf8'),ctx);const a=win.ManabiModifierWordsPreview;assert.equal(a.status(),'hidden');a.setPublished(true);assert.equal(a.status(),'published');a.setCampaign(true);assert.equal(a.policy().multiplier,2);a.setCampaign(false);assert.equal(a.policy().multiplier,1);a.record(3,false);a.record(3,true);a.play();assert.equal(a.analysis()[3].attempts,2);assert.equal(a.analysis()[3].correct,1);assert.equal(a.analysis().plays,1);assert.ok([...data.keys()].every(k=>k.startsWith('manabi_public_preview:modifierWords:')));
 const bad={...ctx,window:{MANABI_BACKEND_CONFIG:{...win.MANABI_BACKEND_CONFIG,mode:'production'}}};vm.runInNewContext(fs.readFileSync('shared-src/site/modifier-words-preview.js','utf8'),bad);assert.equal(bad.window.ManabiModifierWordsPreview,undefined);
});
test('production exactly matches approved art and sentences and isolates local records',()=>{
 for(const file of ['modifier-words-model.js','modifier-words.css',...[3,5,10,15,25].map(n=>'assets/modifier-words-titles/'+n+'.png')])assert.deepEqual(fs.readFileSync(file),fs.readFileSync('shared-src/site/'+file));
 const ctx={window:{},structuredClone,ManabiModifierWordsQuestions:{canonicalPrompt,grade}};vm.runInNewContext(fs.readFileSync('economy-core.js','utf8'),ctx);const c=ctx.window.ManabiEconomyCore||ctx.ManabiEconomyCore;let w=c.initial();w.balances.math=77;w.balances.japanese=21;w.owned=['icon-005'];for(let i=0;i<60;i++){const q=BANK[i%BANK.length];w=c.reward(w,GAME,c.correct(GAME,c.canonicalPrompt(GAME,q),q.answer),'2026-12-20',{multiplier:1,cap:50}).wallet}assert.equal(w.balances.japanese,71);assert.equal(w.balances.math,77);assert.deepEqual(w.owned,['icon-005']);
 const win={};vm.runInNewContext(fs.readFileSync('environment.js','utf8'),{window:win,location:{pathname:'/'}});assert.equal(win.MANABI_BACKEND_CONFIG.expectedProjectId,'manabi-game-land');assert.ok(!win.MANABI_BACKEND_CONFIG.managedVisibilityGameIds.includes(GAME));const d=new Map();win.manabiStorage={getItem:k=>d.get(k)||null,setItem:(k,v)=>d.set(k,v)};vm.runInNewContext(fs.readFileSync('modifier-words-production.js','utf8'),{window:win});const s=win.ManabiModifierWordsProduction;s.subscribe(x=>assert.equal(x,'published'));assert.equal(s.policy().multiplier,1);s.record(3,false);s.record(3,true);s.play();assert.deepEqual(JSON.parse(d.get('modifierWords:analysis')),{3:{attempts:2,correct:1},plays:1});
});
