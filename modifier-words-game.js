import {GAME,createDeck,grade,canonicalPrompt,hint} from './modifier-words-model.js?v=modifier-words-release-v1';
globalThis.ManabiModifierWordsQuestions={grade,canonicalPrompt};
const $=id=>document.getElementById(id),storage=window.manabiStorage,economy=window.ManabiEconomy,core=window.ManabiChallenge120Core,settings=window.ManabiModifierWordsProduction,catalog=window.ManabiProfileCatalog?.find(g=>g.id===GAME);
if(settings&&catalog&&economy&&core){
 const key='mgl_'+GAME,ck='mgl_challenge120_v1:'+GAME,read=(k,f)=>{try{return JSON.parse(storage.getItem(k))??f}catch{return f}};
 const record=read(key,{best:0,streak:0,titles:[]});record.best=Math.max(0,Number(record.best)||0);record.streak=Math.max(0,Number(record.streak)||0);record.titles=Array.isArray(record.titles)?record.titles:[];
 record.titles=[...new Set([...record.titles,...catalog.titles.filter(t=>record.best>=t.at).map(t=>t.id)])];
 let challenge=read(ck,null);if(challenge?.game!==GAME||challenge.protocol!==core.PROTOCOL)challenge=core.fresh(GAME);challenge=core.unlock(challenge,record.best>=25||record.titles.includes(GAME+':25'));
 let deck=createDeck(),q,score,visible=false,locked=true,token=0,number=0,challenging=challenge.phase==='running',wall=Date.now(),mono=performance.now(),earned=0,attempts=0;
 const art=new Map();
 for(const t of [...catalog.titles].reverse()){const li=document.createElement('li'),img=document.createElement('img'),name=document.createElement('span'),n=document.createElement('small');img.src='../'+t.image;img.alt='';name.textContent=t.name;n.textContent=t.at+'問';name.append(n);li.append(img,name);$('titles').append(li);art.set(t.id,li)}
 const stat=()=>{$('streak').textContent=challenging?challenge.streak:record.streak;$('best').textContent=record.best;$('points').textContent=economy.balance(GAME);$('earned').textContent=earned;$('challenge-menu').hidden=!visible||!challenge.unlocked||challenging;for(const t of record.titles)art.get(t)?.classList.add('earned')};
 function save(){storage.setItem(key,JSON.stringify(record));storage.setItem(ck,JSON.stringify(challenge));window.dispatchEvent(new Event('manabi-local-record-change'));stat()}
 function showVerdict(ok){$('verdict').textContent=ok?'○':'×';$('verdict').classList.toggle('wrong',!ok);$('verdict').hidden=false}
 function lock(v){locked=v;for(const b of $('choices').children)b.disabled=v}
 function gate(){token++;lock(true);$('verdict').hidden=true;$('playing').hidden=true;$('gate').hidden=false;$('gate-title').textContent=challenge.phase==='ended'?'120秒チャレンジ終了':'120秒チャレンジ';$('gate-message').textContent=challenge.phase==='ended'?'今回の最高 '+challenge.attemptBest+'問':'120秒で何問正解できるかな？';$('clock').textContent=challenge.phase==='ended'?'チャレンジ終了':'練習・時間制限なし';stat()}
 function clock(){if(!visible||!challenging||challenge.phase!=='running')return;const time=core.clock(challenge,Date.now(),performance.now()-mono,wall);challenge=core.settle(challenge,time.now,time.rollback);if(challenge.phase==='ended'){save();gate()}else $('clock').textContent='残り '+core.format(challenge.deadline-challenge.lastWall)}
 function after(ms,fn){const t=token;setTimeout(()=>{if(t===token&&visible){clock();if(t===token)fn()}},ms)}
 function next(){if(!visible)return;token++;q=deck.next();score=economy.begin(GAME,q.prompt);$('number').textContent='第'+(++number)+'問';attempts=0;$('sentence').replaceChildren(...q.parts.map((word,i)=>{const span=document.createElement('span');span.className='bunsetsu';if(i===q.modifier)span.classList.add('modifier');span.textContent=word+(i===q.parts.length-1?'。':'');return span}));$('hint').dataset.empty='true';$('hint').replaceChildren();$('verdict').hidden=true;$('playing').hidden=false;$('gate').hidden=true;$('choices').replaceChildren(...q.choices.map((word,i)=>{const b=document.createElement('button');b.type='button';const letter=document.createElement('span');letter.className='choice-letter';letter.textContent='ABCD'[i];const label=document.createElement('span');label.textContent=word;b.append(letter,label);b.dataset.choice=word;b.setAttribute('aria-label','ABCD'[i]+' '+word);b.addEventListener('click',()=>answer(word));return b}));lock(false);if(!challenging)$('clock').textContent='練習・時間制限なし';stat()}
 function answer(word){
  if(locked||!visible||$('playing').hidden||!q.choices.includes(word))return;
  clock();if(locked||$('playing').hidden)return;
  lock(true);const ok=grade(q.prompt,word);settings.record(q.kind,ok);showVerdict(ok);
  if(!ok){record.streak=0;if(challenging)challenge.streak=0;save();attempts++;const h=hint(q,attempts),heading=document.createElement('strong');heading.textContent=h.heading;$('hint').dataset.empty='false';$('hint').replaceChildren(heading,...h.lines.map(line=>{const p=document.createElement('p');p.textContent=line;return p}));after(500,()=>{$('verdict').hidden=true;lock(false)});return}
  if(challenging){const r=core.answer(challenge,core.issue(challenge,score.id),true,challenge.lastWall);if(!r.accepted){gate();return}challenge=r.state}else record.streak++;
  const streak=challenging?challenge.streak:record.streak,previous=new Set(record.titles);
  record.best=Math.max(record.best,streak);record.titles=[...new Set([...record.titles,...catalog.titles.filter(t=>record.best>=t.at).map(t=>t.id)])];challenge=core.unlock(challenge,record.best>=25);save();
  score.__mglCelebrationHandled=true;score.policy=settings.policy();
  const dayUsed=()=>{const w=economy.snapshot();return w.daily.date===economy.core.dayKey()?Number(w.daily.games[GAME])||0:0};const old=dayUsed();void economy.answer(score,word).then(()=>{earned+=Math.max(0,dayUsed()-old);stat()}).catch(()=>{});
  const title=catalog.titles.find(t=>t.at===streak&&!previous.has(t.id));
  after(500,()=>{if(title){$('verdict').hidden=true;window.ManabiCelebrations?.showTitle(title);after(1000,next)}else next()});
 }
 $('challenge-menu').onclick=()=>{if(!locked&&challenge.unlocked)gate()};
 $('challenge-start').onclick=()=>{if(!visible||!challenge.unlocked||!['waiting','ended'].includes(challenge.phase))return;wall=Date.now();mono=performance.now();challenge=core.start(challenge,wall,economy.begin(GAME,{}).id,'local');challenge.streak=0;challenge.attemptBest=0;challenging=true;save();next();clock()};
 $('practice').onclick=()=>{if(!visible)return;if(challenge.phase==='running'){challenge=core.settle(challenge,challenge.deadline)}challenging=false;record.streak=0;save();next()};
 window.addEventListener('manabi-economy-change',stat);
 const dispose=settings.subscribe(s=>{visible=s==='published';$('access').hidden=visible;if(!visible){token++;lock(true);$('playing').hidden=true;$('gate').hidden=true;$('verdict').hidden=true;stat()}else if($('playing').hidden&&$('gate').hidden){settings.play();next();clock()}});
 const timer=setInterval(clock,250);window.addEventListener('pagehide',()=>{clearInterval(timer);dispose()},{once:true});
}
