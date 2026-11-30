import { expect, test } from '@playwright/test';
import { mockPublicVisibility } from './fixtures/public-visibility-browser.mjs';

const production = process.env.MGL_FRACTION_TARGET === 'production';
const base = 'http://127.0.0.1:4173/' + (production ? '' : 'preview/');
const game = 'games/fractionCompare.html';

test.use({ hasTouch: true, isMobile: true });
test.beforeEach(async ({ page }) => {
  await page.route('https://**/*', route => route.abort());
  await page.addInitScript(key => localStorage.setItem(key, '分数くらべテスト'),
    production ? 'mgl_nickname' : 'manabi_public_preview:mgl_nickname');
});

async function answer(page, correct = true) {
  const [a,b,c,d] = (await page.locator('#question .fraction span').allTextContents()).map(Number);
  const sign = Math.sign(a * d - c * b);
  await page.locator('#options button').nth(correct ? sign + 1 : (sign + 2) % 3).dispatchEvent('click');
}

function numberLineState(page) {
  return page.locator('#number-lines').evaluate(lines => ({
    content: lines.innerHTML,
    ticks: [...lines.querySelectorAll('.tick')].map(tick => {
      const { x, y, width, height } = tick.getBoundingClientRect();
      const label = getComputedStyle(tick.firstElementChild);
      return [x, y, width, height, label.color, label.backgroundColor, getComputedStyle(tick, '::after').content];
    }),
  }));
}

test('published game opens from the fractions menu and fits nine precise lines on landscape iPads', async ({ page }) => {
  await mockPublicVisibility(page, { fractionCompare: 'published' });
  for (const viewport of [{ width: 960, height: 540 }, { width: 1024, height: 768 }, { width: 1133, height: 744 }, { width: 1024, height: 650 }]) {
    await page.setViewportSize(viewport);
    await page.goto(base + 'math-fractions.html');
    const card = page.locator('[data-game-card="fractionCompare"]');
    await expect(card.locator('[data-game-ranking]')).toHaveCount(0);
    await card.locator('[data-game-play]').tap();
    await expect(page).toHaveURL(base + game);
    await expect(page.locator('.number-line')).toHaveCount(9);
    await expect(page.locator('#options button')).toHaveCount(3);
    expect(await page.locator('#number-lines').evaluate(diagram => {
      const axes = [...diagram.querySelectorAll('.axis')];
      const first = axes[0].getBoundingClientRect();
      return axes.every((axis, index) => {
        const box = axis.getBoundingClientRect(), parts = index + 2;
        const ticks = [...axis.children];
        return box.left === first.left && box.right === first.right && ticks.length === parts + 1
          && ticks.every((tick, j) => tick.className === 'tick'
            && tick.textContent === (j === 0 ? '0' : j === parts ? '1' : j + '/' + parts))
          && ticks.every((tick, j) => Math.abs(tick.getBoundingClientRect().left + 1 - box.left - box.width * j / parts) < 1)
          && ticks.slice(1).every((tick, j) => tick.firstElementChild.getBoundingClientRect().left
            > ticks[j].firstElementChild.getBoundingClientRect().right);
      });
    })).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight
      && document.documentElement.scrollWidth <= innerWidth
      && document.querySelector('#options').getBoundingClientRect().bottom <= innerHeight)).toBe(true);
    await expect.poll(() => page.locator('#titles img').evaluateAll(images => images
      .map(image => [image.naturalWidth, image.naturalHeight]))).toEqual(Array.from({ length: 5 }, () => [768,768]));
  }
});

test('only published preview settings expose the game and direct play', async ({ page }) => {
  await mockPublicVisibility(page, { fractionCompare: 'hidden' });
  await page.goto(base + 'math-fractions.html');
  await expect(page.locator('[data-game-card="fractionCompare"]')).toBeHidden();
  await page.goto(base + game);
  await expect(page.locator('#access')).toContainText('現在非公開');
  await expect(page.locator('#options')).toBeHidden();
});

test('feedback, titles, daily cap, analysis, separate records and 120-second challenge use the shared runtime', async ({ page }) => {
  await mockPublicVisibility(page, { fractionCompare: 'published' });
  await page.clock.install();
  await page.goto(base + game);
  await page.evaluate(() => window.manabiStorage.setItem('mgl_fractionTransform', '{"best":7}'));
  await expect(page.locator('#question-number')).toHaveText('第1問');
  const lines = await numberLineState(page);
  await expect(page.locator('#feedback')).toBeEmpty();
  await page.locator('.tick-label').filter({ hasText: /^1\/2$/ }).tap();
  await expect(page.locator('#feedback')).toBeEmpty();
  expect(await numberLineState(page)).toEqual(lines);
  await answer(page, false);
  await expect(page.locator('#feedback')).toContainText(/正しい答え：[＜＝＞]/);
  await expect(page.locator('#feedback')).toContainText(/数直線.*位置/);
  expect(await numberLineState(page)).toEqual(lines);
  await expect(page.locator('.number-line')).toHaveCount(9);
  await page.clock.runFor(1500);
  await expect(page.locator('#question-number')).toHaveText('第1問');
  await page.locator('#understood').tap();
  await expect(page.locator('#question-number')).toHaveText('第2問');
  await expect(page.locator('#feedback')).toBeEmpty();
  expect(await numberLineState(page)).toEqual(lines);
  await page.clock.pauseAt(await page.evaluate(() => Date.now() + 1000));
  await answer(page);
  expect(await numberLineState(page)).toEqual(lines);
  await page.clock.runFor(350);
  await expect(page.locator('#question-number')).toHaveText('第2問');
  await page.clock.runFor(200);
  await expect(page.locator('#question-number')).toHaveText('第3問');
  expect(await numberLineState(page)).toEqual(lines);
  for (let i = 1; i < 25; i++) {
    await answer(page);
    await page.clock.runFor(1100);
  }
  await expect(page.locator('#gate-title')).toHaveText('最高称号達成！');
  expect(await numberLineState(page)).toEqual(lines);
  await expect(page.locator('#titles .earned')).toHaveCount(5);
  await page.locator('#challenge-start').tap();
  await expect(page.locator('#clock')).toContainText('残り');
  for (let i = 0; i < 27; i++) {
    await answer(page);
    await page.clock.runFor(550);
  }
  await expect(page.locator('#economyDailyStatus')).toContainText('50/50pt');
  await expect(page.locator('#best')).toHaveText('52');
  expect(await page.evaluate(() => {
    const get = key => JSON.parse(window.manabiStorage.getItem(key));
    const analysis = Object.values(get('mgl_learning_analysis:fractionCompare'));
    return [analysis.reduce((sum, row) => sum + row.total, 0), get('mgl_fractionTransform').best];
  })).toEqual([53, 7]);
  await page.clock.fastForward(120000);
  await expect(page.locator('#gate-title')).toHaveText('120秒チャレンジ終了');
  await page.reload();
  await expect(page.locator('#best')).toHaveText('52');
  await page.goto(base + 'titles.html');
  await expect.poll(() => page.evaluate(() => window.ManabiTitleCollection?.snapshot().games
    .find(row => row.id === 'fractionCompare')?.best)).toBe(52);
});
