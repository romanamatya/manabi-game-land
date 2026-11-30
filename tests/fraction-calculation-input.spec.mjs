import { expect, test } from '@playwright/test';
import { mockPublicVisibility } from './fixtures/public-visibility-browser.mjs';

const game = 'fractionCalculationInput';
const production = process.env.MGL_FRACTION_INPUT_TARGET === 'production';
const base = 'http://127.0.0.1:4173/' + (production ? '' : 'preview/');
const scope = production ? '' : 'manabi_public_preview:';
const titles = new Map([
  [3, ['分数計算ルーキー','badge_01_rookie.png']],
  [5, ['分数計算ハンター','badge_02_hunter.png']],
  [10, ['分数計算マスター','badge_03_master.png']],
  [15, ['分数計算の達人','badge_04_expert.png']],
  [25, ['分数計算の覇王','badge_05_emperor.png']],
]);

async function verifyArt(images, count) {
  await expect(images).toHaveCount(count);
  const sizes = await images.evaluateAll(items => Promise.all(items.map(async image => {
    await image.decode();
    return [image.naturalWidth, image.naturalHeight];
  })));
  expect(sizes).toEqual(Array.from({ length: count }, () => [512,512]));
  for (const image of await images.all()) await expect(image).toBeInViewport({ratio: 1});
}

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
  await page.addInitScript(scope => localStorage.setItem(scope + 'mgl_nickname', '分数計算テスト'), scope);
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
    await verifyArt(page.locator('#titles img'), 5);
    const memo = page.locator('#memo-canvas');
    await expect(memo).toBeInViewport({ratio:1});
    await expect(page.getByRole('button',{name:'計算メモを全消去'})).toBeInViewport({ratio:1});
    expect((await memo.boundingBox()).width).toBeGreaterThanOrEqual(180);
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

