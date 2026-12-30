export async function mockPublicVisibility(page, states = {}) {
  await page.addInitScript(()=>{window.ManabiPreviewVisibilityTest=true});
  return page.route(/\/public-firebase-session\.js(?:\?|$)/, route => route.fulfill({
    contentType: 'application/javascript',
    body: `window.ManabiFirebaseSession = { open: async () => {
      const states = ${JSON.stringify(states)};
      const snapshot = (path, fromCache = false) => {
        const id = path.split('/').pop();
        const state = Object.hasOwn(states, id) ? states[id] : id === 'fractionTransformInput' ? null : undefined;
        return {
          exists: () => state !== null,
          data: () => ({ status: state ?? 'published' }),
          metadata: { fromCache },
        };
      };
      return { db: {}, F: {
        doc(_db, path) { return path; },
        async getDocFromServer(path) { return snapshot(path); },
        onSnapshot(path, options, receive, reject) {
          if (states[path.split('/').pop()] === 'read-error') reject(new Error('visibility read failed'));
          else receive(snapshot(path));
          return () => {};
        },
      }};
    }};`,
  }));
}
