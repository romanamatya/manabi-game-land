import {subjects,unitsFor,unitProgress,subjectProgress,mapPosition} from './adventure-model.js?v=7515a329944c';
import {gameProgress} from './title-progress-model.js?v=7515a329944c';
const w=window,d=document,storage=w.manabiStorage;
const file=location.pathname.split('/').pop()||'index.html',params=new URL(location.href).searchParams;
const node=(tag,cls,text)=>{const n=d.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n};
const image=(n,cls)=>{const im=node('img',cls);im.src='assets/adventure/sprite-'+n+'.webp';im.alt='';im.decoding='async';return im};
const catalog=()=> (w.ManabiProfileCatalog||[]).map(g=>({...g,subject:g.subject||w.ManabiEconomyCore?.games?.[g.id]}));
const rows=()=>{
 const view=w.ManabiTitleCollection?.snapshot?.(), from=new Map((view?.games||[]).map(g=>[g.id,g]));
 return catalog().map(g=>{
  const row=from.get(g.id)||{...gameProgress(g,storage),status:'checking'};
  const card=d.querySelector('[data-game-card="'+g.id+'"]');
  return {...row,status:card?.dataset.gameAvailability||row.status};
 });
};
const localProfile=()=>w.ManabiProfile.profile(storage);
const reduced=()=>localProfile().reduceMotion||matchMedia('(prefers-reduced-motion: reduce)').matches;
const avatar=(size)=>{const p=localProfile();return w.ManabiIdentity.avatar(p.icon,p.frame,size)};
const player=()=>storage.getItem('mgl_nickname')||'';
function normalLink(href){const u=new URL(href,location.href);if(params.has('adminTest'))u.searchParams.set('adminTest','');return u.href}
function follow(a,cls){a.addEventListener('click',e=>{if(e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||a.target||reduced())return;e.preventDefault();a.classList.add(cls);setTimeout(()=>location.assign(a.href),300)})}
function header(main,title,back){const bar=node('header','adventure-header');const left=node('a','adventure-button',back?'← '+back.name:'← ホーム');left.href=normalLink(back?.page||'index.html');const h=node('h1','adventure-banner',title),home=node('a','adventure-button','ホーム');home.href=normalLink('index.html');bar.append(left,h,home);main.prepend(bar);return bar}
function profileBook(){
 let dialog=d.getElementById('adventureBook');if(!dialog){dialog=node('dialog','adventure-book');dialog.id='adventureBook';d.body.append(dialog)}
 const render=()=>{
  const p=localProfile(),all=rows(),cat=catalog(),top=node('div','adventure-book-top'),h=node('h2','adventure-banner','冒険者手帳'),close=node('button','adventure-button','ホーム');close.onclick=()=>dialog.close();top.append(h,close);
  const book=node('div','adventure-pages'),left=node('section','adventure-page-left'),right=node('section','adventure-page-right');
  left.append(avatar(154),node('h2','adventure-name',player()));
  const equipped=node('div','adventure-equipped');const b=w.ManabiIdentity.badge(p.badge,68);if(b)equipped.append(b);equipped.append(node('strong','',w.ManabiProfile.badges.find(b=>b.id===p.badge)?.name||'称号未装着'));left.append(equipped);
  for(const [name,panel] of [['アイコン変更','avatar'],['称号変更','titles'],['設定','settings']]){const button=node('button','adventure-button',name);button.onclick=()=>{dialog.close();w.ManabiProfilePanels?.open(panel,{equip:true})};left.append(button)}
  const admin=d.querySelector('#accountMenu a[href*="control-room.html"]');if(admin){const a=node('a','adventure-button','管理室');a.href=admin.href;left.append(a)};right.append(node('h2','','教科別の攻略状況'));
  for(const s of subjects){const progress=subjectProgress(s.id,cat,all),line=node('div','adventure-progress-line'),head=node('div','adventure-progress-head');head.append(image(s.art,'adventure-progress-icon'),node('strong','',s.name),node('span','',progress.done+' / '+progress.total+(progress.crown?' 👑':'')));const meter=d.createElement('progress');meter.max=Math.max(1,progress.total);meter.value=progress.done;meter.style.setProperty('--subject-color',s.color);meter.setAttribute('aria-label',s.name+'の攻略状況');line.append(head,meter);right.append(line)}
  const total=all.reduce((sum,g)=>sum+g.earned,0);right.append(node('p','adventure-earned','獲得称号数 '+total+' 個'));book.append(left,right);dialog.replaceChildren(top,book);
 };
 render();if(!dialog.open)dialog.showModal();return render;
}
function home(){
 d.body.classList.add('adventure-home');
 const main=d.querySelector('main'),grid=d.querySelector('.subject-grid');if(!grid)return;
 const stage=node('div','adventure-home-stage');grid.before(stage);stage.append(grid);
 const portal=node('div','adventure-event');stage.append(portal);
 const slots=[...grid.querySelectorAll('.subject-card')];
 slots.forEach((a,i)=>{const s=subjects.find(s=>a.href.endsWith(s.page))||subjects[i];a.dataset.adventureSubject=s.id;a.style.setProperty('--subject-color',s.color);a.querySelector('img')?.replaceWith(image(s.art,'adventure-island'));a.querySelector('strong').textContent=s.name;follow(a,'adventure-travel')});
 const bottom=node('nav','adventure-home-links');for(const [label,url,art] of [['称号コレクション','titles.html',14],['ポイントショップ','shop.html',14]]){const a=node('a','adventure-button',label);a.href=url;a.prepend(image(art));bottom.append(a);follow(a,'adventure-travel')}main.append(bottom);
 // Keep title collection available for existing progress calculation, hide redundant overview visually.
 const badge=d.getElementById('titleCollectionHome');if(badge)badge.classList.add('adventure-visually-hidden');
 const menu=d.getElementById('accountMenu'),summary=menu?.querySelector('summary');
 if(summary){const name=node('span','adventure-account-name',player());summary.append(name);const playerName=d.getElementById('playerName');if(playerName)new MutationObserver(()=>name.textContent=player()).observe(playerName,{childList:true,characterData:true,subtree:true});summary.addEventListener('click',e=>{e.preventDefault();menu.open=false;profileBook()});window.addEventListener('pageshow',()=>name.textContent=player());}
 const syncEvent=()=>{const entry=d.getElementById('christmasEntry');if(entry&&entry.parentElement!==portal)portal.append(entry)};
 syncEvent();new MutationObserver(syncEvent).observe(stage,{childList:true,subtree:true});w.addEventListener('manabi-christmas-change',syncEvent);
}
function map(subject,unitDefs,root){
 const main=d.querySelector('main'),host=node('section','adventure-map');host.setAttribute('aria-label',subject.name+'の冒険マップ');
 const viewport=node('div','adventure-map-scroll');viewport.tabIndex=0;const landscape=node('div','adventure-landscape');viewport.append(landscape);host.append(viewport);
 const next=node('button','adventure-map-next adventure-button','›');next.setAttribute('aria-label','右へ移動');next.onclick=()=>viewport.scrollBy({left:480,behavior:reduced()?'instant':'smooth'});const prev=node('button','adventure-map-prev adventure-button','‹');prev.setAttribute('aria-label','左へ移動');prev.onclick=()=>viewport.scrollBy({left:-480,behavior:reduced()?'instant':'smooth'});host.append(prev,next);root.before(host);root.classList.add('adventure-map-source');
 let signature='',last='';const positionKey='mgl_adventure_last_unit_v1:'+subject.id+':'+encodeURIComponent(storage.getItem('localPlayerId')||'device')+':'+encodeURIComponent(player());try{last=storage.getItem(positionKey)||''}catch{}
 function draw(){
  const current=rows(),defs=unitDefs(),available=defs.map(u=>unitProgress(u,current)).filter(u=>u.games.length);
  const waiting=current.some(g=>g.subject===subject.id&&['checking','unknown'].includes(g.status));const key=JSON.stringify([waiting,available.map(u=>[u.id,u.state,u.games])]);if(key===signature)return;signature=key;
  landscape.replaceChildren();if(!available.length){landscape.append(node('p','adventure-empty',waiting?'公開中のゲームを確認しています。':'この教科は準備中です。'));return;}
  const width=Math.max(740,available.length*245+80);landscape.style.width=width+'px';
  available.forEach((u,i)=>{const pos=mapPosition(i);if(i){const p=mapPosition(i-1),dx=pos.x-p.x,dy=pos.y-p.y,line=node('div','adventure-path');line.style.cssText='left:'+p.x+'px;top:'+(p.y+55)+'px;width:'+Math.hypot(dx,dy)+'px;transform:rotate('+Math.atan2(dy,dx)+'rad)';landscape.append(line)}});
  const currentIndex=Math.max(0,available.findIndex(u=>u.id===last)),pin=node('div','adventure-pin');pin.append(avatar(52));landscape.append(pin);
  const setPin=(idx)=>{const p=mapPosition(idx);pin.style.left=p.x+'px';pin.style.top=(p.y+55)+'px'};setPin(currentIndex);
  available.forEach((u,i)=>{const pos=mapPosition(i),a=node('a','adventure-building '+u.state);a.href=normalLink(u.page);a.dataset.adventureUnit=u.id;a.style.left=pos.x+'px';a.style.top=pos.y+'px';a.append(image(u.art),node('strong','adventure-sign',u.name));
   if(u.cleared)a.append(node('span','adventure-flag','⚑'));a.setAttribute('aria-label',u.name+'・'+({untried:'未挑戦',started:'挑戦中',cleared:'攻略済み',complete:'完全攻略'}[u.state]));
   a.addEventListener('click',e=>{if(e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();try{storage.setItem(positionKey,u.id)}catch{}if(reduced()){location.assign(a.href);return;}const direction=i>=currentIndex?1:-1;const route=Array.from({length:Math.abs(i-currentIndex)+1},(_,n)=>mapPosition(currentIndex+n*direction));if(pin.animate&&route.length>1){pin.style.transition='none';pin.animate(route.map(p=>({left:p.x+'px',top:(p.y+55)+'px'})),{duration:340,easing:'ease-in-out',fill:'forwards'})}else setPin(i);a.classList.add('adventure-enter');setTimeout(()=>location.assign(a.href),360)});landscape.append(a)});
  requestAnimationFrame(()=>{viewport.scrollLeft=Math.max(0,mapPosition(currentIndex).x-viewport.clientWidth/2)});
 }
 draw();for(const e of ['manabi-title-progress-change','pageshow','manabi-profile-change'])w.addEventListener(e,draw);
 new MutationObserver(draw).observe(main,{subtree:true,attributes:true,attributeFilter:['data-game-availability'],childList:true});
}
function subjectPage(subject){
 const main=d.querySelector('main'),isMath=subject.id==='math',unitId=isMath?d.body.dataset.unit:params.get('unit'),root=d.getElementById('mathCards')||d.querySelector('.game-grid')||main;
 const defs=()=>unitsFor(subject.id,catalog()),unit=defs().find(u=>u.id===unitId);
 d.body.classList.add(unit?'adventure-quest':'adventure-map-page');d.body.dataset.adventureSubject=subject.id;
 d.querySelector('body>header')?.classList.add('adventure-old-header');
 main.querySelectorAll(':scope > h1,:scope > nav,:scope > a,:scope > p.intro,:scope > p').forEach(n=>n.classList.add('adventure-old-header'));
 header(main,unit?unit.name:subject.name+'の島',unit?subject:null);
 if(!unit){map(subject,defs,root===main?main.querySelector('[data-science-empty]')||main.lastElementChild:root);if(root===main){main.querySelectorAll('[data-game-card],[data-science-empty]').forEach(n=>n.classList.add('adventure-map-source'))}return}
 main.dataset.adventureRoom=String(unit.art);root.classList.add('adventure-quest-board');
 function filter(){for(const c of main.querySelectorAll('[data-game-card]')){c.classList.toggle('adventure-unit-hidden',!unit.games.includes(c.dataset.gameCard));if(!c.querySelector('.adventure-quest-art')){const g=catalog().find(g=>g.id===c.dataset.gameCard);const art=node('span','adventure-quest-art');if(g?.titles?.length){const b=w.ManabiIdentity.badge(g.titles[0].id,54);if(b)art.append(b)}c.prepend(art)}}}
 filter();new MutationObserver(filter).observe(root,{childList:true});w.addEventListener('manabi-title-progress-change',filter);
}
function titles(){
 d.body.classList.add('adventure-treasury');const main=d.querySelector('main');d.querySelector('body>header')?.classList.add('adventure-old-header');main.querySelector('h1')?.classList.add('adventure-old-header');const bar=header(main,'称号コレクション');const count=node('strong','adventure-title-total','―');count.id='adventureTitleTotals';bar.firstElementChild.replaceWith(count);const update=()=>{const s=w.ManabiTitleCollection?.snapshot?.();if(s&&count.textContent==='―')count.textContent=s.overall.earned+' / '+s.overall.total+' 個'};update();w.addEventListener('manabi-title-progress-change',update)
}
function shop(){
 d.body.classList.add('adventure-shop');const main=d.querySelector('main');d.querySelector('body>header')?.classList.add('adventure-old-header');main.querySelectorAll(':scope > a,:scope > h1').forEach(x=>x.classList.add('adventure-old-header'));const bar=header(main,'ポイントショップ');const total=node('strong','adventure-title-total','―');bar.firstElementChild.replaceWith(total);const tabs=node('nav','adventure-shop-tabs');bar.after(tabs);
 let chosen='math';const draw=()=>{w.ManabiAdventureShopSubject=chosen;const wallet=w.ManabiEconomy?.snapshot();if(!wallet)return;total.textContent=(wallet.balances[chosen]||0)+' pt';tabs.replaceChildren(...subjects.map(s=>{const b=node('button','adventure-button',s.name);b.setAttribute('aria-pressed',String(s.id===chosen));b.onclick=()=>{chosen=s.id;draw()};return b}));for(const c of d.querySelectorAll('.product')){const item=w.ManabiEconomyCore?.catalog?.find(i=>i.id===c.dataset.productId);c.classList.toggle('adventure-unit-hidden',!!item?.achievement&&chosen!=='math');c.classList.toggle('adventure-owned',wallet.owned.includes(c.dataset.productId)||w.ManabiEconomyCore?.freeIcons?.includes(c.dataset.productId))}};
 draw();w.addEventListener('manabi-economy-change',draw);w.addEventListener('manabi-profile-change',draw);
 for(const id of ['products','frameProducts','exclusiveIcons']){const p=d.getElementById(id);if(p)new MutationObserver(draw).observe(p,{childList:true})}
}
if(w.MANABI_ENV?.preview===true){
 const run=()=>{if(file==='index.html')home();else if(file==='titles.html')titles();else if(file==='shop.html')shop();else {const subject=subjects.find(s=>s.page===file)||(file.startsWith('math-')?subjects.find(s=>s.id==='math'):null);if(subject)subjectPage(subject);else if(location.pathname.includes('/games/'))d.body.classList.add('adventure-play')}};
 if(d.readyState==='loading')d.addEventListener('DOMContentLoaded',run,{once:true});else run();
}
