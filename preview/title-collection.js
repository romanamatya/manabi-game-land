import { subjects, geometryGames, gameProgress, collectionProgress, summarizePublished } from './title-progress-model.js?v=03cb62105dcb';

const storage = window.manabiStorage;
const catalog = window.ManabiProfileCatalog || [];
const config = window.MANABI_BACKEND_CONFIG || {};
const subjectMap = window.ManabiEconomyCore?.games || {};
const statuses = new Map(catalog.map(game => [game.id, (config.availabilityEnabled||config.visibilityGameIds?.includes(game.id)) ? 'checking' : 'published']));
const activeBindings = [];
const params = new URL(location.href).searchParams;
let selectedGame = params.get('game') || '';
let subject = params.get('subject') || (selectedGame ? (catalog.find(g=>g.id===selectedGame)?.subject || subjectMap[selectedGame] || 'math') : 'all');
const node = (tag, text, className) => {
  const element = document.createElement(tag);
  if (text !== undefined) element.textContent = text;
  if (className) element.className = className;
  return element;
};
function progressMeter(percent, label) {
  const box = node('div', undefined, 'title-progress');
  box.append(node('strong', percent === null ? '―' : percent + '％'));
  if (percent !== null) {
    const meter = document.createElement('progress');
    meter.max = 100; meter.value = percent;
    meter.classList.toggle('complete', percent === 100);
    meter.setAttribute('aria-label', label);
    box.append(meter);
  }
  return box;
}
function artwork(game, title, size) {
  const wrap = node('span', undefined, 'collection-art' + (title.earned ? ' earned' : ' locked'));
  wrap.setAttribute('role', 'img');
  wrap.setAttribute('aria-label', title.name + '・' + (title.earned ? '獲得済み' : '未獲得'));
  // Full 512px PNGs are whole illustrations, not 1254px sprite sheets.
  const fullPNG = title.image?.endsWith('.png') && (title.standalone ||
    title.viewport?.every((value, index) => value === [0, 0, 512, 512][index]));
  if (fullPNG) {
    const badge = node('span', undefined, 'mq-badge');
    badge.style.setProperty('--badge-size', size + 'px');
    const image = document.createElement('img'); image.src = title.image;
    image.alt = ''; image.style.cssText = 'display:block;width:100%;height:100%;object-fit:contain';
    badge.append(image); wrap.append(badge);
  } else {
    const badge = window.ManabiIdentity?.badge(title.id, size);
    if (badge) wrap.append(badge);
    else wrap.append(node('span', title.name, 'mq-title-text-only'));
  }
  wrap.title = title.name + '（' + title.at + '問連続）';
  return wrap;
}
// Illustration-only controls in the collection; details are read-only.
function collectionTile(game, title, size) {
  const b = node('button', undefined, 'collection-art-button');
  b.type = 'button'; b.setAttribute('aria-label', title.name + '・' + (title.earned ? '獲得済み' : '未獲得'));
  const art = artwork(game,title,size);
  const fallback = art.querySelector('.mq-title-text-only');
  if (fallback) fallback.textContent = '🏅';
  b.append(art);
  b.onclick = () => showCollectionTitle(game,title);
  return b;
}
function showCollectionTitle(game,title) {
  let dialog = document.getElementById('collectionTitleDetail');
  if (!dialog) {
    dialog = node('dialog',undefined,'collection-title-detail');
    dialog.id = 'collectionTitleDetail';
    dialog.setAttribute('aria-labelledby','collectionDetailName');
    document.body.append(dialog);
  }
  const name = node('h2',title.name); name.id = 'collectionDetailName';
  const close = node('button','閉じる','collection-link'); close.type = 'button'; close.onclick = () => dialog.close();
  dialog.replaceChildren(artwork(game,title,140),name,node('p',game.name),node('p',title.at+'問連続正解・'+(title.earned?'獲得済み':'未獲得')),close);
  if (!dialog.open) dialog.showModal();
}
function view() { return collectionProgress(catalog, storage, statuses, subjectMap); }
function rewardArtwork(game) {
  const core = window.ManabiEconomyCore, model = window.ManabiProfile;
  if (!core) return [];
  const limited = (core.limitedRewards || []).filter(item => item.game === game.id);
  const shop = (core.catalog || []).filter(item => item.kind === 'icon' && item.achievement?.split(':')[0] === game.id);
  if (!limited.length && !shop.length) return [];
  const owned = new Set(window.ManabiEconomy?.snapshot?.().owned || []);
  const limitedOwned = new Set(model?.ownedLimited?.(storage) || []);
  const rewards = [
    ...limited.map(item => ({...item, acquired: limitedOwned.has(item.id) || game.best >= item.at, eligible: false})),
    ...shop.map(item => ({...item, at: Number(item.achievement.split(':')[1]), acquired: owned.has(item.id), eligible: window.ManabiEconomy?.productEligible?.(item.id) === true}))
  ];
  return rewards.map(item => {
    const state = item.acquired ? '獲得済み' : item.eligible ? '購入可能' : '未獲得';
    const card = node('span', undefined, 'title-row-reward ' + (item.acquired ? 'earned' : item.eligible ? 'eligible' : 'locked'));
    const label = item.name + '・' + item.at + '問連続' + (item.price ? '・' + item.price + 'pt' : '') + '・' + state;
    card.setAttribute('role','img'); card.setAttribute('aria-label', label); card.title = label;
    const img = document.createElement('img'); img.src = item.image; img.alt = '';
    card.append(img, node('small', item.eligible && !item.acquired ? '購入可' : '限定'));
    return card;
  });
}
function decorateCards() {
  for (const card of document.querySelectorAll('[data-game-card]')) {
    const definition = catalog.find(game => game.id === card.dataset.gameCard);
    if (!definition) continue;
    const game = gameProgress(definition, storage, subjectMap);
    card.classList.add('title-game-row');
    let art = card.querySelector('.title-row-art');
    if (!art) {
      art = node('div', undefined, 'title-row-art');
      art.setAttribute('aria-label', '称号の獲得状況');
      const percent = node('div', undefined, 'title-row-percent');
      const best = node('div', undefined, 'title-row-best');
      card.append(art, percent, best);
    }
    art.replaceChildren(...game.titles.map(title => artwork(game, title, 46)), ...rewardArtwork(game));
    card.querySelector('.title-row-percent').replaceChildren(progressMeter(game.percent, game.name + 'の称号達成率'));
    const record = card.querySelector('.title-row-best');
    record.replaceChildren(node('small', '自己最高'), node('strong', game.best + '問'));
    // The picker alone controls visibility and buttons. Never overwrite its state
    // from a second independent Firestore subscription.
    card.querySelectorAll('[data-game-ranking],.rank-button').forEach(n=>n.remove());
    if (!window.ManabiGameSelection) {
      const status = statuses.get(game.id);
      card.dataset.gameAvailability=status;
      card.hidden = status !== 'published';
      const play = card.querySelector('[data-game-play]');
      if (play) { play.disabled = status !== 'published'; play.textContent = status === 'published' ? 'プレイ' : '確認中'; }
    }
  }
}
function renderHome() {
  const host = document.getElementById('titleCollectionHome');
  if (!host) return;
  const result = view(), overall = result.overall;
  host.replaceChildren(node('h2', 'ぼく・わたしの称号コレクション'));
  const overview = node('div', undefined, 'collection-overview');
  const counts = node('div');
  counts.append(node('strong', overall.earned + ' / ' + overall.total + '個'), node('small', '獲得した称号'));
  overview.append(counts, progressMeter(overall.percent, '全教科の称号達成率'));
  const link = node('a', '称号コレクションを見る', 'collection-link'); link.href = 'titles.html'; overview.append(link);
  const rows = node('div', undefined, 'collection-subjects');
  for (const entry of result.subjects) {
    const card = node('a', undefined, 'collection-subject'); card.href = 'titles.html?subject=' + entry.id;
    card.append(node('span', entry.name), progressMeter(entry.percent, entry.name + 'の称号達成率'));
    rows.append(card);
  }
  host.append(overview, rows);
  if ([...statuses.values()].some(status => status === 'checking' || status === 'unknown')) {
    host.append(node('p', '公開状態を確認できたゲームで集計しています。', 'collection-note'));
  }
}
function renderCollection() {
  const host = document.getElementById('titleCollection');
  if (!host) return;
  const result = view();
  const tabs = document.getElementById('collectionSubjects');
  tabs.replaceChildren();
  for (const entry of [{id:'all', name:'全教科', percent:result.overall.percent}, ...result.subjects]) {
    const button = node('button', entry.name + ' ' + (entry.percent === null ? '―' : entry.percent + '％'));
    button.type = 'button'; button.setAttribute('aria-pressed', String(subject === entry.id));
    button.onclick = () => { subject = entry.id; selectedGame = ''; renderCollection(); };
    tabs.append(button);
  }
  const selectedSummary=subject==='all'?result.overall:result.subjects.find(s=>s.id===subject);
  let totals=document.getElementById('adventureTitleTotals'); if(totals&&selectedSummary)totals.textContent=selectedSummary.earned+' / '+selectedSummary.total+' 個';
  const games = result.games.filter(game => (subject === 'all' || game.subject === subject) && (game.status === 'published' || game.earned > 0));
  const chosen = games.find(game => game.id === selectedGame);
  host.replaceChildren();
  if (!games.length) { host.append(node('p', 'この教科のゲームは準備中です。')); return; }
  const controls = node('div', undefined, 'collection-game-picker');
  const label = node('label', 'ゲーム'); label.htmlFor = 'collectionGame';
  const select = document.createElement('select'); select.id = 'collectionGame';
  const all = node('option','すべて'); all.value = ''; select.append(all);
  for (const game of games) { const option = node('option', game.name); option.value = game.id; select.append(option); }
  select.value = chosen?.id || '';
  select.onchange = () => { selectedGame = select.value; renderCollection(); };
  controls.append(label, select); host.append(controls);
  if (!chosen) {
    const list = node('div', undefined, 'collection-overview-grid');
    for (const game of games) {
      const row = node('section', undefined, 'collection-overview-game');
      row.dataset.collectionGame = game.id; row.classList.toggle('adventure-complete', game.total>0&&game.earned===game.total);
      const heading = node('button', game.name, 'collection-overview-heading');
      heading.type='button'; heading.onclick=()=>{selectedGame=game.id;renderCollection()};
      const count = node('span', game.earned + '/' + game.total + ' 個', 'collection-overview-count');
      const art = node('div', undefined, 'collection-overview-art');
      art.append(...game.titles.map(title=>collectionTile(game,title,42)));
      row.append(heading,count,art);list.append(row);
    }
    host.append(list);return;
  }
  const heading = node('div', undefined, 'collection-game-heading');
  heading.append(node('h2', chosen.name), progressMeter(chosen.percent, chosen.name + 'の称号達成率'));
  const titles = node('ol', undefined, 'collection-title-grid');
  titles.style.setProperty('--rank-count', chosen.total);
  for (const title of chosen.titles) {
    const item = node('li', undefined, title.earned ? 'earned' : 'locked');
    item.append(collectionTile(chosen,title,64));
    titles.append(item);
  }
  const footer = node('div', undefined, 'collection-game-footer');
  footer.append(node('strong', '自己最高記録 ' + chosen.best + '問'));
  if (chosen.status === 'published') { const play = node('a', 'プレイ', 'collection-link'); play.href = 'games/' + chosen.id + '.html'; footer.append(play); }
  else footer.append(node('p', 'お休み中のゲームです。獲得した称号は残っています。'));
  host.append(heading, titles, footer);
}

