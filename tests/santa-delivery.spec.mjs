import {test,expect} from '@playwright/test';
test.use({viewport:{width:1024,height:768},hasTouch:true});
const base='http://127.0.0.1:4173/preview/';
const url=base+'santa-delivery.html';
async function seed(page,n){await page.evaluate(n=>localStorage.setItem('manabi_public_preview:mgl_santa_delivery_2026_v1',JSON.stringify({version:1,correct:Array.from({length:n},(_,i)=>i+1),earned:n===100})),n)}
test('house reset, visual formats, 99 gate and all mission pages, reward and cutoff',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>localStorage.setItem('manabi_public_preview:mgl_nickname','確認用'));
 await page.clock.install({time:new Date('2026-12-23T12:00:00+09:00')});
 await page.goto(url);await expect(page.locator('.houseCard')).toHaveCount(10);
 await seed(page,26);await page.reload();await page.locator('#start').click();await page.locator('#choices button:not([data-answer="Bell"])').first().click();await expect(page.locator('#hint')).toContainText('ヒント');await expect(page.locator('#houseCount')).toContainText('0 / 10');await page.getByRole('button',{name:'この家の1問目からやり直す'}).click();await expect(page.locator('#total')).toContainText('20 / 100');await page.reload();await expect(page.locator('#count')).toContainText('20 / 100');
 for(const [n,a] of [[9,'アドベントカレンダー'],[19,'{3/5}m'],[24,'Bag'],[50,'北'],[60,'Star']]){
 await seed(page,n);await page.reload();await page.locator('#start').click();await page.locator('[data-answer="'+a+'"]').click();if((n+1)%10===0)await expect(page.locator('#celebrate')).toBeVisible();else await page.waitForTimeout(650);
 }
 await seed(page,98);await page.goto(base+'index.html');await expect(page.locator('#santaSecret')).toHaveCount(0);await page.goto(base+'titles.html');await expect(page.locator('#santaSecret')).toHaveCount(0);await page.goto(base+'shop.html');await expect(page.locator('#santaSecret')).toHaveCount(0);
 await page.goto(url);await page.locator('#start').click();await page.locator('[data-answer="1月"]').click();await expect(page.locator('#finalView')).toBeVisible();await expect(page.locator('#missionMessage')).toContainText('金色にかがやく星');
 await page.goto(base+'shop.html');await expect(page.locator('#santaSecret')).toHaveCount(0);
 await page.goto(base+'index.html');await page.locator('#santaSecret').click();await expect(page.locator('#santaRiddle')).toContainText('第1のヒント');await page.reload();await expect(page.locator('#santaSecret')).toHaveCount(0);
 await page.goto(base+'titles.html');await page.locator('#santaSecret').click();await expect(page.locator('#santaRiddle')).toContainText('第2のヒント');
 await page.goto(base+'shop.html');await page.locator('#santaSecret').click();for(const n of ['1','7','8'])await page.getByRole('button',{name:n,exact:true}).click();await page.getByRole('button',{name:'宝箱を開ける'}).click();await expect(page.locator('.santa-riddle .status')).toContainText('ちがう');
 for(const n of ['1','7','9'])await page.getByRole('button',{name:n,exact:true}).click();await page.getByRole('button',{name:'宝箱を開ける'}).click();await expect(page.locator('#santaRiddle')).toContainText('金のカギ');await page.getByRole('link',{name:'配達マップへ戻る'}).click();await page.locator('#start').click();await page.getByRole('button',{name:'最後のプレゼントを届ける'}).click();await expect(page.locator('#celebrate')).toContainText('聖夜のトナカイ');await page.reload();await expect(page.locator('#count')).toContainText('100 / 100');
 await page.clock.setSystemTime(new Date('2027-01-01T00:00:00+09:00'));await expect(page.locator('#closed')).toBeVisible();
 expect(errors.filter(e=>e.includes('santa')||e.includes('mission'))).toEqual([]);
});
