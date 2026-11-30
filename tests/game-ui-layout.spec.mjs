import {test,expect} from '@playwright/test';
import {readdirSync} from 'node:fs';
import {mockPublicVisibility} from './fixtures/public-visibility-browser.mjs';
import '../challenge120-core.js';
import '../keisan-summary-state.js';

const base=process.env.MGL_BASE_URL||'http://127.0.0.1:4173/';
const url=path=>new URL(path,base).href;
const games=readdirSync(new URL('../games/',import.meta.url))
 .filter(file=>file.endsWith('.html')).sort().map(file=>file.slice(0,-5));
const viewports=[{width:960,height:540},{width:1024,height:768},{width:1194,height:834}];
const changedGames=['fractionBasics','fractionCalculationInput','fractionCompare','fractionTransform','fractionTransformInput','metalHeat'];
const timer=page=>page.locator('[role="timer"],#challenge120Status strong,#phase')
 .filter({hasText:/[12]:[0-5][0-9]|2分間 \d+秒/}).filter({visible:true});

test.beforeAll(async()=>{
 if(process.env.MGL_EXPECT_LIVE!=='1')return;
 await expect.poll(async()=>{
  try{
   const results=await Promise.all(changedGames.map(id=>fetch(url('games/'+id+'.html?home-check='+Date.now()))));
   return (await Promise.all(results.map(async r=>r.ok&&(await r.text()).includes('class="mq-game-home"')))).every(Boolean);
  }catch{return false}
 },{timeout:180000,intervals:[1000,2000,5000]}).toBe(true);
});

test.use({hasTouch:true,isMobile:true});

test.beforeEach(async({page})=>{
 await page.route(/https:\/\/(identitytoolkit|securetoken|firestore)\.googleapis\.com\//,route=>route.abort());
 await mockPublicVisibility(page,{fractionTransformInput:'published'});
 await page.addInitScript(()=>{
  localStorage.setItem('mgl_nickname','画面テスト');
  localStorage.setItem('manabi_preview_test:mgl_nickname','画面テスト');
 });
});

async function checkHomeButton(page,logo){
 await expect(logo).toHaveCount(1);
 await expect(logo).toHaveAttribute('href','../index.html');
 await expect(logo.locator('img')).toHaveAttribute('src','../assets/title.png');
 await expect.poll(()=>logo.locator('img').evaluate(img=>img.complete&&img.naturalWidth>0)).toBe(true);
 for(const viewport of viewports){
  await page.setViewportSize(viewport);
  await expect(logo).toBeInViewport({ratio:1});
  const box=await logo.boundingBox();
  expect(box.x).toBeGreaterThan(viewport.width/2);
  expect(box.x+box.width).toBeLessThanOrEqual(viewport.width+1);
  expect(box.width).toBeGreaterThanOrEqual(44);
  expect(box.height).toBeGreaterThanOrEqual(44);
  expect(box.y+box.height).toBeLessThanOrEqual(105);
  const intersections=await logo.evaluate(anchor=>{
   const a=anchor.getBoundingClientRect();
   return [...document.querySelectorAll('h1,[role="timer"],#challenge120Status strong,#phase')].flatMap(node=>{
    const range=document.createRange();
    range.selectNodeContents(node);
    return [...range.getClientRects()].filter(h=>h.width>0&&h.height>0&&
      a.left<h.right-1&&a.right>h.left+1&&a.top<h.bottom-1&&a.bottom>h.top+1)
      .map(()=>node.textContent.trim());
   });
  });
  expect(intersections).toEqual([]);
  await logo.tap({trial:true});
 }
 await logo.tap();
 await expect(page).toHaveURL(u=>u.pathname===new URL(url('index.html')).pathname);
 await expect(page.getByText('どの教科で遊ぶ？',{exact:true})).toBeVisible();
}

for(const id of games) test(id+' home logo works in practice and a running challenge',async({page})=>{
 const gameUrl=url('games/'+id+'.html');
 const findLogo=p=>p.locator('a[href]').filter({has:p.getByAltText('マナビクエスト',{exact:true})});
 await page.goto(gameUrl,{waitUntil:'domcontentloaded'});
 await checkHomeButton(page,findLogo(page));

 const core=globalThis.ManabiChallenge120Core;
 const summary=globalThis.ManabiSummaryState;
 const now=Date.now();
 const state=id==='keisanSummary'
  ? summary.start({...summary.fresh(),highestEarned:true,phase:'waiting'},now,'home-check')
  : core.start(core.fresh(id,true),now,'home-check',id==='parallelPair'?'parallel-120-v1':'production-120-v1');
 await page.evaluate(({id,state})=>{
  if(id==='keisanSummary') localStorage.setItem('mgl_'+id,JSON.stringify(state));
  else{
   localStorage.setItem('mgl_challenge120_v1:'+id,JSON.stringify(state));
   localStorage.setItem('mgl_'+id,JSON.stringify({best:state.attemptBest,streak:state.streak,challenge:state}));
   if(id==='parallelPair') localStorage.setItem('manabi_parallel_stage1:v1',JSON.stringify({
    version:1,best:25,streak:25,wallet:window.ManabiEconomyCore.initial(),claims:[],challenge:state,
   }));
  }
 },{id,state});
 await page.goto(gameUrl,{waitUntil:'domcontentloaded'});
 await expect(timer(page).first()).toBeVisible();
 await checkHomeButton(page,findLogo(page));
});

test('parallel tower reuses the right-hand layout and renders all approved rank images',async({page})=>{
 for(const id of ['suichoku','parallelPair']){
  await page.goto(url('games/'+id+'.html?adminTest=1'),{waitUntil:'domcontentloaded'});
  const tower=page.locator('.sq-titles'),main=page.locator('.sq-main');
  await expect(tower.getByRole('heading',{name:'称号タワー'})).toBeVisible();
  for(const viewport of viewports){
   await page.setViewportSize(viewport);
   const board=await main.boundingBox(),box=await tower.boundingBox();
   expect(box.x).toBeGreaterThanOrEqual(board.x+board.width);
   expect(box.y+box.height).toBeLessThanOrEqual(viewport.height);
  }
  if(id==='parallelPair'){
   const items=tower.locator('li');
   await expect(items).toHaveCount(5);
   await expect(items).toHaveText(['平行の王者25問連続','平行の達人15問連続','平行マスター10問連続','平行ハンター5問連続','平行みならい3問連続']);
   for(const img of await items.locator('img').all()){
    await expect(img).toBeVisible();
    await expect.poll(()=>img.evaluate(i=>i.complete&&i.naturalWidth===512)).toBe(true);
   }
  }
 }
});
