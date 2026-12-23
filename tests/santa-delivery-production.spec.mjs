import {test,expect} from '@playwright/test';
test.use({viewport:{width:1024,height:768},hasTouch:true});
const base='http://127.0.0.1:4173/';
const start=new Date('2026-12-24T08:00:00+09:00');
const before=new Date(start.getTime()-1000);
const pastEnd=new Date('2027-01-01T00:00:00+09:00');
const key='mgl_santa_delivery_2026_v1';
async function seed(page,n){await page.evaluate(({n,key})=>localStorage.setItem(key,JSON.stringify({version:1,correct:Array.from({length:n},(_,i)=>i+1),earned:n===100,mission:n===100?5:n===99?1:0})),{n,key})}
test('production stays locked until start, auto opens without reload, puzzle reward isolated and survives end',async({page})=>{
 await page.route('https://**/*',r=>r.abort());
 await page.addInitScript(()=>{if(sessionStorage.getItem('delivery-seed'))return;sessionStorage.setItem('delivery-seed','1');localStorage.setItem('mgl_nickname','確認用');localStorage.setItem('mgl_worldFlags',JSON.stringify({best:40}));});
 await page.clock.install({time:new Date(before.getTime()-10000)});await page.clock.pauseAt(before);
 await page.goto(base+'index.html');await expect(page.locator('#christmasEntry')).toBeVisible();await expect(page.locator('.santa-delivery-rewards')).toHaveCount(0);await expect(page.locator('#santaSecret')).toHaveCount(0);
 await page.goto(base+'christmas-plaza.html');await expect(page.locator('#deliveryEntry')).toBeHidden();
 await page.goto(base+'santa-delivery.html');await expect(page.locator('#mapView')).toBeHidden();await expect(page.locator('#gateTitle')).toContainText('朝8時');
 await page.clock.setSystemTime(start);await page.clock.runFor(300);await expect(page.locator('#mapView')).toBeVisible();await expect(page.locator('#gateTitle')).toBeHidden();
 await page.goto(base+'christmas-plaza.html');await page.clock.runFor(300);await expect(page.locator('#deliveryEntry')).toBeVisible();
 await page.goto(base+'index.html');await page.clock.runFor(300);await expect(page.locator('.santa-delivery-rewards')).toContainText('聖夜のトナカイ');await expect(page.locator('#santaSecret')).toHaveCount(0);
 await seed(page,99);await page.reload();await page.clock.runFor(300);await page.locator('#santaSecret').click();await expect(page.locator('#santaRiddle')).toContainText('第1のヒント');
 await page.goto(base+'titles.html');await page.clock.runFor(300);await page.locator('#santaSecret').click();await expect(page.locator('#santaRiddle')).toContainText('第2のヒント');
 await page.goto(base+'shop.html');await page.clock.runFor(300);await page.locator('#santaSecret').click();for(const n of ['1','7','9'])await page.getByRole('button',{name:n,exact:true}).click();await page.getByRole('button',{name:'宝箱を開ける'}).click();await expect(page.locator('#santaRiddle')).toContainText('金のカギ');
 await page.getByRole('link',{name:'配達マップへ戻る'}).click();await page.locator('#start').click();await page.getByRole('button',{name:'最後のプレゼントを届ける'}).click();await expect(page.locator('#celebrate')).toContainText('聖夜のトナカイ');
 await page.goto(base+'index.html');await expect.poll(()=>page.evaluate(()=>ManabiProfile.available(ManabiProfile.icons.find(i=>i.id==='xmas2026-star-reindeer'),ManabiProfile.records(manabiStorage)))).toBe(true);
 await page.locator('#accountMenu summary').click();await page.locator('[data-profile-panel="avatar"]').click();await page.locator('[data-choice="icon-xmas2026-star-reindeer"]').click();await expect.poll(()=>page.evaluate(()=>ManabiProfile.profile(manabiStorage).icon)).toBe('xmas2026-star-reindeer');
 await page.clock.setSystemTime(pastEnd);await page.clock.runFor(1200);await expect(page.locator('#christmasEntry')).toBeHidden();await expect.poll(()=>page.evaluate(()=>ManabiProfile.profile(manabiStorage).icon)).toBe('xmas2026-star-reindeer');expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mgl_worldFlags')).best)).toBe(40);
 await page.goto(base+'santa-delivery.html');await expect(page.locator('#closed')).toContainText('イベントは終了しました');
});