test('25 earns all official titles, unlocks the challenge and retains independent local records', async ({ page }) => {
  await mockPublicVisibility(page,{[game]:'published'});
  await exampleDeck(page);
  await page.setViewportSize({width:1024,height:768});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.clock.install();
  await page.goto(gameURL);
  await page.evaluate(()=>window.manabiStorage.setItem('mgl_fractionTransformInput','{"best":5}'));
  await expect(field(page,'top')).toBeVisible();
  await page.clock.pauseAt(await page.evaluate(()=>Date.now()+1000));
  for (let i=0;i<25;i++) {
    await enter(page,[{top:'8',bottom:'6'}, {top:'2',bottom:'6'}, {whole:'1'}][i%3]);
    await hit(page,'submit');
    const earned = titles.get(i + 1);
    if (earned) {
      const [name, filename] = earned;
      const tower = page.locator('#titles li[data-at="'+(i + 1)+'"]');
      const celebration = page.locator('.mgl-celebration__title-card');
      await expect(tower).toContainText(name);
      await expect(tower.locator('img')).toHaveAttribute('src', new RegExp(filename+'$'));
      await expect(celebration.locator('h2')).toHaveText(name);
      await expect(celebration.locator('img')).toHaveAttribute('src', new RegExp(filename+'$'));
      await verifyArt(celebration.locator('img'), 1);
    }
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
  const collection = page.locator('.collection-title-grid li');
  await expect(collection.locator('strong')).toHaveText([...titles.values()].map(([name])=>name));
  const images = collection.locator('img');
  await verifyArt(images, 5);
  expect(await images.evaluateAll(items=>items.map(image=>image.src.split('/').pop())))
    .toEqual([...titles.values()].map(([,file])=>file));
});

test('offline review opens locally with zero external requests', async ({ page }) => {
  const external = [];
  page.on('request', request=>{if (/^https?:/.test(request.url())) external.push(request.url());});
  await page.goto(new URL('../.release/fraction_calculation_input_review.html', import.meta.url).href);
  await expect(page.getByText('オフライン確認版')).toBeVisible();
  await expect(field(page,'top')).toBeVisible();
  await expect(page.locator('#question')).not.toBeEmpty();
  await verifyArt(page.locator('#titles img'), 5);
  expect(await page.locator('#titles img').evaluateAll(items=>items.every(image=>image.src.startsWith('data:image/png;base64,')))).toBe(true);
  const memo = page.locator('#memo-canvas');
  const bounds = await memo.boundingBox();
  await page.touchscreen.tap(bounds.x+bounds.width/2,bounds.y+bounds.height/2);
  expect(await memo.evaluate(el=>el.getContext('2d').getImageData(0,0,el.width,el.height).data.some(value=>value!==0))).toBe(true);
  expect(external).toEqual([]);
});

test('memo uses black ink and clears only on request or when the next question appears', async ({ page, browserName }) => {
  await mockPublicVisibility(page, { [game]: 'published' });
  await exampleDeck(page);
  await page.setViewportSize({width:960,height:540});
  await page.clock.install();
  await page.goto(gameURL);
  const canvas = page.locator('#memo-canvas');
  await expect(field(page,'top')).toBeVisible();
  const point = async (x, y) => {
    const rect = await canvas.boundingBox();
    return [Math.round(rect.x + rect.width*x), Math.round(rect.y + rect.height*y)];
  };
  const pixel = (x=0.5,y=0.5) => canvas.evaluate((el, [x,y]) => {
    const rect=el.getBoundingClientRect();
    const px=Math.round((Math.round(rect.x+rect.width*x)-rect.x)*el.width/rect.width);
    const py=Math.round((Math.round(rect.y+rect.height*y)-rect.y)*el.height/rect.height);
    return Array.from(el.getContext('2d').getImageData(px,py,1,1).data);
  },[x,y]);
  const blank = () => canvas.evaluate(el=>el.getContext('2d').getImageData(0,0,el.width,el.height).data.every(byte=>byte===0));
  const ink = async () => expect(await pixel()).toEqual([0,0,0,255]);
  await expect(canvas).toHaveCSS('touch-action','none');
  await expect(canvas).toHaveCSS('background-color','rgb(255, 255, 255)');
  await enter(page,{top:'1',bottom:'6'});

  const start=await point(0.25,0.5), middle=await point(0.5,0.5), end=await point(0.75,0.5);
  await page.mouse.move(...start);
  await page.mouse.down();
  await page.mouse.move(...end,{steps:6});
  await page.mouse.up();
  await ink();
  await page.getByRole('button',{name:'計算メモを全消去'}).tap();
  expect(await blank()).toBe(true);
  await expect(field(page,'top')).toContainText('1');
  await expect(field(page,'bottom')).toContainText('6');

  await page.touchscreen.tap(...middle);
  await ink();
  await key(page,'clear').tap();
  await ink();
  await expect(field(page,'top')).toContainText('□');
  await page.getByRole('button',{name:'計算メモを全消去'}).tap();

  expect(await blank()).toBe(true);
  await canvas.evaluate((el, {start,end}) => {
    for (const [type, coords, buttons] of [['pointerdown',start,1],['pointermove',end,1],['pointerup',end,0]]) {
      el.dispatchEvent(new PointerEvent(type,{pointerId:8,pointerType:'pen',button:0,buttons,clientX:coords[0],clientY:coords[1]}));
    }
  },{start,end});
  await ink();

  await enter(page,{top:'1',bottom:'6'});
  await hit(page,'submit');
  await expect(page.locator('#feedback')).toContainText('正しい答え');
  await ink();
  await page.locator('#understood').tap();
  await expect(page.locator('#question-number')).toHaveText('第2問');
  expect(await blank()).toBe(true);

  await page.setViewportSize({width:1194,height:834});
  await page.touchscreen.tap(...await point(0.5,0.5));
  await ink();
  await enter(page,{top:'2',bottom:'6'});
  await page.clock.pauseAt(await page.evaluate(()=>Date.now()+1000));
  await hit(page,'submit');
  await ink();
  await page.clock.runFor(550);
  await expect(page.locator('#question-number')).toHaveText('第3問');
  expect(await blank()).toBe(true);
  await expect(page.locator('#streak')).toHaveText('1');
  await expect(page.locator('#points')).toHaveText('1');

  if (browserName === 'chromium') {
    const [leftX, leftY] = await point(0.25,0.5);
    const [rightX, rightY] = await point(0.75,0.5);
    const session = await page.context().newCDPSession(page);
    await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:leftX,y:leftY}]});
    await session.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:rightX,y:rightY}]});
    await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await ink();
    await session.detach();
  }
});
