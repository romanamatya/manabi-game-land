import fs from 'node:fs/promises';
import {transformTitleMode} from './title-mode.mjs';
import path from 'node:path';
import crypto from 'node:crypto';
import vm from 'node:vm';
import {GAME_FIELDS} from '../shared-src/site/data-contract.js';
import {fileURLToPath} from 'node:url';
import {validateEnvironment, environmentScript} from './site-environment.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const mode = process.argv[2] || 'preview';
if (!['preview', 'production'].includes(mode)) throw Error('unknown-environment');

const config = validateEnvironment(JSON.parse(await fs.readFile(path.join(root, 'environments', `${mode}.json`), 'utf8')));
const source = path.join(root, 'shared-src/site');
const out = path.join(root, mode === 'preview' ? 'preview' : '.release/production');
const blocked = mode === 'production' && !config.productionReleaseApproved;
if (out === root || (mode === 'production' && !out.startsWith(path.join(root, '.release') + path.sep))) {
  throw Error('unsafe-production-output');
}

async function listFiles(dir, rel = '') {
  const result = [];
  for (const entry of await fs.readdir(dir, {withFileTypes: true})) {
    const next = path.join(rel, entry.name);
    if (entry.isDirectory()) result.push(...await listFiles(path.join(dir, entry.name), next));
    else result.push(next.split(path.sep).join('/'));
  }
  return result.sort();
}

const sourceFiles = await listFiles(source);
const sourceDigests = new Map();
for (const rel of sourceFiles) {
  sourceDigests.set(rel, crypto.createHash('sha256').update(await fs.readFile(path.join(source, rel))).digest('hex'));
}
const buildId = crypto.createHash('sha256')
  .update(JSON.stringify({mode, config, source: [...sourceDigests], titleMode:await fs.readFile(new URL('./title-mode.mjs',import.meta.url),'utf8')}))
  .digest('hex').slice(0, 12);

const catalogContext = {window: {}};
vm.runInNewContext(await fs.readFile(path.join(source, 'profile-catalog.js'), 'utf8'), catalogContext);
const fullCatalog = catalogContext.window.ManabiProfileCatalog;
const catalogById = new Map(fullCatalog.map(game => [game.id, game]));
if (catalogById.size !== fullCatalog.length) throw Error('duplicate-game-id-in-catalog');
for (const id of config.gameIds) if (!catalogById.has(id)) throw Error(`unknown-game-id:${id}`);
const catalogGameIds = [...new Set([...config.gameIds, ...(config.staticLocalGameIds || [])])];
for (const id of config.rankingGameIds) {
  if (!catalogGameIds.includes(id)) throw Error(`ranking-game-not-published:${id}`);
}
const releaseCatalog = config.gameIds.map(id => {
  const game = catalogById.get(id);
  return {id, name: game.name, field: game.field || GAME_FIELDS[id] || `${id}BestStreak`, rankingEnabled: config.rankingGameIds.includes(id)};
});

