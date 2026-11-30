import { expect, test } from '@playwright/test';
import { mockPublicVisibility } from './fixtures/public-visibility-browser.mjs';

const game = 'fractionCalculationInput';
const base = 'http://127.0.0.1:4173/preview/';
const gameURL = base + 'games/' + game + '.html';
const target = page => page.locator('#options');
const key = (page, value) => target(page).locator('[data-key="' + value + '"]');
const field = (page, name) => target(page).locator('[data-field="' + name + '"]');
const hit = (page, value) => key(page, value).dispatchEvent('click');
async function enter(page, entry) {
  for (const [name, value] of Object.entries(entry)) {
    await field(page, name).dispatchEvent('click');
    for (const digit of value) await hit(page, digit);
  }
}
async function exampleDeck(page) {
  await page.route(/fraction-calculation-input-model\.js\?v=[^&]+$/, route => route.fulfill({
    contentType:'application/javascript',
    body:`export { GAME, checkInput, gradeAnswer } from './fraction-calculation-input-model.js?original';
    export function createDeck() {
      const examples=[[6,4,4,'4/6 ＋ 4/6','8/6','add'],[6,3,1,'3/6 － 1/6','2/6','subtract'],[4,3,1,'3/4 ＋ 1/4','1','add']];
      let index=0;
      return {next() {
        const [d,left,right,prompt,answer,operation]=examples[index++%examples.length];
        return {prompt,answer,operation,label:operation==='add'?'たし算':'ひき算',left:{form:'proper'},right:{form:'proper'},scorePrompt:{d,left,right,operation}};
      }};
    }`,
  }));
}

test.use({ hasTouch: true, isMobile: true });
test.beforeEach(async ({ page }) => {
  await page.route('https://**/*', route => route.abort());
  await page.addInitScript(() => localStorage.setItem('manabi_public_preview:mgl_nickname', '分数計算テスト'));
});

test('missing publication never enables the menu or direct game', async ({ page }) => {
  await mockPublicVisibility(page, { [game]: null });
  await page.goto(base + 'math-fractions.html');
  await expect(page.locator('[data-game-card="'+game+'"]')).toBeHidden();
  await page.goto(gameURL);
  await expect(page.locator('#access')).toContainText('公開準備中');
  await expect(target(page)).toBeHidden();
});

