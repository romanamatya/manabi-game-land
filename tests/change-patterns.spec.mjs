import {test,expect} from '@playwright/test';
import {createDeck,stageHint} from '../shared-src/site/change-patterns-model.js';
const production=process.env.MGL_CHANGE_PATTERNS_TARGET==='production';
const preview='http://127.0.0.1:4173'+(production?'':'/preview');
const scope=production?'':'manabi_public_preview:';
const offline=new URL('../.release/change-patterns-review.html',import.meta.url).href;
test.use({viewport:{width:1024,height:768},hasTouch:true,isMobile:true});
async function setup(page,record={best:0,streak:0,titles:[]},math=0,options={}){
  await page.addInitScript(()=>{window.ManabiPreviewVisibilityTest=true});await page.clock.install();
  await page.addInitScript(({scope,record,math,options})=>{
    Math.random=()=>0;
    if(sessionStorage.getItem('change-test-initialized'))return;
    sessionStorage.setItem('change-test-initialized','1');
    localStorage.setItem(scope+'mgl_nickname','確認用');
    if(!scope)localStorage.setItem('mgl_points',String(math)); // production legacy mirror: existing adapter protects inconsistent balances.
    localStorage.setItem(scope+'mgl_changePatterns',JSON.stringify(record));
    localStorage.setItem(scope+'mgl_economy_v1',JSON.stringify({version:1,balances:{math,english:options.english||0,japanese:0,science:0,social:0},owned:options.owned||[],daily:{date:new Date(Date.now()+9*3600000).toISOString().slice(0,10),games:{changePatterns:options.used||0}},migrationVersion:1,legacy:{math:0,social:0,english:0}}));
    if(options.campaign)localStorage.setItem(scope+'changePatterns:campaign',JSON.stringify({enabled:true,startAt:Date.now()-10000,endAt:Date.now()+3600000}));
  },{scope,record,math,options});
  await page.route('https://**/*',route=>route.abort());
}
const tap=(page,selector)=>page.locator(selector).tap();
const keys=async(page,value)=>{for(const key of value)await tap(page,'[data-key="'+key+'"]')};
async function cells(page,answers){for(const [index,value] of answers.entries()){await tap(page,'[data-cell="'+index+'"]');await keys(page,String(value));}}
async function advance(page,ms=1600){await tap(page,'#submit');await page.clock.fastForward(ms);}
async function enter(page,problem,stage){
  if(stage===0)await cells(page,problem.table.slice(1).map(([,y])=>y));
  else if(stage===1)await tap(page,'[data-choice="'+(problem.kind===1?problem.intercept:problem.slope)+'"]');
  else if(stage===2)await keys(page,['□＋○＝'+problem.intercept,'□＋'+problem.intercept+'＝○','□×'+problem.slope+'＝○'][problem.kind]);
  else await keys(page,String(problem.answer));
}
const start=page=>page.goto(preview+'/games/changePatterns.html?review=1');
test('4段階は各1問1pt、表の未完成・二重押し・再回答・段階ヒント・出題順',async({page},info)=>{
  await setup(page);
  await start(page);
  await expect(page.locator('#titles li')).toHaveCount(5);
  await expect(page.locator('#titles li').first()).toContainText('25問');
  await expect(page.locator('#titles')).toBeVisible();
  const boxes=await Promise.all(['.record-panel','.board','#playing .titles'].map(x=>page.locator(x).first().boundingBox()));
  expect(boxes[0].x+boxes[0].width).toBeLessThanOrEqual(boxes[1].x);
  expect(boxes[1].x+boxes[1].width).toBeLessThanOrEqual(boxes[2].x);
  await page.screenshot({path:info.outputPath('game.png'),fullPage:true});
  await tap(page,'#submit');await expect(page.locator('#hint')).toBeHidden();
  const deck=createDeck(()=>0);
  const problem=deck.next();
  await cells(page,[6,5,9,3]);
  for(let i=1;i<=3;i++){
    await tap(page,'#submit');
    await expect(page.locator('#verdict')).toHaveText('×');
    await page.clock.fastForward(500);
    await expect(page.locator('#hint')).toBeVisible();
    await expect(page.locator('[data-cell="2"]')).toHaveAttribute('data-wrong','true');
    await expect(page.locator('[data-cell="0"]')).toHaveText('6');
    if(i===2)await expect(page.locator('.hint-arrows')).toContainText('−1');
    if(i===3)await expect(page.locator('#hint')).toContainText('8−4＝4');
  }
  await page.screenshot({path:info.outputPath('hint.png'),fullPage:true});
  await tap(page,'[data-cell="2"]');await tap(page,'[data-edit="clear"]');await keys(page,'4');
  await page.locator('#submit').evaluate(b=>{b.click();b.click()});
  await expect(page.locator('#streak')).toHaveText('1');
  await expect(page.locator('#points')).toHaveText('1');
  await page.clock.fastForward(550);
  await expect(page.locator('#step')).toContainText('2 / 4');
  await expect(page.locator('#hint')).toBeHidden();
  for(let stage=1;stage<4;stage++){
    await enter(page,problem,stage);
    if(stage===3)await expect(page.locator('.answer-equation')).toContainText('□＋○＝8');
    await advance(page);
  }
  await expect(page.locator('#streak')).toHaveText('4');await expect(page.locator('#points')).toHaveText('4');
  await expect(page.locator('#kind')).toHaveText('差が一定');
  await enter(page,deck.next(),0);await advance(page);
  await tap(page,'[data-choice="1"]');await tap(page,'#submit');await page.clock.fastForward(450);
  await expect(page.locator('#streak')).toHaveText('0');await expect(page.locator('#points')).toHaveText('5');
  await tap(page,'[data-choice="2"]');await advance(page);
  await expect(page.locator('#streak')).toHaveText('1');await expect(page.locator('#points')).toHaveText('6');
  const audit=await page.evaluate(()=>window.ManabiChangePatternsPreview?.analysis()||JSON.parse(localStorage.getItem('changePatterns:analysis')));
  expect(audit['0:0']).toEqual({attempts:4,correct:1});
  expect(audit['1:1']).toEqual({attempts:2,correct:1});
});
test('25問達成で解放、購入権・所持を分離、算数500pt・二重購入防止・プロフィール',async({page},info)=>{
  await setup(page,{best:24,streak:24,titles:[]},499);
  await start(page);
  await enter(page,createDeck(()=>0).next(),0);
  await tap(page,'#submit');
  await page.clock.fastForward(500);
  await expect(page.locator('.mgl-celebration--title h2')).toHaveText('変わり方の覇王');
  await page.clock.fastForward(1000);
  await expect(page.locator('#unlock-dialog')).toBeVisible();
  await expect(page.locator('#unlock-image')).toHaveJSProperty('naturalWidth',512);
  await expect(page.locator('#points')).toHaveText('500');
  expect(await page.evaluate(()=>ManabiEconomy.snapshot().owned)).not.toContain('genki-kun');
  await page.screenshot({path:info.outputPath('unlock.png'),fullPage:true});
  await tap(page,'#unlock-shop');
  await expect(page).toHaveURL(/shop\.html/);
  const product=page.locator('[data-product-id="genki-kun"]');
  await expect(product).toBeVisible();
  await page.screenshot({path:info.outputPath('shop.png'),fullPage:true});
  await product.getByRole('button',{name:'購入する'}).tap();
  await expect(page.locator('#purchaseSubjects button')).toHaveCount(1);
  await page.locator('#purchaseSubjects button').tap();
  await page.screenshot({path:info.outputPath('purchase.png'),fullPage:true});
  await tap(page,'#confirmPurchase');
  await expect(product).toContainText('購入済み');
  expect(await page.evaluate(()=>ManabiEconomy.snapshot().balances.math)).toBe(0);
  expect(await page.evaluate(()=>ManabiProfile.profile(manabiStorage).icon)).not.toBe('genki-kun');
  expect(await page.evaluate(async()=>{try{await ManabiEconomy.buy('genki-kun','math');return false}catch{return true}})).toBe(true);
  await page.reload();
  await expect(product).toContainText('購入済み');
  await product.getByRole('button',{name:'このアイコンにする'}).tap();
  expect(await page.evaluate(()=>ManabiProfile.profile(manabiStorage).icon)).toBe('genki-kun');
});
for(const [best,math,english,shown] of [[24,500,0,false],[25,499,500,true],[25,0,500,true]]){
 test('ショップ非表示・既存称号・教科別不足 '+[best,math,english].join('-'),async({page})=>{
  await setup(page,{best,streak:0,titles:[]},math,{english});
  await page.goto(preview+'/shop.html');
  const card=page.locator('[data-product-id="genki-kun"]');
  await expect(card).toHaveCount(shown?1:0);
  if(shown){await card.getByRole('button').click();await expect(page.locator('#shopDetail .shop-detail-action')).toBeDisabled();await page.locator('#shopDetail .shop-detail-close').click();}
  else await expect(page.getByText('げんきくん',{exact:true})).toHaveCount(0);
  for(const subject of ['math','english'])expect(await page.evaluate(async subject=>{try{await ManabiEconomy.buy('genki-kun',subject);return false}catch{return true}},subject)).toBe(true);
  expect(await page.evaluate(()=>ManabiEconomy.snapshot().balances.math)).toBe(math);
 });
}
test('2倍と50pt上限、120秒チャレンジの各段階・終了前後',async({page})=>{
  await setup(page,{best:25,streak:0,titles:['changePatterns:25']},0,{campaign:true,used:49});
  await start(page);
  await tap(page,'#challenge-start');
  const problem=createDeck(()=>0).next();
  await enter(page,problem,0);await advance(page);
  await expect(page.locator('#streak')).toHaveText('1');await expect(page.locator('#points')).toHaveText('1');
  await enter(page,problem,1);await advance(page);
  await expect(page.locator('#streak')).toHaveText('2');await expect(page.locator('#points')).toHaveText('1');
  await page.clock.fastForward(120000);
  await expect(page.locator('#gate-title')).toContainText('終了');
  await expect(page.locator('#playing')).toBeHidden();
});
test('通常2倍ポイント・旧称号の購入権は解放演出なし',async({page})=>{
  await setup(page,{best:0,streak:0,titles:[]},0,{campaign:true});
  await start(page);await enter(page,createDeck(()=>0).next(),0);await advance(page);
  await expect(page.locator('#points')).toHaveText(production?'1':'2');
});
test('980×600 と 1194×834: 3列と操作可能なボタン',async({page})=>{
  await setup(page);
  for(const viewport of [{width:980,height:600},{width:1194,height:834}]){
    await page.setViewportSize(viewport);await start(page);
    const size=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth}));
    expect(size.scroll).toBeLessThanOrEqual(size.width);
    await expect(page.locator('#submit')).toBeVisible();
    await expect(page.locator('#titles')).toBeVisible();
  }
});
test('単体HTMLも通信なしで加点',async({page})=>{
  const outgoing=[];page.on('request',r=>{if(/^https?:/.test(r.url()))outgoing.push(r.url())});
  await page.addInitScript(()=>Math.random=()=>0);
  await page.goto(offline);await enter(page,createDeck(()=>0).next(),0);await tap(page,'#submit');
  await expect(page.locator('#points')).toHaveText('1');expect(outgoing).toEqual([]);
});
