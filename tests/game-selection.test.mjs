import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {visibilityState,renderGameState,bindGameAvailability} from '../shared-src/site/game-selection-model.js';

function card(){
 const play={disabled:true,textContent:'確認中…',attrs:{},setAttribute(name,value){this.attrs[name]=value}};
 const badge={hidden:true,textContent:''},ranking={href:'ranking.html?game=keisan',textContent:'ランキング'};
 return {dataset:{gameCard:'keisan'},play,badge,ranking,querySelector(selector){return selector==='[data-game-play]'?play:selector==='[data-game-status]'?badge:null}};
}

test('visibility state uses only explicit publication and fails closed for missing or uncertain records',()=>{
 assert.equal(visibilityState(null),'unknown');assert.equal(visibilityState({}),'unknown');assert.equal(visibilityState({status:'published'}),'published');
 assert.equal(visibilityState({status:'preparing'}),'preparing');assert.equal(visibilityState({status:'hidden'}),'hidden');
 assert.equal(visibilityState({published:false}),'hidden');assert.equal(visibilityState({published:true}),'published');assert.equal(visibilityState({status:'surprise'}),'unknown');
 assert.equal(visibilityState({status:'hidden'},{fromCache:true}),'checking');assert.equal(visibilityState(null,{error:true}),'unknown');
});

test('play control follows publication state while the ranking link remains available',()=>{
 const c=card();renderGameState(c,'published');assert.equal(c.play.disabled,false);assert.equal(c.play.textContent,'プレイ');assert.equal(c.badge.hidden,true);
 const rankingBefore={...c.ranking};renderGameState(c,'preparing');assert.equal(c.play.disabled,true);assert.match(c.play.textContent,/×/);assert.equal(c.badge.textContent,'公開準備中');assert.deepEqual(c.ranking,rankingBefore);
 renderGameState(c,'hidden');assert.equal(c.play.disabled,true);assert.match(c.play.textContent,/×/);assert.equal(c.badge.textContent,'非公開');
 renderGameState(c,'unknown');assert.equal(c.play.disabled,true);assert.equal(c.badge.textContent,'公開状態を確認できません');
 renderGameState(c,'published');assert.equal(c.play.disabled,false);assert.equal(c.badge.hidden,true);
});


test('live visibility updates disable and restore only the play control',async()=>{
 const c=card();let update,fail,disposed=false;
 const binding=bindGameAvailability(c,{enabled:true,settings:{subscribeGame(id,onValue,onError){assert.equal(id,'keisan');update=onValue;fail=onError;return ()=>{disposed=true}}}});
 await binding.ready;update({exists:()=>true,data:()=>({status:'preparing'}),metadata:{fromCache:false}});
 assert.equal(c.play.disabled,true);assert.equal(c.badge.textContent,'公開準備中');
 update({exists:()=>true,data:()=>({status:'hidden'}),metadata:{fromCache:false}});assert.equal(c.badge.textContent,'非公開');
 update({exists:()=>true,data:()=>({status:'published'}),metadata:{fromCache:false}});assert.equal(c.play.disabled,false);assert.equal(c.play.textContent,'プレイ');
 fail();assert.equal(c.play.disabled,true);assert.equal(c.badge.textContent,'公開状態を確認できません');
 binding.dispose();assert.equal(disposed,true);
});

test('preview selection pages keep every listed game and separate play from ranking',async()=>{
 for(const file of ['japanese.html','social.html','language.html']){
  const html=await readFile(new URL('../shared-src/site/'+file,import.meta.url),'utf8');
  const cards=[...html.matchAll(/<article class="card game-card" data-game-card="([^"]+)">([\s\S]*?)<\/article>/g)];
  assert.ok(cards.length>0,file);
  for(const [,id,body] of cards){
   assert.match(body,new RegExp('data-game-id="'+id+'"'),file+':'+id);
   assert.match(body,/data-game-play[^>]*disabled/,file+':disabled-until-state-known');
   if(id==='suichoku')assert.match(body,/ranking\.html\?game=suichoku/,file+':shared-ranking-link');
   else assert.match(body,/href="(?:ranking\.html\?game=[^"]+|summary-ranking\.html)"/,file+':ranking-link');
  }
 }
});