function renderMathUnits() {
  const cards = document.querySelectorAll('.math-unit-row[data-unit-games]');
  if (!cards.length) return;
  const {games} = view();
  for (const card of cards) {
    const ids = new Set(card.dataset.unitGames.split(' '));
    const summary = summarizePublished(games.filter(game => ids.has(game.id)));
    const name = card.querySelector('h2').textContent;
    card.querySelector('.math-unit-progress').replaceChildren(
      progressMeter(summary.percent, name + 'の称号達成率'),
      ...(summary.total ? [node('small', summary.earned + ' / ' + summary.total + '個')] : []));
    card.querySelector('.math-unit-count').textContent = summary.games + 'ゲーム';
  }
}
function update() { decorateCards(); renderHome(); renderCollection(); renderMathUnits(); window.dispatchEvent(new Event('manabi-title-progress-change')); }
function start() {
  if (!config.rankingsRetired) return;
  if(document.querySelector('#mathCards,[data-game-card]'))document.body.classList.add('title-collection-picker');
  update();
  if ((!window.ManabiGameSelection || document.querySelector('#titleCollectionHome,#titleCollection,.math-unit-row[data-unit-games]')) && (config.availabilityEnabled||config.visibilityGameIds?.length) && window.ManabiPublicSettings) {
    for (const game of catalog.filter(g=>config.availabilityEnabled||config.visibilityGameIds?.includes(g.id))) {
      Promise.resolve(window.ManabiPublicSettings.subscribeGame(game.id, snapshot => {
        const explicitPublication = game.id === 'metalHeat' || game.id === 'fractionTransformInput' || game.id === 'fractionCompare' || game.id === 'fractionCalculationInput' || (game.id === 'fractionTransform' && config.mode === 'production');
        const fromCache = snapshot?.metadata?.fromCache === true;
        if (fromCache && !explicitPublication) return;
        const setting = !fromCache && snapshot?.exists?.() ? snapshot.data() : null;
        if (explicitPublication && setting?.status !== 'published') {
          const status = ['fractionTransformInput','metalHeat','fractionCompare','fractionCalculationInput'].includes(game.id) && !fromCache && (!setting || ['hidden','preparing'].includes(setting.status))
            ? 'hidden' : 'unknown';
          statuses.set(game.id, status);
          update();
          return;
        }
        const value = setting?.status || (setting?.published === false ? 'hidden' : setting?.published === true ? 'published' : 'unknown');
        statuses.set(game.id, value); update();
      }, () => { statuses.set(game.id, 'unknown'); update(); })).then(stop => activeBindings.push(stop))
        .catch(() => { statuses.set(game.id, 'unknown'); update(); });
    }
  }
  for (const event of ['storage', 'manabi-economy-change', 'manabi-profile-change', 'pageshow']) window.addEventListener(event, update);
  window.addEventListener('pagehide', event => { if(!event.persisted)activeBindings.splice(0).forEach(stop => stop?.()); });
  window.ManabiTitleCollection = { refresh: update, snapshot: view };
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
else start();
