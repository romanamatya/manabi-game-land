import {createDivisionPlan} from '../shared-src/site/long-division-model.js';
import {test,expect} from '@playwright/test';
import {createDeck,IDS} from '../shared-src/site/second-term-model.js';
const production=process.env.MGL_SECOND_TERM_TARGET==='production',base='http://127.0.0.1:4173/'+(production?'':'preview/'),scope=production?'':'manabi_public_preview:';
test.use({viewport:{width:1024,height:768},hasTouch:true,isMobile:true});
async function setup(page,game,best=0,math=0,options={}){
 await page.addInitScript(()=>{window.ManabiPreviewVisibilityTest=true});await page.clock.install();
 await page.route('https://**/*',r=>r.abort());
 await page.addInitScript(({scope,game,best,math,options})=>{Math.random=()=>0;if(sessionStorage.getItem('seed'))return;sessionStorage.setItem('seed','1');localStorage.setItem(scope+'mgl_nickname','確認用');if(!scope)localStorage.setItem('mgl_points',String(math));localStorage.setItem(scope+'mgl_'+game,JSON.stringify({best,streak:best,titles:[]}));localStorage.setItem(scope+'mgl_economy_v1',JSON.stringify({version:1,balances:{math,english:2000,japanese:0,science:0,social:0},owned:[],daily:{date:new Date(Date.now()+9*3600000).toISOString().slice(0,10),games:{}},migrationVersion:1,legacy:{math:0,social:0,english:0}}));if(options.campaign)localStorage.setItem(scope+game+':campaign',JSON.stringify({start:Date.now()-1000,end:Date.now()+3600000}))},{scope,game,best,math,options});
}
const click=(page,s)=>page.locator(s).click();
const keyMap={'+':'＋','-':'－','*':'×',':':'÷','(':'（',')':'）'};
const newDivision=p=>p.kind===0;
async function divisionFill(page,p,wrong=false){const plan=createDivisionPlan(p.meta.n,p.meta.d);if(wrong){await click(page,'[data-ld-key="'+((+plan.steps[0].answer+1)%10)+'"]');return}for(const step of plan.steps)for(const d of step.answer)await click(page,'[data-ld-key="'+d+'"]')}
async function complete(page,p){if(!newDivision(p))await click(page,'#submit')}
async function fill(page,p,override={}){
 if(newDivision(p))return divisionFill(page,p,Object.keys(override).length>0);
 for(const f of p.fields){let v=String(override[f.id]??p.answers[f.id]);if(f.type==='choice'||f.type==='pair'){for(const c of f.type==='pair'?[...v]:[v])await click(page,'[data-choice="'+c+'"]');continue}
 const parts=f.type==='fraction'? (v.includes('/')?((v.includes('と')?[v.split('と')[0],...v.split('と')[1].split('/')]:['',...v.split('/')]).map((x,i)=>[f.id+['-w','-n','-d'][i],x])):[[f.id+'-w',v]]):[[f.id,v]];
 for(const [id,value] of parts){if(!value)continue;if(p.meta.practice&&!(await page.locator('[data-field="'+id+'"]').count()))continue;await click(page,'[data-field="'+id+'"]');await click(page,'#clear');for(const c of (f.tokens?value.match(/\d+(?:と\d+\/\d+|\/\d+)?|[+\-*:()＋－×÷（）]/g):value))if(c!==' ')await click(page,'[data-key="'+(keyMap[c]||c)+'"]');if(p.meta.practice&&f.id!==p.fields.at(-1).id&&override[f.id]===undefined)await click(page,'#submit')}
 }
}
for(const [i,game] of IDS.entries())test('11 categories, hints, scoring, memo and cycle '+game,async({page},info)=>{
 await setup(page,game);await page.goto(base+'games/'+game+'.html?review=1');await expect(page.locator('#playing')).toBeVisible();
 await expect(page.locator('#titles li')).toHaveCount(5);
 const boxes=await Promise.all(['.record-panel','.board','.titles'].map(s=>page.locator(s).boundingBox()));expect(boxes[0].x+boxes[0].width).toBeLessThan(boxes[1].x);expect(boxes[1].x+boxes[1].width).toBeLessThan(boxes[2].x);
 const deck=createDeck(!!i,()=>0);for(let n=0;n<11;n++){const p=deck.next();await expect(page.locator('#topic')).toContainText((n+1)+' / 11');if(newDivision(p))await expect(page.locator('.ld-feedback')).toBeVisible();else if(i)await expect(page.locator('#hint')).toBeHidden();else await expect(page.locator('#hint')).toBeVisible();await page.screenshot({path:info.outputPath('q-'+(n+1)+'.png'),fullPage:true});if(n===8){const token=p.fields[0].tokens[0];await click(page,'[data-key="'+token+'"]');await expect(page.locator('[data-field="expression"]')).toContainText(token.includes('/')?token.split('/').at(-1):token);await click(page,'#delete');await expect(page.locator('[data-field="expression"]')).not.toContainText(token.includes('/')?token.split('/').at(-1):token)}if(n===0){const memo=page.locator('#memo');expect(await memo.evaluate(c=>getComputedStyle(c).userSelect||getComputedStyle(c).webkitUserSelect)).toBe('none');expect(await memo.evaluate(c=>['contextmenu','selectstart','copy','cut','paste'].every(t=>!c.dispatchEvent(new Event(t,{bubbles:true,cancelable:true}))))).toBe(true);await memo.scrollIntoViewIfNeeded();await memo.evaluate(c=>{const r=c.getBoundingClientRect();for(const [type,x,y] of [['pointerdown',20,20],['pointermove',70,60],['pointerup',70,60]])c.dispatchEvent(new PointerEvent(type,{pointerId:1,button:0,clientX:r.x+x,clientY:r.y+y,bubbles:true}));});expect(await memo.evaluate(c=>Array.from(c.getContext('2d').getImageData(0,0,c.width,c.height).data).some((v,i)=>i%4===3&&v>0))).toBe(true);if(!newDivision(p))await click(page,'#submit');await expect(page.locator('#streak')).toHaveText('0');await fill(page,p.meta.practice?{...p,fields:[p.fields[0]],meta:{...p.meta,practice:false}}:p,{[p.fields[0].id]:'999'});await complete(page,p);await page.clock.fastForward(500);await expect(page.locator(newDivision(p)?'.ld-feedback':'#hint')).toBeVisible();await expect(page.locator('#points')).toHaveText('0');expect(await memo.evaluate(c=>Array.from(c.getContext('2d').getImageData(0,0,c.width,c.height).data).some((v,i)=>i%4===3&&v>0))).toBe(true);await page.screenshot({path:info.outputPath('hint.png'),fullPage:true})}await fill(page,p);if(!newDivision(p))await page.locator('#submit').evaluate(b=>{b.click();b.click()});await expect(page.locator('#points')).toHaveText(String(n+1));await page.clock.runFor(1600)}
 await expect(page.locator('#topic')).toContainText('1 / 11');await expect(page.locator('#best')).toHaveText('11');
});
for(const [i,game] of IDS.entries())test('25 reward unlock and exclusive purchase '+game,async({page},info)=>{
 const cost=i?1000:500,product=i?'math-dragon':'manabi-dragon',other=i?'manabi-dragon':'math-dragon';
 await setup(page,game,24,cost-1);await page.goto(base+'games/'+game+'.html?review=1');const p=createDeck(!!i,()=>0).next();await fill(page,p);await complete(page,p);await page.clock.runFor(1600);await expect(page.locator('#unlock-dialog')).toBeVisible();await expect(page.locator('#unlock-image')).toHaveJSProperty('naturalWidth',512);await page.screenshot({path:info.outputPath('unlock.png'),fullPage:true});
 await expect(page.locator('#points')).toHaveText(String(cost));await click(page,'#unlock-shop');const card=page.locator('[data-product-id="'+product+'"]');await expect(card).toBeVisible();await expect(page.locator('[data-product-id="'+other+'"]')).toHaveCount(0);await page.screenshot({path:info.outputPath('shop.png'),fullPage:true});
 await card.locator('.product-art').click();await page.locator('#shopDetail').getByRole('button',{name:'購入',exact:true}).click();await expect(page.locator('#purchaseSubjects button')).toHaveCount(1);await page.locator('#purchaseSubjects button').click();await click(page,'#confirmPurchase');await expect(card.locator('.product-art')).toHaveAttribute('aria-label',/購入済み/);expect(await page.evaluate(()=>ManabiEconomy.snapshot().balances.math)).toBe(0);await card.locator('.product-art').click();await page.locator('#shopDetail').getByRole('button',{name:'装備',exact:true}).click();expect(await page.evaluate(()=>ManabiProfile.profile(manabiStorage).icon)).toBe(product);await page.reload();await expect(card).toHaveClass(/selected/);await page.screenshot({path:info.outputPath('profile.png'),fullPage:true});
});
test('both rewards hidden without unlock, direct purchase rejected, unit available after review',async({page},info)=>{
 await setup(page,IDS[0],0,2000);await page.goto(base+'shop.html');for(const id of ['manabi-dragon','math-dragon']){await expect(page.locator('[data-product-id="'+id+'"]')).toHaveCount(0);expect(await page.evaluate(async id=>{try{await ManabiEconomy.buy(id,'math');return false}catch{return true}},id)).toBe(true)}await page.goto(base+'math-second-term.html?review=1');await expect(page.locator('[data-game-card]:visible')).toHaveCount(2);const rows=await page.locator('[data-game-card]:visible').evaluateAll(items=>items.map(i=>{const r=i.getBoundingClientRect();return {top:r.top,bottom:r.bottom}}));expect(rows[0].bottom).toBeLessThanOrEqual(rows[1].top);await expect(page.getByText('ヒントを見ながら解き方を覚えよう！',{exact:false})).toBeVisible();await expect(page.getByText('自分の力でテストレベルに挑戦！',{exact:false})).toBeVisible();await page.screenshot({path:info.outputPath('selection.png'),fullPage:true});
});
test('independent cap, campaign and clock',async({page})=>{
 await setup(page,IDS[0],25,0,{campaign:true});await page.goto(base+'games/'+IDS[0]+'.html?review=1');await click(page,'#challenge-menu');await click(page,'#challenge-start');const p=createDeck(false,()=>0).next();await fill(page,p);await complete(page,p);await expect(page.locator('#points')).toHaveText(production?'1':'2');await page.clock.fastForward(120000);await expect(page.locator('#gate-title')).toContainText('終了');
});

