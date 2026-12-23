import {eventAvailable,getDelivery,updateMission} from './santa-delivery-storage.js';
const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
const page=location.pathname.split('/').pop()||'index.html';
const routes={'index.html':{stage:1,kind:'star',label:'金色の星'},'titles.html':{stage:2,kind:'letter',label:'ひみつの手紙'},'shop.html':{stage:3,kind:'chest',label:'最後の宝箱'}};
const config=routes[page];let item,dialog,pending=false;
function homeRewards(){
 if(page!=='index.html')return;
 const entry=document.getElementById('christmasEntry'),lead=entry?.querySelector('.xmas-entry-lead'),gift=entry?.querySelector('.xmas-entry-reward');if(!entry||!gift||!lead)return;
 const pair=entry.querySelector('.santa-delivery-rewards');
 if(eventAvailable()){
  if(pair)return;
  const group=make('span','santa-delivery-rewards'),reward=make('span','xmas-entry-reward delivery-home-reward'),art=make('img');art.src='assets/christmas-delivery/reward.png';art.alt='聖夜のトナカイ';reward.append(art,make('span','','聖夜のトナカイ'));gift.before(group);group.append(gift,reward);const label=gift.querySelector('span:last-child');if(label)label.textContent='サンタ';lead.textContent='期間限定アイコンをゲットしよう！';
 }else if(pair){const original=pair.firstElementChild;pair.before(original);pair.remove();const label=original.querySelector('span:last-child');if(label)label.textContent='限定アイコンをゲット！';lead.textContent='問題に答えて、自分のツリーを完成させよう！';}
}
function ensure(){homeRewards();if(!config)return;let show=false;try{show=eventAvailable()&&getDelivery().mission===config.stage}catch{}if(!show){item?.remove();item=null;if(!eventAvailable()&&dialog?.open)dialog.close();return}if(item?.isConnected)return;
 item=make('button','santa-secret'+(page==='index.html'?' home-secret':''));item.type='button';item.id='santaSecret';item.setAttribute('aria-label',config.label);item.append(make('span','mission-art '+config.kind+'-art'));item.onclick=open;
 if(page==='index.html'){const logo=document.querySelector('.mqlink');if(!logo)return;const wrap=make('span');wrap.style.cssText='position:relative;display:inline-block;width:0;height:0;vertical-align:top';logo.after(wrap);wrap.append(item)}
 else{const h=document.querySelector('main h1')||document.querySelector('h1');h?.after(item)}
}
function makeDialog(title,kind){dialog?.remove();dialog=make('dialog','santa-riddle');dialog.id='santaRiddle';dialog.append(make('h2','',title),make('div','mission-art '+kind+'-art'));document.body.append(dialog);return dialog}
function closeButton(){const b=make('button','close-riddle','閉じる');b.type='button';b.onclick=()=>dialog.close();return b}
async function open(){if(pending||!eventAvailable())return;try{if(getDelivery().mission!==config.stage)return}catch{return}pending=true;
 try{if(config.kind==='chest'){chest();return}
 const {next}=await updateMission(config.kind);if(next.mission!==config.stage+1)return;
 const d=makeDialog(config.label+'を発見！',config.kind);d.append(make('h3','',config.kind==='star'?'第1のヒント':'第2のヒント'),make('p','',config.kind==='star'?'たくさん勉強して手に入れた、きみの努力のしるしが集まっている場所へ行こう。':'勉強してためたポイントで、好きなものを買える場所へ行こう。'),closeButton());d.showModal();ensure();
 }catch{alert('進捗を保存できませんでした。もう一度試してください。')}finally{pending=false}}
function chest(){const d=makeDialog('最後の宝箱のなぞ','chest');const formula=make('p','formula');for(const line of ['4年1組のクラスの人数','×','担任の先生が生まれた月','＋','クリスマスは12月何日？']){formula.append(make('span','',line),document.createElement('br'))}d.append(formula,make('p','','3けたの暗証番号を入力せよ。'));const digits=make('div','digits'),keypad=make('div','keypad'),status=make('p','status');status.setAttribute('role','status');let value='';function render(){digits.replaceChildren(...Array.from({length:3},(_,i)=>make('span','',value[i]||'？')))}
 for(const key of ['1','2','3','4','5','6','7','8','9','消去','0','⌫']){const b=make('button','',key);b.type='button';b.onclick=()=>{if(key==='消去')value='';else if(key==='⌫')value=value.slice(0,-1);else if(value.length<3)value+=key;status.textContent='';render()};keypad.append(b)}
 const check=make('button','','宝箱を開ける');check.type='button';check.onclick=async()=>{if(pending||value.length!==3)return;pending=true;try{const {next}=await updateMission('chest',value);if(next.mission===4){d.replaceChildren(make('h2','','金のカギを発見！'),make('div','gold-key'),make('p','','最後の家へプレゼントを届けよう。'));const a=make('a','','配達マップへ戻る');a.href='santa-delivery.html';d.append(a);ensure()}else{status.textContent='暗証番号がちがうよ。もう一度計算しよう。';value='';render()}}catch{status.textContent='保存できませんでした。もう一度試してください。'}finally{pending=false}};
 d.append(digits,keypad,status,check,closeButton());render();d.showModal();
}
ensure();window.addEventListener('pageshow',ensure);window.addEventListener('storage',ensure);setInterval(ensure,250);document.addEventListener('visibilitychange',ensure);
