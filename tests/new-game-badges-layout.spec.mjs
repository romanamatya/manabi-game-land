import {expect,test} from '@playwright/test';
import {mockPublicVisibility} from './fixtures/public-visibility-browser.mjs';
const base=process.env.MGL_BASE_URL||'http://127.0.0.1:4173/';
for(const target of ['','preview/']) for(const size of [{width:1024,height:768},{width:1194,height:834}])test('NEW is retired on '+target+' at '+size.width,async({page})=>{
 await page.setViewportSize(size);
 await page.route('https://**/*',r=>r.abort());await mockPublicVisibility(page,{fractionTransform:'published'});
 await page.addInitScript(scope=>localStorage.setItem(scope+'mgl_nickname','確認用'),target?'manabi_public_preview:':'');
 for(const path of ['index.html','math.html','math-fractions.html','social.html','japanese.html']){
  await page.goto(base+target+path);
  await expect(page.locator('.new-game-badge,.has-new-game')).toHaveCount(0);
  await expect(page.locator('body')).not.toContainText('NEW');
 }
});