test('every production and shared game-selection page loads the Firebase session before the settings reader',async()=>{
 for(const file of ['../math-calculation.html','../japanese.html','../social.html','../language.html','../shared-src/site/math-calculation.html','../shared-src/site/japanese.html','../shared-src/site/social.html','../shared-src/site/language.html']){
  const html=await readFile(new URL(file,import.meta.url),'utf8');
  assert.match(html,/game-selection\.js/,file+': game picker is present');
  const session=html.indexOf('public-firebase-session.js'),settings=html.indexOf('public-admin-settings.js'),picker=html.indexOf('game-selection.js');
  assert.ok(session>=0&&settings>session&&picker>settings,file+': session broker must load before settings and game picker');
 }
});

test('a missing settings document stays unknown on the game picker instead of appearing public',async()=>{
 const c=card(),binding=bindGameAvailability(c,{enabled:true,settings:{subscribeGame(id,onValue){onValue({exists:()=>false,data:()=>null,metadata:{fromCache:false}});return ()=>{}}}});
 await binding.ready;assert.equal(c.play.disabled,true);assert.equal(c.badge.textContent,'公開状態を確認できません');binding.dispose();
});


test('production subject pages expose play and title collection',async()=>{
 for(const file of ['japanese.html','social.html','language.html']){
  const html=await readFile(new URL('../'+file,import.meta.url),'utf8');
  const cards=[...html.matchAll(/<article class="card game-card" data-game-card="([^"]+)"(?: hidden)?>([\s\S]*?)<\/article>/g)];
  assert.ok(cards.length>0,file);assert.match(html,/src="game-selection\.js\?v=(?:title-collection-production-v1|connecting-words-release-v1|modifier-words-release-v1|world-flags-release-v1|compass-release-v1|visibility-recovery-v1)"/);
  for(const [,id,body] of cards){assert.match(body,new RegExp('data-game-id="'+id+'"'));assert.match(body,/data-game-play[^>]*disabled/);assert.doesNotMatch(body,/data-game-ranking/);}
 }
});

test('production keeps the 2-minute challenge and direct URL guard',async()=>{
 const navigation=await readFile(new URL('../math-navigation.js',import.meta.url),'utf8');
 assert.ok(navigation.includes("games:['keisan','distribution','distribution2','exchangeAssociation','multiplicationProperties','shapeExpressions','keisanSummary']"));
 assert.ok(navigation.includes("id:'geometry',name:'四角形・垂直と平行'"));
 assert.ok(navigation.includes("page:'math-geometry.html',games:['suichoku','parallelPair']"));
 assert.ok(navigation.includes("id==='keisanSummary'?'summary-ranking.html':'ranking.html?game='"));
 assert.ok(navigation.includes("play.dataset.gameHref=testLink('games/'+id+'.html')"));
 assert.ok(navigation.includes("rank.href=testLink(id==='keisanSummary'?'summary-ranking.html':'ranking.html?game='+id)"))
 const settings=await readFile(new URL('../shared-src/site/public-admin-settings.js',import.meta.url),'utf8');
 const gate=await readFile(new URL('../shared-src/site/public-game-availability.js',import.meta.url),'utf8');
 assert.ok(!settings.includes('document.documentElement.inert=true'));assert.ok(settings.includes("read('gameSettings',gameId)"));assert.ok(settings.includes('subscribeGame(id,onValue,onError)'));
 assert.ok(gate.includes("const EXEMPT='a[href],header,nav,aside,#challenge120Gate,#challenge120Status,#publicGameAccessStatus"));
});

test('math navigation renders the two parallel units and keeps vertical only in geometry',async()=>{
 const source=await readFile(new URL('../math-navigation.js',import.meta.url),'utf8');
 function render(unitId){class Element{constructor(tag){this.tagName=tag;this.children=[];this.dataset={};this.className='';this.href='';this.textContent='';this.classList={add:name=>{this.className+=' '+name}}}append(...nodes){this.children.push(...nodes)}setAttribute(k,v){this[k]=v}}const root=new Element('section'),document={body:{dataset:{unit:unitId}},getElementById:()=>root,createElement:tag=>new Element(tag),querySelectorAll:()=>[]},location={href:'https://example.test/math.html'},window={ManabiProfileCatalog:[],ManabiGameSelection:{initialize(){}}};const vmContext={document,location,window,URL,URLSearchParams,Object,Array};return import('node:vm').then(({runInNewContext})=>{runInNewContext(source,vmContext);return root})}
 const chooser=await render('');assert.equal(chooser.children.length,2);assert.deepEqual(chooser.children.map(x=>x.children[0].href),['math-calculation.html','math-geometry.html']);assert.deepEqual(chooser.children.map(x=>x.children[0].children[0].textContent),['計算のきまり','四角形・垂直と平行']);
 const calculation=await render('calculation');assert.ok(!calculation.children.some(x=>['suichoku','parallelPair'].includes(x.dataset.gameCard)));
 const geometry=await render('geometry');assert.deepEqual(geometry.children.map(x=>x.dataset.gameCard),['suichoku','parallelPair']);assert.equal(geometry.children[0].children[0].children[0].textContent,'垂直を見つけよう！');
 const calcPage=await readFile(new URL('../math-calculation.html',import.meta.url),'utf8'),geometryPage=await readFile(new URL('../math-geometry.html',import.meta.url),'utf8');assert.match(calcPage,/data-unit="calculation"/);assert.match(geometryPage,/data-unit="geometry"/);
});

