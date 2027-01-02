(()=>{
'use strict';
const core=window.ManabiEconomyCore,storage=window.manabiStorage;if(!core||!storage)return;
const testing=new URL(location.href).searchParams.has('adminTest'),preview=window.MANABI_ENV?.preview===true;
const mode=preview?'preview':'production',localStore=window.ManabiStorageAdapters.create(storage,core,mode);
const pointFallback=window.ManabiStorageAdapters.pointFallback(window,navigator,mode,storage);
const durableQueue=window.ManabiPointStorage&&pointFallback.queue('economy');
const key='mgl_economy_v1',outboxKey='mgl_economy_outbox_v1',sessionOutboxKey='mgl_economy_outbox_v1';const CLAIM_LIMIT=128,memoryOutbox=new Map();let readyPromise=null,api=null,flushing=false,flushRequested=false,lastError='',backupPromise=null;
const accessReady=()=>window.MANABI_BACKEND_CONFIG?.accountAccessEnabled!==true||window.ManabiPlayerAccess?.canPlay?.()===true;
const read=(k,fallback)=>{try{return JSON.parse(storage.getItem(k)||'null')??fallback}catch{return fallback}};
const num=n=>Number.isSafeInteger(Number(n))&&Number(n)>=0?Number(n):0;
function legacyTotals(){const points=k=>num(read(k,{}).points);return {japanese:0,math:num(storage.getItem('mgl_points')),social:Math.max(points('mq_pref_name'),points('mgl_pref-name'))+Math.max(points('mq_pref_place'),points('mgl_pref-place')),science:0,english:points('mgl_alphabet')}}
function storedLegacy(){return read('mgl_economy_legacy_backup_v1',{}).totals||legacyTotals()}
function snapshot(){return localStore.snapshot()}
let walletReview=false;
function displaySnapshot(){try{const wallet=snapshot();walletReview=false;return wallet}catch{walletReview=true;return localStore.displaySnapshot()}}
function notify(){renderBalance();window.dispatchEvent(new Event('manabi-economy-change'))}
function accept(result){result.wallet=localStore.commit({...result.wallet,claimed:(result.wallet.claimed||[]).slice(-CLAIM_LIMIT)});lastError='';notify();return result}
const localLock=pointFallback.nativeLock;
async function ready(){if(api)return api;const config=window.MANABI_BACKEND_CONFIG;if(!config?.firebase?.projectId)throw Error('campaign-config-unavailable');if(!window.ManabiFirebaseSession?.open)throw Error('firebase-session-unavailable');api=await window.ManabiFirebaseSession.open(config.firebase);return api}
const campaignCache=new Map();
async function campaignPolicy(game,at){const config=window.MANABI_BACKEND_CONFIG;if(config?.campaignsEnabled!==true||!config.gameIds?.includes(game))return {multiplier:1,cap:50};try{const {F,db}=await ready(),cached=campaignCache.get(game);let setting=cached?.until>Date.now()?cached.value:null;if(!setting){const snap=await F.getDocFromServer(F.doc(db,'productionAdmin/v1/gameSettings',game));setting=snap.exists()?snap.data():null;campaignCache.set(game,{value:setting,until:Date.now()+15000})}const c=setting?.campaign;if(c?.enabled===true&&Number.isSafeInteger(c.startAt)&&Number.isSafeInteger(c.endAt)&&c.startAt<=at&&at<c.endAt)return {multiplier:2,cap:50};return {multiplier:1,cap:50}}catch{return {multiplier:1,cap:50}}}
function questionId(){if(typeof crypto.randomUUID==='function')return crypto.randomUUID();const bytes=new Uint8Array(16);crypto.getRandomValues(bytes);bytes[6]=(bytes[6]&15)|64;bytes[8]=(bytes[8]&63)|128;const h=Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');return h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20)}
function begin(game,prompt){const context={game,prompt:structuredClone(prompt),id:questionId(),startedAt:Date.now(),answered:false};return context}
function readQueue(store,keyName){const raw=store?.getItem(keyName);if(raw==null)return [];try{const value=JSON.parse(raw);return Array.isArray(value)?value:null}catch{return null}}
function validQueueItem(x){return x&&typeof x.id==='string'&&x.id&&typeof x.game==='string'&&x.game}
function queueItem(item){if(memoryOutbox.has(item.id))return;for(const [store,keyName] of [[storage,outboxKey],[window.sessionStorage,sessionOutboxKey]]){try{const pending=readQueue(store,keyName);if(!pending)continue;if(pending.some(x=>x?.id===item.id))return;pending.push(item);store.setItem(keyName,JSON.stringify(pending));return}catch{}}memoryOutbox.set(item.id,item)}
function queued(){let a=[],b=[];try{a=readQueue(storage,outboxKey)||[]}catch{}try{b=readQueue(window.sessionStorage,sessionOutboxKey)||[]}catch{}return [...(durableQueue?.list()||[]),...a,...b,...memoryOutbox.values()].filter(validQueueItem)}
function firstQueued(){return queued()[0]||null}
function removeQueued(id){durableQueue?.remove(id);for(const [store,keyName] of [[storage,outboxKey],[window.sessionStorage,sessionOutboxKey]]){try{const a=JSON.parse(store?.getItem(keyName)||'[]');store?.setItem(keyName,JSON.stringify(a.filter(x=>x?.id!==id)))}catch{}}memoryOutbox.delete(id);return !queued().some(x=>x.id===id)}
function needsClaimCompaction(w){const j=read('mgl_kotowaza_points_v1',null);return (Array.isArray(w?.claimed)&&w.claimed.length>CLAIM_LIMIT)||(Array.isArray(j?.claims)&&j.claims.length>CLAIM_LIMIT)}
function backupClaimsBeforeCompaction(w){if(backupPromise)return backupPromise;backupPromise=new Promise((resolve,reject)=>{const idb=window.indexedDB;if(!idb){reject(Error('claim-backup-unavailable'));return}const request=idb.open('manabi-economy-repair-backups',1);request.onupgradeneeded=()=>{if(!request.result.objectStoreNames.contains('backups'))request.result.createObjectStore('backups',{keyPath:'id'})};request.onerror=()=>reject(request.error||Error('claim-backup-failed'));request.onsuccess=()=>{const db=request.result;try{const tx=db.transaction('backups','readwrite'),store=tx.objectStore('backups'),get=store.get('claim-history-v1');get.onsuccess=()=>{if(!get.result)store.put({id:'claim-history-v1',createdAt:Date.now(),wallet:structuredClone(w),other:{math:storage.getItem('mgl_points'),japanese:(()=>{const j=read('mgl_kotowaza_points_v1',null);return j?{version:j.version,balance:j.balance,date:j.date,used:j.used,claims:(w.claimed||[]).slice(-CLAIM_LIMIT)}:null})()},profile:storage.getItem('mgl_profile'),best:storage.getItem('mgl_best')})};tx.oncomplete=()=>{db.close();resolve()};tx.onerror=()=>{db.close();reject(tx.error||Error('claim-backup-failed'))};tx.onabort=()=>{db.close();reject(tx.error||Error('claim-backup-failed'))}}catch(e){db.close();reject(e)}}}) ;return backupPromise.catch(e=>{backupPromise=null;throw e})}
async function compactClaims(w){if(!needsClaimCompaction(w))return w;await backupClaimsBeforeCompaction(w);return localStore.commit({...w,claimed:(w.claimed||[]).slice(-CLAIM_LIMIT)})}
async function syncChristmas(){
 if(testing||!accessReady()||!window.ManabiChristmas?.active()||!window.ManabiChristmas?.reconcile)return false;
 const sync=source=>{
  const adapter=window.ManabiStorageAdapters.create(source,core,mode),wallet=adapter.snapshot(),before=JSON.stringify(wallet);
  window.ManabiChristmas.reconcile(wallet,source);
  if(before===JSON.stringify(wallet))return false;
  if(source.getItem(key)===null)adapter.commit(wallet);else source.setItem(key,JSON.stringify(wallet));
  return true;
 };
 const changed=pointFallback.use()?await pointFallback.locked(sync):await localLock(()=>sync(window.ManabiPointStorage||storage));
 if(changed)notify();return changed;
}
async function repairExistingClaims(){
 if(testing||!accessReady())return;
 try{
  if(pointFallback.use()){
   await pointFallback.locked(disk=>window.ManabiStorageAdapters.create(disk,core,mode).snapshot());
   const current=snapshot();
   if(needsClaimCompaction(current)){
    await backupClaimsBeforeCompaction(current);
    await pointFallback.locked(disk=>{
     const adapter=window.ManabiStorageAdapters.create(disk,core,mode),wallet=adapter.snapshot();
     adapter.commit(wallet);
    });
   }
  }else await localLock(async()=>{const wallet=snapshot();if(needsClaimCompaction(wallet))await compactClaims(wallet)});
  await syncChristmas();
 }catch{lastError='ポイント保存待ち。元データを保持中。';renderBalance()}
}
async function answer(context,value){
 if(!context||context.answered||testing||!accessReady())return false;
 const item={id:context.id,game:context.game,prompt:context.prompt,answer:structuredClone(value),answeredAt:Date.now(),...(window.ManabiChristmas?.active()?{eventVersion:'xmas2026'}:{}),
  policy:context.policy&&[1,2].includes(context.policy.multiplier)&&context.policy.cap===50?{multiplier:context.policy.multiplier,cap:50}:null};
 context.answered=true;
 if(durableQueue){
  try{durableQueue.add(item)}catch{queueItem(item)}
 }else if(pointFallback.use())queueItem(item);
 else await localLock(()=>queueItem(item));
 return flush();
}
function reward(adapter,wallet,item,policy,source=storage){
 if(core.hasClaimed(wallet,item.id))return;
 window.ManabiChristmas?.reconcile?.(wallet,source);
 const prompt=core.canonicalPrompt(item.game,item.prompt);
 const correct=core.correct(item.game,prompt,item.answer),result=core.reward(wallet,item.game,correct,core.dayKey(),policy);
 if(correct&&Number.isFinite(item.answeredAt)&&window.ManabiChristmas?.active(item.answeredAt))window.ManabiChristmas.record(result.wallet,core.games[item.game],item.id,item.answeredAt);
 window.ManabiChristmas?.reconcile?.(result.wallet,source);
 result.wallet.claimed=[...(wallet.claimed||[]),item.id].slice(-CLAIM_LIMIT);
 adapter.commit(result.wallet);
}
async function flush(){
 if(testing||!accessReady())return;
 if(flushing){flushRequested=true;return}
 flushing=true;
 try{
  do{
   flushRequested=false;
   while(true){
    const item=firstQueued();if(!item)break;
    if(item.game==='metalHeat'&&!globalThis.ManabiMetalHeatQuestions){
     const {questionFromPrompt}=await import('./metal-heat-model.js');
     globalThis.ManabiMetalHeatQuestions={answer:prompt=>questionFromPrompt(prompt).answer};
    }
    if(item.game==='compassDirections'&&!globalThis.ManabiCompassDirectionsQuestions)globalThis.ManabiCompassDirectionsQuestions=await import('./compass-directions-model.js?v=compass-release-v1');
    if(item.game==='worldFlags'&&!globalThis.ManabiWorldFlagsQuestions)globalThis.ManabiWorldFlagsQuestions=await import('./world-flags-model.js?v=world-flags-release-v1');
    if(item.game==='modifierWords'&&!globalThis.ManabiModifierWordsQuestions)globalThis.ManabiModifierWordsQuestions=await import('./modifier-words-model.js?v=modifier-words-release-v1');
    if(item.game==='connectingWords'&&!globalThis.ManabiConnectingWordsQuestions)globalThis.ManabiConnectingWordsQuestions=await import('./connecting-words-model.js?v=connecting-words-release-v1');
    if(['secondTermReviewLearn','secondTermReviewHard'].includes(item.game)&&!globalThis.ManabiSecondTermQuestions){globalThis.ManabiSecondTermQuestions=await import('./second-term-model.js?v=second-term-release-v1');}
    if(item.game==='changePatterns'&&item.prompt?.stage!==undefined&&!globalThis.ManabiChangePatternsQuestions){
     const module=await import('./change-patterns-model.js');
     globalThis.ManabiChangePatternsQuestions=module;
    }
    const policy=item.policy||await campaignPolicy(item.game,item.answeredAt||0);
    let removed;
    if(pointFallback.use()){
     const current=snapshot();
     if(needsClaimCompaction(current))await backupClaimsBeforeCompaction(current);
     await pointFallback.locked(disk=>{
      if(!accessReady())throw Error('player-access-unavailable');
      const adapter=window.ManabiStorageAdapters.create(disk,core,mode);
      reward(adapter,adapter.snapshot(),item,policy,disk);
     },'economy:'+item.id);
     removed=removeQueued(item.id);
    }else{
     await localLock(async()=>{
      if(!accessReady())throw Error('player-access-unavailable');
      reward(localStore,await compactClaims(snapshot()),item,policy);
      removed=removeQueued(item.id);
     });
    }
    lastError='';notify();if(!removed)break;
   }
  }while(flushRequested&&queued().length);
 }catch(error){
  lastError=error.message==='legacy-wallet-review-required'?'旧端末の残高との照合が必要。元データは保持中。':'ポイント保存待ち。回答履歴を保持中。';
  renderBalance();
 }finally{flushing=false;if(flushRequested&&queued().length)void flush()}
}
function genkiEligible(){return !!core.genkiEligible(read('mgl_changePatterns',{}),displaySnapshot());}
async function newyearChest(n,key){if(!window.ManabiNewYear?.enabled()||testing||!accessReady()||window.MANABI_SPARK_CONFIG?.playerSyncEnabled===true)throw Error('not-eligible');let result;
 const work=adapter=>{result=core.newyearBonus(adapter.snapshot(),n,key,core.dayKey());if(!result.already)adapter.commit(result.wallet);return result};
 if(pointFallback.use())await pointFallback.locked(disk=>work(window.ManabiStorageAdapters.create(disk,core,mode)),'newyear-chest:'+key+':'+n);
 else await localLock(()=>work(window.ManabiStorageAdapters.create(window.ManabiPointStorage||storage,core,mode)));notify();return result?{granted:result.granted,already:result.already}:{granted:0,already:true}}
function productEligible(id){const item=core.catalog.find(i=>i.id===id);return !!item&&core.achievementEligible(item,read('mgl_'+(item.achievement||'').split(':')[0],{}),displaySnapshot())}
async function buy(productId,subject){if(testing)throw Error('test-mode');if(!accessReady())throw Object.assign(Error('player-suspended'),{code:'player-suspended'});if(core.catalog.find(i=>i.id===productId)?.achievement&&(!productEligible(productId)||subject!=='math'))throw Error('not-for-sale');if(preview&&window.MANABI_SPARK_CONFIG?.playerSyncEnabled===true){const sync=window.ManabiPlayerSync||await window.ManabiPlayerSyncReady;if(!sync)throw Error('sync-not-ready');return sync.buy(productId,subject);}const product=core.catalog.find(i=>i.id===productId);if(pointFallback.use()){const wallet=await pointFallback.locked(disk=>{const adapter=window.ManabiStorageAdapters.create(disk,core,mode);return adapter.commit(core.purchase(adapter.snapshot(),product,subject,productEligible(productId)))});notify();return {wallet};}return localLock(()=>accept({wallet:core.purchase(snapshot(),product,subject,productEligible(productId))}))}
async function equip(icon){if(!accessReady())throw Object.assign(Error('player-suspended'),{code:'player-suspended'});if(!core.freeIcons.includes(icon)&&!(core.catalog.some(p=>p.id===icon&&p.kind==='icon')&&snapshot().owned.includes(icon)))throw Error('not-owned');const profile=read('mgl_profile',{});profile.icon=icon;storage.setItem('mgl_profile',JSON.stringify(profile));window.dispatchEvent(new Event('manabi-profile-change'));notify()}
async function equipFrame(frame){if(!accessReady())throw Object.assign(Error('player-suspended'),{code:'player-suspended'});if(!core.catalog.some(p=>p.id===frame&&['frame','limited-frame'].includes(p.kind))||!snapshot().owned.includes(frame))throw Error('not-owned');const profile=read('mgl_profile',{});profile.frame=frame;storage.setItem('mgl_profile',JSON.stringify(profile));window.dispatchEvent(new Event('manabi-profile-change'));notify()}
async function equipSubjectIcon(subject,icon){if(testing)throw Error('test-mode');if(!accessReady())throw Object.assign(Error('player-suspended'),{code:'player-suspended'});window.ManabiProfile.equipLimited(storage,subject,icon);notify()}
async function equipSubjectFrame(subject,frame){if(testing)throw Error('test-mode');if(!accessReady())throw Object.assign(Error('player-suspended'),{code:'player-suspended'});window.ManabiProfile.equipLimitedFrame(storage,subject,frame);notify()}
function balance(game){const subject=core.games[game];return num(displaySnapshot().balances[subject])}
function renderBalance(){const game=document.body?.dataset.scoreGame;if(!game)return;const points=document.getElementById('points');if(points)points.textContent=balance(game);let note=document.getElementById('economyDailyStatus');if(!note&&points){note=document.createElement('small');note.id='economyDailyStatus';note.setAttribute('role','status');points.after(note)}if(note){const w=displaySnapshot(),used=w.daily.date===core.dayKey()?num(w.daily.games[game]):0;note.textContent=testing?'テスト：ポイント対象外':(walletReview?'保存データを照合できません。学習は続けられます。ポイントは保存待ちです。':lastError)||(window.ManabiStorageWarning?'保存領域が不足。回答を一時保存中。':'今日 '+used+'/50pt'+(used>=50?'・記録の更新は続けられる':''))}}
window.ManabiEconomy={core,snapshot:displaySnapshot,needsWalletReview:()=>walletReview,genkiEligible,productEligible,legacyTotals:storedLegacy,balance,begin,answer,buy,newyearChest,equip,equipFrame,equipSubjectFrame,equipSubjectIcon,refresh:async()=>{if(pointFallback.use()&&accessReady()&&!testing)await repairExistingClaims();notify();return snapshot()},flush,testing};
if(!storage.getItem('mgl_economy_legacy_backup_v1')){const keys=['mgl_points','mgl_best','mq_pref_name','mq_pref_place','mgl_pref-name','mgl_pref-place','mgl_alphabet','mgl_profile'];storage.setItem('mgl_economy_legacy_backup_v1',JSON.stringify({totals:legacyTotals(),raw:Object.fromEntries(keys.map(k=>[k,storage.getItem(k)]))}))}if(preview)displaySnapshot();
window.addEventListener('online',flush);window.addEventListener('storage',notify);window.addEventListener('pageshow',()=>{notify();if(!testing)repairExistingClaims().then(flush)});setInterval(()=>{renderBalance();if(!testing&&queued().length)flush()},15000);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{notify();repairExistingClaims().then(flush)});else{notify();repairExistingClaims().then(flush)}
})();



