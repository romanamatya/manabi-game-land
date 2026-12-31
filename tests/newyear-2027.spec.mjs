import {createDivisionPlan} from '../shared-src/site/long-division-model.js';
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
 const key=d=>page.locator('[data-ld-key="'+d+'"]').tap();
 await key('3');await expect(page.locator('.ld-feedback')).toContainText('24×3');await expect(page.locator('.ld-widget')).toHaveAttribute('data-step','0');
 const plan=createDivisionPlan(648,24);for(const step of plan.steps){if(step.carryId){const carry=page.locator('[data-cell="'+step.carryId+'"]');await expect(carry).toHaveText('');await key('2');await expect(page.locator('.ld-buffer')).toHaveText('2');await key('delete');await key('2');await key('6');await expect(page.locator('.ld-feedback')).toContainText('4のだん');await expect(carry).toHaveText('');await screenshot(page,info,'division-explanation');}
 for(const d of step.answer)await key(d);
 if(step.carryId){await expect(page.locator('[data-cell="'+step.carryId+'"]')).toHaveText('2');const c=await page.locator('[data-cell="'+step.carryId+'"]').boundingBox(),prod=await page.locator('[data-cell="'+step.targets[0]+'"]').boundingBox();expect(c.y+c.height).toBeLessThanOrEqual(prod.y);expect(c.x).toBeLessThan(prod.x);}
 if(step.kind==='bring'){const c=await page.locator('[data-cell="'+step.targets[0]+'"]').boundingBox(),r=await page.locator('[data-cell="remainder-3-1"]').boundingBox();expect(Math.abs(c.y-r.y)).toBeLessThan(1);}}
 await expect(page.locator('.ny-prompt')).toHaveText('527÷23');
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

test('all New Year division cases complete with no horizontal overflow',async({page},info)=>{
 const {questions}=await import('../shared-src/site/newyear-questions.js');
 for(const q of questions.filter(q=>/（筆算）$/.test(q.prompt))){const f=q.id.startsWith('F');await page.setViewportSize({width:f?1024:600,height:f?768:800});await page.goto(base+'newyear.html?play='+(f?'fuku':'sugoroku'));if(f){await seed(page,{fuku:q.n-1});await page.getByRole('button',{name:'お堂へ進む'}).tap()}else{await seed(page,{sugoroku:{pos:q.n,roll:1,pending:true,gates:[5,10,15,20,25].filter(n=>n<q.n),chests:[],fortunes:{},done:false}});await page.getByRole('button',{name:q.n+'マス目の問題を解く'}).tap()}const [n,d]=q.prompt.match(/\d+/g).map(Number);const plan=createDivisionPlan(n,d);await expect(page.locator('.ld-widget')).toBeVisible();for(const step of plan.steps)for(const digit of step.answer)await page.locator('[data-ld-key="'+digit+'"]').tap();await expect(page.locator('.ny-feedback')).toContainText('正解');await screenshot(page,info,'division-'+q.id);expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(f?1024:600)}
});

test('production dates, real wallet, chest receipt and owned icon',async({page})=>{
 const prod='http://127.0.0.1:4173/';
 await page.addInitScript(()=>{if(sessionStorage.getItem('ny-prod-seed'))return;sessionStorage.setItem('ny-prod-seed','1');localStorage.setItem('mgl_nickname','本番検証');localStorage.setItem('localPlayerId','ny-production-test');localStorage.setItem('mgl_points','600')});
 await page.clock.setFixedTime(new Date('2026-12-31T23:59:59+09:00'));await page.goto(prod+'newyear.html');await expect(page.locator('.ny-message')).toContainText('開催期間外');
 await page.clock.setFixedTime(new Date('2027-01-01T00:00:00+09:00'));await page.goto(prod+'index.html');await expect(page.locator('#newyearEntry')).toBeVisible();
 await page.goto(prod+'newyear.html?play=fuku');await seed(page,{fuku:2});await page.getByRole('button',{name:'お堂へ進む'}).tap();await expect(page.locator('.ld-widget')).toBeVisible();for(const step of createDivisionPlan(648,24).steps)for(const digit of step.answer)await page.locator('[data-ld-key="'+digit+'"]').tap();await expect(page.locator('.ny-prompt')).toHaveText('527÷23');
 await page.goto(prod+'newyear.html?play=sugoroku');await seed(page,{sugoroku:{pos:3,roll:3,pending:true,gates:[],chests:[],fortunes:{},done:false}});await page.getByRole('button',{name:'3マス目の問題を解く'}).tap();await page.locator('[data-answer="750円"]').tap();await expect(page.locator('.ny-notice')).toContainText('5pt');await page.getByRole('button',{name:'つづける'}).tap();await expect.poll(()=>page.evaluate(()=>localStorage.getItem('mgl_points'))).toBe('605');await page.reload();await expect.poll(()=>page.evaluate(()=>localStorage.getItem('mgl_points'))).toBe('605');
 await page.goto(prod+'newyear.html?play=fuku');await seed(page,{fuku:70});await page.goto(prod+'shop.html');const card=page.locator('[data-product-id="newyear2027-fuku-sheep"]');await card.locator('.product-art').click();await page.locator('#shopDetail').getByRole('button',{name:'購入',exact:true}).click();await page.locator('#purchaseSubjects button').filter({hasText:'算数'}).click();await page.locator('#confirmPurchase').click();await expect(card.locator('.product-art')).toHaveAttribute('aria-label',/購入済み/);await expect.poll(()=>page.evaluate(()=>localStorage.getItem('mgl_points'))).toBe('105');
 await page.clock.setFixedTime(new Date('2027-01-18T00:00:00+09:00'));await page.reload();await expect(card).toBeVisible();await page.goto(prod+'newyear.html');await expect(page.locator('.ny-message')).toContainText('開催期間外');
});
