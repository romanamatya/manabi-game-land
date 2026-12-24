import {createEnglishSpeech} from './english-speech.js?v=b8325d22db68';
import * as M from './holiday-quest-core.js?v=b8325d22db68';
import {questions,passages} from './holiday-quest-questions.js?v=b8325d22db68';
import {available,readState,playerKey,saveState,now,START} from './holiday-quest-storage.js?v=b8325d22db68';
import {special,divisionSteps,divisionInputOrder} from './holiday-quest-diagrams.js?v=b8325d22db68';
const mode=new URL(location.href).searchParams.get('mode')==='spirit'?'spirit':'bingo',name=mode==='spirit'?'雪のせいれい育成クエスト':'クリスマスビンゴ';
const $=id=>document.getElementById(id),app=$('app'),h=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
const click=(text,fn,cls)=>{const e=h('button',text,cls);e.type='button';e.onclick=fn;return e};
const art=(dir,file,alt='',cls)=>{const i=h('img',undefined,cls);i.src='assets/holiday-quest/'+dir+'/'+file;i.alt=alt;return i};
const spiritArt=['00_egg.png','01_birth.png','02_growth.png','03_final.png'];
const status=(text)=>{const e=$('error');e.hidden=!text;e.textContent=text||''};
const progress=(n,max)=>{const e=h('progress',undefined,'progress');e.max=max;e.value=n;return e};
let key,s,group=null,activeQuestion=null,busy=false,retry=0,closed=false;
if(new URL(location.href).searchParams.has('adminTest'))document.querySelectorAll('header a').forEach(a=>{const u=new URL(a.href);u.searchParams.set('adminTest','1');a.href=u.href});
$('title').textContent=name;document.title=name+'｜マナビクエスト';
function texts(el,text){
 const parts=M.mathParts(text);const hasFraction=parts.some(x=>'num' in x);
 const target=hasFraction?h('span',undefined,'math-expression'):el;
 for(const part of parts){
  if('text' in part){target.append(hasFraction?h('span',part.text,'math-text'):document.createTextNode(part.text));continue}
  const f=h('span',undefined,'fraction');f.append(h('span',part.num),h('span',part.den));
  const mix=h('span',undefined,'mixed');if(part.whole)mix.append(h('span',part.whole,'whole-number'));mix.append(f);target.append(mix);
 }
 if(hasFraction)el.append(target);return el;
}
let speechStatus=null;
const speech=createEnglishSpeech({notify(state){
 if(!speechStatus)return;
 speechStatus.textContent=({pending:'音声を準備しています。',playing:'読み上げ中…',ended:'',error:'音声が再生できません。「もう一度聞く」で再試行できます。',unavailable:'この端末で英語音声を利用できません。「もう一度聞く」で再試行できます。'})[state]||'';
}});
function stopAudio(){speech.stop();if(speechStatus)speechStatus.textContent='';speechStatus=null}
window.addEventListener('pagehide',stopAudio);
document.addEventListener('visibilitychange',()=>{if(document.hidden){speech.stop();if(speechStatus)speechStatus.textContent=''}});
document.querySelectorAll('header a').forEach(a=>a.addEventListener('click',stopAudio));
function safety(){
 if(!available()){closed=true;stopAudio();if($('reward').open)$('reward').close();app.replaceChildren(h('section','イベントは終了しました。獲得した報酬は引き続き使用できます。','panel center'));return false}
 try{if(key!==playerKey()){closed=true;stopAudio();location.replace('index.html');return false}}catch{closed=true;stopAudio();location.replace('index.html');return false}return !closed
}
function refresh(){s=readState()}
function showError(e){status('保存・読み込みができません。再読み込みして、もう一度お試しください。');console.error(e)}
function rewardsBar(){const bar=h('div',undefined,'reward-bar');for(const r of M.REWARDS.filter(r=>r.id.startsWith(mode==='bingo'?'bingo-':'spirit-'))){const fig=h('figure',undefined,s.rewards.includes(r.id)?'':'locked');const earned=s.rewards.includes(r.id),secret=mode==='spirit'&&!earned;fig.append(art(mode==='bingo'?'bingo':'spirit',secret?'00_egg.png':r.asset,secret?'たまご':r.name),h('figcaption',secret?'最終進化のお楽しみ':r.name),h('small',earned?'獲得済み':secret?'未獲得':'見本'));bar.append(fig)}return bar}
function home(){if(!safety())return;busy=false;retry=0;activeQuestion=null;stopAudio();status('');refresh();app.replaceChildren();if(mode==='bingo'){const o=h('section',undefined,'overview');const inf=h('div');inf.append(h('h2','クリスマスビンゴ'),h('strong','クリア '+M.unlocked(s)+'/24マス　'+M.completeLines(s).length+'ビンゴ'),h('p','1マス5問連続正解で開放！'));o.append(inf,art('bingo','complete_owl.png','聖夜の賢者の見本'));const b=h('div',undefined,'bingo');const done=M.completeLines(s).flatMap(i=>M.lines[i]);for(let i=0;i<25;i++){const g=M.boardToGroup(i);if(g===null){const f=h('div','★ FREE','cell free');b.append(f);continue}const count=s.bingo[g],e=click('',()=>{group=g;question()},'cell'+(count===5?' complete':'')+(done.includes(i)?' line':''));e.append(h('strong',M.GROUPS[g]),h('small',count===5?'クリア':count+'/5'));e.disabled=count===5;b.append(e)}app.append(o,b,rewardsBar())}else{const stage=M.stage(s),div=h('section',undefined,'panel spirit-home'),left=h('div',undefined,'center');left.append(art('spirit',spiritArt[stage],'雪のせいれいの現在のすがた'),h('h2',['たまご','誕生','成長','最終進化'][stage]));const right=h('div');right.append(h('h2','雪のせいれいを育てよう！'),h('p','1日20問　3日間で最終進化'),h('strong','成長 '+Math.min(60,s.spirit.correct.length)+'/60問'),progress(s.spirit.correct.length,60),h('p','最後まで育てるには、12月29日までに1日目の20問を終えよう。'));const today=M.dayKey(now()),needed=3-stage,daysLeft=Math.round((Date.parse('2026-12-31')-Date.parse(today))/86400000)+1;if(daysLeft<needed||(!M.spiritOpen(s,now())&&daysLeft<=needed&&stage<3))right.append(h('p','残り日数が足りないため、期限内に最終進化できません。できるところまで育てられます。','hint'));if(stage===3){right.append(h('h2','最終進化！'),h('p','3日間、いっしょに勉強してくれてありがとう。'))}else if(!M.spiritOpen(s,now())){left.append(h('p','すやすや…','sleeping'));right.append(h('h3','今日はここまで。また明日、育てに来てね。'))}else{right.append(h('p','今日の成長 '+(s.spirit.correct.length%20)+'/20'),click('育てる',question,'primary'))}div.append(left,right);app.append(div,rewardsBar())}}
function memo(panel){const c=h('canvas',undefined,'memo');c.width=460;c.height=400;const x=c.getContext('2d');let drawing=false,erase=false;const pt=e=>{const r=c.getBoundingClientRect();return[(e.clientX-r.left)*c.width/r.width,(e.clientY-r.top)*c.height/r.height]};c.onpointerdown=e=>{e.preventDefault();drawing=true;c.setPointerCapture(e.pointerId);x.beginPath();x.moveTo(...pt(e));};c.onpointermove=e=>{if(!drawing)return;e.preventDefault();x.globalCompositeOperation=erase?'destination-out':'source-over';x.strokeStyle='#111';x.lineWidth=erase?22:3;x.lineCap='round';x.lineTo(...pt(e));x.stroke()};const end=()=>drawing=false;c.onpointerup=end;c.onpointercancel=end;c.oncontextmenu=e=>e.preventDefault();panel.append(h('h3','計算メモ'),c,click('黒',()=>erase=false),click('消しゴム',()=>erase=true),click('全消去',()=>x.clearRect(0,0,c.width,c.height)))}
function numberEntry(container,q,submit){let vals=['','',''],idx=0;const f=q.fractions,division=divisionSteps(q.id),order=division?divisionInputOrder(division):null;if(division)vals=division.correct.map(()=>''),idx=0;const inputs=[];let field=click('　',()=>{},'entry');const make=i=>{const e=click('　',()=>{idx=i;refresh()},'entry');inputs[i]=e;return e};const refresh=()=>inputs.forEach((e,i)=>{e.textContent=vals[i]||'　';e.classList.toggle('selected',i===idx)});
 if(division){
 const g=h('div',undefined,'division');const [quo,dividend,prod,rem,prod2,last]=division.rows;
 const n=dividend.length;g.style.gridTemplateColumns='auto repeat('+n+', minmax(35px,1fr))';
 let cursor=0;
 // The first product ends at the tens column; bring down the ones digit to its right.
 const row=(digits,start,blank,{divisor='',rule='',label=''}={})=>{
  g.append(h('span',divisor,'divisor'));
  for(let col=0;col<n;col++){
   const inside=col>=start&&col<start+digits.length;
   const e=inside&&blank?make(cursor++):h('span',inside?digits[col-start]:'');
   if(inside&&blank)e.setAttribute('aria-label',label+' '+(col-start+1)+'けた目');
   if(rule&&inside)e.classList.add(rule);g.append(e);
  }
 };
 row(quo,n-quo.length,true,{label:'商'});
 row(dividend,0,false,{divisor:division.divisor+'）',rule:'top-rule'});
 row(prod,n-1-prod.length,true,{rule:'rule',label:'最初の積'});
 row(rem,n-rem.length,true,{label:'差とおろした数'});
 row(prod2,n-prod2.length,true,{rule:'rule',label:'次の積'});
 row(last,n-last.length,true,{label:'あまり'});
 container.append(g);
 }else if(f){const mix=h('div',undefined,'mixed');const frac=h('span',undefined,'fraction');frac.append(make(1),make(2));mix.append(make(0),frac);container.append(mix);idx=1;}else{container.append(make(0));}
 const pad=h('div',undefined,'numberpad');for(const v of ['1','2','3','4','5','6','7','8','9','0',...(q.numeric&&q.answer.includes('.')?['.']:[]),'⌫','全消去'])pad.append(click(v,()=>{if(busy)return;if(v==='⌫')vals[idx]=vals[idx].slice(0,-1);else if(v==='全消去'){vals=vals.map(()=> '');idx=division?order[0]:f?1:0;}else if(division){vals[idx]=v;idx=order[Math.min(order.indexOf(idx)+1,order.length-1)]}else if(vals[idx].length<8&&!((v==='.')&&vals[idx].includes('.')))vals[idx]+=v;refresh()}));container.append(pad,click('これで決定！',()=>submit(division?vals.slice():f?{whole:vals[0],num:vals[1],den:vals[2]}:vals[0]),'primary'));refresh()
}
function math(q){let n=Number(q.id.slice(1));return q.id[0]==='S'?n%20>=5&&n%20<=8:[0,6,10,13,15,19,22,23].includes(Math.floor((n-1)/5))}
function displayPrompt(q){
 let p=q.prompt, id=q.id,n=Number(id.slice(1));if(q.audio)return '英語を聞いて、意味に合うものをえらぼう。';if(id[0]==='B'&&n>=6&&n<=10)return '「　」の中の読み方をえらぼう。\n'+p;if(id[0]==='B'&&n>=31&&n<=35)return '四捨五入しよう。\n'+p;if(id[0]==='B'&&n>=76&&n<=80)return '図の「？」は何'+(n===78?'cm':'度')+'でしょう。';if(id==='B096')return '赤と白は合わせて12個。表の「？」に入る数は？';if(id[0]==='B'&&n>=96&&n<=100||id==='S046')return id==='B099'?'表を見て、式をえらぼう。':id==='B100'?'赤が15個のとき、青は何個？':id==='S046'?'5箱では何個？':'表の「？」に入る数は？';return p;
}
function shuffle(values){const a=[...values];for(let i=a.length-1;i;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function question(){if(!safety())return;refresh();stopAudio();busy=false;retry=0;status('');const id=mode==='bingo'?M.currentBingo(s,group):M.currentSpirit(s,now());if(!id){home();return}const q=questions.find(q=>q.id===id);activeQuestion=q;app.replaceChildren();const layout=h('div',undefined,'quiz'),left=h('aside',undefined,'panel center'),main=h('article',undefined,'question'),right=h('aside',undefined,'notes');main.dataset.questionId=q.id;left.append(click(mode==='bingo'?'← ビンゴ盤':'← 育成画面',home),h('h2',mode==='bingo'?M.GROUPS[group]:'雪のせいれい'),h('p',mode==='bingo'?s.bingo[group]+'/5問':s.spirit.correct.length%20+'/20問'),progress(mode==='bingo'?s.bingo[group]:s.spirit.correct.length%20,mode==='bingo'?5:20),art(mode==='bingo'?'bingo':'spirit',mode==='bingo'?'complete_owl.png':spiritArt[M.stage(s)],'', 'mascot'));
 const p=h('h2');const parts=q.prompt.match(/^(.*?)【(.*?)】(.*)$/);
 const choiceBox=h('div',undefined,'choices'),hintBox=h('div',undefined,'hint');hintBox.hidden=true;
 const submit=async value=>{if(busy||!safety()||activeQuestion!==q)return;let result=divisionSteps(q.id)?{status:value.some(v=>v==='')?'incomplete':value.join('')===divisionSteps(q.id).correct.join('')?'correct':'incorrect'}:M.score(q,value);
 if(result.status==='incomplete'||result.status==='invalid'){status('答えを全部入れてください。');return}
 busy=true;stopAudio();status('');const correct=result.status==='correct';let commit;try{commit=await saveState(key,old=>M.transition(old,{mode,group,id:q.id,correct,now:now(),start:START}));s=commit.next;if(!safety())return;if(correct&&JSON.stringify(commit.old)===JSON.stringify(commit.next)){question();return}}catch(e){busy=false;showError(e);return}
 const f=$('feedback');f.hidden=false;f.classList.toggle('wrong',!correct);f.textContent=correct?'○':'×';setTimeout(()=>f.hidden=true,correct?500:850);
 if(!correct){retry++;hintBox.replaceChildren(h('p','選んだ答え：'+(typeof value==='string'?value:'入力した答え')));hintBox.append(texts(h('p'),q.hint));if(mode==='bingo'||retry>=2){hintBox.append(texts(h('p'),'正答：'+q.answer));const div=divisionSteps(q.id);if(div){const [quo,_,prod,rem,prod2,last]=div.rows;hintBox.append(h('p','商 '+quo+'／最初の積 '+prod+'／おろした数 '+rem+'／次の積 '+prod2+'／あまり '+last))}}hintBox.hidden=false;
 if(mode==='bingo'){hintBox.append(click('このマスをもう一度',question,'primary'))}else{hintBox.append(click('もう一度答える',()=>{busy=false;hintBox.hidden=true;status('')},'primary'))}if(q.id==='B015'||q.id==='S058'){right.hidden=false;if(!right.querySelector('.diagram'))special(q,right,()=>{}, {hint:true});}
 if((/^B09[6-9]$/.test(q.id)||q.id==='B100'||q.id==='S046')&&!right.querySelector('.table-hint')){
 const note=h('p','右へ → どれだけふえる？　上下 ↕ の数をくらべよう。','table-hint');right.querySelector('.data-table')?.classList.add('show-arrows');right.append(note);
 }return}
 const changed=commit.newRewards.length>0,stageChanged=M.stage(commit.old)!==M.stage(commit.next),lineNow=M.completeLines(s).filter(i=>!M.completeLines(commit.old).includes(i)),cellDone=mode==='bingo'&&s.bingo[group]===5;
 setTimeout(()=>{if(activeQuestion!==q||!safety())return;if(changed||stageChanged||lineNow.length){celebrate(commit,stageChanged,lineNow,()=>cellDone||stageChanged?home():question());}else if(cellDone)home();else question()},500)
 };
 if(parts){p.append(document.createTextNode(parts[1]),h('span',parts[2],'word'),document.createTextNode(parts[3]));main.append(h('p','線の言葉は何をくわしく説明していますか。'),p);p.replaceChildren();const rx=new RegExp('('+q.choices.map(v=>v.replace(/[.*+?^$()|[\]\\]/g,'\\$&')).join('|')+')','g');for(const [i,seg] of [parts[1],parts[3]].entries()){if(i)p.append(h('span',parts[2],'word'));for(const t of seg.split(rx)){if(q.choices.includes(t))p.append(click(t,()=>submit(t),'phrase'));else p.append(document.createTextNode(t))}}
 }else{main.append(texts(p,displayPrompt(q)))}
 if(q.audio){
  main.append(h('p',q.prompt,'english-original'));
  if(q.id==='B073')main.append(h('p','ペンを持っているか聞かれた人の返事です。'));
  if(q.id==='B074')main.append(h('p','お店で後の人が何と言ったか考えよう。'));
  if(q.id==='S058')main.append(h('p','時こくを答えています。'));
  const message=h('p','','speech-status');message.setAttribute('role','status');
  speechStatus=message;
  const listen=click('もう一度聞く',()=>{if(!closed&&activeQuestion===q){speechStatus=message;speech.play(q.script)}},'primary');
  main.append(listen,message);
  queueMicrotask(()=>{if(activeQuestion===q&&message.isConnected&&!document.hidden&&safety())speech.play(q.script)});
 }
 if(q.id==='B085')right.append(h('p','祭りの前、ベテランの人が若い人に、材料の選び方やロケットの作り方を教えています。','passage'));
 if(q.id[0]==='B'&&Number(q.id.slice(1))>=86&&Number(q.id.slice(1))<=90)right.append(h('h3','小さなプレゼント'),h('div',passages.bingo,'passage'));
 if(q.id[0]==='S'&&Number(q.id.slice(1))>=41&&Number(q.id.slice(1))<=44)right.append(h('h3','雪の森の友達'),h('div',passages.spirit,'passage'));
 const custom=special(q,right,submit);
 if(!custom&&!parts){if(q.choices)shuffle(q.choices).forEach(v=>{const b=click('',()=>submit(v));texts(b,v);choiceBox.append(b)});else {choiceBox.classList.add('numeric-choices');numberEntry(choiceBox,q,submit);}main.append(choiceBox);}
 main.append(hintBox);if(math(q))memo(right);if(!right.childElementCount)right.hidden=true;layout.append(left,main,right);app.append(layout);
}
function celebrate(commit,stageChanged,lineNow,done){const d=$('reward');$('rewardTitle').textContent=stageChanged?['','たまごがかえった！','成長したよ！','最終進化！'][M.stage(s)]:lineNow.length?'ビンゴ！':'報酬を獲得！';const a=$('rewardArt');a.replaceChildren();
 d.dataset.stage=stageChanged?String(M.stage(s)):'';
 if(lineNow.length){const board=h('div',undefined,'mini-board');const highlighted=new Set(lineNow.flatMap(i=>M.lines[i]));for(let i=0;i<25;i++){const g=M.boardToGroup(i),cell=h('span',g===null?'★':s.bingo[g]===5?'○':'',highlighted.has(i)?'lit':'');board.append(cell)}a.append(board)}
 if(stageChanged)a.append(art('spirit',spiritArt[M.stage(s)],'成長後の雪のせいれい'));for(const id of commit.newRewards){const r=M.REWARDS.find(x=>x.id===id);if(stageChanged&&id==='spirit-complete')continue;a.append(art(id.startsWith('bingo')?'bingo':'spirit',r.asset,r.name))}$('rewardText').textContent=commit.newRewards.map(id=>M.REWARDS.find(r=>r.id===id).name).join('、')+(M.stage(s)===3&&mode==='spirit'?'　3日間、いっしょに勉強してくれてありがとう。':'');$('rewardClose').onclick=()=>{d.close();done()};d.oncancel=e=>e.preventDefault();d.showModal()}
try{key=playerKey();s=readState();home();setInterval(()=>{if(!closed)safety()},1000);window.addEventListener('storage',()=>{if(!closed)safety()});document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!closed)safety()});}catch(e){showError(e)}
