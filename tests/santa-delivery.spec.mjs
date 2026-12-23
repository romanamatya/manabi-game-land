import {test,expect} from '@playwright/test';
test.use({viewport:{width:1024,height:768},hasTouch:true});
test('delivery preview saves progress, supports all visual formats, grants one reward and expires',async({page})=>{
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>localStorage.setItem('manabi_public_preview:mgl_nickname','確認用'));
 await page.clock.install({time:new Date('2026-12-23T12:00:00+09:00')});
 await page.goto('http://127.0.0.1:4173/preview/santa-delivery.html');
 await page.locator('#start').click();await page.locator('[data-answer="12月24日"]').click();await expect(page.locator('#hint')).toContainText('ヒント');await page.waitForTimeout(500);await page.locator('[data-answer="12月25日"]').click();await expect(page.locator('#prompt')).toContainText('クリスマスイブ');
 await page.reload();await expect(page.locator('#count')).toContainText('1 / 100');
 for(const [n,a] of [[9,'アドベントカレンダー'],[19,'{3/5}m'],[20,'Santa'],[50,'北'],[60,'Star'],[99,'6個']]){
 await page.evaluate(n=>localStorage.setItem('manabi_public_preview:mgl_santa_delivery_2026_v1',JSON.stringify({version:1,correct:Array.from({length:n},(_,i)=>i+1),earned:false})),n);
 await page.reload();await page.locator('#start').click();await page.locator('[data-answer="'+a+'"]').click();if((n+1)%10===0)await expect(page.locator('#celebrate')).toBeVisible();else await page.waitForTimeout(650);
 }
 await expect(page.locator('#celebrateText')).toContainText('聖夜のトナカイ');await page.reload();await expect(page.locator('#count')).toContainText('100 / 100');
 await page.clock.setSystemTime(new Date('2027-01-01T00:00:00+09:00'));await expect(page.locator('#closed')).toBeVisible();expect(errors).toEqual([]);
});
