import {mkdir, readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';
import vm from 'node:vm';

const source = new URL('../shared-src/site/', import.meta.url);
const read = file => readFile(new URL(file, source), 'utf8');
const output = path.resolve(process.argv[2] || '.release/change-patterns-review.html');
const safeScript = code => '<script>\n' + code.replace(/<\/script/gi, '<\\/script') + '\n</script>';
const ctx = {window: {}};
vm.runInNewContext(await read('profile-catalog.js'), ctx);
const catalog = ctx.window.ManabiProfileCatalog.filter(game => game.id === 'changePatterns');
for (const entry of catalog) {
  for (const title of entry.titles) {
    if (title.image) {
      const bytes = await readFile(new URL(title.image, source));
      title.image = 'data:image/png;base64,' + bytes.toString('base64');
    }
  }
}
const config = {
  mode: 'preview', staticLocalGameIds: ['changePatterns'], gameIds: [],
  rankingsRetired: true, campaignsEnabled: false,
};
const setup = `
window.MANABI_ENV = {preview: true, environment: 'preview'};
window.MANABI_BACKEND_CONFIG = ${JSON.stringify(config)};
window.ManabiProfileCatalog = ${JSON.stringify(catalog)};
(() => {
  const prefix = 'change-patterns-offline:';
  const memory = new Map();
  window.manabiStorage = {
    getItem(key) {
      if (memory.has(key)) return memory.get(key);
      try { return localStorage.getItem(prefix + key); } catch { return null; }
    },
    setItem(key, value) {
      const text = String(value);
      try { localStorage.setItem(prefix + key, text); memory.delete(key); }
      catch { memory.set(key, text); }
    },
    removeItem(key) {
      try { localStorage.removeItem(prefix + key); memory.delete(key); }
      catch { memory.set(key, null); }
    },
  };
})();
`;
const modules = await Promise.all(['economy-core.js', 'storage-adapters.js', 'economy.js', 'challenge120-core.js',
  'change-patterns-preview.js', 'celebration-effects.js', 'change-patterns-model.js', 'change-patterns-game.js'].map(read));
const alwaysPlayable = `window.ManabiChangePatternsPreview = Object.freeze({
  ...window.ManabiChangePatternsPreview, subscribe(listener) { listener('published'); },
});`;
const game = modules.pop().replace(/^import [^\n]*\n/, '');
const model = modules.pop().replace(/^export /gm,'');
const iconData = 'data:image/png;base64,'+(await readFile(new URL('assets/avatars/genki-kun.png',source))).toString('base64');
let html = (await read('games/changePatterns.html'))
  .replace('../assets/avatars/genki-kun.png', iconData)
  .replace(/<script[^>]*><\/script>/g,'')
  .replace(/<link[^>]*>/g,'')
  .replace(/<a href="\.\.\/math-change-patterns\.html"[^>]*>[^<]*<\/a>/,'<span>オフライン確認版</span>')
  .replace(/<a class="mq-game-home"[^>]*>.*?<\/a>/,'')
  .replace('</head>', '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; connect-src \'none\'; img-src data:">\n<style>' +
    await read('change-patterns.css') + '</style></head>');
html = html.replace('</body>', () => [setup, '(() => {\n'+model+'\nglobalThis.ManabiChangePatternsQuestions={gradeStage};})();', ...modules, alwaysPlayable, '(() => {\n' + model + '\n' + game + '\n})();']
  .map(safeScript).join('\n') + '</body>');
await mkdir(path.dirname(output), {recursive:true});
await writeFile(output, html);
console.log(output);
