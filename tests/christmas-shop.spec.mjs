import { test, expect } from '@playwright/test';
const url='http://127.0.0.1:4173/christmas-shop/';
async function send(page,item,qty){
 await page.locator('[data-item="'+item+'"]').click();
 await page.locator('[data-qty="'+qty+'"]').click();
 await page.locator('#send').click();
}
async function place(page,count){
 for(let i=0;i<count;i++){
  await page.locator('#tray button').first().click();
  await page.locator('#tree').click({position:{x:100+i*55,y:110+i*35}});
 }
 await expect(page.locator('.orn')).toHaveCount(count);
}
test('offline mode keeps both completed trees',async({page})=>{
 await page.goto(url);
 await page.locator('#offline').click();
 await send(page,'star',2);
 await place(page,2);
 await page.locator('#done').click();
 await send(page,'bell',1);
 await place(page,1);
 await page.locator('#done').click();
 await page.locator('#firstTree').click();
 await expect(page.locator('.orn')).toHaveCount(2);
 await page.locator('#secondTree').click();
 await expect(page.locator('.orn')).toHaveCount(1);
});
test('separate browser contexts exchange gifts, switch roles and see own tree',async({browser})=>{
 const a=await browser.newContext({viewport:{width:1024,height:768},hasTouch:true});
 const b=await browser.newContext({viewport:{width:1024,height:768},hasTouch:true});
 try{
 const host=await a.newPage(),guest=await b.newPage();
 await Promise.all([host.goto(url+'?emulator=1'),guest.goto(url+'?emulator=1')]);
 await host.locator('#create').click();
 await expect(host.locator('#roomCode')).toHaveText(/^\d{6}$/,{timeout:30000});
 await guest.locator('#roomInput').fill(await host.locator('#roomCode').textContent());
 await guest.locator('#join').click();
 await expect(host.locator('#shop')).toBeVisible({timeout:30000});
 await expect(guest.locator('#customer')).toBeVisible({timeout:30000});
 await expect(host.locator('#customer')).toBeHidden();
 await expect(guest.locator('#shop')).toBeHidden();
 await send(host,'star',2);
 await expect(guest.locator('#tray button')).toHaveCount(2,{timeout:15000});
 await place(guest,2);
 await guest.locator('#done').click();
 await expect(guest.locator('#shop')).toBeVisible({timeout:15000});
 await expect(host.locator('#customer')).toBeVisible({timeout:15000});
 await guest.locator('[data-item="bell"]').click();
 await guest.locator('[data-qty="1"]').click();
 const swipe=guest.locator('#swipe');const box=await swipe.boundingBox();
 await guest.mouse.move(box.x+20,box.y+20);await guest.mouse.down();
 await guest.mouse.move(box.x+120,box.y+20,{steps:6});await guest.mouse.up();
 await expect(host.locator('#tray button')).toHaveCount(1,{timeout:15000});
 await place(host,1);
 await host.locator('#done').click();
 await expect(host.locator('#end')).toBeVisible({timeout:15000});
 await expect(guest.locator('#end')).toBeVisible({timeout:15000});
 await expect(host.locator('.orn')).toHaveCount(1);
 await expect(guest.locator('.orn')).toHaveCount(2);
 }finally{await a.close();await b.close()}
});

test('host leaves waiting screen using authenticated HTTP recheck when listener is blocked',async({browser})=>{
 const a=await browser.newContext({viewport:{width:1024,height:768}});
 const b=await browser.newContext({viewport:{width:1024,height:768}});
 try{
 const host=await a.newPage(),guest=await b.newPage();
 await Promise.all([host.goto(url+'?emulator=1'),guest.goto(url+'?emulator=1')]);
 await host.locator('#create').click();
 await expect(host.locator('#waiting')).toBeVisible({timeout:30000});
 // Explicitly disconnect the realtime listener to simulate a stalled proxy stream.
 await host.evaluate(()=>{});
 await host.route(/\/google\.firestore\.v1\.Firestore\/Listen\/channel/,route=>route.abort());
 await guest.locator('#roomInput').fill(await host.locator('#roomCode').textContent());
 await guest.locator('#join').click();
 await expect(guest.locator('#customer')).toBeVisible({timeout:30000});
 await expect(host.locator('#shop')).toBeVisible({timeout:20000});
 await expect(host.locator('#waiting')).toBeHidden();
 }finally{await a.close();await b.close()}
});
