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
function longDivision(n,d){
 let digits=String(n).split('').map(Number),r=0,rows=[],start=false;
 for(let i=0;i<digits.length;i++){let v=r*10+digits[i],q=Math.floor(v/d);r=v%d;if(q||start||i===digits.length-1){start=true;rows.push({i,v,q,product:q*d,r});}}
 const x=248,step=25,left=x-step*digits.length+10, h=72+rows.length*66;
 const aligned=(x,y,n,c)=>[...String(n)].map((digit,i,a)=>'<text x="'+(x-step*(a.length-1-i))+'" y="'+y+'" text-anchor="end" font-size="18" font-family="monospace" fill="'+c+'">'+digit+'</text>').join('');
 return svg(aligned(left-8,42,d,'#172b49')+line(left,20,left,h-11)+line(left,20,x+8,20)+digits.map((digit,i)=>aligned(x-step*(digits.length-1-i),42,digit,'#172b49')).join('')+rows.map((r,j)=>{let xx=x-step*(digits.length-1-r.i),y=64+66*j;return (j?aligned(xx,y-22,r.v,'#172b49'):'')+aligned(xx,y,r.product,'#1464ba')+line(xx-54,y+4,xx+2,y+4)+aligned(xx,y+25,r.r,'#ad4b21')+txt(302,y,r.q+' × '+d)+(j<rows.length-1?txt(326,y+26,'↓'):'');}).join(''),360,h);
}
function polygon(a,b,angle,rotation,labels,ask,known,unit,highlight=false,rh=false){
 const rad=angle*Math.PI/180,t=rotation*Math.PI/180,pts=[[0,0],[a,0],[a+b*Math.cos(rad),b*Math.sin(rad)],[b*Math.cos(rad),b*Math.sin(rad)]].map(([x,y])=>[x*Math.cos(t)-y*Math.sin(t),x*Math.sin(t)+y*Math.cos(t)]);
 const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),scale=Math.min(220/(Math.max(...xs)-Math.min(...xs)),105/(Math.max(...ys)-Math.min(...ys)));
 const P=pts.map(([x,y])=>[180+(x-(Math.max(...xs)+Math.min(...xs))/2)*scale,85+(y-(Math.max(...ys)+Math.min(...ys))/2)*scale]);
 let body='<polygon points="'+P.map(p=>p.join(',')).join(' ')+'" fill="#e7f5ff" stroke="#245680" stroke-width="2.5"/>';
 for(let i=0;i<4;i++){const [x,y]=P[i],dx=x-180,dy=y-85,L=Math.hypot(dx,dy)||1;body+=txt(x+dx/L*16,y+dy/L*16,labels[i]);}
 if(highlight)for(let i=0;i<4;i++){const [x,y]=P[i],[X,Y]=P[(i+1)%4];body+=line(x,y,X,Y,rh||i%2===0?'#1674c5':'#d68320',4);const dx=X-x,dy=Y-y,L=Math.hypot(dx,dy),mx=(x+X)/2,my=(y+Y)/2;body+=line(mx-dy/L*4,my+dx/L*4,mx+dy/L*4,my-dx/L*4,'#17324f',2);}
 if(ask==='angle'){for(const i of [0,known]){const v=P[i],p=P[(i+3)%4],q=P[(i+1)%4],u=p.map((n,k)=>n-v[k]),z=q.map((n,k)=>n-v[k]),L=Math.hypot(...u),M=Math.hypot(...z),r=19,S=[v[0]+u[0]/L*r,v[1]+u[1]/L*r],E=[v[0]+z[0]/M*r,v[1]+z[1]/M*r];body+='<path d="M'+S.join(' ')+' A'+r+' '+r+' 0 0 0 '+E.join(' ')+'" fill="none" stroke="#e68532" stroke-width="2"/>';}}
 if(ask==='length'){const p=P[0],q=P[1];body+=txt((p[0]+q[0])/2,(p[1]+q[1])/2-9,a+unit);}
 return svg(body,360,170);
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
  const d=rand(hard?21:11,hard?89:49),q=rand(hard?10:1,Math.min(hard?39:24,Math.floor((999-(d-1))/d))),r=rand(0,1)?rand(1,d-1):0,n=d*q+r;
  const story=pick([['リボン','cm','本'],['色紙','枚','組'],['おかし','個','箱'],['人数','人','組']]);
  let text=kind===0?n+' ÷ '+d:story[0]+'が'+n+story[1]+'あります。'+d+story[1]+'ずつに分けると何'+story[2]+'できて、何'+story[1]+'あまりますか。';
  set([...(kind===6?[eq()]:[]),num('q','商'+(kind===6?'（'+story[2]+'）':'')),num('r','あまり'+(kind===6?'（'+story[1]+'）':''))],{...(kind===6?{expression:n+':'+d}:{}),q,r},text,['全部の量 '+n+' ÷ 1つ分 '+d+'。筆算は たてる→かける→ひく→おろす。','商の見当をつけ、'+d+'をかけた数を引こう。あまりは'+d+'より小さい。',n+'＝'+d+'×'+q+'＋'+r], '',kind===6?tape(d*q,r,q+'組 × '+d,r+' あまり'):longDivision(n,d),{n,d,q,r});
 }else if(kind===1){
  const a=rand(hard?100:40,hard?450:180),b=rand(2,9),c=rand(2,hard?18:9),d=rand(2,9),x=rand(1,4),m=rand(2,9);
  const variants=[[a+'-('+b*c+'+'+d+')',a-b*c-d,'（ ）の中 '+b*c+'＋'+d+' を先に'],[a+'+'+b*c+':'+b,a+c,b*c+'÷'+b+' を先に'],[b*c+':'+b+'+'+d+'*'+m,c+d*m,'÷ と × を先に'],[a+'-('+b*c+':'+b+'+'+d+'*'+x+')',a-c-d*x,'かっこの中の ÷ と × を先に']];
  const [expression,answer,first]=pick(variants.filter(v=>v[1]>=0));set([num('answer')],{answer},display(expression),['（ ）→ ×・÷ → ＋・－ の順。同じ順は左から。'+first+'。',first+' 計算しよう。',display(expression)+'＝'+answer],'','',{expression,answer});
 }else if(kind===2||kind===8){
  const d=rand(2,9),add=rand(0,1)===0;let a=hard?rand(d,3*d):rand(1,2*d),b=hard?rand(1,2*d):rand(1,d-1);
  if(a%d===0&&b%d===0)b=1;if(!add&&a<b)[a,b]=[b,a];const n=add?a+b:a-b,op=add?'+':'-',A=f(a,d,hard?rand(0,1):1),B=f(b,d,1),expression=A+op+B;
  const s=pick([['赤いリボン','青いリボン','m'],['ゆうたさんが読んだ時間','はるとさんが読んだ時間','時間'],['1つ目の水の量','2つ目の水の量','L']]);let text=kind===2?display(expression):s[0]+'は'+A+s[2]+'、'+s[1]+'は'+B+s[2]+'です。'+(add?'合わせると何'+s[2]+'ですか。':'前の量は後の量よりどれだけ多いですか。');
  set([...(kind===8?[eq()]:[]),frac()],{...(kind===8?{expression}:{}),answer:f(n,d)},text,['分母 '+d+' はそのまま。'+(add?'合わせるのでたし算。':'ちがいなのでひき算。'),'1＝'+d+'/'+d+'。整数と分数を同じ分母にすると '+a+'/'+d+' '+display(op)+' '+b+'/'+d+'。',a+' '+display(op)+' '+b+'＝'+n+'。答えは '+f(n,d,1)],'',tape(a,b,A,B),{d,a,b,n,add,expression});
 }else if(kind===3){
  let n=hard&&rand(0,1)?rand(9950,9999)*rand(1,9):rand(1000,9999999);const type=rand(0,3),place=type===0?1000:type===1?10000:10**Math.max(1,String(n).length-(type===2?1:2)),answer=Math.floor((n+place/2)/place)*place;const ds=String(n).padStart(String(place).length,'0'),pos=ds.length-String(place).length;
  let diagram=svg([...ds].map((v,i)=>rect(15+i*330/ds.length,30,330/ds.length,37,i===pos?'#b9ddff':i===pos+1?'#ffb6b6':i>pos+1?'#e7eaf0':'#fff')+txt(15+(i+.5)*330/ds.length,53,v)).join('')+txt(180,95,'青＝残す位　赤＝判断する位'),360,110);
  set([num('answer')],{answer},n+' を四捨五入して、'+['千の位まで','万の位まで','上から1けた','上から2けた'][type]+'のがい数にしましょう。',['残す位の1つ下の数字を見る。0〜4は切りすて、5〜9は切り上げ。','判断する数字は '+Math.floor(n/(place/10))%10+'。下の位を0にしよう。','答え '+answer],'',diagram,{n,place,answer});
 }else if(kind===4||kind===5){
  const rh=kind===5,a=rand(4,12),b=rh?a:rand(3,9),angle=rand(35,75),rotation=hard?rand(-35,35):0,letters=['A','B','C','D'];const shift=rand(0,3);const L=letters.map((_,i)=>letters[(i+shift)%4]);let t=rand(rh?1:0,rh?4:3);if(rh&&hard&&rand(0,1))t=3;
  let text,answer,fields=[num('answer')],ask='length',known=2;
  if(!rh&&t===0){text='辺'+L[0]+L[1]+'と平行な辺はどれですか。';answer=L[2]+L[3];fields=[{id:'answer',label:'辺',type:'choice',options:[L[1]+L[2],L[2]+L[3],L[3]+L[0]]}];ask='none'}
  else if(t===1){text='辺'+L[0]+L[1]+'は'+a+'cm。辺'+L[2]+L[3]+'の長さは何cmですか。';answer=a}
  else if(t===2||(!rh&&t===3)||(rh&&t===4)){ask='angle';known=t===2?2:1;text='角'+L[0]+'が'+angle+'°のとき、角'+L[known]+'は何°ですか。';answer=known===2?angle:180-angle}
  else {text='1辺が'+a+'cmのひし形のまわりは何cmですか。';answer=4*a;if(hard){text='まわりが'+4*a+'cmのひし形の1辺は何cmですか。';answer=a;ask='none'}}
  const prop=rh?'4つの辺の長さはすべて等しい。':'向かい合う辺は平行で、長さが等しい。';
  set(fields,{answer},text,[prop+' 向かい合う角は等しく、となり合う角の和は180°。',ask==='angle'?(known===2?'向かい合う角を比べる。': '180°から'+angle+'°を引く。'):prop,'答え '+answer],polygon(a,b,angle,rotation,L,ask,known,'cm'),polygon(a,b,angle,rotation,L,ask,known,'cm',true,rh),{a,b,angle,rotation,L,t,known,rh});
 }else if(kind===7){
  const a=rand(hard?120:50,hard?420:260),b=rand(2,6),c=rand(50,400),total=a*b+c,money=Math.ceil(total/100)*100+rand(1,4)*100;const type=rand(0,hard?3:2),n=rand(2,9),remaining=rand(3,20)*n;
  const rows=[['1個'+a+'円の商品を'+b+'個買い、さらに'+c+'円の商品を買いました。代金の合計は何円ですか。',a+'*'+b+'+'+c,total],['1個'+a+'円の商品を'+b+'個と'+c+'円の商品を買いました。'+money+'円出すとおつりは何円ですか。',money+'-('+a+'*'+b+'+'+c+')',money-total],['色紙が'+(remaining+c)+'枚あります。'+c+'枚使い、残りを'+n+'人で同じ数ずつ分けます。1人何枚ですか。','('+(remaining+c)+'-'+c+'): '+n,remaining/n],['1冊'+a+'円のノート'+b+'冊と'+c+'円の筆箱1個を買います。'+money+'円出すとおつりはいくらですか。',money+'-('+a+'*'+b+'+'+c+')',money-total]];
  const [text,expression,answer]=rows[type];set([eq(),num('answer')],{expression,answer},text,['先に1つ分×個数、または使った量を引く。次に合計・おつり・等分を考える。','数量を1つの式にまとめよう。必要なら（ ）を使う。',display(expression)+'＝'+answer],'',type===2?tape(remaining,c,'残り','使った量'):tape(a*b,c,'代金 '+a+'×'+b,'追加'),{expression,answer});
 }else if(kind===9){
  let a=rand(hard?12:2,hard?125:15),k=rand(hard?6:2,hard?24:9),b=a*k,type=rand(0,2),u=pick(['m','kg','円','個']);let text,expression,answer;
  if(type===0){text=a+u+'の'+k+'倍は何'+u+'ですか。';expression=a+'*'+k;answer=b}
  else if(type===1){text=b+u+'は'+a+u+'の何倍ですか。';expression=b+':'+a;answer=k}
  else{text=b+u+'は何'+u+'の'+k+'倍ですか。';expression=b+':'+k;answer=a}
  set([eq(),num('answer')],{expression,answer},text,['もと×倍＝比べる量。比べる量÷もと＝倍。比べる量÷倍＝もと。', ['もと×倍','比べる量÷もと','比べる量÷倍'][type]+' を使う。',display(expression)+'＝'+answer],'',numberLine(a,k),{a,k,b,type});
 }else{
  let parallel=rand(0,1)===0,base=hard?rand(0,179):pick([0,30,45,60]),angles=[base,(base+(parallel?0:90))%180,(base+23)%180,(base+49)%180,(base+67)%180],names=['ア','イ','ウ','エ','オ'];for(let i=4;i>0;i--){let j=rand(0,i);[names[i],names[j]]=[names[j],names[i]]}
  let body='';angles.forEach((angle,i)=>{let rad=angle*Math.PI/180,x=60+i*60,y=83,dx=Math.cos(rad)*28,dy=Math.sin(rad)*28;body+=line(x-27,y,x+27,y,'#c3cbd5',1)+line(x-dx,y-dy,x+dx,y+dy,'#224e78',3)+(angle?'<path d="M'+(x+15)+' '+y+' A15 15 0 0 1 '+(x+15*Math.cos(rad))+' '+(y+15*Math.sin(rad))+'" fill="none" stroke="#cc742f" stroke-width="1.5"/>':'')+txt(x,125,names[i])+txt(x,25,angle+'°')});
  set([{id:'answer',label:'2本を選ぼう',type:'pair',options:names}],{answer:names.slice(0,2).sort().join('')},(parallel?'平行':'垂直')+'な直線を2本選びましょう。角度は水平線からの向きです。',[parallel?'向きが同じ2本を探そう。':'向きの差が90°の2本を探そう。','表示された角度を比べる。'+(parallel?'差が0°。':'差が90°。'),'答え '+names.slice(0,2).join('・')],svg(body,360,140),svg(body+txt(180,138,'同じ向き・90°の差を確認しよう'),360,155),{angles,names,parallel});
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
export function hint(p,misses=0,hard=p.prompt.hard){if(hard&&!misses)return null;let level=Math.min(2,hard?misses-1:misses);return {text:p.hints.slice(0,level+1),diagram:(!hard||level>=1)?p.hintDiagram:''}}
