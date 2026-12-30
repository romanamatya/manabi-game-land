(() => {
  const config = window.MANABI_BACKEND_CONFIG;
  if (config?.mode !== 'preview' || !config.staticLocalGameIds?.includes('changePatterns')) return;
  const visibilityKey = 'manabi_public_preview:changePatterns:visibility';
  const analysisKey = 'manabi_public_preview:changePatterns:analysis';
  const campaignKey = 'manabi_public_preview:changePatterns:campaign';
  if (new URL(location.href).searchParams.get('review')==='1') {
    try { localStorage.setItem(visibilityKey,'published'); } catch {}
  }
  const status = () => {
    if(window.MANABI_ENV?.preview===true&&!window.ManabiPreviewVisibilityTest&&!new URL(location.href).searchParams.has('adminTest'))return 'published';
    try { return localStorage.getItem(visibilityKey) === 'published' ? 'published' : 'hidden'; }
    catch { return 'hidden'; }
  };
  const subscribe = listener => {
    const notify = () => listener(status());
    const sync = event => { if (event.key === visibilityKey || event.key === null) notify(); };
    window.addEventListener('storage', sync);
    window.addEventListener('change-patterns-visibility', notify);
    notify();
    return () => {
      window.removeEventListener('storage', sync);
      window.removeEventListener('change-patterns-visibility', notify);
    };
  };
  window.ManabiChangePatternsPreview = Object.freeze({
    status, subscribe,
    setCampaign(enabled,startAt=Date.now(),endAt=Date.now()+3600000) {
      if(enabled&&(!Number.isSafeInteger(startAt)||!Number.isSafeInteger(endAt)||startAt>=endAt))throw Error('invalid-campaign');
      localStorage.setItem(campaignKey,JSON.stringify({enabled,startAt,endAt}));
    },
    campaignPolicy(at) {
      try {
        const campaign=JSON.parse(localStorage.getItem(campaignKey)||'null');
        return {multiplier:campaign?.enabled&&campaign.startAt<=at&&at<campaign.endAt?2:1,cap:50};
      } catch { return {multiplier:1,cap:50}; }
    },
    setPublished(published) {
      if (published) localStorage.setItem(visibilityKey, 'published');
      else localStorage.removeItem(visibilityKey);
      window.dispatchEvent(new Event('change-patterns-visibility'));
    },
    analysis() {
      try { return JSON.parse(localStorage.getItem(analysisKey)) ?? {}; }
      catch { return {}; }
    },
    record(kind, stage, correct) {
      try {
        const data = this.analysis();
        const row = data[kind + ':' + stage] ??= {attempts: 0, correct: 0};
        row.attempts++;
        row.correct += Number(correct);
        localStorage.setItem(analysisKey, JSON.stringify(data));
      } catch { /* Local analysis must not block play. */ }
    },
  });
  const settings = window.ManabiPublicSettings;
  if (settings) window.ManabiPublicSettings = Object.freeze({
    ...settings,
    subscribeGame(id, receive, reject) {
      if (id !== 'changePatterns') return settings.subscribeGame(id, receive, reject);
      return Promise.resolve(subscribe(value => receive({
        exists: () => true, data: () => ({status: value}), metadata: {fromCache: false},
      })));
    },
  });
})();
