import {test, expect} from '@playwright/test';

const offline = new URL('../.release/change-patterns-review.html', import.meta.url).href;
const preview = 'http://127.0.0.1:4173/preview';
test.use({viewport: {width: 1024, height: 768}, hasTouch: true, isMobile: true});

test('オフラインで4段階を順にタップし、最後だけ加点して3種類を巡る', async ({page}) => {
  const outgoing = [];
  page.on('request', request => {
    if (/^https?:/.test(request.url())) outgoing.push(request.url());
  });
  await page.addInitScript(() => {
    Math.random = () => 0;
    localStorage.setItem('change-patterns-offline:mgl_changePatterns', JSON.stringify({best: 2, streak: 2, titles: []}));
  });
  await page.goto(offline);
  const tap = selector => page.locator(selector).tap();
  const keys = async value => {
    for (const key of value) await tap('[data-key="' + key + '"]');
  };
  const next = async () => { await tap('#submit'); await tap('#next'); };
  await expect(page.locator('#kind')).toHaveText('和が一定');
  await tap('#submit');
  await expect(page.locator('#message')).toContainText('最後まで');
  await expect(page.locator('#streak')).toHaveText('2');
  await expect(page.locator('#next')).toBeHidden();
  await expect(page.locator('input, [contenteditable]')).toHaveCount(0);
  await keys('64');
  await tap('[data-edit="delete"]');
  for (const [index, value] of [...'543'].entries()) {
    await tap('[data-cell="' + (index + 1) + '"]');
    await keys(value);
  }
  await next();
  await expect(page.locator('#step')).toContainText('2 / 4');
  await expect(page.locator('[data-choice]')).toHaveCount(4);
  await expect(page.locator('#keys')).toBeHidden();
  await expect(page.locator('#value')).toHaveCount(0);
  await tap('#submit');
  await expect(page.locator('#message')).toContainText('1つ選び');
  await page.getByRole('button', {name: '1ずつ増える', exact: true}).tap();
  await tap('#submit');
  await expect(page.locator('#message')).toContainText('もう一度');
  await expect(page.locator('#streak')).toHaveText('0');
  await page.getByRole('button', {name: '1ずつ減る', exact: true}).tap();
  await next();
  await expect(page.locator('#step')).toContainText('3 / 4');
  const formulaLabel = page.locator('.response-label');
  await expect(formulaLabel).toHaveText('式');
  const labelBox = await formulaLabel.boundingBox();
  const formulaBox = await page.locator('#value').boundingBox();
  expect(labelBox.x + labelBox.width).toBeLessThanOrEqual(formulaBox.x);
  await keys('□＋○＝9');
  await tap('#submit');
  await expect(page.locator('#next')).toBeHidden();
  await tap('[data-edit="clear"]');
  await keys('○＝8−□');
  await next();
  await expect(page.locator('#step')).toContainText('4 / 4');
  await expect(page.locator('.answer-equation')).toContainText('○＝8−□');
  await expect(page.locator('#points')).toHaveText('0');
  await keys('2');
  await page.locator('#submit').evaluate(button => { button.click(); button.click(); });
  await expect(page.locator('#points')).toHaveText('1');
  await expect(page.locator('#streak')).toHaveText('0');
  await expect(page.locator('#best')).toHaveText('2');
  await expect(page.locator('.mgl-celebration--title')).toHaveCount(0);
  await tap('#next');
  await expect(page.locator('#kind')).toHaveText('差が一定');
  for (const [index, value] of [...'4567'].entries()) {
    await tap('[data-cell="' + index + '"]');
    await keys(value);
  }
  await next();
  await expect(page.locator('#prompt')).toContainText('いつもいくつちがいますか');
  await page.getByRole('button', {name: '1ちがう', exact: true}).tap();
  await tap('#submit');
  await expect(page.locator('#message')).toContainText('もう一度');
  await page.getByRole('button', {name: '2ちがう', exact: true}).tap();
  await next();
  await keys('○−□＝2');
  await next();
  await keys('8');
  await next();
  await expect(page.locator('#kind')).toHaveText('倍の関係');
  await expect(page.locator('#points')).toHaveText('2');
  for (const [index, value] of ['4', '6', '8', '10'].entries()) {
    await tap('[data-cell="' + index + '"]');
    await keys(value);
  }
  await next();
  await page.getByRole('button', {name: '2ずつ増える', exact: true}).tap();
  await next();
  await expect(page.locator('#step')).toContainText('3 / 4');
  await keys('□×2＝○');
  await next();
  await keys('12');
  await tap('#submit');
  await expect(page.locator('#streak')).toHaveText('1');
  await expect(page.locator('#best')).toHaveText('2');
  await expect(page.locator('#points')).toHaveText('3');
  assertNoHorizontalOverflow(await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]));
  expect(outgoing).toEqual([]);
});

