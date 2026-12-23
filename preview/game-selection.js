import {bindGameAvailability,renderGameState} from './game-selection-model.js?v=755f37012b88';
import {openLineQuizRanking} from './line-quiz-online.js?v=755f37012b88';
const initialized=new WeakSet(),bindings=[],states=new Map();
let notice=null;
function showSelectionStatus(id,state){
 states.set(id,state);
 const pending=[...states.values()],unknown=pending.includes('unknown'),checking=pending.includes('checking');
 if(!notice){
  notice=document.createElement('section');notice.setAttribute('role','status');notice.setAttribute('aria-live','polite');
  notice.style.cssText='margin:8px 0;padding:10px 14px;border:1px solid #d4dfec;border-radius:10px;background:#fff;color:#344b63';
  const main=document.querySelector('main');if(!main)return;
  const heading=main.querySelector('h1');if(heading)heading.after(notice);else main.prepend(notice);
 }
 notice.hidden=!unknown&&!checking;
 if(notice.hidden)return;
 const message=document.createElement('span');message.textContent=unknown?'ゲームの公開状態を確認できません。通信を確認して、もう一度お試しください。':'ゲームの公開状態を確認しています…';
 notice.replaceChildren(message);
 if(unknown){const retry=document.createElement('button');retry.type='button';retry.textContent='もう一度確認';retry.style.cssText='margin-left:10px;min-height:44px';retry.addEventListener('click',()=>recheck(false));notice.append(retry);}
}
function recheck(all){
 for(const {id,binding} of bindings)if(all||['checking','unknown'].includes(states.get(id)))void binding.retry();
}
window.addEventListener('online',()=>recheck(false));
window.addEventListener('pageshow',event=>{if(event.persisted)recheck(true)});
window.addEventListener('pagehide',event=>{if(!event.persisted)for(const {binding} of bindings)binding.dispose()});
function addMissingAlphabetCard(){
 const config=window.MANABI_BACKEND_CONFIG;
 if(!document.body.classList.contains('mq-subject-language')||!config?.gameIds?.includes('missingAlphabet'))return;
 const grid=document.querySelector('.game-grid');if(!grid||grid.querySelector('[data-game-card="missingAlphabet"]'))return;
 const card=document.createElement('article');card.className='card game-card';card.dataset.gameCard='missingAlphabet';
 const summary=document.createElement('div');summary.className='game-summary';
 const title=document.createElement('strong');title.textContent='ぬけたアルファベットを当てよう！';
 const description=document.createElement('p');description.textContent='アルファベット順の空欄に入る文字を4択から選ぼう。';
 const record=document.createElement('p');record.className='record';record.id='missingAlphabetRecord';
 summary.append(title,description,record);
 const status=document.createElement('span');status.className='game-status-badge';status.dataset.gameStatus='';status.setAttribute('role','status');status.setAttribute('aria-live','polite');status.hidden=true;
 const actions=document.createElement('div');actions.className='game-actions';
 const play=document.createElement('button');play.type='button';play.className='play-button';play.dataset.gamePlay='';play.dataset.gameId='missingAlphabet';play.dataset.gameHref='games/missingAlphabet.html';play.disabled=true;play.textContent='確認中…';
 const ranking=document.createElement('a');ranking.className='rank-button';ranking.dataset.gameRanking='';ranking.href='ranking.html?game=missingAlphabet';ranking.textContent='ランキング';actions.append(play,ranking);card.append(summary,status,actions);grid.append(card);
 const storage=window.manabiStorage;let saved={};try{saved=JSON.parse(storage?.getItem('mgl_missingAlphabet')||'{}')||{}}catch{}
 record.textContent='🔥 最高連続：'+(Number(saved.best)||0)+'問';
}
function initialize(){
 addMissingAlphabetCard();
 for(const card of document.querySelectorAll('[data-game-card]')){
  if(initialized.has(card))continue;initialized.add(card);
  const button=card.querySelector('[data-game-play]');
  if(button)button.addEventListener('click',()=>{if(card.dataset.gameAvailability==='published'&&!button.disabled&&button.dataset.gameHref)location.assign(button.dataset.gameHref)});
  if(!window.MANABI_BACKEND_CONFIG?.rankingsRetired&&card.dataset.gameCard==='verticalParallel'&&window.MANABI_ENV?.preview===true){
   card.hidden=true;
   const ranking=openLineQuizRanking({storage:window.manabiStorage,titles:[]});
   ranking.watchAvailability(published=>{
    card.hidden=!published;
    renderGameState(card,published?'published':'hidden');
   });
   continue;
  }
  const publishedOnly=['secondTermReviewLearn','secondTermReviewHard','connectingWords','modifierWords','worldFlags','compassDirections'].includes(card.dataset.gameCard)||card.dataset.gameCard==='changePatterns'||card.dataset.gameCard==='metalHeat'||card.dataset.gameCard==='fractionTransformInput'||card.dataset.gameCard==='fractionCompare'||card.dataset.gameCard==='fractionCalculationInput'||(card.dataset.gameCard==='fractionTransform'&&window.MANABI_ENV?.environment!=='preview');
  const binding=bindGameAvailability(card,{publishedOnly,enabled:publishedOnly||window.MANABI_BACKEND_CONFIG?.availabilityEnabled===true||window.MANABI_BACKEND_CONFIG?.visibilityGameIds?.includes(card.dataset.gameCard),settings:window.ManabiPublicSettings,hideUnpublished:window.MANABI_BACKEND_CONFIG?.rankingsRetired===true,showUnconfirmed:['metalHeat','alphabet','missingAlphabet'].includes(card.dataset.gameCard),onState:state=>showSelectionStatus(card.dataset.gameCard,state)});
  bindings.push({id:card.dataset.gameCard,binding});
 }
 window.ManabiTitleCollection?.refresh?.();
}
window.ManabiGameSelection=Object.freeze({initialize});
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',initialize,{once:true});else initialize();

