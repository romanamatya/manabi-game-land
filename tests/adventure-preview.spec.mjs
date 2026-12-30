import {test,expect} from '@playwright/test';
import {mockPublicVisibility} from './fixtures/public-visibility-browser.mjs';
const base='http://127.0.0.1:4173/preview/';
test.use({viewport:{width:1024,height:768},hasTouch:true,isMobile:true});
if(process.env.MGL_CHROME_CHANNEL)test.use({channel:process.env.MGL_CHROME_CHANNEL});
test.beforeEach(async({page})=>{
 await page.clock.setFixedTime(new Date('2026-12-30T09:00:00+09:00'));
 await page.route('https://**/*',r=>r.abort());
 await mockPublicVisibility(page,{verticalParallel:'published',fractionBasics:'published',fractionTransform:'published',fractionTransformInput:'published',fractionCompare:'published',fractionCalculationInput:'published',metalHeat:'published',connectingWords:'published',modifierWords:'published',worldFlags:'published',compassDirections:'published',changePatterns:'published',secondTermReviewLearn:'published',secondTermReviewHard:'published'});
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
