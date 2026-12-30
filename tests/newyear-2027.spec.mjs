import {test,expect} from '@playwright/test';
import {mockPublicVisibility} from './fixtures/public-visibility-browser.mjs';
const base='http://127.0.0.1:4173/preview/';
test.use({viewport:{width:1024,height:768},hasTouch:true,isMobile:true});
if(process.env.MGL_CHROME_CHANNEL)test.use({channel:process.env.MGL_CHROME_CHANNEL});
test.beforeEach(async({page})=>{
 await page.clock.setFixedTime(new Date('2027-01-02T10:00:00+09:00'));
 await page.route('https://**/*',r=>r.abort());
 await mockPublicVisibility(page,{verticalParallel:'published',fractionBasics:'published',metalHeat:'published',worldFlags:'published',compassDirections:'published'});
 await page.addInitScript(()=>{localStorage.setItem('manabi_public_preview:mgl_nickname','正月テスト');localStorage.setItem('manabi_public_preview:localPlayerId','ny-test')});
});
async function seed(page,f){await page.evaluate(source=>{const C=window.ManabiNewYear;const s=C.fresh();Object.assign(s,source);window.ManabiPointStorage.setItem(C.key(),JSON.stringify(s))},f);await page.reload()}
async function screenshot(page,info,name){expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(1025);await page.screenshot({path:info.outputPath(name+'.png'),fullPage:true})}
test('home plaza and seven stage map; division steps, error guidance and resume',async({page},info)=>{
 await page.goto(base+'index.html');await expect(page.locator('#newyearEntry')).toBeVisible();await expect(page.locator('#christmasEntry')).toBeHidden();await page.locator('#newyearEntry').tap();await expect(page.locator('.ny-event-card')).toHaveCount(2);await screenshot(page,info,'plaza');
 await page.locator('.ny-event-card').first().tap();await expect(page.locator('.ny-stage')).toHaveCount(7);await screenshot(page,info,'seven-map');
 await seed(page,{fuku:2});await page.getByRole('button',{name:'お堂へ進む'}).tap();await expect(page.locator('.ny-prompt')).toHaveText('648÷24');
 const digits='3481616871680';for(const d of digits)await page.locator('.ny-pad button').filter({hasText:new RegExp('^'+d+'$')}).tap();
 await page.getByRole('button',{name:'答え合わせ'}).tap();await expect(page.locator('.ny-feedback')).toContainText('24×3');await page.getByRole('button',{name:'もっとくわしく見る'}).tap();await expect(page.locator('.ny-feedback')).toContainText('168');await screenshot(page,info,'division-explanation');
 await page.getByRole('button',{name:'もう一度チャレンジ！'}).tap();await page.locator('.ny-pad button').filter({hasText:/^2$/}).tap();await page.getByRole('button',{name:'答え合わせ'}).tap();await expect(page.locator('.ny-prompt')).toHaveText('527÷23');
 await page.reload();await expect(page.locator('.ny-progress')).toContainText('3 / 70');await page.getByRole('button',{name:'お堂へ進む'}).tap();await expect(page.locator('.ny-prompt')).toHaveText('527÷23');
 await seed(page,{fuku:23});await page.getByRole('button',{name:'お堂へ進む'}).tap();await expect(page.locator('canvas.ny-diagram')).toBeVisible();await screenshot(page,info,'map-question');
 await page.locator('[data-answer="長野県"]').tap();await expect(page.locator('.ny-prompt')).toContainText('北の反対');
});
test('board stops at gates, reload pending and chest paid once, unlocked shop and end time',async({page},info)=>{
 await page.goto(base+'newyear.html?play=sugoroku');await expect(page.locator('.ny-tile')).toHaveCount(30);await screenshot(page,info,'board');
 await page.evaluate(()=>{crypto.getRandomValues=a=>{a[0]=5;return a}});await page.getByRole('button',{name:'サイコロをふる'}).tap();await expect(page.locator('.ny-tile.here')).toHaveAttribute('data-square','5');await page.reload();await expect(page.getByRole('button',{name:'5マス目の問題を解く'})).toBeVisible();
 const b={pos:3,roll:3,pending:true,gates:[],chests:[],fortunes:{},done:false};await seed(page,{sugoroku:b});await page.getByRole('button',{name:'3マス目の問題を解く'}).tap();await page.locator('[data-answer="750円"]').tap();await expect(page.locator('.ny-notice')).toContainText('5pt');await page.getByRole('button',{name:'つづける'}).tap();
 const balance=await page.evaluate(()=>window.ManabiEconomy.snapshot().balances.math);expect(balance).toBe(5);await page.reload();await expect.poll(()=>page.evaluate(()=>window.ManabiEconomy.snapshot().balances.math)).toBe(5);
 await page.goto(base+'shop.html');await expect(page.locator('[data-product-id="newyear2027-fuku-sheep"]')).toHaveCount(0);
 await page.goto(base+'newyear.html?play=fuku');await seed(page,{fuku:70});await page.goto(base+'shop.html');await expect(page.locator('[data-product-id="newyear2027-fuku-sheep"]')).toBeVisible();await expect(page.locator('[data-product-id="newyear2027-golden-sheep"]')).toHaveCount(0);await screenshot(page,info,'shop-unlocked');
 await page.clock.setFixedTime(new Date('2027-01-18T00:00:00+09:00'));await page.goto(base+'newyear.html');await expect(page.locator('.ny-message')).toContainText('開催期間外');await page.goto(base+'index.html');await expect(page.locator('#newyearEntry')).toHaveCount(0);await page.goto(base+'shop.html');await expect(page.locator('[data-product-id="newyear2027-fuku-sheep"]')).toHaveCount(0)
});