function assertNoHorizontalOverflow([width, viewportWidth]) {
  expect(width).toBeLessThanOrEqual(viewportWidth);
}

test('確認用の掲載は初期非公開で、このブラウザーの公開設定で切り替わる', async ({page}) => {
  await page.addInitScript(() => localStorage.setItem('manabi_public_preview:mgl_nickname', 'かくにん'));
  await page.goto(preview + '/games/changePatterns.html');
  await expect(page.locator('#access')).toBeVisible();
  await expect(page.locator('#playing')).toBeHidden();
  await page.evaluate(() => window.ManabiChangePatternsPreview.setPublished(true));
  await expect(page.locator('#playing')).toBeVisible();
  await page.reload();
  await expect(page.locator('#playing')).toBeVisible();
  await expect(page.locator('.mq-game-home')).toHaveAttribute('href', '../index.html');
  await page.getByText('称号タワー', {exact: true}).tap();
  const tower = page.locator('#titles');
  await expect(tower.locator('img')).toHaveCount(5);
  await expect(tower).toContainText('変わり方ルーキー');
  await expect(tower).toContainText('変わり方の覇王');
  await page.goto(preview + '/titles.html?game=changePatterns');
  await page.locator('#collectionGame').selectOption('changePatterns');
  await expect(page.locator('.collection-title-grid li')).toHaveCount(5);
  await expect(page.locator('.collection-title-grid li').last()).toContainText('変わり方の覇王');
  await expect(page.locator('.collection-title-grid li img').last()).toHaveJSProperty('naturalWidth', 512);
  await page.goto(preview + '/games/changePatterns.html');
  await page.evaluate(() => window.ManabiChangePatternsPreview.setPublished(false));
  await expect(page.locator('#access')).toBeVisible();
});

test('25題到達で最高称号を獲得し、120秒チャレンジを解放する', async ({page}) => {
  await page.clock.install();
  await page.addInitScript(() => {
    Math.random = () => 0;
    localStorage.setItem('change-patterns-offline:mgl_changePatterns', JSON.stringify({best: 24, streak: 24, titles: []}));
  });
  await page.goto(offline);
  const tap = selector => page.locator(selector).tap();
  const keys = async value => {
    for (const key of value) await tap('[data-key="' + key + '"]');
  };
  const next = async () => { await tap('#submit'); await tap('#next'); };
  await expect(page.locator('#challenge-menu')).toBeHidden();
  for (const [index, value] of [...'6543'].entries()) {
    await tap('[data-cell="' + index + '"]');
    await keys(value);
  }
  await next();
  await page.getByRole('button', {name: '1ずつ減る', exact: true}).tap();
  await next();
  await keys('□＋○＝8');
  await next();
  await keys('2');
  await tap('#submit');
  await expect(page.locator('#best')).toHaveText('25');
  await expect(page.locator('#titles .earned')).toHaveCount(5);
  await expect(page.locator('#message')).toContainText('変わり方の覇王');
  const award = page.locator('.mgl-celebration--title');
  await expect(award).toBeVisible();
  await expect(award.locator('h2')).toHaveText('変わり方の覇王');
  await expect(award.locator('img')).toHaveJSProperty('naturalWidth', 512);
  await page.clock.fastForward(1000);
  await expect(award).toBeHidden();
  await tap('#next');
  await expect(page.locator('#gate-title')).toHaveText('120秒チャレンジ解放');
  await tap('#challenge-start');
  await expect(page.locator('#clock')).toContainText('残り');
  const state = await page.evaluate(() => JSON.parse(window.manabiStorage.getItem('mgl_challenge120_v1:changePatterns')));
  expect(state.deadline - state.startedAt).toBe(120000);
});
