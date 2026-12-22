import {GAME,GOAL,DIRECTIONS,VECTORS,CARDINAL,ALL,PLACES,createDeck,grade,canonicalPrompt,hint} from './compass-directions-model.js?v=compass-release-v1';
window.ManabiCompassDirectionsQuestions={grade,canonicalPrompt};
const $=id=>document.getElementById(id),storage=window.manabiStorage,economy=window.ManabiEconomy,settings=window.ManabiCompassDirectionsProduction,catalog=window.ManabiProfileCatalog?.find(g=>g.id===GAME);
if(settings&&catalog&&economy){
 const key='mgl_'+GAME,ck='mgl_compassDirections_challenge_v1',read=(k,f)=>{try{return JSON.parse(storage.getItem(k))??f}catch{return f}};
 const record=read(key,{best:0,streak:0,titles:[],challengeBest:0});record.best=Math.max(0,Number(record.best)||0);record.streak=Math.max(0,Number(record.streak)||0);record.challengeBest=Math.max(0,Number(record.challengeBest)||0);record.titles=[...new Set([...(Array.isArray(record.titles)?record.titles:[]),...catalog.titles.filter(t=>record.best>=t.at).map(t=>t.id)])];
 const unlocked=()=>record.best>=GOAL||record.titles.includes(GAME+':'+GOAL);
 let challenge=read(ck,null),challenging=unlocked()&&challenge?.phase==='running',deck=createDeck(Math.random,Number.isInteger(record.last)?record.last:-1),q,score,visible=false,locked=true,token=0,earned=0,attempts=0;
 let wall=Date.now(),mono=performance.now(),art=new Map();
 const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
 for(const t of [...catalog.titles].reverse()){const li=el('li'),img=el('img'),name=el('span',null,t.name);img.src='../'+t.image;img.alt='';name.append(el('small',null,t.at+'問'));li.append(img,name);$('titles').append(li);art.set(t.id,li)}
 function stat(){$('streak').textContent=challenging?challenge.streak:record.streak;$('best').textContent=record.best;$('points').textContent=economy.balance(GAME);$('earned').textContent=earned;$('challenge-best').textContent='120秒 最多正解 '+record.challengeBest+'問';$('challenge-menu').hidden=!visible||!unlocked()||challenging;for(const t of record.titles)art.get(t)?.classList.add('earned')}
 function save(){storage.setItem(key,JSON.stringify(record));if(challenge)storage.setItem(ck,JSON.stringify(challenge));window.dispatchEvent(new Event('manabi-local-record-change'));stat()}
 function lock(v){locked=v;document.querySelectorAll('#visual button,#choices button').forEach(b=>b.disabled=v);$('challenge-menu').disabled=v;stat()}
 function verdict(ok){$('verdict').textContent=ok?'○':'×';$('verdict').classList.toggle('wrong',!ok);$('verdict').hidden=false}
 function compass(mode,selected=-1,highlight=-1,count=8){
  const box=el('div','compass'+(mode==='labels'?' labelled':''));box.append(el('span','north-mark','北 ↑'));
  if(mode==='pointer'||mode==='opposite'){const arrow=el('span','center-arrow','↑');arrow.style.setProperty('--angle',selected*45+'deg');arrow.setAttribute('aria-hidden','true');box.append(arrow);return box;}
  for(const d of (count===4?CARDINAL:ALL)){
   const [x,y]=VECTORS[d],b=el(mode==='tap'?'button':'span','dir'+(d===highlight?' highlight':''));
   b.style.left=(50+x*35)+'%';b.style.top=(50+y*35)+'%';b.style.setProperty('--angle',d*45+'deg');
   const arrow=el('span','arrow','↑');arrow.setAttribute('aria-hidden','true');b.append(arrow);
   if(mode==='labels')b.append(el('span',null,DIRECTIONS[d]));else{b.type='button';b.dataset.direction=d;b.setAttribute('aria-label',DIRECTIONS[d]+'の矢印');b.onclick=()=>answer(d)}
   box.append(b);
  }return box;
 }
 function map(hints=0){const box=el('div','map');box.append(el('span','north-mark','北 ↑'));
  for(const [i,p] of q.places.entries()){const n=el('div','place'+(hints&&i===0?' base-highlight':''));n.style.gridColumn=p.x+1;n.style.gridRow=p.y+1;n.append(el('span','symbol',PLACES[p.place][1]),el('span',null,PLACES[p.place][0]));box.append(n)}
  if(hints>=2){const [a,b]=q.places,ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');svg.classList.add('map-line');svg.setAttribute('viewBox','0 0 100 100');svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('aria-hidden','true');
   const x1=a.x*20+10,y1=a.y*20+10,x2=b.x*20+10,y2=b.y*20+10,dx=x2-x1,dy=y2-y1,l=Math.hypot(dx,dy),ux=dx/l,uy=dy/l;
   const line=document.createElementNS(ns,'line');for(const [attr,val] of Object.entries({x1:x1+ux*5,y1:y1+uy*5,x2:x2-ux*6,y2:y2-uy*6,stroke:'#b84624','stroke-width':2.1,'stroke-linecap':'round'}))line.setAttribute(attr,val);svg.append(line);
   const arrow=document.createElementNS(ns,'polygon'),tx=x2-ux*5,ty=y2-uy*5;arrow.setAttribute('points',tx+','+ty+' '+(tx-ux*5-uy*3)+','+(ty-uy*5+ux*3)+' '+(tx-ux*5+uy*3)+','+(ty-uy*5-ux*3));arrow.setAttribute('fill','#b84624');svg.append(arrow);box.append(svg)
  }return box;
 }
 function renderQuestion(){
  $('question').textContent=q.kind===1?'赤い矢印は、どの方角を指していますか。':q.kind===2?'「'+DIRECTIONS[q.answer]+'」の方角をタップしよう。':q.kind===3?PLACES[q.places[0].place][0]+'から見て、'+PLACES[q.places[1].place][0]+'はどの方角にありますか。':DIRECTIONS[q.given]+'の反対の方角はどこですか。';
  $('visual').replaceChildren(q.kind===1?compass('pointer',q.answer):q.kind===2?compass('tap',-1,-1,q.count):q.kind===3?map():el('div','opposite-display',DIRECTIONS[q.given]+' ↔ ？'));
  $('choices').replaceChildren(...(q.kind===2?[]:q.choices.map(d=>{const b=el('button',null,DIRECTIONS[d]);b.type='button';b.dataset.choice=d;b.onclick=()=>answer(d);return b})));
  $('hint').hidden=true;$('hint-text').textContent='';$('hint-visual').replaceChildren();
 }
 function showHint(){ $('hint').hidden=false;$('hint-text').textContent=attempts>=3?'正しい方角は「'+DIRECTIONS[q.answer]+'」だよ。':hint(q);$('hint-visual').replaceChildren();if(q.kind===3)$('visual').replaceChildren(map(attempts));if(attempts>=2)$('hint-visual').append(compass('labels',-1,attempts>=3?q.answer:-1,q.count));if(attempts>=3&&q.kind===2)$('visual').replaceChildren(compass('tap',-1,q.answer,q.count));}
 function gate(finished=false){token++;lock(true);$('verdict').hidden=true;$('playing').hidden=true;$('gate').hidden=false;$('gate-title').textContent=finished?'120秒チャレンジ終了':'120秒チャレンジ';$('gate-message').textContent=finished?'今回の正解 '+challenge.total+'問 ／ 最高記録 '+record.challengeBest+'問':'120秒で何問正解できるかな？';$('clock').textContent=finished?'チャレンジ終了':'練習・時間制限なし';stat()}
 function finish(){if(!challenge||challenge.phase!=='running')return;challenge.phase='ended';record.challengeBest=Math.max(record.challengeBest,challenge.total);save();gate(true)}
 function clock(){if(!visible||!challenging||challenge.phase!=='running')return;const now=Math.max(Date.now(),wall+performance.now()-mono,challenge.lastWall||0);if(Date.now()+2000<(challenge.lastWall||0)||now>=challenge.deadline){finish();return}challenge.lastWall=now;const s=Math.ceil((challenge.deadline-now)/1000);$('clock').textContent='残り '+Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
 function after(ms,fn){const t=token;setTimeout(()=>{if(t===token&&visible){clock();if(t===token)fn()}},ms)}
 function next(){if(!visible)return;token++;q=deck.next(record.streak,challenging);record.last=q.answer;attempts=0;score=economy.begin(GAME,q);$('verdict').hidden=true;$('playing').hidden=false;$('gate').hidden=true;renderQuestion();lock(false);if(!challenging)$('clock').textContent='練習・時間制限なし';stat()}
 async function answer(d){
  if(locked||!visible||$('playing').hidden||!q.choices.includes(d))return;clock();if(locked||$('playing').hidden)return;
  lock(true);const ok=grade(q,d);settings.record('形式'+q.kind,ok);verdict(ok);
  if(!ok){if(challenging)challenge.streak=0;else record.streak=0;attempts++;save();showHint();after(500,()=>{$('verdict').hidden=true;lock(false)});return}
  const previous=new Set(record.titles);
  if(challenging){challenge.streak++;challenge.total++;record.challengeBest=Math.max(record.challengeBest,challenge.total)}else{record.streak++;record.best=Math.max(record.best,record.streak)}
  record.titles=[...new Set([...record.titles,...catalog.titles.filter(t=>record.best>=t.at).map(t=>t.id)])];save();
  score.__mglCelebrationHandled=true;score.policy=settings.policy();const dayUsed=()=>{const w=economy.snapshot();return w.daily.date===economy.core.dayKey()?Number(w.daily.games[GAME])||0:0};const old=dayUsed();
  const claim=economy.answer(score,d).then(()=>{earned+=Math.max(0,dayUsed()-old);stat()}).catch(()=>{$('hint').hidden=false;$('hint-text').textContent='ポイントの保存を確認できませんでした。'});
  const title=catalog.titles.find(t=>!previous.has(t.id)&&record.titles.includes(t.id));
  after(500,()=>{if(title){$('verdict').hidden=true;window.ManabiCelebrations?.showTitle(title);after(1000,next)}else next()});await claim;
 }
 $('challenge-menu').onclick=()=>{if(!locked&&unlocked())gate()};
 $('challenge-start').onclick=()=>{if(!visible||!unlocked())return;wall=Date.now();mono=performance.now();challenge={phase:'running',deadline:wall+120000,lastWall:wall,total:0,streak:0};challenging=true;deck=createDeck(Math.random,record.last);save();next();clock()};
 $('practice').onclick=()=>{if(!visible)return;challenging=false;if(challenge?.phase==='running')challenge.phase='ended';save();next()};
 window.addEventListener('manabi-economy-change',stat);
 const dispose=settings.subscribe(s=>{visible=s==='published';$('access').hidden=visible;if(!visible){token++;lock(true);$('playing').hidden=true;$('gate').hidden=true;$('verdict').hidden=true}else if($('playing').hidden&&$('gate').hidden){settings.play();clock();if($('gate').hidden)next()}stat()});
 const timer=setInterval(clock,200);window.addEventListener('pagehide',()=>{clearInterval(timer);dispose()},{once:true});
}
