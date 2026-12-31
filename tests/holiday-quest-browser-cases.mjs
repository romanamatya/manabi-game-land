import {createDivisionPlan} from '../shared-src/site/long-division-model.js';
import {test,expect} from '@playwright/test';
import {questions} from '../shared-src/site/holiday-quest-questions.js';
import {fresh,GROUPS} from '../shared-src/site/holiday-quest-core.js';
import {divisionSteps,divisionInputOrder} from '../shared-src/site/holiday-quest-diagrams.js';
const production=process.env.MGL_CHRISTMAS_TARGET==='production',base='http://127.0.0.1:4173/'+(production?'':'preview/'),scope=production?'':'manabi_public_preview:',who='holiday-browser-test',player='テスト児童';
const key='mgl_holiday_quest:2026:'+who+':'+encodeURIComponent(player);
test.use({viewport:{width:1024,height:768},hasTouch:true,isMobile:true});
if(process.env.MGL_CHROME_CHANNEL)test.use({channel:process.env.MGL_CHROME_CHANNEL});
async function setup(page,state=fresh(),day=24){
 await page.clock.install({time:new Date('2026-12-'+day+'T09:00:00+09:00')});
 await page.route('https://**/*',r=>r.abort());
 await page.addInitScript(({scope,key,who,player,state})=>{
  if(!sessionStorage.getItem('holiday-seed')){
   sessionStorage.setItem('holiday-seed','1');
   localStorage.setItem(scope+'mgl_nickname',player);localStorage.setItem(scope+'localPlayerId',who);
   localStorage.setItem(scope+key,JSON.stringify(state));
   if(scope)localStorage.setItem('mgl_points','314159');localStorage.setItem(scope+'mgl_points','200');
  }
  // Stub only the speech engine. Navigation, rendering, choices, grading, persistence use the real application.
  const spoken=[];let generation=0;
  Object.defineProperty(window,'__holidaySpeech',{value:spoken});
  Object.defineProperty(window,'SpeechSynthesisUtterance',{value:class{constructor(text){this.text=text}},configurable:true});
  Object.defineProperty(window,'speechSynthesis',{value:{
   getVoices:()=>[{lang:'en-US',localService:true}],resume(){},
   cancel(){spoken.push({cancel:true});generation++},
   speak(u){const g=generation;spoken.push({text:u.text,lang:u.lang,rate:u.rate,volume:u.volume});setTimeout(()=>{if(g===generation){u.onstart?.();u.onend?.()}},100)}
  },configurable:true});
 },{scope,key,who,player,state});
}
const state=page=>page.evaluate(({scope,key})=>JSON.parse(localStorage.getItem(scope+key)),{scope,key});
async function pick(page,q,rewardScreenshot){
 const main=page.locator('[data-question-id="'+q.id+'"]');
 const before=await state(page);const group=Math.floor((Number(q.id.slice(1))-1)/5);const bingo=q.id.startsWith('B');
 const next=bingo?before.bingo[group]+1:before.spirit.correct.length+1;
 await expect(main).toBeVisible();
 await expect(main.locator('h2')).not.toContainText('\\frac');
 if(q.id==='B003'){const f=await main.locator('h2 .fraction').boundingBox(),m=await main.locator('h2 .math-text').boundingBox();expect(Math.abs(f.y+f.height/2-(m.y+m.height/2))).toBeLessThan(3);}
 if(q.id==='B001')expect(await main.locator('.numberpad button').allTextContents()).toEqual(['1','2','3','4','5','6','7','8','9','0','⌫','全消去']);
 const notes=page.locator('.notes');
 if(q.audio){
  await expect(main.getByRole('button',{name:'もう一度聞く'})).toBeVisible();
  await main.getByRole('button',{name:'もう一度聞く'}).tap();
  await page.clock.runFor(900);
  expect(await page.evaluate(()=>window.__holidaySpeech.filter(x=>x.text).at(-1).rate)).toBe(.8);
 }
 if(q.id==='B011'){
  await notes.getByRole('button',{name:'関東地方を拡大'}).tap();
  const c=notes.locator('canvas').first(),box=await c.boundingBox();
  // Actual geographic location in Saitama, within the zoomed map.
  await c.tap({position:{x:box.width*(20+(139.52-137.8)/3.2*600)/640,y:box.height*(20+(37.5-35.95)/3*460)/500}});
 }else if(divisionSteps(q.id)){
  const div=divisionSteps(q.id);if(!production){for(const step of createDivisionPlan(+div.dividend,+div.divisor).steps)for(const digit of step.answer)await main.locator('[data-ld-key="'+digit+'"]').tap()}else{for(const i of divisionInputOrder(div)){await expect(main.locator('.division .entry').nth(i)).toHaveClass(/selected/);await main.locator('.numberpad').getByRole('button',{name:div.correct[i],exact:true}).tap()}
  await main.getByRole('button',{name:'これで決定！'}).tap();}
 }else if(q.fractions){
  const entries=main.locator('.mixed .entry');const values=q.fractions[0];
  for(let i=0;i<3;i++)if(values[i]!==null){await entries.nth(i).tap();for(const digit of String(values[i]))await main.locator('.numberpad').getByRole('button',{name:digit,exact:true}).tap()}
  await main.getByRole('button',{name:'これで決定！'}).tap();
 }else if(q.numeric){
  for(const digit of q.answer)await main.locator('.numberpad').getByRole('button',{name:digit,exact:true}).tap();
  await main.getByRole('button',{name:'これで決定！'}).tap();
 }else if(q.id==='S009'||q.id==='S012'){
  await notes.locator('[data-answer="'+q.answer+'"]').tap();
 }else{
  await page.locator('.quiz').getByRole('button',{name:q.answer,exact:true}).first().tap();
 }
 // Chromium's real Web Locks callback is asynchronous even with the virtual clock.
 // Wait for the persisted answer rather than relying on a previous feedback glyph.
 await expect.poll(async()=>{const saved=await state(page);return bingo?saved.bingo[group]:saved.spirit.correct.length}).toBe(next);
 await expect(page.locator('#feedback')).toHaveText('○');
 await page.clock.runFor(600);
 if(await page.locator('#reward').isVisible()){if(rewardScreenshot)await page.screenshot({path:rewardScreenshot});await page.getByRole('button',{name:'つづける'}).tap();}
}
for(let group=0;group<24;group++)test('Bingo '+GROUPS[group]+' five questions, UI and progress',async({page},info)=>{
 await setup(page);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base+'holiday-quest.html?mode=bingo');
 if(group===0){await expect(page.locator('.bingo')).toBeVisible();const box=await page.locator('.cell').first().boundingBox();expect(Math.abs(box.width-box.height)).toBeLessThan(2);await page.screenshot({path:info.outputPath('bingo-board.png')});}
 await page.locator('.cell').filter({hasText:GROUPS[group]}).tap();
 for(const q of questions.slice(group*5,group*5+5)){
  if(['B021','B051','B076'].includes(q.id))await page.screenshot({path:info.outputPath(q.id+'.png')});
  await pick(page,q);
 }
 expect((await state(page)).bingo[group]).toBe(5);expect(errors).toEqual([]);
 await expect(page.locator('.bingo')).toBeVisible();
 await page.reload();await expect(page.locator('.cell.complete')).toHaveCount(1);
 if(scope)expect(await page.evaluate(()=>localStorage.getItem('mgl_points'))).toBe('314159');
 expect(await page.evaluate(scope=>localStorage.getItem(scope+'mgl_points'),scope)).toBe('200');
});
for(let day=0;day<3;day++)test('Spirit day '+(day+1)+' twenty questions, UI and dates',async({page},info)=>{
 const initial=fresh();initial.spirit.correct=questions.slice(120,120+day*20).map(q=>q.id);initial.spirit.dates=Array.from({length:day},(_,i)=>'2026-12-'+(24+i));
 await setup(page,initial,24+day);const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(base+'holiday-quest.html?mode=spirit');await expect(page.locator('.reward-bar img')).toHaveAttribute('src',/00_egg\.png$/);await page.screenshot({path:info.outputPath('stage-'+day+'.png')});
 await page.getByRole('button',{name:'育てる',exact:true}).tap();
 for(const q of questions.slice(120+day*20,140+day*20))await pick(page,q,q.id==='S060'?info.outputPath('spirit-complete.png'):undefined);
 const saved=await state(page);expect(saved.spirit.correct.length).toBe(20*(day+1));expect(saved.spirit.dates.length).toBe(day+1);expect(errors).toEqual([]);
 if(day===2)expect(saved.rewards).toContain('spirit-complete');
 await expect(page.getByRole('button',{name:'育てる',exact:true})).toHaveCount(0);
 await page.screenshot({path:info.outputPath('stage-'+(day+1)+'.png')});
});
test('speech failure stays playable; replays and expiry do not touch wallet',async({page})=>{
 await setup(page);
 await page.addInitScript(()=>{Object.defineProperty(window,'speechSynthesis',{value:null,configurable:true})});
 await page.goto(base+'holiday-quest.html?mode=bingo');await page.locator('.cell').filter({hasText:'英語'}).tap();
 await expect(page.locator('.speech-status')).toContainText('英語音声を利用できません');
 await page.getByRole('button',{name:'もう一度聞く'}).tap();await expect(page.locator('.speech-status')).toContainText('英語音声を利用できません');
 await page.getByRole('button',{name:'りんご',exact:true}).tap();await expect.poll(async()=>(await state(page)).bingo[4]).toBe(1);await page.clock.runFor(600);
 await page.clock.setSystemTime(new Date('2027-01-01T00:00:00+09:00'));await page.clock.runFor(1100);await expect(page.locator('#app')).toContainText('イベントは終了しました');
 expect((await state(page)).bingo[4]).toBe(1);
});

