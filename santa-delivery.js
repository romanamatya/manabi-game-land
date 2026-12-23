import {START,END,KEY,questions,themes,icons,answer,shuffle} from './santa-delivery-model.js';
import {eventAvailable,getDelivery,updateDelivery,updateMission} from './santa-delivery-storage.js';
const $=id=>document.getElementById(id),disk=window.ManabiPointStorage;
let state,busy=false,current=null,quiz=false,failed=false,lastMapDone=null;
const labels=['サンタ','ツリー','プレゼント','雪だるま','かばん','星','鈴','雪','ろうそく','クッキー'];
const make=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e};
function sprite(name,cls=''){const i=icons.indexOf(name),el=make('span','sprite '+cls);if(name==='Bag'){el.classList.add('bag-sprite')}else{
 // The atlas is 1983×793: clip each image inside its own cell, avoiding shared borders.
 const col=i%5,row=Math.floor(i/5);el.style.backgroundSize='536% 214.3%';el.style.backgroundPosition=(1+col*24.45)+'% '+(row?96.3:4.3)+'%';
 }el.setAttribute('role','img');el.setAttribute('aria-label',labels[i]);return el}
function house(){const el=make('span','house');el.setAttribute('aria-hidden','true');for(const cls of ['wall','roof','snow','window','door'])el.append(make('span',cls));return el}
function rich(el,text){el.replaceChildren();for(const part of text.split(/(\{\d+\/\d+\})/)){const m=part.match(/^\{(\d+)\/(\d+)\}$/);if(m){const f=make('span','frac');f.append(make('span','',m[1]),make('span','',m[2]));f.setAttribute('aria-label',m[2]+'分の'+m[1]);el.append(f)}else el.append(document.createTextNode(part))}}
function available(){return eventAvailable()}
function fail(){failed=true;$('error').hidden=false;$('error').textContent='記録を読み書きできません。保存データは消去していません。ブラウザーの保存設定を確認してください。';$('start').disabled=true;document.querySelectorAll('#choices button,#visual button').forEach(b=>b.disabled=true)}
function stored(){return getDelivery()}
function refresh(){if(!available()){quiz=false;$('quizView').hidden=true;$('mapView').hidden=true;$('finalView').hidden=true;$('closed').hidden=false;$('feedback').hidden=true;const before=Date.now()<START,ended=Date.now()>=END;$('gateTitle').textContent=before?'12月24日 朝8時スタート！':ended?'イベントは終了しました':'利用状態を確認中';$('gateMessage').textContent=before?'サンタのプレゼント配達は、12月24日午前8時（日本時間）から遊べます。':ended?'獲得したアイコンは引き続き使えます。':'ホームへ戻って再度確認してください。';return false}$('closed').hidden=true;return true}
const coordinates=[[12,35],[32,35],[50,35],[71,35],[90,35],[88,82],[68,82],[49,82],[30,82],[12,82]];
const windows=[[13,20],[33,20],[49,18],[71,20],[90,22],[86.5,64],[70,65],[51,66],[30,62],[11.5,66]];
function map(){if(!refresh()||failed)return;try{state=stored()}catch{return fail()}quiz=false;busy=false;$('mapView').hidden=false;$('quizView').hidden=true;$('finalView').hidden=true;const n=state.correct.length,done=Math.floor(n/10);$('count').textContent='配達した家 '+done+' / 10軒　 '+n+' / 100問（'+n+'%）';$('progress').value=n;$('houses').replaceChildren();
 for(let i=0;i<10;i++){const div=make('div','houseCard'+(i<done?' done':i===done?' next':''));div.style.left=coordinates[i][0]+'%';div.style.top=coordinates[i][1]+'%';div.append(make('b','',(i+1)+'軒目 '+(i<done?'✓':i===done?'配達先':'')),make('span','',themes[i]));$('houses').append(div);if(i<done){const glow=make('span','village-window');glow.style.left=windows[i][0]+'%';glow.style.top=windows[i][1]+'%';$('houses').append(glow)}}
 if(!state.earned){const marker=sprite('Santa','map-santa');const at=coordinates[done],from=coordinates[Math.min(lastMapDone??done,9)];marker.style.left=from[0]+'%';marker.style.top=(from[1]+6)+'%';$('houses').append(marker);const move=()=>{if(lastMapDone===5&&from[0]>80&&at[0]>80&&from[1]<50&&at[1]>50&&marker.animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches){marker.animate([{left:from[0]+'%',top:(from[1]+6)+'%'},{left:'97%',top:'50%'},{left:'95%',top:'70%'},{left:at[0]+'%',top:(at[1]+6)+'%'}],{duration:1500,easing:'ease-in-out'})}marker.style.left=at[0]+'%';marker.style.top=(at[1]+6)+'%'};if(lastMapDone!==null&&lastMapDone!==done){$('celebrate').addEventListener('close',move,{once:true});setTimeout(move,2000)}else requestAnimationFrame(move)}
 lastMapDone=done;$('start').disabled=state.earned;$('start').textContent=state.earned?'全10軒 配達完了！':n===99?'FINAL MISSION へ':(done+1)+'軒目の配達へ'+(n%10?'（続きから）':'');}
