import {watchGameAvailability} from './game-selection-model.js?v=visibility-recovery-v1';
(() => {
  const card = document.querySelector('[data-game-card="metalHeat"]');
  const empty = document.querySelector('[data-science-empty]');
  if (card && empty) {
    const update = () => {
      empty.hidden = !card.hidden || card.dataset.gameAvailability==='checking';
      const label=empty.querySelector('strong');
      if(label)label.textContent=(!card.dataset.gameAvailability||card.dataset.gameAvailability==='checking')?'公開状態を確認中':card.dataset.gameAvailability==='unknown'?'公開状態を確認できません':'現在遊べるゲームはありません';
    };
    const observer = new MutationObserver(update);
    observer.observe(card, {attributes:true,attributeFilter:['hidden','data-game-availability']});
    window.addEventListener('pagehide', event => {if(!event.persisted)observer.disconnect()});
    update();
  }
  const status = document.querySelector('[data-subject-card="science"] .subject-status');
  if (!status) return;
  let current='checking';
  const labels={published:'ゲームを選ぶ',checking:'公開状態を確認中',unknown:'公開状態を確認できません',hidden:'現在遊べるゲームなし',preparing:'準備中'};
  const binding=watchGameAvailability('metalHeat',window.ManabiPublicSettings,state=>{current=state;status.textContent=labels[state]},{requireExplicitStatus:true});
  window.addEventListener('pagehide',event=>{if(!event.persisted)binding.dispose()});
  window.addEventListener('pageshow',event=>{if(event.persisted)void binding.retry()});
  window.addEventListener('online',()=>{if(['checking','unknown'].includes(current))void binding.retry()});
})();
