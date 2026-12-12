export const IDS=['secondTermReviewLearn','secondTermReviewHard'];
export const TOPICS=['2けたの数でわるわり算','計算のきまり','分数のたし算・ひき算','がい数・四捨五入','平行四辺形の性質','ひし形の性質','わり算の文章問題','1つの式に表す文章問題','分数の文章問題','倍の計算','垂直・平行'];
const symbols={'＋':'+','－':'-','−':'-','×':'*','÷':':','（':'(','）':')'};
const display=s=>s.replaceAll('*','×').replaceAll(':','÷').replaceAll('+','＋').replaceAll('-','－');
const f=(n,d,form=0)=>n%d===0?String(n/d):form&&n>d?Math.floor(n/d)+'と'+n%d+'/'+d:n+'/'+d;
const num=(id,label='答え')=>({id,label,type:'number'});
const eq=(id='expression')=>({id,label:'式',type:'expression'});
const frac=(id='answer')=>({id,label:'答え（整数・帯分数・仮分数）',type:'fraction'});
const svg=(body,w=360,h=140)=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'" role="img" aria-label="数量・図形の図">'+body+'</svg>';
const line=(x,y,X,Y,c='#365779',width=2)=>'<line x1="'+x+'" y1="'+y+'" x2="'+X+'" y2="'+Y+'" stroke="'+c+'" stroke-width="'+width+'"/>';
const txt=(x,y,s,c='#172b49')=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" fill="'+c+'" font-size="14" font-weight="600">'+s+'</text>';
const rect=(x,y,w,h,c)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'" stroke="#365779" stroke-width="1.5"/>';
const tape=(a,b,la,lb)=>{let u=280/Math.max(a+b,1);return svg(rect(40,35,a*u,26,'#b9ddff')+rect(40+a*u,35,b*u,26,'#ffe1a5')+txt(40+a*u/2,28,la)+txt(40+a*u+b*u/2,28,lb)+line(40,72,320,72)+txt(180,95,'全部・ちがいを考えよう'),360,110)};
const numberLine=(a,k)=>{let u=280/k;return svg(line(40,38,320,38)+line(40,91,320,91)+[0,1,k].map((n,i)=>line(40+u*n,30,40+u*n,46)+line(40+u*n,83,40+u*n,99)+txt(40+u*n,23,i===0?'0':String(a*n))+txt(40+u*n,120,i===0?'0':n+'倍')+line(40+u*n,48,40+u*n,82,'#9bb0c7',1)).join(''),360,130)};
// Each column follows たてる, かける, ひく. A brought-down digit is not an input.
export function divisionSteps(n,d){
 const digits=[...String(n)].map(Number),rows=[];let r=0,start=false;
 for(let i=0;i<digits.length;i++){const v=r*10+digits[i],q=Math.floor(v/d);r=v%d;if(q||start||i===digits.length-1){start=true;rows.push({i,v,q,product:q*d,r})}}
 return rows.flatMap((row,j)=>['q','product','r'].map((part,k)=>({id:'step'+(j*3+k),label:['たてる','かける','ひく'][k],type:'number',answer:row[part],row:j,part,...row})));
}
export function divisionDiagram(n,d,steps,completed=steps.length,active=-1){
 const digits=[...String(n)],rows=steps.filter(s=>s.part==='q'),x=204,dx=26,first=x-dx*(digits.length-1),h=78+rows.length*76;
 const aligned=(xx,y,v,c='#172b49')=>[...String(v)].map((digit,i,a)=>txt(xx-dx*(a.length-1-i),y,digit,c)).join('');
 let body=aligned(first-29,45,d)+line(first-14,24,first-14,55)+line(first-14,24,x+14,24)+aligned(x,45,n);
 for(const [j,r] of rows.entries()){const xx=first+r.i*dx,y=69+j*76;
  if(j&&completed>=j*3)body+=aligned(xx,y-18,r.v)+txt(xx+25,y-18,'↓');
  for(const [k,yy] of [[0,19],[1,y],[2,y+25]]){const i=j*3+k;if(i>completed)continue;const val=steps[i].answer;
   body+=i<completed?aligned(xx,yy,val):rect(xx-16*(String(val).length-1)-12,yy-17,24+dx*(String(val).length-1),22,'#fff0ac')+txt(xx,yy,'？');
   if(i===active)body+=txt(290,yy,steps[i].label,'#a44c12');
  }if(completed>=j*3+1)body+=line(xx-52,y+5,xx+12,y+5);
 }
 return svg(body,350,h);
}
function fractionalTape(a,b,d,add){
 const total=add?a+b:a,count=Math.max(d,Math.ceil(total/d)*d),cell=Math.min(32,280/count),start=32;let body='';
 for(let i=0;i<count;i++){const fill=i>=total?'#fff':add?(i<a?'#9ed7ff':'#ffd48a'):(i<a-b?'#9ed7ff':'#f9b6b6');body+=rect(start+i*cell,34,cell,26,fill);if(!add&&i>=a-b&&i<a)body+=line(start+i*cell,34,start+(i+1)*cell,60,'#a43c3c');if(i%d===0)body+=line(start+i*cell,31,start+i*cell,64,'#234a6d',3)}
 body+=line(start+count*cell,31,start+count*cell,64,'#234a6d',3)+txt(180,19,'1を'+d+'等分　小さい1ますが同じ大きさ')+txt(180,85,add?'青と黄色を合わせると？':'赤い部分を取り除くと、残りは？');
 const label=(x,y,n)=>txt(x,y,n)+line(x-12,y+4,x+12,y+4)+txt(x,y+19,d);
 body+=add?txt(70,115,'青')+label(104,105,a)+txt(205,115,'黄')+label(240,105,b):txt(64,115,'もとの量')+label(124,105,a)+txt(213,115,'赤')+label(244,105,b)+(a>b?txt(start+(a-b)*cell/2,56,'？'):'');
 return svg(body,360,132);
}
function polygon(a,b,angle,rotation,ask,known=0,highlight=false,rh=false){
 const rad=angle*Math.PI/180,t=rotation*Math.PI/180,pts=[[0,0],[a,0],[a+b*Math.cos(rad),b*Math.sin(rad)],[b*Math.cos(rad),b*Math.sin(rad)]].map(([x,y])=>[x*Math.cos(t)-y*Math.sin(t),x*Math.sin(t)+y*Math.cos(t)]);
 const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),scale=Math.min(220/(Math.max(...xs)-Math.min(...xs)),118/(Math.max(...ys)-Math.min(...ys)));
 const P=pts.map(([x,y])=>[180+(x-(Math.max(...xs)+Math.min(...xs))/2)*scale,95+(y-(Math.max(...ys)+Math.min(...ys))/2)*scale]);
 let body='<polygon points="'+P.map(p=>p.join(',')).join(' ')+'" fill="#e7f5ff" stroke="#245680" stroke-width="2.5"/>';
 const target=(known+2)%4;
 if(ask==='length'||rh){for(const i of rh?[0]:[known,target]){const [x,y]=P[i],[X,Y]=P[(i+1)%4],mx=(x+X)/2,my=(y+Y)/2,dx=mx-180,dy=my-95,L=Math.hypot(dx,dy);if(highlight&&ask==='length')body+=line(x,y,X,Y,'#1674c5',4);body+=txt(mx+dx/L*20,my+dy/L*20+4,!rh&&i===target?'ア':(i%2?b:a)+'cm');}}
 if(ask==='angle'){for(const i of [known,target]){const v=P[i],p=P[(i+3)%4],q=P[(i+1)%4],u=p.map((n,k)=>n-v[k]),z=q.map((n,k)=>n-v[k]),L=Math.hypot(...u),M=Math.hypot(...z),r=17,S=[v[0]+u[0]/L*r,v[1]+u[1]/L*r],E=[v[0]+z[0]/M*r,v[1]+z[1]/M*r];body+='<path d="M'+S.join(' ')+' A'+r+' '+r+' 0 0 0 '+E.join(' ')+'" fill="none" stroke="'+(highlight?'#1674c5':'#e68532')+'" stroke-width="'+(highlight?4:2)+'"/>';const dx=v[0]-180,dy=v[1]-95,D=Math.hypot(dx,dy);body+=txt(v[0]+dx/D*21,v[1]+dy/D*21+4,i===target?'ア':(i%2?180-angle:angle)+'°');}}
 return svg(body,360,190);
}
// Whitelisted arithmetic parser: no eval; normalize only mathematically valid rearrangements of + and ×.
export function parseExpression(raw,fractionDen=null){
 const s=String(raw).replace(/[\s]/g,'').replace(/[＋－−×÷（）]/g,c=>symbols[c]);if(!s||s.length>80)return null;
 const re=/\d+(?:と\d+\/\d+|\/\d+)?|[+\-*:()]/g,tokens=s.match(re)||[];if(tokens.join('')!==s)return null;
 let i=0;function atom(){const t=tokens[i++];if(t==='('){let x=expr();if(tokens[i++]!==')')throw 0;return x}if(!t||!/^\d/.test(t))throw 0;let m=/^(?:(\d+)と)?(\d+)\/(\d+)$/.exec(t);if(m){let d=+m[3],n=+m[2]+(+m[1]||0)*d;if(!d||fractionDen===null||d!==fractionDen)throw 0;return ['n',n,d]}return ['n',+t*(fractionDen||1),fractionDen||1]}
 function term(){let a=atom();while(['*',':'].includes(tokens[i])){const op=tokens[i++];a=[op,a,atom()]}return a}
 function expr(){let a=term();while(['+','-'].includes(tokens[i])){const op=tokens[i++];a=[op,a,term()]}return a}
 try{const x=expr();return i===tokens.length?x:null}catch{return null}
}
function canon(n){if(n[0]==='n')return n.join('/');if(['+','-'].includes(n[0])){const parts=[];const walk=(x,sign)=>x[0]==='+'?(walk(x[1],sign),walk(x[2],sign)):x[0]==='-'?(walk(x[1],sign),walk(x[2],-sign)):parts.push((sign===1?'+':'-')+canon(x));walk(n,1);return 'sum('+parts.sort().join(',')+')'}if(n[0]==='*'){const parts=[];const visit=x=>x[0]==='*'?(visit(x[1]),visit(x[2])):parts.push(canon(x));visit(n);return '*('+parts.sort().join(',')+')'}return n[0]+'('+canon(n[1])+','+canon(n[2])+')'}
const normal=(s,d)=>{const p=parseExpression(s,d);return p?canon(p):null};
const valueFrac=(s,d)=>{let m=/^(?:(\d+)と)?(\d+)\/(\d+)$/.exec(s);if(!m)return /^\d+$/.test(s)?+s*d:null;if(+m[3]!==d||+m[2]===0||m[1]&&(+m[1]===0||+m[2]>=d))return null;return (+m[1]||0)*d+ +m[2]};
export function makeQuestion(prompt){
 const {kind,seed,hard}=prompt||{};
 if(!Number.isInteger(kind)||kind<0||kind>10||!Number.isInteger(seed)||seed<0||seed>0xffffffff||typeof hard!=='boolean')throw Error('invalid-review-question');
 let state=seed>>>0;const rand=(min,max)=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return min+Math.floor(state/4294967296*(max-min+1))};
 const pick=a=>a[rand(0,a.length-1)],p={kind,topic:TOPICS[kind],prompt,fields:[],answers:{},text:'',diagram:'',hintDiagram:'',hints:[],meta:{}};
 const set=(fields,answers,text,hints,diagram='',hintDiagram='',meta={})=>Object.assign(p,{fields,answers,text,hints,diagram,hintDiagram,meta});
 if(kind===0||kind===6){
  const d=rand(11,hard?30:22),q=rand(1,hard?15:12),r=rand(0,1)?rand(1,Math.min(d-1,9)):0,n=d*q+r;
  const story=pick([['リボン','cm','本'],['色紙','枚','組'],['おかし','個','箱'],['人数','人','組']]);
  const text=kind===0?n+' ÷ '+d:story[0]+'が'+n+story[1]+'あります。'+d+story[1]+'ずつに分けると何'+story[2]+'できるか、式を書きましょう。';
  const steps=divisionSteps(n,d),practice=kind===0&&!hard;
  set(kind===6?[eq()]:practice?steps.map(({id,label,type})=>({id,label,type})):[num('q','商'),num('r','あまり')],kind===6?{expression:n+':'+d}:practice?Object.fromEntries(steps.map(s=>[s.id,s.answer])):{q,r},text,['全部の量を1つ分でわる。'+n+'を'+d+'でわろう。','筆算で'+d+'をかけた数を引く。あまりは'+d+'より小さい。',kind===6?'式：'+n+'÷'+d:'商 '+q+'、あまり '+r], '',kind===6?tape(d*q,r,q+'組 × '+d,r+' あまり'):divisionDiagram(n,d,steps),{n,d,q,r,steps,practice});
 }else if(kind===1){
  const a=rand(hard?60:30,hard?100:60),b=rand(2,9),c=rand(2,hard?6:4),d=rand(2,9),x=rand(1,4),m=rand(2,9);
  const variants=[[a+'-('+b*c+'+'+d+')',a-b*c-d,'（ ）の中 '+b*c+'＋'+d+' を先に'],[a+'+'+b*c+':'+b,a+c,b*c+'÷'+b+' を先に'],[b*c+':'+b+'+'+d+'*'+m,c+d*m,'÷ と × を先に'],[a+'-('+b*c+':'+b+'+'+d+'*'+x+')',a-c-d*x,'かっこの中の ÷ と × を先に']];
  const [expression,answer,first]=pick(variants.filter(v=>v[1]>=0));const index=variants.findIndex(v=>v[0]===expression),intermediate=[a+'－'+(b*c+d),a+'＋'+c,c+'＋'+(d*m),a+'－('+c+'＋'+(d*x)+')'][index];set([num('answer')],{answer},display(expression),['（ ）→ ×・÷ → ＋・－ の順。同じ順は左から。'+first+'。','先に計算すると '+intermediate+' になるよ。続きの計算をしよう。',display(expression)+'＝'+answer],'','',{expression,answer});
 }else if(kind===2||kind===8){
  const d=rand(3,9),add=rand(0,1)===0;let a=hard?rand(d+1,2*d-1):rand(1,d-1),b=hard?rand(1,2*d-1):rand(1,d-1);
  if(a%d===0&&b%d===0)b=1;if(!add&&a<b)[a,b]=[b,a];const n=add?a+b:a-b,op=add?'+':'-',A=f(a,d,hard?rand(0,1):1),B=f(b,d,1),expression=A+op+B;
  const s=pick([['赤いリボン','青いリボン','m'],['ゆうたさんが読んだ時間','はるとさんが読んだ時間','時間'],['1つ目の水の量','2つ目の水の量','L']]);let text=kind===2?display(expression):s[0]+'は'+A+s[2]+'、'+s[1]+'は'+B+s[2]+'です。'+(add?'合わせた量':'前の量と後の量のちがい')+'を求める式を書きましょう。';
  set(kind===8?[eq()]:[frac()],kind===8?{expression}:{answer:f(n,d)},text,['分母 '+d+' はそのまま。'+(add?'合わせるのでたし算。':'ちがいなのでひき算。'),'1＝'+d+'/'+d+'。整数と分数を同じ分母にすると '+a+'/'+d+' '+display(op)+' '+b+'/'+d+'。',kind===8?'式：'+display(expression):a+' '+display(op)+' '+b+'＝'+n+'。答えは '+f(n,d,1)],'',fractionalTape(a,b,d,add),{d,a,b,n,add,expression});
 }else if(kind===3){
  let n=rand(hard?10000:1000,hard?99999:9999);const type=pick(hard?[0,1,2,3]:[0,2,3]),place=type===0?1000:type===1?10000:10**Math.max(1,String(n).length-(type===2?1:2)),answer=Math.floor((n+place/2)/place)*place;const ds=String(n).padStart(String(place).length,'0'),pos=ds.length-String(place).length;
  let diagram=svg([...ds].map((v,i)=>rect(15+i*330/ds.length,30,330/ds.length,37,i===pos?'#b9ddff':i===pos+1?'#ffb6b6':i>pos+1?'#e7eaf0':'#fff')+txt(15+(i+.5)*330/ds.length,53,v)).join('')+txt(180,95,'青＝残す位　赤＝判断する位'),360,110);
  set([num('answer')],{answer},n+' を四捨五入して、'+['千の位まで','万の位まで','上から1けた','上から2けた'][type]+'のがい数にしましょう。',['残す位の1つ下の数字を見る。0〜4は切りすて、5〜9は切り上げ。','判断する数字は '+Math.floor(n/(place/10))%10+'。下の位を0にしよう。','答え '+answer],'',diagram,{n,place,answer});
 }else if(kind===4||kind===5){
  const rh=kind===5,a=rand(4,9),b=rh?a:rand(3,7),angle=pick(hard?[40,50,60,65,70,75,80]:[45,60,70,80]),rotation=hard?rand(-40,40):0,known=rand(0,3),ask=rh||rand(0,1)?'angle':'length',answer=ask==='angle'?(known%2?180-angle:angle):(known%2?b:a),unit=ask==='angle'?'°':'cm';
  const prop=ask==='angle'?'向かい合う角の大きさは等しい。':'向かい合う辺の長さは等しい。';
  set([num('answer')],{answer},ask==='angle'?'角アは何度ですか。':'辺アの長さは何cmですか。',[prop,'色が同じ向かい合う'+(ask==='angle'?'角':'辺')+'を比べよう。図の '+answer+unit+' と同じだよ。','答え '+answer+unit],polygon(a,b,angle,rotation,ask,known,false,rh),polygon(a,b,angle,rotation,ask,known,true,rh),{a,b,angle,rotation,known,rh,ask});
 }else if(kind===7){
  const a=rand(hard?2:1,hard?9:5)*10,b=rand(2,5),c=rand(1,5)*10,total=a*b+c,money=Math.ceil(total/100)*100+rand(1,4)*100;const type=rand(0,hard?3:2),n=rand(2,9),remaining=rand(3,20)*n;
  const rows=[['1個'+a+'円の商品を'+b+'個買い、さらに'+c+'円の商品を買いました。代金の合計は何円ですか。',a+'*'+b+'+'+c,total],['1個'+a+'円の商品を'+b+'個と'+c+'円の商品を買いました。'+money+'円出すとおつりは何円ですか。',money+'-('+a+'*'+b+'+'+c+')',money-total],['色紙が'+(remaining+c)+'枚あります。'+c+'枚使い、残りを'+n+'人で同じ数ずつ分けます。1人何枚ですか。','('+(remaining+c)+'-'+c+'): '+n,remaining/n],['1冊'+a+'円のノート'+b+'冊と'+c+'円の筆箱1個を買います。'+money+'円出すとおつりはいくらですか。',money+'-('+a+'*'+b+'+'+c+')',money-total]];
  const [text,expression,answer]=rows[type];set([eq()],{expression},text+' 答えを求める式を書きましょう。',['先に1つ分×個数、または使った量を引く。次に合計・おつり・等分を考える。',type===2?'まず '+(remaining+c)+'－'+c+' を考え、残りを '+n+' 人に分けよう。':type===0?a+'×'+b+' に '+c+' をたそう。':a+'×'+b+' と '+c+' を合わせ、その代金を '+money+' から引こう。','式：'+display(expression)],'',type===2?tape(remaining,c,'残り','使った量'):tape(a*b,c,'代金 '+a+'×'+b,'追加'),{expression,answer});
 }else if(kind===9){
  let a=rand(2,hard?12:6),k=rand(2,hard?8:5),b=a*k,type=rand(0,2),u=pick(['m','kg','円','個']);let text,expression,answer;
  if(type===0){text=a+u+'の'+k+'倍は何'+u+'ですか。';expression=a+'*'+k;answer=b}
  else if(type===1){text=b+u+'は'+a+u+'の何倍ですか。';expression=b+':'+a;answer=k}
  else{text=b+u+'は何'+u+'の'+k+'倍ですか。';expression=b+':'+k;answer=a}
  set([eq()],{expression},text+' 答えを求める式を書きましょう。',['もと×倍＝比べる量。比べる量÷もと＝倍。比べる量÷倍＝もと。', [a+'を'+k+'倍する。',b+'を'+a+'でわる。',b+'を'+k+'でわる。'][type],'式：'+display(expression)],'',numberLine(a,k),{a,k,b,type});
 }else{
  let parallel=rand(0,1)===0,base=hard?rand(0,179):pick([0,30,45,60]),angles=[base,(base+(parallel?0:90))%180,(base+23)%180,(base+49)%180,(base+67)%180],names=['ア','イ','ウ','エ','オ'];for(let i=4;i>0;i--){let j=rand(0,i);[names[i],names[j]]=[names[j],names[i]]}
  let body='';angles.forEach((angle,i)=>{let rad=angle*Math.PI/180,x=60+i*60,y=83,dx=Math.cos(rad)*28,dy=Math.sin(rad)*28;body+=line(x-27,y,x+27,y,'#c3cbd5',1)+line(x-dx,y-dy,x+dx,y+dy,'#224e78',3)+(angle===90?'<path d="M '+(x+12)+' '+y+' v12 h-12" fill="none" stroke="#cc742f" stroke-width="1.5"/>':angle?'<path d="M'+(x+15)+' '+y+' A15 15 0 0 1 '+(x+15*Math.cos(rad))+' '+(y+15*Math.sin(rad))+'" fill="none" stroke="#cc742f" stroke-width="1.5"/>':'')+txt(x,125,names[i])+txt(x,25,angle+'°')});
  set([{id:'answer',label:'2本を選ぼう',type:'pair',options:names}],{answer:names.slice(0,2).sort().join('')},(parallel?'平行':'垂直')+'な直線を2本選びましょう。角度は水平線からの向きです。',[parallel?'向きが同じ2本を探そう。':'向きの差が90°の2本を探そう。','表示された角度を比べる。'+(parallel?'差が0°。':'差が90°。'),'答え '+names.slice(0,2).join('・')],svg(body,360,140),svg(body+angles.slice(0,2).map((angle,i)=>{const rad=angle*Math.PI/180,x=60+i*60,y=83,dx=Math.cos(rad)*28,dy=Math.sin(rad)*28;return line(x-dx,y-dy,x+dx,y+dy,'#d26b20',5)}).join('')+txt(180,138,parallel?'同じ向きの2本':'90°ちがう2本'),360,155),{angles,names,parallel});
 }
 return p;
}
export function createDeck(hard=false,random=Math.random){let kind=0;const seen=new Set(),recent=[];return {next(){let seed=Math.floor(random()*4294967296)>>>0,p,signature;for(let attempt=0;attempt<24;attempt++){if(seen.has(kind+':'+seed))seed=(Math.imul(seed,1664525)+1013904223)>>>0;p=makeQuestion({kind,seed,hard});signature=p.text+'|'+p.diagram;if(!recent.includes(signature))break;seed=(Math.imul(seed,1664525)+1013904223)>>>0}seen.add(kind+':'+seed);if(seen.size>220)seen.delete(seen.values().next().value);recent.push(signature);if(recent.length>44)recent.shift();kind=(kind+1)%11;return p}}}
export function grade(p,input){
 const bad=[];for(const field of p.fields){let raw=input?.[field.id];if(raw===undefined||raw===''||field.type==='pair'&&raw.length!==2)return {status:'incomplete',bad:[]};const ans=p.answers[field.id];let ok=false;
 if(field.type==='expression'){let expected=normal(ans,p.kind===8?p.meta.d:null),actual=normal(raw,p.kind===8?p.meta.d:null);if(!actual)return {status:'incomplete',bad:[]};ok=actual===expected}
 else if(field.type==='fraction'){let d=p.meta.d,v=valueFrac(raw,d);if(v===null){if(/(?:\/|と)$/.test(raw))return {status:'incomplete',bad:[]};ok=false}else ok=v===p.meta.n&&(v%d!==0||!raw.includes('/'))}
 else if(field.type==='pair')ok=[...raw].sort().join('')===ans;
 else if(field.type==='choice')ok=raw===ans;
 else ok=/^\d+$/.test(raw)&&+raw===ans;
 if(!ok)bad.push(field.id)
 }
 return {status:bad.length?'wrong':'correct',bad};
}
export function hint(p,misses=0,hard=p.prompt.hard){if(hard&&!misses)return null;let level=Math.min(2,Math.max(0,misses-1));return {text:[...p.hints.slice(0,level+1),...(!hard&&misses===1?[p.kind===1?'先に計算する場所をもう一度確かめよう。':p.kind===2||p.kind===8?'図の1ますは 1/'+p.meta.d+'。青と色のついた部分を比べよう。':p.kind===3?'残す位から右へ1つ進んだ数字に注目しよう。':p.kind===4||p.kind===5?'図のアと向かい合う場所の数を読もう。':p.kind===6?'全部の '+p.meta.n+' と1つ分の '+p.meta.d+' を式に入れよう。':p.kind===7?'問題文の数を使い、かけ算やわり算を先にする場所を考えよう。':p.kind===9?'もとの量・比べる量・倍のどれを求めるか確かめよう。':p.kind===10?'2本の向きの角度を比べよう。':'商とあまりを分けて考えよう。']:[])],diagram:(!hard||misses>=2)?p.hintDiagram:''}}
