(() => {
  const card = document.querySelector('[data-game-card="metalHeat"]');
  const empty = document.querySelector('[data-science-empty]');
  if (card && empty) {
    const update = () => { empty.hidden = !card.hidden; };
    const observer = new MutationObserver(update);
    observer.observe(card, { attributes:true, attributeFilter:['hidden'] });
    window.addEventListener('pagehide', () => observer.disconnect(), { once:true });
    update();
  }

  const status = document.querySelector('[data-subject-card="science"] .subject-status');
  const settings = window.ManabiPublicSettings;
  if (!status || !settings) return;
  const update = published => { status.textContent = published ? 'ゲームを選ぶ' : '準備中'; };
  const failed = () => update(false);
  void Promise.resolve().then(() => settings.subscribeGame('metalHeat', snapshot => {
    if (snapshot.metadata?.fromCache) return;
    update(snapshot.exists() && snapshot.data()?.status === 'published');
  }, failed)).then(dispose => {
    if (typeof dispose === 'function') window.addEventListener('pagehide', dispose, { once:true });
  }).catch(failed);
})();