function finalMission(){if(!refresh()||failed)return;try{state=stored()}catch{return fail()}if(state.correct.length!==99)return map();quiz=false;busy=false;$('mapView').hidden=true;$('quizView').hidden=true;$('finalView').hidden=false;
 const messages={1:`あと1軒で、すべての配達が終わるぞ。
しかし、最後のプレゼントを届けるには、金のカギが必要なんじゃ。
マナビクエストの中に、カギを見つけるためのヒントをかくしておいたぞ。
まずは、きみの冒険が始まる場所に戻り、金色にかがやく星を探してみよう。
サンタクロースより`,2:`第1のヒント
たくさん勉強して手に入れた、きみの努力のしるしが集まっている場所へ行こう。`,3:`第2のヒント
勉強してためたポイントで、好きなものを買える場所へ行こう。`,4:`金のカギを手に入れたね！
最後の家へプレゼントを届けよう。`};
 $('missionMessage').textContent=messages[state.mission];const actions=$('missionActions');actions.replaceChildren();if(state.mission===4){$('missionLetterArt').className='gold-key';const b=make('button','','最後のプレゼントを届ける');b.onclick=async()=>{if(busy)return;busy=true;try{const {next}=await updateMission('deliver');state=next;if(next.earned)celebrate();else finalMission()}catch{fail()}};actions.append(b)}else{$('missionLetterArt').className='mission-art letter-art';const home=make('a','','ホームへ戻る');home.href='index.html';actions.append(home)}const back=make('button','secondary','配達マップ');back.onclick=map;actions.append(back);
}
const grid=['北西','北','北東','西','サンタ','東','南西','南','南東'];
function route(q,direct){const wrap=make('div'),r=make('div','route');wrap.append(make('div','north','↑ 北'),r);for(const d of grid){const cell=make(direct&&d!=='サンタ'?'button':'div','cell'+(d===q.reference?' reference':''));if(d==='サンタ')cell.append(sprite('Santa'));else{cell.append(house());if(d===q.reference)cell.setAttribute('aria-label','基準の家');if(direct){cell.type='button';cell.setAttribute('aria-label',d+'の家');cell.dataset.answer=d;cell.onclick=()=>grade(q,d,cell)}}r.append(cell)}return wrap}
function question(){if(!refresh()||failed)return;try{state=stored()}catch{return fail()}if(state.earned)return map();if(state.correct.length===99)return finalMission();quiz=true;busy=false;const n=state.correct.length,q=questions[n];current=q;$('mapView').hidden=true;$('quizView').hidden=false;$('theme').textContent=q.house+'軒目 '+themes[q.house-1];$('houseCount').textContent=(n%10)+' / 10問正解';$('houseProgress').value=n%10;$('total').textContent='全体 '+n+' / 100問';$('currentHouse').replaceChildren(house());rich($('prompt'),q.prompt);$('hint').replaceChildren();$('visual').replaceChildren();$('choices').replaceChildren();
if(q.type==='map'||q.visual==='route')$('visual').append(route(q,q.type==='map'));
else if(q.type==='pattern'){const row=make('div','pattern');for(const item of q.sequence)row.append(sprite(item));row.append(make('b','','？'));$('visual').append(row)}
else if(q.visual==='globe'){const g=make('div','globe');g.append(make('span','','北半球'),make('span','','赤道'),make('span','','南半球'));$('visual').append(g)}
else if(icons.includes(q.visual))$('visual').append(sprite(q.visual));
if(q.type!=='map')for(const value of shuffle(q.choices)){const b=make('button');b.type='button';b.dataset.answer=value;if(q.type==='pattern'){b.append(sprite(value));b.setAttribute('aria-label',labels[icons.indexOf(value)])}else rich(b,value);b.onclick=()=>grade(q,value,b);$('choices').append(b)}}
function flash(ok){$('feedback').textContent=ok?'○':'×';$('feedback').className=ok?'':'bad';$('feedback').hidden=false;setTimeout(()=>$('feedback').hidden=true,450)}
async function grade(q,value,b){
 if(busy||failed||!quiz||current!==q||!refresh())return;busy=true;
 const ok=value===q.answer;
 try{const {old,next}=await updateDelivery(s=>answer(s,q.id,value));state=next;if(old.correct.length+1!==q.id){busy=false;return question()}}
 catch{return fail()}
 b.classList.add(ok?'correct':'wrong');flash(ok);
 if(!ok){rich($('hint'),'ヒント：'+q.hint+'　解説：'+q.explanation);const restart=make('button','primary','この家の1問目からやり直す');restart.type='button';restart.onclick=question;$('hint').append(restart);$('houseCount').textContent='0 / 10問正解';$('houseProgress').value=0;$('total').textContent='全体 '+state.correct.length+' / 100問';document.querySelectorAll('#choices button,#visual button').forEach(b=>b.disabled=true);return}
 setTimeout(()=>{if(!refresh()||!quiz||current!==q)return;if(state.correct.length===99)finalMission();else if(state.correct.length%10===0)celebrate();else question()},500);
}
function celebrate(){quiz=false;const n=state.correct.length,complete=state.earned;map();$('celebrateTitle').textContent=complete?'クリスマス配達コンプリート！':n/10+'軒目 配達完了！';$('celebrateArt').replaceChildren();if(complete){const img=make('img');img.src='assets/christmas-delivery/reward.png';img.alt='聖夜のトナカイ';$('celebrateArt').append(img);$('celebrateText').textContent='全10軒 配達完了！ 限定アイコン「聖夜のトナカイ」を獲得しました。ホームのアイコン設定で使えます。'}else{$('celebrateArt').append(sprite('Present'));$('celebrateText').textContent='プレゼントを届けたよ！ 次の家へ進もう。'}$('celebrate').showModal()}
$('start').onclick=question;$('back').onclick=map;$('continue').onclick=()=>$('celebrate').close();window.addEventListener('storage',e=>{if(e.key===disk.scope+KEY&&!quiz&&!failed)map()});let wasOpen=false;function clock(){const nowOpen=refresh();if(nowOpen&&!wasOpen)map();wasOpen=nowOpen;}setInterval(clock,250);window.addEventListener('pageshow',clock);document.addEventListener('visibilitychange',clock);clock();
