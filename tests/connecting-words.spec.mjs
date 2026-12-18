import {test,expect} from '@playwright/test';
import {BANK} from '../shared-src/site/connecting-words-model.js';
const base='http://127.0.0.1:4173/preview/',game='connectingWords',scope='manabi_public_preview:';
test.use({viewport:{width:1024,height:768},hasTouch:true,isMobile:true});
async function setup(page){
 await page.clock.install();await page.route('https://**/*',r=>r.abort());
 await page.addInitScript(()=>{localStorage.setItem('manabi_public_preview:mgl_nickname','確認用');Math.random=()=>0.35});
}
async function current(page){const text=await page.locator('#sentence').textContent();const q=BANK.find(q=>q.text===text);expect(q,text).toBeTruthy();return q;}
async function answer(page,correct=true){await expect(page.locator("#choices button").first()).toBeEnabled();const q=await current(page);const choice=correct?page.locator('[data-choice="'+q.answer+'"]'):page.locator('[data-choice]').filter({hasNotText:q.answer});await choice.tap();await choice.evaluate(e=>e.click());return q}
test('default hidden; review link, title tower, all seven hints, landscape and exact one award',async({page},info)=>{
 await setup(page);await page.goto(base+'games/'+game+'.html');await expect(page.locator('#access')).toBeVisible();await expect(page.locator('#playing')).toBeHidden();await page.goto(base+'japanese.html');await expect(page.locator('[data-game-card="'+game+'"]')).toBeHidden();await page.goto(base+'games/'+game+'.html?review=1');await expect(page.locator('#playing')).toBeVisible();
 await expect(page.locator('#titles li')).toHaveCount(5);await expect(page.locator('#choices button')).toHaveCount(2);expect(await page.locator('#titles img').evaluateAll(a=>a.every(i=>i.complete&&i.naturalWidth===512))).toBe(true);
 const boxes=await Promise.all(['.stats','main','.titles'].map(s=>page.locator(s).boundingBox()));expect(boxes[0].x+boxes[0].width).toBeLessThan(boxes[1].x);expect(boxes[1].x+boxes[1].width).toBeLessThan(boxes[2].x);
 await page.screenshot({path:info.outputPath('game.png')});const kinds=new Set();
 for(let i=0;i<20;i++){const q=await answer(page,false);kinds.add(q.kind);await expect(page.locator('#verdict')).toHaveText('×');await expect(page.locator('#hint')).toHaveText(q.hint);await expect(page.locator('#streak')).toHaveText('0');await expect(page.locator('#points')).toHaveText(String(i));await page.clock.runFor(550);await expect(page.locator('#sentence')).toHaveText(q.text);await answer(page);await expect(page.locator('#points')).toHaveText(String(i+1));await page.clock.runFor(550);}
 expect(kinds.size).toBe(7);await expect(page.locator('#earned')).toHaveText('20');
 await page.goto(base+'japanese.html');await expect(page.locator('[data-game-card="'+game+'"]')).toBeVisible();await expect(page.locator('[data-game-card="'+game+'"] [data-game-play]')).toBeEnabled();await page.locator('[data-game-card="'+game+'"] [data-game-play]').click();await expect(page.locator('#playing')).toBeVisible();
});
test('titles once, 25 unlock, campaign cap, saved records, no new remote requests, timer stops',async({page},info)=>{
 await setup(page);let remote=[];page.on('request',r=>{if(r.url().startsWith('https:'))remote.push(r.url())});await page.goto(base+'games/'+game+'.html?review=1');await page.evaluate(()=>{window.titleShows=[];new MutationObserver(rs=>{for(const r of rs)for(const e of r.addedNodes)if(e.nodeType===1&&e.classList.contains('mgl-celebration__title-card'))window.titleShows.push(e.querySelector('h2').textContent)}).observe(document.querySelector('.mgl-celebration'),{childList:true});ManabiConnectingWordsPreview.setCampaign(true)});
 for(let i=0;i<25;i++){await answer(page);await expect(page.locator('#points')).toHaveText(String(Math.min(50,(i+1)*2)));await page.clock.runFor(550);if([3,5,10,15,25].includes(i+1)){await expect(page.locator('.mgl-celebration__title-card')).toBeVisible();if(i===24)await page.screenshot({path:info.outputPath('title.png')});await page.clock.runFor(1100)}}
 expect(await page.evaluate(()=>titleShows.length)).toBe(5);await expect(page.locator('#titles li.earned')).toHaveCount(5);await expect(page.locator('#challenge-menu')).toBeVisible();await expect(page.locator('#best')).toHaveText('25');
 await answer(page);await page.clock.runFor(550);await expect(page.locator('#points')).toHaveText('50');await page.reload();await expect(page.locator('#best')).toHaveText('26');await expect(page.locator('#titles li.earned')).toHaveCount(5);await page.locator('#challenge-menu').click();await page.locator('#challenge-start').click();await expect(page.locator('#clock')).toContainText('2:00');await answer(page,false);await page.clock.runFor(550);await answer(page);await page.clock.runFor(550);await expect(page.locator('#streak')).toHaveText('1');await page.clock.fastForward(120000);await expect(page.locator('#gate-title')).toContainText('終了');await expect(page.locator('#playing')).toBeHidden();expect(remote).toEqual([]);
 await page.goto(base+'titles.html?subject=japanese&game='+game);await expect(page.locator('.collection-title-grid li.earned')).toHaveCount(5);await expect(page.locator('.collection-title-grid img')).toHaveCount(5);
});