test('bingo final line and permanent reward are awarded once',async({page},info)=>{
 const initial=fresh();initial.bingo.fill(5);initial.bingo[23]=4;initial.rewards=['bingo-1','bingo-3','bingo-6'];
 await setup(page,initial);await page.goto(base+'holiday-quest.html?mode=bingo');
 await page.locator('.cell').filter({hasText:'超難問'}).tap();
 await pick(page,questions.find(q=>q.id==='B120'),info.outputPath('bingo-clear-reward.png'));
 await expect(page.locator('.bingo .cell.complete')).toHaveCount(24);
 expect((await state(page)).rewards).toEqual(['bingo-1','bingo-3','bingo-6','bingo-complete']);
 await page.screenshot({path:info.outputPath('bingo-complete.png')});
 await page.reload();await expect(page.locator('.bingo .cell.complete')).toHaveCount(24);
 expect((await state(page)).rewards).toHaveLength(4);
});

test('home four rewards and plaza show egg until evolution; locked fox absent from initial picker',async({page})=>{
 await setup(page);
 await page.goto(base+'index.html');
 await expect(page.locator('#christmasEntry [data-holiday-home]')).toHaveCount(2);
 await expect(page.locator('[data-holiday-home="spirit"] img')).toHaveAttribute('src',/00_egg\.png$/);
 await expect(page.locator('#registrationAvatarChoices [data-icon="holiday-2026-fox"]')).toHaveCount(0);
 await page.goto(base+'christmas-plaza.html');
 await expect(page.locator('#holidayQuestEntries a')).toHaveCount(2);
 await expect(page.locator('#holidayQuestEntries a[href*="mode=spirit"] img')).toHaveAttribute('src',/00_egg\.png$/);
});

