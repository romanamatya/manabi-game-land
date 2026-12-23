import {test,expect} from '@playwright/test';
const base=process.env.MGL_BASE_URL||'http://127.0.0.1:4173/';
for(const profile of ['fresh','math-history','japanese-history'])test('all subjects recover: '+profile,async({page})=>{
 await page.setViewportSize({width:1024,height:768});
 await page.route('https://**/*',route=>route.abort());
 await page.route(/\/public-firebase-session\.js(?:\?|$)/,route=>route.fulfill({
  contentType:'application/javascript',body:`window.ManabiFirebaseSession={open:async()=>{
   const counts={};return {db:{},F:{doc(db,path){return path},getDocFromServer:async()=>({exists:()=>false}),
    onSnapshot(path,opts,value,error){const id=path.split('/').pop();const n=counts[id]=(counts[id]||0)+1;
    const timer=setTimeout(()=>{if(n===1&&['metalHeat','alphabet','missingAlphabet'].includes(id))error(Error('synthetic network'));
      else value({exists:()=>true,data:()=>({status:'published'}),metadata:{fromCache:false}})},250);
    return ()=>clearTimeout(timer);}
   }};}};`
 }));
 await page.addInitScript(profile=>{
  if(sessionStorage.getItem('visibility-fixture'))return;
  sessionStorage.setItem('visibility-fixture','1');localStorage.setItem('mgl_nickname','テスト'+profile.slice(0,6));
  if(profile==='math-history')localStorage.setItem('mgl_fractionBasics','{"best":12}');
  if(profile==='japanese-history')localStorage.setItem('mgl_kotowaza','{"best":12}');
 },profile);
 for(const [path,ids] of [['science',['metalHeat']],['language',['alphabet','missingAlphabet']],['japanese',['kotowaza','connectingWords','modifierWords']],['social',['pref-name','pref-place','worldFlags','compassDirections']],['math-calculation',['keisan','distribution']]]){
  await page.goto(base+path+'.html');
  for(const id of ids){
   const card=page.locator('[data-game-card="'+id+'"]');
   if(['metalHeat','alphabet','missingAlphabet'].includes(id))await expect(card).toBeVisible();
   await expect(card).toHaveAttribute('data-game-availability','published',{timeout:10000});
   await expect(card.locator('[data-game-play]')).toBeEnabled();
  }
  if(path==='language'){
   await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true})));
   for(const id of ids)await expect(page.locator('[data-game-card="'+id+'"]')).toHaveAttribute('data-game-availability','published');
  }
 }
});
