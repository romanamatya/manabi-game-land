import { test, expect } from '@playwright/test';
import { createDeck } from '../preview/metal-heat-model.js';
import { mockPublicVisibility } from './fixtures/public-visibility-browser.mjs';

const production = process.env.MGL_FRACTION_TARGET === 'production';
const base = 'http://127.0.0.1:4173/' + (production ? '' : 'preview/');
const url = base + 'games/metalHeat.html';
const scope = production ? '' : 'manabi_public_preview:';
function seeded() {
  let state = 762;
  return () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 2 ** 32;
}
test.use({ isMobile: true, hasTouch: true });
test.beforeEach(async ({page}) => {
  await page.route('https://**/*', route => route.abort());
  await page.addInitScript(key => localStorage.setItem(key, '理科確認'),scope+'mgl_nickname');
  await page.route(/\/metal-heat-model\.js\?v=[\w-]+$/, route => route.fulfill({
    contentType:'application/javascript',
    body:`export { GAME, questionFromPrompt } from './metal-heat-model.js?real';
      import { createDeck as makeDeck } from './metal-heat-model.js?real';
      export const createDeck = () => makeDeck((${seeded})());`,
  }));
});
const options = page => page.locator('#options button');
const answer = (page, value) => page.locator('#options button[data-value="'+value+'"]');

const titles = new Map([
  [3,'金ぞくルーキー'], [5,'ねつのハンター'], [10,'金ぞくマスター'],
  [15,'伝熱の達人'], [25,'金ぞくの覇王'],
]);

async function expectOfficialArtwork(images, { withinViewport = true } = {}) {
  await expect(images).toHaveCount(titles.size);
  const shown = await images.evaluateAll(async (entries, withinViewport) => Promise.all(entries.map(async image => {
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const context = canvas.getContext('2d');
    context.drawImage(image, 0, 0);
    const threshold = new URL(image.src).pathname.match(/\/metal-heat-titles\/(\d+)\.png$/)?.[1];
    const transparentCorner = context.getImageData(0, 0, 1, 1).data[3] === 0;
    const rect = image.getBoundingClientRect();
    return {threshold:Number(threshold), width:canvas.width, height:canvas.height, transparentCorner,
      fits:!withinViewport || (rect.width > 0 && rect.height > 0 && rect.left >= 0 && rect.right <= innerWidth + 1
        && rect.top >= 0 && rect.bottom <= innerHeight + 1)};
  })),withinViewport);
  expect(shown.sort((a,b) => a.threshold - b.threshold)).toEqual(
    [...titles.keys()].map(threshold => ({threshold, width:512, height:512, transparentCorner:true, fits:true})),
  );
}