for(const [i,game] of IDS.entries())test('three progressive hints in every category and one title animation per threshold '+game,async({page},info)=>{
 await setup(page,game);await page.goto(base+'games/'+game+'.html?review=1');
 await page.evaluate(()=>{window.titleShows=[];const observer=new MutationObserver(records=>{for(const r of records)for(const e of r.addedNodes)if(e.nodeType===1&&e.classList.contains('mgl-celebration__title-card'))window.titleShows.push(e.querySelector('h2').textContent)});observer.observe(document.querySelector('.mgl-celebration'),{childList:true});});
 const deck=createDeck(!!i,()=>0);
 async function quick(p,wrong=false){
  if(newDivision(p))return divisionFill(page,p,wrong);
  const fields=p.meta.practice?p.fields.filter(f=>true):p.fields;
  for(const f of fields){const v=String(wrong?(f.type==='pair'?f.options.filter(c=>!p.answers[f.id].includes(c)).slice(0,2).join(''):f.type==='choice'?f.options.find(v=>v!==p.answers[f.id]):f.tokens?f.tokens[0]+'×'+f.tokens[0]:f.type==='expression'?'1＋0':f.type==='fraction'?'999':'999'):p.answers[f.id]);
   const parts=f.type==='fraction'?(v.includes('/')?[['answer-n',v.split('/')[0]],['answer-d',v.split('/')[1]]]:[['answer-w',v]]):[[f.id,v]];
   const exists=await page.locator('[data-field="'+f.id+'"]').count();
   if(p.meta.practice&&!exists)continue;
   await page.evaluate(({f,v,parts,keyMap})=>{const click=s=>document.querySelector(s)?.click();if(f.type==='pair'||f.type==='choice'){document.querySelectorAll('[data-choice][aria-pressed=true]').forEach(b=>b.click());for(const c of f.type==='pair'?[...v]:[v])click('[data-choice="'+c+'"]');return}if(f.type==='fraction')for(const id of ['answer-w','answer-n','answer-d']){click('[data-field="'+id+'"]');click('#clear')}for(const [id,val] of parts){click('[data-field="'+id+'"]');click('#clear');for(const c of (f.tokens?val.match(/\d+(?:と\d+\/\d+|\/\d+)?|[+\-*:()＋－×÷（）]/g):val))if(c!==' ')click('[data-key="'+(keyMap[c]||c)+'"]')}},{f,v,parts,keyMap});
   if(p.meta.practice){if(wrong)return;if(f.id!==p.fields.at(-1).id)await click(page,'#submit')}
  }
 }
 for(let n=0;n<11;n++){const p=deck.next();await expect(page.locator('#topic')).toContainText((p.kind+1)+' / 11');for(let j=1;j<=3;j++){await quick(p,true);await complete(page,p);await page.clock.fastForward(500);if(newDivision(p)){await expect(page.locator('.ld-feedback')).toContainText('だいじょうぶ');continue}await expect(page.locator('#hint')).toBeVisible();if(p.meta.focus?.length)await expect(page.locator('#story mark').first()).toBeVisible();await expect(page.locator('#hint-text p')).toHaveCount(p.meta.practice?j+1:j+(i===0&&j===1?1:0));}
  await page.screenshot({path:info.outputPath('hint3-'+(n+1)+'.png'),fullPage:true});await quick(p);await complete(page,p);await page.clock.runFor(1700);await expect(page.locator('#points')).toHaveText(String(n+1));
 }
 // Wrong answers reset streak, so no title should have fired in the preceding cycle.
 expect(await page.evaluate(()=>titleShows.length)).toBe(0);
 for(let n=0;n<25;n++){const p=deck.next();await expect(page.locator('#topic')).toContainText((p.kind+1)+' / 11');await quick(p);await complete(page,p);await page.clock.runFor(1800);if(await page.locator('#unlock-dialog').isVisible())await click(page,'#unlock-continue')}
 expect(await page.evaluate(()=>titleShows.length)).toBe(5);
});
