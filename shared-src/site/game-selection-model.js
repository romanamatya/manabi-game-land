const labels=Object.freeze({published:'',preparing:'公開準備中',hidden:'非公開',checking:'公開状態を確認中',unknown:'公開状態を確認できません'});
export function visibilityState(setting,{fromCache=false,error=false}={}){
 if(error)return 'unknown';if(fromCache)return 'checking';if(!setting)return 'unknown';
 if(['published','preparing','hidden'].includes(setting.status))return setting.status;
 if(setting.published===false)return 'hidden';
 if(setting.published===true)return 'published';
 return 'unknown';
}
export function renderGameState(card,state,{hideHidden=false,publishedOnly=false,hideUnpublished=false,showUnconfirmed=false}={}){
 const play=card.querySelector('[data-game-play]'),badge=card.querySelector('[data-game-status]');
 if(!play||!badge)throw Error('game-selection-card-incomplete');
 const normalized=Object.hasOwn(labels,state)?state:'unknown',blocked=normalized!=='published';
 const uncertain=['checking','unknown'].includes(normalized);
 if(publishedOnly||hideUnpublished)card.hidden=blocked && !(showUnconfirmed&&uncertain);

 else if(hideHidden)card.hidden=!['published','preparing'].includes(normalized)&&!(showUnconfirmed&&uncertain);
 card.dataset.gameAvailability=normalized;play.disabled=blocked;
 play.textContent=normalized==='checking'?'確認中…':blocked?'× プレイ':'プレイ';
 play.setAttribute('aria-label',normalized==='published'?'プレイ':labels[normalized]+'。プレイできません');
 badge.textContent=labels[normalized];badge.hidden=normalized==='published';return normalized;
}
// Retry terminal network/auth errors, but never infer publication from a cache.
export function watchGameAvailability(id,settings,onState,{timeoutMs=8000,retryDelays=[1200,3500],requireExplicitStatus=false}={}){
 let disposed=false,generation=0,stop=null,timer=null,retryTimer=null,attempt=0;
 const clear=()=>{clearTimeout(timer);clearTimeout(retryTimer);timer=retryTimer=null;};
 const detach=()=>{generation++;clear();stop?.();stop=null;};
 function start(){
  if(disposed)return Promise.resolve();
  detach();const current=generation;onState('checking');
  const active=()=>!disposed&&generation===current;
  const arm=()=>{if(timer!==null)return;timer=setTimeout(()=>{timer=null;if(active())onState('unknown');},timeoutMs);timer?.unref?.()};
  const fail=()=>{
   if(!active())return;
   detach();onState('unknown');
   if(attempt<retryDelays.length){
    const delay=retryDelays[attempt++];retryTimer=setTimeout(()=>{retryTimer=null;void start()},delay);retryTimer?.unref?.();
   }
  };
  if(!settings?.subscribeGame||!id){onState('unknown');return Promise.resolve()}
  arm();
  return Promise.resolve().then(()=>settings.subscribeGame(id,snapshot=>{
   if(!active())return;
   if(snapshot?.metadata?.fromCache===true){onState('checking');arm();return;}
   clearTimeout(timer);timer=null;
   let setting=null;
   try{setting=snapshot?.exists?.()?snapshot.data():null}catch{fail();return}
   attempt=0;
   const state=visibilityState(setting);
   onState(requireExplicitStatus&&state==='published'&&setting?.status!=='published'?'unknown':state,{server:true,missing:!setting});
  },fail)).then(unsubscribe=>{
   if(!active())unsubscribe?.();else stop=unsubscribe;
  }).catch(fail);
 }
 const ready=start();
 return {ready,retry(){attempt=0;return start()},dispose(){disposed=true;detach()}};
}
export function bindGameAvailability(card,{enabled=false,settings=null,hideHidden=false,publishedOnly=false,hideUnpublished=false,showUnconfirmed=false,onState,timeoutMs,retryDelays}={}){
 let suppressed=false;
 const render=(state,evidence)=>{
  if(evidence?.missing) suppressed=true;
  if(state==='hidden'||state==='preparing')suppressed=state==='hidden'||publishedOnly||hideUnpublished;
  if(state==='published')suppressed=false;
  renderGameState(card,state,{hideHidden,publishedOnly,hideUnpublished,showUnconfirmed:showUnconfirmed&&!suppressed});
  onState?.(state);
 };
 if(!enabled){render('published');return {ready:Promise.resolve(),retry(){},dispose(){}}}
 return watchGameAvailability(card.dataset.gameCard,settings,render,{timeoutMs,retryDelays,requireExplicitStatus:publishedOnly});
}
export const gameVisibilityLabels=labels;