for (const size of [{width:1024,height:768},{width:1194,height:834},{width:960,height:540}]) {
  test('six formats and correction feedback fit iPad landscape at '+size.width, async ({page}) => {
    await page.setViewportSize(size);
    await mockPublicVisibility(page,{metalHeat:'published'});
    await page.goto(base+'index.html');
    await expect(page.getByRole('link',{name:'理科 ゲームを選ぶ'})).toBeVisible();
    await page.getByRole('link',{name:'理科 ゲームを選ぶ'}).click();
    await expect(page.locator('[data-game-card="metalHeat"]')).toBeVisible();
    await expectOfficialArtwork(page.locator('[data-game-card="metalHeat"] .title-row-art img'), { withinViewport:false });
    await page.locator('[data-game-card="metalHeat"]').getByRole('button',{name:'プレイ'}).tap();
    await expect(page).toHaveURL(url);
    await expect(options(page)).toHaveCount(4);
    await page.goto(base+'titles.html?subject=science&game=metalHeat');
    await expectOfficialArtwork(page.locator('.collection-title-grid img'));
    await page.goto(url);
    const deck = createDeck(seeded());
    const seen = new Set();
    for (let i=0;i<20;i++) {
      const q=deck.next();
      if (!seen.has(q.type)) {
        seen.add(q.type);
        await expect(options(page)).toHaveCount(4);
        for (const button of await options(page).all()) {
          await expect(button).toBeInViewport();
          expect((await button.boundingBox()).height).toBeGreaterThanOrEqual(44);
        }
        if (q.type==='predict') {
          const frames = options(page).locator('svg');
          await expect(frames).toHaveCount(8);
          for (const frame of await frames.all()) {
            await expect(frame).toBeInViewport({ratio:1});
            expect((await frame.boundingBox()).height).toBeGreaterThan(50);
          }
        }
        if (q.type==='first'||q.type==='order') {
          await expect(page.locator('#diagram svg text')).toHaveCount(q.visual.sites.length);
          await expect(page.locator('#diagram .heat-caption')).toHaveText('赤い印：熱する場所（'+q.visual.where+'）');
          await expect(page.locator('#diagram .heat-source')).toBeVisible();
          const drawing = page.locator('#diagram svg');
          await expect(drawing).toBeInViewport({ratio:1});
          expect((await drawing.boundingBox()).height).toBeGreaterThan(size.height * .24);
          expect(await drawing.evaluate(svg => {
            const frame = svg.closest('.diagram').getBoundingClientRect();
            const box = svg.getBoundingClientRect();
            return box.top >= frame.top && box.bottom <= frame.bottom;
          })).toBe(true);
        }
      }
      await answer(page,q.options.find(v=>v!==q.answer)).tap();
      await expect(page.locator('#feedback')).toContainText(q.explanation);
      await expect(page.locator('#understood')).toBeInViewport();
      expect(await page.evaluate(() => ({
        x:document.documentElement.scrollWidth, y:document.documentElement.scrollHeight,
      }))).toEqual({x:size.width,y:size.height});
      await page.locator('#understood').tap();
    }
    expect(seen.size).toBe(6);
    await expectOfficialArtwork(page.locator('#titles img'));
  });
}
for (const status of [null,'hidden','preparing','read-error']) {
  test('list and direct URL are closed for '+status, async ({page}) => {
    await mockPublicVisibility(page,{metalHeat:status});
    await page.goto(base+'index.html');
    await expect(page.getByRole('link',{name:'理科 準備中'})).toBeVisible();
    await page.getByRole('link',{name:'理科 準備中'}).click();
    await expect(page.locator('[data-science-empty]')).toBeVisible();
    await expect(page.locator('[data-game-card="metalHeat"]')).toBeHidden();
    await page.goto(url);
    await expect(page.locator('#access')).toBeVisible();
    await expect(page.locator('#access')).not.toContainText('確認しています');
    await expect(options(page)).toHaveCount(0);
  });
}
test('tap guard, titles, daily cap, best and 120-second challenge use shared storage',async ({page})=>{
  await mockPublicVisibility(page,{metalHeat:'published'});
  await page.clock.install();
  await page.goto(url);
  const deck=createDeck(seeded());
  for(let n=1;n<=51;n++) {
    const button=answer(page,deck.next().answer);
    if(n===1) await button.evaluate(el=>{ el.click();el.click(); });
    else await button.tap();
    await expect(page.locator('#streak')).toHaveText(String(n));
    if (n===1) await expect(page.locator('.mgl-celebration--correct')).toBeVisible();
    if (titles.has(n)) {
      const overlay = page.locator('.mgl-celebration--title');
      await expect(overlay).toBeVisible();
      await expect(overlay.locator('h2')).toHaveText(titles.get(n));
      const image = overlay.locator('img');
      await expect(image).toHaveAttribute('src', new RegExp('/metal-heat-titles/'+n+'\\.png$'));
      await expect(image).toBeInViewport();
      expect(await image.evaluate(async element => {
        await element.decode();
        return [element.naturalWidth, element.naturalHeight];
      })).toEqual([512,512]);
      await expect(page.locator(`#titles [data-at="${n}"]`)).toHaveClass(/earned/);
    }
    await page.clock.fastForward([3,5,10,15,25].includes(n)?1050:530);
    if(n===25) {
      await expect(page.locator('#titles .earned')).toHaveCount(5);
      await page.locator('#challenge-start').tap();
      await expect(page.locator('#clock')).toContainText('残り 2:00');
    }
  }
  await expect(page.locator('#points')).toHaveText('50');
  await page.reload();
  await expect(page.locator('#best')).toHaveText('51');
  await expect(page.locator('#points')).toHaveText('50');
  await expect(page.locator('#titles .earned')).toHaveCount(5);
  await page.clock.fastForward(121000);
  await expect(page.locator('#gate-message')).toContainText('時間切れ');
});


test('review points and scores stay in preview storage with no remote writes',async ({page})=>{
  test.skip(production, 'Preview storage isolation is tested only on preview.');
  const externalRequests=[];
  page.on('request',request=>{
    if (!request.url().startsWith('http://127.0.0.1:4173/')) externalRequests.push(request.url());
  });
  await mockPublicVisibility(page,{metalHeat:'published'});
  await page.addInitScript(()=>{
    localStorage.setItem('mgl_metalHeat','production-score-sentinel');
    localStorage.setItem('mgl_economy_v1','production-points-sentinel');
  });
  await page.goto(url);
  const project=await page.evaluate(()=>({
    firebase:window.MANABI_BACKEND_CONFIG.firebase.projectId,
    expected:window.MANABI_BACKEND_CONFIG.expectedProjectId,
    sync:window.MANABI_BACKEND_CONFIG.playerSyncEnabled,
  }));
  expect(project).toEqual({firebase:'manabi-game-landcheck',expected:'manabi-game-landcheck',sync:false});
  await answer(page,createDeck(seeded()).next().answer).tap();
  await expect(page.locator('#points')).toHaveText('1');
  expect(await page.evaluate(()=>({
    best:JSON.parse(localStorage.getItem('manabi_public_preview:mgl_metalHeat')).best,
    productionScore:localStorage.getItem('mgl_metalHeat'),
    productionPoints:localStorage.getItem('mgl_economy_v1'),
  }))).toEqual({best:1,productionScore:'production-score-sentinel',productionPoints:'production-points-sentinel'});
  expect(externalRequests).toEqual([]);
});
