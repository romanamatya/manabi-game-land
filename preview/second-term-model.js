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
 const digits=[...String(n)],rows=steps.filter(s=>s.part==='q'),x=204,dx=27,first=x-dx*(digits.length-1),h=85+rows.length*62;
 const aligned=(xx,y,v,c='#172b49')=>[...String(v)].map((digit,i,a)=>txt(xx-dx*(a.length-1-i),y,digit,c)).join('');
 let body=aligned(first-30,49,d)+line(first-14,29,first-14,62)+line(first-14,29,x+14,29)+aligned(x,49,n);
 function blank(xx,yy,val){const width=dx*(String(val).length-1)+22,left=xx-dx*(String(val).length-1)-11;return rect(left,yy-17,width,23,'#fff0ac')+txt(left+width/2,yy,'？')}
 for(const [j,r] of rows.entries()){const xx=first+r.i*dx,y=76+j*62;
  // The new digit is brought down directly beside the previous remainder, in its original column.
  if(j&&completed>=j*3){body+=txt(xx,y-33,digits[r.i],'#1674c5');body+='<path d="M '+xx+' 54 V '+(y-48)+'" fill="none" stroke="#1674c5" stroke-width="1.5" stroke-dasharray="3 3"/>';body+=line(xx,y-48,xx-4,y-54,'#1674c5',1.5)+line(xx,y-48,xx+4,y-54,'#1674c5',1.5)}
  for(const [k,yy] of [[0,22],[1,y],[2,y+29]]){const i=j*3+k;if(i>completed)continue;const val=steps[i].answer;
   body+=i<completed?aligned(xx,yy,val):blank(xx,yy,val);
   if(i===active)body+=txt(285,k===0?22:yy,steps[i].label,'#a44c12');
  }if(completed>=j*3+1){const width=dx*(String(r.v).length-1);body+=line(xx-width-12,y+8,xx+12,y+8);}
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
 const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),scale=Math.min(255/(Math.max(...xs)-Math.min(...xs)),144/(Math.max(...ys)-Math.min(...ys)));
 const P=pts.map(([x,y])=>[180+(x-(Math.max(...xs)+Math.min(...xs))/2)*scale,105+(y-(Math.max(...ys)+Math.min(...ys))/2)*scale]);
 let body='<polygon points="'+P.map(p=>p.join(',')).join(' ')+'" fill="#e7f5ff" stroke="#245680" stroke-width="2.5"/>';
 const target=(known+2)%4,neighbor=(known+1)%4;
 if(ask==='length'){for(const i of [known,neighbor,target]){const [x,y]=P[i],[X,Y]=P[(i+1)%4],mx=(x+X)/2,my=(y+Y)/2;let dx=Y-y,dy=x-X,L=Math.hypot(dx,dy);if((mx-180)*dx+(my-105)*dy<0){dx=-dx;dy=-dy}const color=highlight&&i!==neighbor?'#1674c5':'#172b49';if(highlight&&i!==neighbor)body+=line(x,y,X,Y,color,4);body+=txt(mx+dx/L*19,my+dy/L*19+4,i===target?'ア':(i%2?b:a)+'cm',color);}}
 if(ask==='angle'){for(const i of [known,neighbor,target]){const v=P[i],p=P[(i+3)%4],q=P[(i+1)%4],u=p.map((n,k)=>n-v[k]),z=q.map((n,k)=>n-v[k]),L=Math.hypot(...u),M=Math.hypot(...z),r=18,S=[v[0]+u[0]/L*r,v[1]+u[1]/L*r],E=[v[0]+z[0]/M*r,v[1]+z[1]/M*r],color=highlight&&i!==neighbor?'#1674c5':'#e68532';body+='<path d="M'+S.join(' ')+' A'+r+' '+r+' 0 0 0 '+E.join(' ')+'" fill="none" stroke="'+color+'" stroke-width="'+(highlight&&i!==neighbor?4:2)+'"/>';const dx=u[0]/L+z[0]/M,dy=u[1]/L+z[1]/M,D=Math.hypot(dx,dy),dist=Math.min(45,Math.min(L,M)*.43);body+=txt(v[0]+dx/D*dist,v[1]+dy/D*dist+4,i===target?'ア':(i%2?180-angle:angle)+'°',highlight&&i!==neighbor?'#1674c5':'#172b49');}}
 return svg(body,360,210);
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
  const story=pick([
   ['長さ'+n+'cmのリボンがあります。'+d+'cmずつ切ると、何本できますか。','全部の長さ','1本の長さ','ずつ切る'],
   ['色紙が'+n+'枚あります。'+d+'枚ずつ束にすると、何束できますか。','全部の枚数','1束の枚数','ずつ束にする'],
   ['おかしが'+n+'個あります。1箱に'+d+'個ずつ入れると、何箱できますか。','全部の個数','1箱の個数','ずつ入れる'],
   [n+'人の児童がいます。'+d+'人ずつのグループに分けると、何グループできますか。','全部の人数','1グループの人数','ずつのグループに分ける']
  ]);
  const text=kind===0?n+' ÷ '+d:story[0]+' 答えを求める式を書きましょう。';
  const steps=divisionSteps(n,d),practice=kind===0&&!hard;
  set(kind===6?[eq()]:practice?steps.map(({id,label,type})=>({id,label,type})):[num('q','商'),num('r','あまり')],kind===6?{expression:n+':'+d}:practice?Object.fromEntries(steps.map(s=>[s.id,s.answer])):{q,r},text,[kind===6?'「'+story[3]+'」に注目しよう。'+story[1]+'÷'+story[2]+'。':'全部の量を1つ分でわる。'+n+'を'+d+'でわろう。',kind===6?story[1]+'は'+n+'、'+story[2]+'は'+d+'だよ。':'筆算で'+d+'をかけた数を引く。あまりは'+d+'より小さい。',kind===6?'式：'+n+'÷'+d:'商 '+q+'、あまり '+r], '',kind===6?tape(d*q,r,q+'組 × '+d,r+' あまり'):divisionDiagram(n,d,steps),{n,d,q,r,steps,practice,focus:kind===6?[story[3]]:[]});
 }else if(kind===1){
  const a=rand(hard?60:30,hard?100:60),b=rand(2,9),c=rand(2,hard?6:4),d=rand(2,9),x=rand(1,4),m=rand(2,9);
  const variants=[[a+'-('+b*c+'+'+d+')',a-b*c-d,'（ ）の中 '+b*c+'＋'+d+' を先に'],[a+'+'+b*c+':'+b,a+c,b*c+'÷'+b+' を先に'],[b*c+':'+b+'+'+d+'*'+m,c+d*m,'÷ と × を先に'],[a+'-('+b*c+':'+b+'+'+d+'*'+x+')',a-c-d*x,'かっこの中の ÷ と × を先に']];
  const [expression,answer,first]=pick(variants.filter(v=>v[1]>=0));const index=variants.findIndex(v=>v[0]===expression),intermediate=[a+'－'+(b*c+d),a+'＋'+c,c+'＋'+(d*m),a+'－('+c+'＋'+(d*x)+')'][index];set([num('answer')],{answer},display(expression),['（ ）→ ×・÷ → ＋・－ の順。同じ順は左から。'+first+'。','先に計算すると '+intermediate+' になるよ。続きの計算をしよう。',display(expression)+'＝'+answer],'','',{expression,answer});
 }else if(kind===2||kind===8){
  const d=rand(3,9),add=rand(0,1)===0;let a=hard?rand(d+1,2*d-1):rand(1,d-1),b=hard?rand(1,2*d-1):rand(1,d-1);
  if(a%d===0&&b%d===0)b=1;if(!add&&a<b)[a,b]=[b,a];const n=add?a+b:a-b,op=add?'+':'-',A=f(a,d,hard?rand(0,1):1),B=f(b,d,1),expression=A+op+B;
  const story=pick([['赤いリボンの長さは','青いリボンの長さは','m','2本のリボンの長さ'],['ゆうたさんが本を読んだ時間は','はるとさんが本を読んだ時間は','時間','2人が本を読んだ時間'],['1つ目の容器に入っている水は','2つ目の容器に入っている水は','L','水の量']]);
  const text=kind===2?display(expression):story[0]+A+story[2]+'です。'+story[1]+B+story[2]+'です。'+story[3]+(add?'を合わせると、何':'のちがいは何')+story[2]+'ですか。答えを求める式を書きましょう。';
  const operands=[...new Set([A,B])];
  set(kind===8?[{...eq(),tokens:[...operands,'＋','－','×','÷','（','）']}]:[frac()],kind===8?{expression}:{answer:f(n,d)},text,[kind===8?(add?'「合わせると」に注目しよう。たし算を使うよ。':'「ちがい」に注目しよう。ひき算を使うよ。'):'分母 '+d+' はそのまま。'+(add?'合わせるのでたし算。':'ちがいなのでひき算。'),'1＝'+d+'/'+d+'。整数と分数を同じ分母にすると '+a+'/'+d+' '+display(op)+' '+b+'/'+d+'。',kind===8?'式：'+display(expression):a+' '+display(op)+' '+b+'＝'+n+'。答えは '+f(n,d,1)],'',fractionalTape(a,b,d,add),{d,a,b,n,add,expression,focus:kind===8?[add?'合わせると':'ちがい']:[]});
 }else if(kind===3){
  let n=rand(hard?10000:1000,hard?99999:9999);const type=pick(hard?[0,1,2,3]:[0,2,3]),place=type===0?1000:type===1?10000:10**Math.max(1,String(n).length-(type===2?1:2)),answer=Math.floor((n+place/2)/place)*place;const ds=String(n).padStart(String(place).length,'0'),pos=ds.length-String(place).length;
  let diagram=svg([...ds].map((v,i)=>rect(15+i*330/ds.length,30,330/ds.length,37,i===pos?'#b9ddff':i===pos+1?'#ffb6b6':i>pos+1?'#e7eaf0':'#fff')+txt(15+(i+.5)*330/ds.length,53,v)).join('')+txt(180,16,'上から '+(pos+1)+'けた目 → '+(pos+2)+'けた目')+txt(180,95,'青＝残す位　赤＝四捨五入する位'),360,110);
  set([num('answer')],{answer},n+' を四捨五入して、'+['千の位まで','万の位まで','上から1けた','上から2けた'][type]+'のがい数にしましょう。',['上から'+(pos+1)+'けた目（青）まで残すよ。その1つ右、上から'+(pos+2)+'けた目（赤）を四捨五入しよう。0〜4は切りすて、5〜9は切り上げ。','赤い数字は '+Math.floor(n/(place/10))%10+'。'+(Math.floor(n/(place/10))%10>=5?'青の位を1つ増やし':'青の位はそのままにして')+'、その右の数字はすべて0にしよう。','答え '+answer],'',diagram,{n,place,answer});
 }else if(kind===4||kind===5){
  const rh=kind===5,a=rand(4,9),b=rh?a:pick([4,5,6,7,8,9].filter(v=>v!==a)),angle=pick(hard?[50,60,65,70,75,80]:[60,65,70,75,80]),rotation=rand(hard?-40:-18,hard?40:18),known=rand(0,3),ask=rh||rand(0,1)?'angle':'length',answer=ask==='angle'?(known%2?180-angle:angle):(known%2?b:a),unit=ask==='angle'?'°':'cm';
  const other=ask==='angle'?180-answer:(known%2?a:b),options=[answer+unit,other+unit];if(rand(0,1))options.reverse();
  const prop=(rh?'ひし形':'平行四辺形')+'は、向かい合う'+(ask==='angle'?'角の大きさ':'辺の長さ')+'が等しいよ。';
  set([{id:'answer',label:'答えを選ぼう',type:'choice',options}],{answer:answer+unit},ask==='angle'?'角アは何度ですか。':'辺アの長さは何cmですか。',[prop,'色が同じ向かい合う'+(ask==='angle'?'角':'辺')+'を比べよう。図の '+answer+unit+' と同じだよ。','答え '+answer+unit],polygon(a,b,angle,rotation,ask,known,false,rh),polygon(a,b,angle,rotation,ask,known,true,rh),{a,b,angle,rotation,known,rh,ask,answer,other});
 }else if(kind===7){
  const a=rand(hard?2:1,hard?9:5)*10,b=rand(2,5),c=rand(1,5)*10,total=a*b+c,money=Math.ceil(total/100)*100+rand(1,4)*100;const type=rand(0,hard?3:2),n=rand(2,9),remaining=rand(3,20)*n;
  const rows=[['1個'+a+'円の消しゴムを'+b+'個と、'+c+'円の鉛筆を1本買いました。全部で何円ですか。',a+'*'+b+'+'+c,total],['1個'+a+'円の消しゴムを'+b+'個と、'+c+'円の鉛筆を1本買いました。'+money+'円出すと、おつりは何円ですか。',money+'-('+a+'*'+b+'+'+c+')',money-total],['色紙が'+(remaining+c)+'枚あります。'+c+'枚使い、残りを'+n+'人で同じ数ずつ分けます。1人何枚ですか。','('+(remaining+c)+'-'+c+'): '+n,remaining/n],['1冊'+a+'円のノートを'+b+'冊と、'+c+'円の筆箱を1個買いました。'+money+'円出すと、おつりはいくらですか。',money+'-('+a+'*'+b+'+'+c+')',money-total]];
  const [text,expression,answer]=rows[type];set([eq()],{expression},text+' 答えを求める式を書きましょう。',[type===2?'「残り」「同じ数ずつ分ける」に注目しよう。言葉の式：（全部の枚数－使った枚数）÷人数':type===0?'「全部で」に注目しよう。言葉の式：1個の代金×個数＋鉛筆の代金':'「おつり」に注目しよう。言葉の式：出すお金－（1つの代金×個数＋もう1つの代金）',type===2?'まず '+(remaining+c)+'－'+c+' を考え、残りを '+n+' 人に分けよう。':type===0?a+'×'+b+' に '+c+' をたそう。':a+'×'+b+' と '+c+' を合わせ、その代金を '+money+' から引こう。','式：'+display(expression)],'',type===2?tape(remaining,c,'残り','使った量'):tape(a*b,c,'代金 '+a+'×'+b,'追加'),{expression,answer,focus:type===2?['残り','同じ数ずつ分け']:type===0?['全部で']:['おつり']});
 }else if(kind===9){
  let a=rand(2,hard?12:6),k=rand(2,hard?8:5),b=a*k,type=rand(0,2),u=pick(['m','kg','円','個']);const obj=({m:['リボンの長さ','テープの長さ'],kg:['小さい箱の重さ','大きい箱の重さ'],円:['鉛筆の代金','ノートの代金'],個:['赤い玉の数','青い玉の数']})[u];let text,expression,answer;
  if(type===0){text=obj[0]+'は'+a+u+'です。'+obj[1]+'はその'+k+'倍です。'+obj[1]+'は何'+u+'ですか。';expression=a+'*'+k;answer=b}
  else if(type===1){text=obj[0]+'は'+a+u+'、'+obj[1]+'は'+b+u+'です。'+obj[1]+'は'+obj[0]+'の何倍ですか。';expression=b+':'+a;answer=k}
  else{text=obj[1]+'は'+b+u+'で、'+obj[0]+'の'+k+'倍です。'+obj[0]+'は何'+u+'ですか。';expression=b+':'+k;answer=a}
  set([eq()],{expression},text+' 答えを求める式を書きましょう。',[['「その'+k+'倍」に注目。もとにする量×倍。','「何倍」に注目。比べる量÷もとにする量。','「の'+k+'倍」に注目。比べる量÷倍。'][type], [a+'を'+k+'倍する。',b+'を'+a+'でわる。',b+'を'+k+'でわる。'][type],'式：'+display(expression)],'',numberLine(a,k),{a,k,b,type,focus:[type===0?'その'+k+'倍':type===1?'何倍':'の'+k+'倍']});
 }else{
  const names=['ア','イ','ウ','エ'],base=pick([79,81,83,85,95,97,99,101]),delta=hard?2:3,pair=[rand(0,3)];pair.push(pick([0,1,2,3].filter(i=>i!==pair[0])));pair.sort((a,b)=>a-b);
  const others=[base-delta,base+delta];if(rand(0,1))others.reverse();const angles=names.map((_,i)=>pair.includes(i)?base:others.shift()),flip=rand(0,1),sectors=angles.map((_,i)=>i===pair[0]?flip:i===pair[1]?1-flip:rand(0,1));
  // Each visible label refers to its actual sector. All four labels are distinct.
  const opposite=angles.map(()=>rand(0,1)),given=angles.map((v,i)=>sectors[i]?180-v:v),tilt=rand(-5,5)*Math.PI/180;
  const cross=[Math.cos(tilt),Math.sin(tilt)],center=[180,95],plus=(p,v,l)=>[p[0]+v[0]*l,p[1]+v[1]*l];
  const draw=highlight=>{let body=line(...plus(center,cross,-170),...plus(center,cross,170),'#758aa1',2);
   for(let i=0;i<4;i++){const p=plus(center,cross,-123+i*82),rad=tilt+angles[i]*Math.PI/180,v=[Math.cos(rad),Math.sin(rad)],u=(sectors[i]!==opposite[i])?cross.map(x=>-x):cross,w=opposite[i]?v.map(x=>-x):v,from=plus(p,u,18),to=plus(p,w,18),turn=Math.atan2(u[0]*w[1]-u[1]*w[0],u[0]*w[0]+u[1]*w[1]),bis=[u[0]+w[0],u[1]+w[1]],L=Math.hypot(...bis),label=plus(p,bis,34/L),end=plus(p,v,-71),color=highlight&&pair.includes(i)?'#d26b20':'#224e78';
    body+=line(...plus(p,v,-62),...plus(p,v,62),color,3)+txt(end[0],end[1],names[i])+ '<path d="M '+from.join(' ')+' A 18 18 0 0 '+Number(turn>0)+' '+to.join(' ')+'" fill="none" stroke="#cc742f" stroke-width="1.5"/>'+txt(label[0],label[1]+4,given[i]+'°',color);
   }return svg(body,360,185)};
  const answer=pair.map(i=>names[i]).sort().join(''),v0=given[pair[0]],v1=given[pair[1]];
  set([{id:'answer',label:'平行な2本を選ぼう',type:'pair',options:names}],{answer},'平行な直線を2本選びましょう。',['角度が書いてある場所に注目。同じ位置の角にそろえて比べよう。向かい合う角は等しく、となり合う角は合わせて180°だよ。',names.map((name,i)=>name+'：'+(sectors[i]?'180°－'+given[i]+'°＝':'')+angles[i]+'°').join('、')+'。同じ大きさの角を探そう。','答え '+pair.map(i=>names[i]).join('・')+'。'+v0+'°と'+v1+'°は合わせて180°。同じ側の角に直すと等しいよ。'],draw(false),draw(true),{angles,names,parallel:true,given,sectors,opposite,pair});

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
export function hint(p,misses=0,hard=p.prompt.hard){if(hard&&!misses)return null;let level=Math.min(2,Math.max(0,misses-1));return {text:[...p.hints.slice(0,level+1),...(!hard&&misses===1?[p.kind===1?'先に計算する場所をもう一度確かめよう。':p.kind===2||p.kind===8?'図の1ますは 1/'+p.meta.d+'。青と色のついた部分を比べよう。':p.kind===3?'残す位から右へ1つ進んだ数字に注目しよう。':p.kind===4||p.kind===5?'図のアと向かい合う場所の数を読もう。':p.kind===6?'全部の '+p.meta.n+' と1つ分の '+p.meta.d+' を式に入れよう。':p.kind===7?'問題文の数を使い、かけ算やわり算を先にする場所を考えよう。':p.kind===9?'もとの量・比べる量・倍のどれを求めるか確かめよう。':p.kind===10?'2本の向きの角度を比べよう。':'商とあまりを分けて考えよう。']:[])],diagram:(p.kind===10?misses>=3:[4,5].includes(p.kind)?misses>=2:(!hard||misses>=2))?p.hintDiagram:''}}
