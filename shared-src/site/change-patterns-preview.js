(() => {
  const config = window.MANABI_BACKEND_CONFIG;
  if (config?.mode !== 'preview' || !config.staticLocalGameIds?.includes('changePatterns')) return;
  const visibilityKey = 'manabi_public_preview:changePatterns:visibility';
  const analysisKey = 'manabi_public_preview:changePatterns:analysis';
  const status = () => {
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
