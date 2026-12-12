import {test,expect} from '@playwright/test';
import {createDeck,IDS} from '../shared-src/site/second-term-model.js';
const base='http://127.0.0.1:4173/preview/',scope='manabi_public_preview:';
test.use({viewport:{width:1024,height:768},hasTouch:true,isMobile:true});
async function setup(page,game,best=0,math=0,options={}){
 await page.clock.install();
 await page.route('https://**/*',r=>r.abort());
 await page.addInitScript(({scope,game,best,math,options})=>{Math.random=()=>0;if(sessionStorage.getItem('seed'))return;sessionStorage.setItem('seed','1');localStorage.setItem(scope+'mgl_nickname','確認用');localStorage.setItem(scope+'mgl_'+game,JSON.stringify({best,streak:best,titles:[]}));localStorage.setItem(scope+'mgl_economy_v1',JSON.stringify({version:1,balances:{math,english:2000,japanese:0,science:0,social:0},owned:[],daily:{date:new Date(Date.now()+9*3600000).toISOString().slice(0,10),games:{}},migrationVersion:1,legacy:{math:0,social:0,english:0}}));if(options.campaign)localStorage.setItem(scope+game+':campaign',JSON.stringify({start:Date.now()-1000,end:Date.now()+3600000}))},{scope,game,best,math,options});
}
const click=(page,s)=>page.locator(s).click();
const keyMap={'+':'＋','-':'－','*':'×',':':'÷','(':'（',')':'）'};
async function fill(page,p,override={}){
 for(const f of p.fields){let v=String(override[f.id]??p.answers[f.id]);if(f.type==='choice'||f.type==='pair'){for(const c of f.type==='pair'?[...v]:[v])await click(page,'[data-choice="'+c+'"]');continue}
 const parts=f.type==='fraction'? (v.includes('/')?((v.includes('と')?[v.split('と')[0],...v.split('と')[1].split('/')]:['',...v.split('/')]).map((x,i)=>[f.id+['-w','-n','-d'][i],x])):[[f.id+'-w',v]]):[[f.id,v]];
 for(const [id,value] of parts){if(!value)continue;await click(page,'[data-field="'+id+'"]');await click(page,'#clear');for(const c of value)if(c!==' ')await click(page,'[data-key="'+(keyMap[c]||c)+'"]')}
 }
}
for(const [i,game] of IDS.entries())test('11 categories, hints, scoring, memo and cycle '+game,async({page},info)=>{
 await setup(page,game);await page.goto(base+'games/'+game+'.html?review=1');await expect(page.locator('#playing')).toBeVisible();
 await expect(page.locator('#titles li')).toHaveCount(5);
 const boxes=await Promise.all(['.record-panel','.board','.titles'].map(s=>page.locator(s).boundingBox()));expect(boxes[0].x+boxes[0].width).toBeLessThan(boxes[1].x);expect(boxes[1].x+boxes[1].width).toBeLessThan(boxes[2].x);
 const deck=createDeck(!!i,()=>0);for(let n=0;n<11;n++){const p=deck.next();await expect(page.locator('#topic')).toContainText((n+1)+' / 11');if(i)await expect(page.locator('#hint')).toBeHidden();else await expect(page.locator('#hint')).toBeVisible();await page.screenshot({path:info.outputPath('q-'+(n+1)+'.png'),fullPage:true});if(n===0){const memo=page.locator('#memo');await memo.scrollIntoViewIfNeeded();await memo.evaluate(c=>{const r=c.getBoundingClientRect();for(const [type,x,y] of [['pointerdown',20,20],['pointermove',70,60],['pointerup',70,60]])c.dispatchEvent(new PointerEvent(type,{pointerId:1,button:0,clientX:r.x+x,clientY:r.y+y,bubbles:true}));});expect(await memo.evaluate(c=>Array.from(c.getContext('2d').getImageData(0,0,c.width,c.height).data).some((v,i)=>i%4===3&&v>0))).toBe(true);await click(page,'#submit');await expect(page.locator('#streak')).toHaveText('0');await fill(page,p,{q:'999'});await click(page,'#submit');await page.clock.fastForward(500);await expect(page.locator('#hint')).toBeVisible();await expect(page.locator('#points')).toHaveText('0');expect(await memo.evaluate(c=>Array.from(c.getContext('2d').getImageData(0,0,c.width,c.height).data).some((v,i)=>i%4===3&&v>0))).toBe(true);await page.screenshot({path:info.outputPath('hint.png'),fullPage:true})}await fill(page,p);await page.locator('#submit').evaluate(b=>{b.click();b.click()});await expect(page.locator('#points')).toHaveText(String(n+1));await page.clock.fastForward(1600)}
 await expect(page.locator('#topic')).toContainText('1 / 11');await expect(page.locator('#best')).toHaveText('11');
});
for(const [i,game] of IDS.entries())test('25 reward unlock and exclusive purchase '+game,async({page},info)=>{
 const cost=i?1000:500,product=i?'math-dragon':'manabi-dragon',other=i?'manabi-dragon':'math-dragon';
 await setup(page,game,24,cost-1);await page.goto(base+'games/'+game+'.html?review=1');const p=createDeck(!!i,()=>0).next();await fill(page,p);await click(page,'#submit');await page.clock.fastForward(1600);await expect(page.locator('#unlock-dialog')).toBeVisible();await expect(page.locator('#unlock-image')).toHaveJSProperty('naturalWidth',512);await page.screenshot({path:info.outputPath('unlock.png'),fullPage:true});
 await expect(page.locator('#points')).toHaveText(String(cost));await click(page,'#unlock-shop');const card=page.locator('[data-product-id="'+product+'"]');await expect(card).toBeVisible();await expect(page.locator('[data-product-id="'+other+'"]')).toHaveCount(0);await page.screenshot({path:info.outputPath('shop.png'),fullPage:true});
 await card.getByRole('button',{name:'購入する'}).click();await expect(page.locator('#purchaseSubjects button')).toHaveCount(1);await page.locator('#purchaseSubjects button').click();await click(page,'#confirmPurchase');await expect(card).toContainText('購入済み');expect(await page.evaluate(()=>ManabiEconomy.snapshot().balances.math)).toBe(0);await card.getByRole('button',{name:'このアイコンにする'}).click();expect(await page.evaluate(()=>ManabiProfile.profile(manabiStorage).icon)).toBe(product);await page.reload();await expect(card).toContainText('購入済み');await page.screenshot({path:info.outputPath('profile.png'),fullPage:true});
});
test('both rewards hidden without unlock, direct purchase rejected, unit available after review',async({page},info)=>{
 await setup(page,IDS[0],0,2000);await page.goto(base+'shop.html');for(const id of ['manabi-dragon','math-dragon']){await expect(page.locator('[data-product-id="'+id+'"]')).toHaveCount(0);expect(await page.evaluate(async id=>{try{await ManabiEconomy.buy(id,'math');return false}catch{return true}},id)).toBe(true)}await page.goto(base+'math-second-term.html?review=1');await expect(page.locator('[data-game-card]:visible')).toHaveCount(2);const rows=await page.locator('[data-game-card]:visible').evaluateAll(items=>items.map(i=>{const r=i.getBoundingClientRect();return {top:r.top,bottom:r.bottom}}));expect(rows[0].bottom).toBeLessThanOrEqual(rows[1].top);await expect(page.getByText('ヒントを見ながら解き方を覚えよう！',{exact:false})).toBeVisible();await expect(page.getByText('自分の力でテストレベルに挑戦！',{exact:false})).toBeVisible();await page.screenshot({path:info.outputPath('selection.png'),fullPage:true});
});
test('independent cap, campaign and clock',async({page})=>{
 await setup(page,IDS[0],25,0,{campaign:true});await page.goto(base+'games/'+IDS[0]+'.html?review=1');await click(page,'#challenge-menu');await click(page,'#challenge-start');await fill(page,createDeck(false,()=>0).next());await click(page,'#submit');await expect(page.locator('#points')).toHaveText('2');await page.clock.fastForward(120000);await expect(page.locator('#gate-title')).toContainText('終了');
});
