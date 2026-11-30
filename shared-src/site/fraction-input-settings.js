(() => {
  const config = window.MANABI_BACKEND_CONFIG;
  const settings = window.ManabiPublicSettings;
  const games = ['fractionTransformInput', 'fractionCompare', 'fractionCalculationInput']
    .filter(id => config?.managedVisibilityGameIds?.includes(id));
  if (!settings || config?.mode !== 'preview' || config.expectedProjectId !== 'manabi-game-landcheck'
      || !games.length) return;

  window.ManabiPublicSettings = Object.freeze({
    ...settings,
    async subscribeGame(id, receive, reject) {
      if (!games.includes(id)) return settings.subscribeGame(id, receive, reject);
      const { F, db } = await window.ManabiFirebaseSession.open(config.firebase);
      const target = F.doc(db, 'previewSpark/v1/gameSettings/' + id);
      return F.onSnapshot(target, { includeMetadataChanges: true }, receive, reject);
    },
  });
})();
