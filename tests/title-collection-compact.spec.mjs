import {test,expect} from '@playwright/test';
import {mockPublicVisibility} from './fixtures/public-visibility-browser.mjs';
if(process.env.MGL_CHROME_CHANNEL)test.use({channel:process.env.MGL_CHROME_CHANNEL});
const production=process.env.MGL_TITLE_TARGET==='production',site='http://127.0.0.1:4173/'+(production?'':'preview/'),scope=production?'':'manabi_public_preview:';
for(const width of [960,1024,1732])test('compact rows, rewards, title collection and shop '+width,async({page},info)=>{
 await page.setViewportSize({width,height:width===1732?900:768});
 await page.route('https://**/*',r=>r.abort());await mockPublicVisibility(page,{fractionTransform:'published',fractionBasics:'published',verticalParallel:'published'});
 await page.addInitScript(scope=>{if(sessionStorage.getItem('ui-seed'))return;sessionStorage.setItem('ui-seed','1');localStorage.setItem(scope+'mgl_nickname','確認用');localStorage.setItem(scope+'mgl_pref-name',JSON.stringify({best:47,points:0}));localStorage.setItem(scope+'mgl_profile',JSON.stringify({icon:'cat',frame:'plain'}));},scope);
 await page.goto(site+'social.html'+(production?'':'?review=1'));
 const card=page.locator('[data-game-card="pref-name"]');await expect(card).toBeVisible();await expect(card.locator('.title-row-reward.earned')).toHaveCount(1);
 await expect(page.locator('[data-game-card="pref-place"] .title-row-reward.locked')).toHaveCount(1);
 const boxes=await page.locator('.title-game-row:visible').evaluateAll(rows=>rows.flatMap(row=>{const outer=row.getBoundingClientRect();return [...row.querySelectorAll('.game-summary,.game-summary strong,.title-row-art,.title-row-percent,.title-row-best,.game-actions')].filter(n=>n.getClientRects().length).map(n=>{const r=n.getBoundingClientRect();return {name:n.className||n.tagName,contained:r.top>=outer.top-1&&r.bottom<=outer.bottom+1&&r.left>=outer.left-1&&r.right<=outer.right+1}})}));
 expect(boxes.length).toBeGreaterThan(0);expect(boxes.filter(b=>!b.contained)).toEqual([]);
 await expect(page.locator('.title-game-row .game-summary>small').first()).toBeHidden();await page.screenshot({path:info.outputPath('social.png')});
 await page.goto(site+'math-change-patterns.html');if(production){await expect(page.locator('[data-game-card="changePatterns"] .title-row-reward.locked')).toHaveCount(1);}
 await page.goto(site+'index.html');await page.locator('#accountMenu summary').click();await expect(page.locator('#accountMenu [data-profile-panel="records"],#accountMenu [data-profile-panel="points"],#accountMenu [data-profile-panel="settings"]')).toHaveCount(0);
 await expect(page.locator('#accountMenu [data-profile-panel="titles"]')).toBeVisible();
 if(production){await page.locator('#accountMenu [data-profile-panel="titles"]').click();await expect(page.locator('.mq-collection-dialog')).toBeVisible();await expect(page.locator('.mq-title-collection-list .mq-item')).not.toHaveCount(0);await expect(page.locator('.mq-title-card strong,.mq-title-card small')).toHaveCount(0);
 const earned=page.locator('.mq-title-card[data-locked="false"]').first();await earned.click();await expect(page.locator('.mq-badge-detail h3')).toBeVisible();await expect(page.getByRole('button',{name:'このバッジを付ける'})).toBeEnabled();await page.getByRole('button',{name:'一覧に戻る'}).click();await page.screenshot({path:info.outputPath('account-titles.png')});}
 await page.goto(site+'titles.html');await expect(page.locator('.collection-overview-game').first()).toBeVisible();expect(await page.locator('.collection-overview-game').count()).toBeGreaterThan(2);
 const badge=page.locator('[data-collection-game="pref-name"] .collection-art-button').first();await badge.click();await expect(page.locator('#collectionTitleDetail')).toBeVisible();await expect(page.locator('#collectionDetailName')).not.toHaveText('');await page.locator('#collectionTitleDetail button').click();
 await page.locator('#collectionGame').selectOption('pref-name');await expect(page.locator('.collection-title-grid li.earned')).toHaveCount(6);await expect(page.locator('.collection-title-grid li>strong,.collection-title-grid li>small')).toHaveCount(0);await page.locator('.collection-title-grid button').first().click();await expect(page.locator('#collectionTitleDetail')).toBeVisible();await page.locator('#collectionTitleDetail button').click();await page.locator('#collectionGame').selectOption('');await expect(page.locator('.collection-overview-game').first()).toBeVisible();
 await page.screenshot({path:info.outputPath('collection.png')});
 await page.goto(site+'shop.html');await expect(page.locator('#products .product').first()).toBeVisible();await expect(page.locator('#balances .balance')).toHaveCount(5);await expect(page.locator('#products .product').first().locator('button')).toBeVisible();
 await expect(page.locator('.product h3,.product p')).toHaveCount(0);
 const purchasable=page.locator('#products .product button[aria-label$="pt"]').first();await purchasable.click();await expect(page.locator('#shopDetail')).toBeVisible();await expect(page.locator('#shopDetailName')).not.toHaveText('');await page.locator('#shopDetail .shop-detail-action').click();await expect(page.locator('#purchaseDialog')).toBeVisible();await page.locator('#cancelPurchase').click();
 await page.locator('#exclusiveIcons .product button').first().click();await expect(page.locator('#shopDetail')).toBeVisible();await page.locator('#shopDetail .shop-detail-close').click();
 await expect(page.getByText('購入時に教科を選べる',{exact:true})).toHaveCount(0);expect(await page.locator('#products').evaluate(e=>getComputedStyle(e).gridTemplateColumns.split(' ').length)).toBeGreaterThanOrEqual(6);await page.screenshot({path:info.outputPath('shop.png')});
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width+1);
});