test('iPad landscape fits the prompt, keypad and categorized feedback', async ({ page }) => {
  await mockPublicVisibility(page, { [game]: 'published' });
  await exampleDeck(page);
  for (const viewport of [{width:960,height:540}, {width:1024,height:768}, {width:1194,height:834}]) {
    await page.setViewportSize(viewport);
    await page.goto(base + 'math-fractions.html');
    const card = page.locator('[data-game-card="'+game+'"]');
    await expect(card.locator('[data-game-ranking]')).toHaveCount(0);
    await card.getByRole('button',{name:'プレイ'}).tap();
    await expect(page.locator('#question .fraction')).toHaveCount(2);
    await expect(field(page,'top')).toHaveAttribute('aria-pressed','true');
    for (const button of [field(page,'whole'),field(page,'top'),field(page,'bottom'),key(page,'0'),key(page,'submit')]) {
      await expect(button).toBeInViewport({ratio:1});
      expect((await button.boundingBox()).height).toBeGreaterThanOrEqual(44);
    }
    await enter(page,{top:'4',bottom:'3'});
    await hit(page,'submit');
    await expect(page.locator('#feedback')).toContainText('まだ約分はしなくていいよ');
    await expect(page.locator('#understood')).toBeInViewport({ratio:1});
    expect(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight
      && document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
});

test('submitting incomplete and malformed answers leaves records untouched; graded answers use exact formats', async ({ page }) => {
  await mockPublicVisibility(page,{[game]:'published'});
  await exampleDeck(page);
  await page.clock.install();
  await page.goto(gameURL);
  await expect(field(page,'top')).toBeVisible();
  await key(page,'1').tap();
  await key(page,'2').tap();
  await key(page,'delete').tap();
  await expect(field(page,'top')).toContainText('1');
  await key(page,'clear').tap();
  await expect(field(page,'top')).toContainText('□');
  await hit(page,'submit');
  await expect(page.locator('[data-input-message]')).toContainText('最後まで');
  await enter(page,{whole:'1',top:'6',bottom:'6'});
  await hit(page,'submit');
  await expect(page.locator('[data-input-message]')).toContainText('分母より小さい');
  await hit(page,'clear');
  await enter(page,{top:'8',bottom:'0'});
  await hit(page,'submit');
  await expect(page.locator('[data-input-message]')).toContainText('分母に0');
  await expect(page.locator('#streak')).toHaveText('0');
  await expect(page.locator('#points')).toHaveText('0');
  expect(await page.evaluate(game=>window.manabiStorage.getItem('mgl_learning_analysis:'+game),game)).toBeNull();
  await hit(page,'clear');
  await enter(page,{whole:'1',top:'2',bottom:'6'});
  await page.clock.pauseAt(await page.evaluate(()=>Date.now()+1000));
  await key(page,'submit').evaluate(button=>{button.click();button.click();});
  await expect(page.locator('#streak')).toHaveText('1');
  await expect(page.locator('#points')).toHaveText('1');
  expect(await page.evaluate(game=>JSON.parse(window.manabiStorage.getItem('mgl_learning_analysis:'+game)).add,game)).toEqual({total:1,correct:1});
  await page.clock.runFor(550);
  await hit(page,'submit');
  await expect(page.locator('[data-input-message]')).toContainText('最後まで');
  await expect(page.locator('#streak')).toHaveText('1');
  await enter(page,{top:'1',bottom:'3'});
  await hit(page,'submit');
  await expect(page.locator('#feedback')).toContainText('分母は問題と同じ');
  await page.locator('#understood').dispatchEvent('click');
  await enter(page,{top:'4',bottom:'4'});
  await hit(page,'submit');
  await expect(page.locator('#feedback')).toContainText('整数で答えよう');
  await expect(page.locator('#streak')).toHaveText('0');
  await expect(page.locator('#best')).toHaveText('1');
});

test('25 earns all provisional titles, unlocks the challenge and retains independent local records', async ({ page }) => {
  await mockPublicVisibility(page,{[game]:'published'});
  await exampleDeck(page);
  await page.clock.install();
  await page.goto(gameURL);
  await page.evaluate(()=>window.manabiStorage.setItem('mgl_fractionTransformInput','{"best":5}'));
  await expect(field(page,'top')).toBeVisible();
  await page.clock.pauseAt(await page.evaluate(()=>Date.now()+1000));
  for (let i=0;i<25;i++) {
    await enter(page,[{top:'8',bottom:'6'}, {top:'2',bottom:'6'}, {whole:'1'}][i%3]);
    await hit(page,'submit');
    await page.clock.runFor(1100);
  }
  await expect(page.locator('#gate-title')).toHaveText('最高称号達成！');
  await expect(page.locator('#titles .earned')).toHaveCount(5);
  await expect(page.locator('#points')).toHaveText('25');
  await page.locator('#challenge-start').dispatchEvent('click');
  await expect(page.locator('#clock')).toContainText('2:00');
  for (let i=25;i<52;i++) {
    const entries=[{top:'8',bottom:'6'}, {top:'2',bottom:'6'}, {whole:'1'}][i%3];
    await target(page).evaluate((controls, values)=>{
      for (const [field, value] of Object.entries(values)) {
        controls.querySelector('[data-field="'+field+'"]').click();
        for (const digit of value) controls.querySelector('[data-key="'+digit+'"]').click();
      }
      controls.querySelector('[data-key="submit"]').click();
    }, entries);
    await page.clock.runFor(550);
  }
  await expect(page.locator('#points')).toHaveText('50');
  await expect(page.locator('#economyDailyStatus')).toContainText('50/50pt');
  await page.clock.fastForward(120000);
  await expect(page.locator('#gate-title')).toHaveText('120秒チャレンジ終了');
  await page.reload();
  await expect(page.locator('#best')).toHaveText('52');
  expect(await page.evaluate(()=>JSON.parse(window.manabiStorage.getItem('mgl_fractionTransformInput')).best)).toBe(5);
  await page.goto(base+'titles.html?subject=math&game='+game);
  await page.locator('#collectionGame').selectOption(game);
  await expect(page.locator('.collection-title-grid li.earned')).toHaveCount(5);
});

test('offline review opens locally with zero external requests', async ({ page }) => {
  const external = [];
  page.on('request', request=>{if (/^https?:/.test(request.url())) external.push(request.url());});
  await page.goto(new URL('../.release/fraction_calculation_input_review.html', import.meta.url).href);
  await expect(page.getByText('オフライン確認版')).toBeVisible();
  await expect(field(page,'top')).toBeVisible();
  await expect(page.locator('#question')).not.toBeEmpty();
  expect(external).toEqual([]);
});
