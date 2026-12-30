import {test,expect} from '@playwright/test';
import {mockPublicVisibility} from './fixtures/public-visibility-browser.mjs';
const base='http://127.0.0.1:4173/preview/';
test.use({viewport:{width:1024,height:768},hasTouch:true,isMobile:true});
if(process.env.MGL_CHROME_CHANNEL)test.use({channel:process.env.MGL_CHROME_CHANNEL});
test.beforeEach(async({page},info)=>{
 await page.clock.setFixedTime(new Date('2026-12-30T09:00:00+09:00'));
 await page.route('https://**/*',r=>r.abort());
 if(!info.title.startsWith('public preview exposes'))await mockPublicVisibility(page,{verticalParallel:'published',fractionBasics:'published',fractionTransform:'published',fractionTransformInput:'published',fractionCompare:'published',fractionCalculationInput:'published',metalHeat:'published',connectingWords:'published',modifierWords:'published',worldFlags:'published',compassDirections:'published',changePatterns:'published',secondTermReviewLearn:'published',secondTermReviewHard:'published'});
 await page.addInitScript(()=>{localStorage.setItem('manabi_public_preview:mgl_nickname','確認児童');localStorage.setItem('manabi_public_preview:localPlayerId','adventure-test');localStorage.setItem('manabi_public_preview:mgl_keisan','{"best":20}');localStorage.setItem('manabi_public_preview:mgl_points','200')})
});
test('home islands, profile book, current event and normal game routes',async({page},info)=>{
 await page.goto(base+'index.html');await expect(page.locator('.adventure-home .adventure-island')).toHaveCount(5);
 await expect(page.locator('.adventure-home-links a')).toHaveCount(2);
 await page.locator('#accountMenu summary').tap();await expect(page.locator('#adventureBook')).toBeVisible();
 await expect(page.locator('.adventure-progress-line')).toHaveCount(5);
 await page.locator('#adventureBook .adventure-book-top button').tap();
 await page.screenshot({path:info.outputPath('home.png')});
 await page.clock.setFixedTime(new Date('2027-01-01T00:00:00+09:00'));
 await expect(page.locator('.adventure-event #christmasEntry')).toBeHidden();
 for(const [url,unit] of [['math.html','fractions'],['japanese.html','idioms'],['social.html','prefectures'],['science.html','heat'],['language.html','alphabet']]){
  await page.goto(base+url);const a=page.locator('[data-adventure-unit="'+unit+'"]');await expect(a).toBeVisible();await page.screenshot({path:info.outputPath(url+'.png')});
  await a.tap();await expect(page.locator('.adventure-quest')).toBeVisible();
  await expect(page.locator('.game-card:visible')).not.toHaveCount(0);
  await page.screenshot({path:info.outputPath(unit+'-board.png')});
 }
});
test('treasury and shop retain actual controls and assets',async({page},info)=>{
 await page.goto(base+'titles.html?subject=math');await expect(page.locator('.adventure-treasury .collection-overview-game').first()).toBeVisible();await page.locator('.collection-art-button').first().tap();await expect(page.locator('#collectionTitleDetail')).toBeVisible();await page.locator('#collectionTitleDetail button').tap();await page.screenshot({path:info.outputPath('treasury.png')});
 await page.goto(base+'shop.html');await expect(page.locator('.adventure-shop-tabs button')).toHaveCount(5);await expect(page.locator('#products .product').first()).toBeVisible();await page.locator('#products .product-art').first().tap();await expect(page.locator('#shopDetail')).toBeVisible();await page.locator('#shopDetail .shop-detail-close').tap();await page.screenshot({path:info.outputPath('shop.png')});
});

for(const size of [{width:960,height:540},{width:1194,height:834}])test('map is contained and original game grid stays hidden '+size.width,async({page})=>{
 await page.setViewportSize(size);
 await page.goto(base+'math.html');await expect(page.locator('.adventure-map')).toBeVisible();
 await expect(page.locator('#mathCards')).toBeHidden();
 for(const route of ['japanese.html','social.html','language.html']){await page.goto(base+route);await expect(page.locator('.adventure-map')).toBeVisible();await expect(page.locator('.game-grid')).toBeHidden(); expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(size.width+1);}
});

for(const size of [{width:960,height:540},{width:1024,height:768},{width:1194,height:834}])test('five islands and circular New Year portal fit without scrolling '+size.width,async({page},info)=>{
 await page.setViewportSize(size);
 await page.clock.setFixedTime(new Date('2026-12-31T09:00:00+09:00'));
 await page.goto(base+'index.html');
 await expect(page.locator('#newyearEntry')).toBeVisible();
 await expect(page.locator('#christmasEntry')).toBeHidden();
 await expect(page.locator('html')).not.toHaveClass(/\bxmas\b/);
 const boxes=await page.locator('.subject-card,#newyearEntry,.adventure-home-links a').evaluateAll(elements=>elements.map(e=>{const r=e.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom}}));
 expect(boxes).toHaveLength(8);
 expect(Math.abs(boxes[6].top-boxes[7].top)).toBeLessThanOrEqual(2);
 for(const b of boxes){expect(b.left).toBeGreaterThanOrEqual(-1);expect(b.top).toBeGreaterThanOrEqual(-1);expect(b.right).toBeLessThanOrEqual(size.width+1);expect(b.bottom).toBeLessThanOrEqual(size.height+1)}
 for(let i=0;i<6;i++)for(let j=i+1;j<6;j++){const a=boxes[i],b=boxes[j];expect(Math.min(a.right,b.right)-Math.max(a.left,b.left)<=1||Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)<=1).toBeTruthy()}
 expect(await page.evaluate(()=>document.documentElement.scrollHeight)).toBeLessThanOrEqual(size.height+1);
 await page.screenshot({path:info.outputPath('ring-'+size.width+'.png')});
});
test('public preview exposes the registered production catalog without Firebase',async({page})=>{
 await page.clock.setFixedTime(new Date('2026-12-31T09:00:00+09:00'));
 const ids=[];
 for(const route of ['math-calculation.html','math-geometry.html','math-fractions.html','math-change-patterns.html','math-second-term.html','japanese.html?unit=idioms','japanese.html?unit=connect','japanese.html?unit=modifier','social.html?unit=prefectures','social.html?unit=flags','social.html?unit=directions','science.html?unit=heat','language.html?unit=alphabet']){
  await page.goto(base+route);
  await expect(page.locator('.game-card:visible').first(),route).toBeVisible();
  await expect(page.locator('.game-card:visible button[data-game-play]:disabled'),route).toHaveCount(0);
  ids.push(...await page.locator('.game-card:visible[data-game-availability="published"]').evaluateAll(cards=>cards.map(c=>c.dataset.gameCard)));
 }
 expect(new Set(ids).size).toBe(31);
 for(const id of ['connectingWords','modifierWords','worldFlags','compassDirections','changePatterns','secondTermReviewLearn','secondTermReviewHard']){await page.goto(base+'games/'+id+'.html');await expect(page.locator('#playing'),id).toBeVisible();}
});
