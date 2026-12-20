import {GAME,BY_CODE,COUNTRIES,REGIONS,createDeck,grade,canonicalPrompt,hint} from './world-flags-model.js?v=84f3db5ea087';
globalThis.ManabiWorldFlagsQuestions={grade,canonicalPrompt};
const $=id=>document.getElementById(id),storage=window.manabiStorage,economy=window.ManabiEconomy,settings=window.ManabiWorldFlagsPreview,catalog=window.ManabiProfileCatalog?.find(g=>g.id===GAME);
const path=code=>'../assets/world-flags/'+code.toLowerCase()+'.svg';
if(settings&&catalog&&economy){
 const key='mgl_'+GAME,ck='mgl_worldFlags_challenge_v1',read=(k,f)=>{try{return JSON.parse(storage.getItem(k))??f}catch{return f}};
 const record=read(key,{best:0,streak:0,titles:[],weak:{},level:1,challengeBest:0});record.best=Math.max(0,Number(record.best)||0);record.streak=Math.max(0,Number(record.streak)||0);record.weak=record.weak||{};record.titles=[...new Set([...(Array.isArray(record.titles)?record.titles:[]),...catalog.titles.filter(t=>record.best>=t.at).map(t=>t.id)])];
 const unlocked=level=>record.best>=[0,0,10,15,25][level]||record.titles.includes(GAME+':'+[0,0,10,15,25][level]);
 let level=[1,2,3].includes(record.level)&&unlocked(record.level)?record.level:1;
 let challenge=read(ck,null),challenging=challenge?.phase==='running',deck=createDeck(challenging?4:level,record.weak,Math.random,record.last,challenge?.used||[]),q,score,visible=false,locked=true,token=0,number=0,earned=0,attempts=0;
 let wall=Date.now(),mono=performance.now();
 const art=new Map();
 for(const t of [...catalog.titles].reverse()){const li=document.createElement('li'),img=document.createElement('img'),name=document.createElement('span'),n=document.createElement('small');img.src='../'+t.image;img.alt='';name.textContent=t.name;n.textContent=t.at+'問';name.append(n);li.append(img,name);$('titles').append(li);art.set(t.id,li)}
 function stat(){$('streak').textContent=challenging?challenge.streak:record.streak;$('best').textContent=record.best;$('points').textContent=economy.balance(GAME);$('earned').textContent=earned;$('challenge-best').textContent='120秒 最多正解 '+(record.challengeBest||0)+'問';$('challenge-menu').hidden=!visible||!unlocked(4)||challenging;for(const t of record.titles)art.get(t)?.classList.add('earned');for(const b of $('levels').children){const n=Number(b.dataset.level);b.disabled=locked||challenging||!unlocked(n);b.setAttribute('aria-pressed',String(level===n));b.title=unlocked(n)?'':(n===2?'10':'15')+'問連続正解で解放'}}
 function save(){storage.setItem(key,JSON.stringify(record));if(challenge)storage.setItem(ck,JSON.stringify(challenge));window.dispatchEvent(new Event('manabi-local-record-change'));stat()}
 function lock(v){locked=v;for(const b of $('choices').children)b.disabled=v;stat()}
 function verdict(ok){$('verdict').textContent=ok?'○':'×';$('verdict').classList.toggle('wrong',!ok);$('verdict').hidden=false}
 function gate(finished=false){token++;lock(true);$('verdict').hidden=true;$('playing').hidden=true;$('gate').hidden=false;$('gate-title').textContent=finished?'120秒チャレンジ終了':'120秒チャレンジ';$('gate-message').textContent=finished?'今回の正解 '+challenge.total+'問 ／ 最高記録 '+record.challengeBest+'問':'世界195か国から、120秒で何問正解できるかな？';$('clock').textContent=finished?'チャレンジ終了':'練習・時間制限なし';stat()}
 function finish(){if(challenge.phase!=='running')return;challenge.phase='ended';record.challengeBest=Math.max(record.challengeBest||0,challenge.total);save();gate(true)}
 function clock(){if(!visible||!challenging||challenge.phase!=='running')return;const now=Math.max(Date.now(),wall+performance.now()-mono,challenge.lastWall||0);if(Date.now()+2000<(challenge.lastWall||0)||now>=challenge.deadline){finish();return}challenge.lastWall=now;const s=Math.ceil((challenge.deadline-now)/1000);$('clock').textContent='残り '+Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
 function after(ms,fn){const t=token;setTimeout(()=>{if(t===token&&visible){clock();if(t===token)fn()}},ms)}
 function next(){if(!visible)return;token++;q=deck.next();if(!q){finish();return}record.last=q.code;if(challenging){challenge.used.push(q.code);save()}score=economy.begin(GAME,q);$('number').textContent=challenging?'正解 '+challenge.total+'問':'第'+(++number)+'問';$('mode').textContent=challenging?'120秒チャレンジ・全195か国':'レベル'+level;attempts=0;$('flag').src=path(q.code);$('hint').dataset.empty='true';$('hint').textContent='';$('verdict').hidden=true;$('playing').hidden=false;$('gate').hidden=true;$('levels').hidden=challenging;$('choices').replaceChildren(...q.choices.map(code=>{const b=document.createElement('button');b.type='button';b.textContent=BY_CODE[code].name;b.dataset.choice=code;b.onclick=()=>answer(code);return b}));lock(false);if(!challenging)$('clock').textContent='練習・時間制限なし';stat()}
 async function answer(code){
  if(locked||!visible||$('playing').hidden||!q.choices.includes(code)||$('atlas').open||$('zoom').open)return;clock();if(locked||$('playing').hidden)return;
  lock(true);const ok=grade(q,code);settings.record(challenging?'challenge':'level'+level,ok);verdict(ok);
  if(!ok){record.streak=0;if(challenging)challenge.streak=0;record.weak[q.code]=Math.min(3,(record.weak[q.code]||0)+1);save();attempts++;$('hint').dataset.empty='false';$('hint').textContent=challenging||attempts>=2?'正しい国名は「'+BY_CODE[q.code].name+'」だよ。':hint(q.code);after(challenging?1100:500,()=>{if(challenging)next();else{$('verdict').hidden=true;lock(false)}});return}
  if(challenging){challenge.streak++;challenge.total++;record.challengeBest=Math.max(record.challengeBest||0,challenge.total)}else record.streak++;
  if(record.weak[q.code])record.weak[q.code]--;
  const streak=challenging?challenge.streak:record.streak,previous=new Set(record.titles);
  if(!challenging)record.best=Math.max(record.best,streak);record.titles=[...new Set([...record.titles,...catalog.titles.filter(t=>record.best>=t.at).map(t=>t.id)])];save();
  score.__mglCelebrationHandled=true;score.policy=settings.policy();const dayUsed=()=>{const w=economy.snapshot();return w.daily.date===economy.core.dayKey()?Number(w.daily.games[GAME])||0:0};const old=dayUsed();const claim=economy.answer(score,code).then(()=>{earned+=Math.max(0,dayUsed()-old);stat()}).catch(()=>{$('hint').dataset.empty='false';$('hint').textContent='ポイントの保存を確認できませんでした。'});
  const title=catalog.titles.find(t=>t.at===streak&&!previous.has(t.id));
  after(500,()=>{if(title){$('verdict').hidden=true;window.ManabiCelebrations?.showTitle(title);after(1000,next)}else next()});await claim;
 }
 for(const b of $('levels').children)b.onclick=()=>{const n=Number(b.dataset.level);if(locked||challenging||!unlocked(n)||level===n)return;level=n;record.level=level;deck=createDeck(level,record.weak,Math.random,record.last);save();next()};
 $('challenge-menu').onclick=()=>{if(!locked&&unlocked(4))gate()};
 $('challenge-start').onclick=()=>{if(!visible||!unlocked(4))return;wall=Date.now();mono=performance.now();challenge={phase:'running',deadline:wall+120000,lastWall:wall,total:0,streak:0,used:[]};challenging=true;deck=createDeck(4,record.weak,Math.random,record.last);save();next();clock()};
 $('practice').onclick=()=>{if(!visible)return;challenging=false;deck=createDeck(level,record.weak,Math.random,record.last);next();save()};
 function atlas(region='すべて'){for(const b of $('regions').children)b.setAttribute('aria-pressed',String(b.textContent===region));const list=COUNTRIES.filter(c=>region==='すべて'||c.region===region);$('atlas-count').textContent=list.length+'か国';$('atlas-grid').replaceChildren(...list.map(c=>{const b=document.createElement('button'),im=document.createElement('img'),label=document.createElement('span');im.src=path(c.code);im.loading='lazy';im.alt='';label.textContent=c.name;b.append(im,label);b.onclick=()=>{$('zoom-name').textContent=c.name;$('zoom-flag').src=path(c.code);$('zoom-flag').alt=c.name+'の国旗';$('zoom').showModal()};return b}));$('atlas').scrollTop=0}
 for(const region of ['すべて',...REGIONS]){const b=document.createElement('button');b.textContent=region;b.onclick=()=>atlas(region);$('regions').append(b)}
 $('atlas-open').onclick=()=>{if(!visible)return;atlas();$('atlas').showModal()};$('atlas-close').onclick=()=>$('atlas').close();$('zoom-close').onclick=()=>$('zoom').close();
 window.addEventListener('manabi-economy-change',stat);
 const dispose=settings.subscribe(s=>{visible=s==='published';$('access').hidden=visible;$('atlas-open').hidden=!visible;if(!visible){token++;lock(true);$('playing').hidden=true;$('gate').hidden=true;$('verdict').hidden=true;if($('zoom').open)$('zoom').close();if($('atlas').open)$('atlas').close()}else if($('playing').hidden&&$('gate').hidden){settings.play();clock();if($('gate').hidden)next()}stat()});
 const timer=setInterval(clock,200);window.addEventListener('pagehide',()=>{clearInterval(timer);dispose()},{once:true});
}