test('released cards stay visible while checking, but never playable without server confirmation',async()=>{
 const c=card();let value,fail;
 const binding=bindGameAvailability(c,{enabled:true,publishedOnly:true,showUnconfirmed:true,retryDelays:[],settings:{subscribeGame(id,onValue,onError){value=onValue;fail=onError;return ()=>{}}}});
 assert.equal(c.hidden,false);assert.equal(c.play.disabled,true);
 await binding.ready;
 value({exists:()=>true,data:()=>({status:'published'}),metadata:{fromCache:true}});
 assert.equal(c.play.disabled,true);assert.equal(c.hidden,false);
 value({exists:()=>true,data:()=>({status:'published'}),metadata:{fromCache:false}});
 assert.equal(c.play.disabled,false);
 value({exists:()=>true,data:()=>({status:'hidden'}),metadata:{fromCache:false}});
 assert.equal(c.hidden,true);assert.equal(c.play.disabled,true);
 fail();assert.equal(c.hidden,true);assert.equal(c.play.disabled,true);
 binding.dispose();
});
test('temporary subscription failure retries and recovers automatically without enabling stale callbacks',async()=>{
 const c=card(),calls=[];let stops=0;
 const binding=bindGameAvailability(c,{enabled:true,hideHidden:true,showUnconfirmed:true,retryDelays:[1],settings:{subscribeGame(id,onValue,onError){calls.push({onValue,onError});return ()=>{stops++}}}});
 await binding.ready;calls[0].onError(Error('network'));
 assert.equal(c.dataset.gameAvailability,'unknown');assert.equal(c.hidden,false);assert.equal(c.play.disabled,true);
 await new Promise(resolve=>setTimeout(resolve,20));
 assert.equal(calls.length,2);assert.equal(stops,1);
 calls[0].onValue({exists:()=>true,data:()=>({status:'published'})});
 assert.equal(c.play.disabled,true);
 calls[1].onValue({exists:()=>true,data:()=>({status:'published'}),metadata:{fromCache:false}});
 assert.equal(c.play.disabled,false);
 await binding.retry();assert.equal(c.play.disabled,true);assert.equal(calls.length,3);
 binding.dispose();assert.equal(stops,3);
});
test('a slow or cached-only response becomes unknown, and later server confirmation recovers',async()=>{
 const c=card();let value;
 const binding=bindGameAvailability(c,{enabled:true,showUnconfirmed:true,publishedOnly:true,timeoutMs:5,settings:{subscribeGame(id,onValue){value=onValue;return ()=>{}}}});
 await binding.ready;
 await new Promise(resolve=>setTimeout(resolve,20));assert.equal(c.dataset.gameAvailability,'unknown');assert.equal(c.play.disabled,true);
 value({exists:()=>true,data:()=>({status:'published'}),metadata:{fromCache:false}});
 assert.equal(c.play.disabled,false);
 binding.dispose();
});
test('picker owns visibility, title decoration does not run a competing settings subscription, and cached navigation rechecks',async()=>{
 for(const folder of ['../','../shared-src/site/']){
  const picker=await readFile(new URL(folder+'game-selection.js',import.meta.url),'utf8');
  const titles=await readFile(new URL(folder+'title-collection.js',import.meta.url),'utf8');
  assert.match(picker,/pageshow[\s\S]*?event\.persisted\)recheck\(true\)/);
  assert.match(titles,/if \(!window\.ManabiGameSelection\) \{[\s\S]*?card\.hidden = status !== 'published'/);
  assert.match(titles,/!window\.ManabiGameSelection \|\| document\.querySelector/);
 }
});