test('Christmas home entrance keeps four reward icons, text and action separate at every width',async({page})=>{
 await setup(page);
 await page.goto(base+'index.html');
 await expect(page.locator('#christmasEntry .xmas-entry-reward')).toHaveCount(4);
 for(const width of [1194,1024,960,820,768,600,390]){
  await page.setViewportSize({width,height:768});
  const result=await page.locator('#christmasEntry').evaluate(entry=>{
   const box=e=>e.getBoundingClientRect(),bounds=box(entry),inside=(a,b)=>a.left>=b.left-1&&a.right<=b.right+1&&a.top>=b.top-1&&a.bottom<=b.bottom+1;
   const overlaps=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1;
   const children=[...entry.children].filter(e=>e.getBoundingClientRect().width>0);
   const rewards=[...entry.querySelectorAll('.xmas-entry-reward')];
   const separate=items=>items.every((a,i)=>items.slice(i+1).every(b=>!overlaps(box(a),box(b))));
   return {inside:children.every(e=>inside(box(e),bounds)),separate:separate(children),rewardSeparate:separate(rewards),labelsInside:rewards.every(e=>[...e.children].every(c=>inside(box(c),box(e)))),visible:rewards.every(e=>box(e).width>0&&box(e).height>0)};
  });
  expect(result,'viewport '+width).toEqual({inside:true,separate:true,rewardSeparate:true,labelsInside:true,visible:true});
 }
});