const entries = [];
for (const rel of sourceFiles) {
  const input = await fs.readFile(path.join(source, rel));
  if (input.includes(0)) {
    const outputPath = path.join(out, rel);
    await fs.mkdir(path.dirname(outputPath), {recursive: true});
    await fs.writeFile(outputPath, input);
    entries.push({path: rel, sourceSHA256: sourceDigests.get(rel), outputSHA256: crypto.createHash('sha256').update(input).digest('hex')});
    continue;
  }
  const original = input.toString('utf8');
  let text = transformTitleMode(rel, original, config, await fs.readFile(path.join(source,'titles.html'),'utf8'));
  if (rel === 'environment.js') text = environmentScript(config);
  if (rel === 'profile-catalog.js') {
    const games = catalogGameIds.map(id => ({...catalogById.get(id), rankingEnabled: config.rankingGameIds.includes(id)}));
    text = `window.ManabiProfileCatalog=${JSON.stringify(games)};\n`;
  }
  if (rel.endsWith('.html')) {
    if (mode === 'preview' && config.staticLocalGameIds?.includes('fractionBasics')) {
      text = text.replace(/(<script src="((?:\.\.\/)?)public-admin-settings\.js[^"]*"><\/script>)/,
        '$1<script src="$2fraction-public-settings.js"></script>');
    }
    if (mode === 'preview' && config.managedVisibilityGameIds?.some(id => ['fractionTransformInput', 'fractionCompare', 'fractionCalculationInput'].includes(id))) {
      text = text.replace(/(<script src="((?:\.\.\/)?)public-admin-settings\.js[^"]*"><\/script>)/,
        '$1<script src="$2fraction-input-settings.js?v=review"></script>');
    }
    if (mode === 'preview') {
      text=text.replace(/(<script src="((?:\.\.\/)?)public-admin-settings\.js[^"]*"><\/script>(?:<script src="[^"]*fraction-(?:public|input)-settings\.js[^"]*"><\/script>)*)/, '$1<script src="$2preview-catalog-parity.js?v='+buildId+'"></script>');
    }
    if (!text.includes('src="environment.js') && !text.includes('src="../environment.js')) {
      text = text.replace('<head>', `<head><script src="${rel.startsWith('games/') ? '../' : ''}environment.js"></script>`);
    }
    if(mode==='preview')text=text.replace(/(<script[^>]+src="((?:\.\.\/)?)economy-core\.js[^"]*"><\/script>)/, '<script src="$2newyear-core.js"></script>$1');
    text = text.replace(/(<script[^>]+src="(?:\.\.\/)?economy-core\.js[^\"]*"><\/script>)/, `$1<script src="${rel.startsWith('games/') ? '../' : ''}storage-adapters.js"></script>`);
    if (mode === 'production' && rel === 'index.html') text = text.replace(/<a class="mq-admin-login"[^>]*>[\s\S]*?<\/a>/g, '');
    if (mode === 'production') {
      text = text.replace(/<article\b[^>]*>[\s\S]*?<\/article>/g, article => {
        const id = article.match(/games\/([^/"?]+)\.html/)?.[1];
        return id && !config.gameIds.includes(id) ? '' : article;
      });
      if (rel.startsWith('games/') && !config.gameIds.includes(path.basename(rel, '.html'))) {
        text = '<!doctype html><html lang="ja"><meta charset="utf-8"><title>未公開</title><p>このゲームは本番公開されていない。</p></html>';
      }
    }
    if (blocked) {
      text = text.replace(/<script\b([^>]*)>/g, (match, attrs) => `<script type="application/x-manabi-blocked"${attrs.replace(/\btype="[^"]*"/g, '')}>`);
      text = text.replace('</body>', '<section role="status" style="position:fixed;inset:0;background:white;z-index:2147483647;padding:3rem;font:20px system-ui"><h1>本番向け確認出力・未承認</h1><p>本番の認証・Rules・公開承認が未確認のため、全スクリプトを停止している。Firebaseへの通信とデータ保存は行わない。</p></section></body>');
    }
  }
  // Isolated adventure redesign: root production files are not changed.
  if (mode === 'preview' && rel.endsWith('.html') && (/^(index|math|math-calculation|math-geometry|math-fractions|math-change-patterns|math-second-term|japanese|social|science|language|titles|shop)\.html$/.test(rel) || rel.startsWith('games/'))) {
    const prefix=rel.startsWith('games/')?'../':'';
    text=text.replace('</head>',`<link rel="stylesheet" href="${prefix}adventure.css"><script type="module" src="${prefix}adventure-ui.js"></script></head>`);
  }
  if(mode==='preview'&&rel==='index.html')text=text.replace('</head>','<link rel="stylesheet" href="newyear-home.css"><script type="module" src="newyear-entry.js"></script></head>');
  // A source/config digest invalidates caches consistently across both environments.
  const relativeModule = new RegExp(`([\"'])((?:\\.\\.?/)[^\"'\\s?]+\\.js)\\1`, 'g');
  text = text.replace(relativeModule, `$1$2?v=${buildId}$1`);
  text = text.replace(/(src="(?:\.\.\/)?environment\.js)"/g, `$1?v=${buildId}"`);
  if (rel.endsWith('.html')) text = text.replace(/(href="(?:\.\.\/)?[A-Za-z0-9_-]+\.css)"/g, `$1?v=${buildId}"`);
  text = text.replace(/((?:[A-Za-z0-9_-]+)\.(?:js|css))\?v=[^"'\s<>]*/g, `$1?v=${buildId}`);
  await fs.mkdir(path.dirname(path.join(out, rel)), {recursive: true});
  await fs.writeFile(path.join(out, rel), text);
  entries.push({path: rel, sourceSHA256: sourceDigests.get(rel), outputSHA256: crypto.createHash('sha256').update(text).digest('hex')});
}

if (mode === 'production') {
  try { await fs.cp(path.join(root, 'assets'), path.join(out, 'assets'), {recursive: true}); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
}
const manifest = {
  buildId,
  environment: mode,
  projectId: config.projectId,
  runtimeBlocked: blocked,
  playerSyncEnabled: false,
  publicRootTouched: false,
  sourceRoot: 'shared-src/site',
  gameCatalog: releaseCatalog,
  files: entries
};
await fs.writeFile(path.join(out, 'BUILD-MANIFEST.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log(`Generated ${entries.length} shared source files for ${mode}; build=${buildId}; runtimeBlocked=${blocked}; live production root untouched`);
