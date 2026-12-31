// The model has no DOM, storage, points, or event dependencies.
export function createDivisionPlan(n,d){
 if(!Number.isSafeInteger(n)||!Number.isSafeInteger(d)||n<1||n>999||d<1||d>99)throw Error('invalid-division');
 const digits=String(n).split('').map(Number),divisor=String(d).split('').map(Number),cells=[],steps=[],rows=[];let prev=0,started=false,row=2,previousRow=1;
 const add=(r,c,role,value='')=>{const id=role+'-'+r+'-'+c;cells.push({id,row:r,col:c,role,value});return id};
 const ids=(v,r,end,role)=>String(v).split('').map((_,j,s)=>add(r,end-s.length+1+j,role));
 const write=(targets,value)=>targets.map((id,j)=>[id,String(value)[j]]);
 const step=(kind,answer,targets,meta={},writes=write(targets,answer))=>steps.push({kind,answer:String(answer),targets,writes,...meta});
 for(let i=0;i<digits.length;i++)add(1,i,'dividend',String(digits[i]));
 for(let i=0;i<digits.length;i++){
  const v=prev*10+digits[i],q=Math.floor(v/d),r=v%d;
  if(!q&&!started&&i<digits.length-1){prev=v;continue}
  if(started){const id=add(previousRow,i,'bring');step('bring',digits[i],[id],{column:i,fromRow:1})}
  started=true;const product=q*d,pr=row++,rr=row++;rows.push({v,q,product,r,i,productRow:pr,remainderRow:rr,operandRow:previousRow});
  const quotient=add(0,i,'quotient');step('quotient',q,[quotient],{v,d});
  const pids=ids(product,pr,i,'product');
  // Input each multiplication's numeric result in normal digit order, then split into its place values.
  let carry=0;
  for(let j=divisor.length-1;j>=0;j--){
   if(q===0&&j!==divisor.length-1)break;
   const multiplier=divisor[j],result=multiplier*q+carry,low=j===divisor.length-1&&j>0;
   if(low){
    const target=pids.at(-1),carryId=result>=10?add(pr,i,'carry'):null;
    const writes=[[target,String(result%10)]];if(carryId)writes.push([carryId,String(Math.floor(result/10))]);
    step('multiply',result,[target,...(carryId?[carryId]:[])],{multiplier,q,carry,carryId,place:'ones'},writes);
    carry=Math.floor(result/10);
   }else{
    const targets=j===0&&divisor.length>1&&q!==0?pids.slice(0,-1):pids;
    // A zero tens result is omitted if the complete product has only one digit.
    if(targets.length)step('multiply',result,targets,{multiplier,q,carry,place:j===0&&divisor.length>1?'tens':'ones'});
    carry=0;
   }
  }
  const rids=ids(r,rr,i,'remainder');
  // Determine the actual borrow chain right to left, while omitting insignificant leading zeroes.
  let borrow=0;const vd=String(v).split('').reverse().map(Number),pd=String(product).split('').reverse().map(Number);
  for(let k=0;k<rids.length;k++){
   const raw=(vd[k]||0)-borrow,bottom=pd[k]||0,needsBorrow=raw<bottom,top=raw+(needsBorrow?10:0),digit=top-bottom;
   step('subtract',digit,[rids[rids.length-1-k]],{top,bottom,raw,borrow:needsBorrow,priorBorrow:borrow,operandRow:previousRow,productRow:pr,column:i-k});
   borrow=Number(needsBorrow);
  }
  prev=r;previousRow=rr;
 }
 return {n,d,digits,cells,steps,rows,quotient:Math.floor(n/d),remainder:n%d};
}
export function divisionHint(s,input){
 if(!s)return '';
 if(s.kind==='quotient'){
  if(input!==undefined){const v=Number(input),p=s.d*v,remain=s.v-p;return p>s.v?s.d+'×'+v+'＝'+p+'。'+p+'は'+s.v+'より大きいね。入力した'+v+'より小さい数字にしてみよう。':remain>=s.d?s.d+'×'+v+'＝'+p+'、'+s.v+'−'+p+'＝'+remain+'。まだ'+s.d+'が入るね。入力した'+v+'より大きい数字にしてみよう。':'わる数の何こ分かを考えよう。'}
  return s.v+'の中に'+s.d+'はいくつ入るかな。わる数をかけた積がこえないように考えよう。';
 }
 if(s.kind==='multiply')return s.carry?'かけ算だけで終わっていないかな？ '+s.multiplier+'×'+s.q+'に、左上の小さな四角の数字も足してみよう。':s.multiplier+'のだんの九九を確かめよう。'+s.multiplier+'を'+s.q+'こ分合わせるといくつかな？';
 if(s.kind==='subtract')return s.borrow?s.raw+'から'+s.bottom+'は引けないね。左の位から1くり下げて'+s.top+'−'+s.bottom+'を計算してみよう。':(s.priorBorrow?'左の位から1くり下げたことを忘れずに。':'')+s.top+'−'+s.bottom+'を計算してみよう。';
 return 'わられる数のまだ使っていない数字を見よう。残った数の右隣に書くよ。';
}
export function createDivisionState(plan){
 let index=0,buffer='',message='',wrong=0;const values=Object.fromEntries(plan.cells.filter(c=>c.value!=='').map(c=>[c.id,c.value]));
 const snapshot=()=>({index,buffer,message,wrong,values:{...values},complete:index===plan.steps.length,step:plan.steps[index]});
 function press(key){
  const s=plan.steps[index];if(!s)return {status:'complete',...snapshot()};
  if(key==='delete'){buffer=buffer.slice(0,-1);return {status:'pending',...snapshot()}}
  if(key==='clear'){buffer='';return {status:'pending',...snapshot()}}
  if(!/^\d$/.test(key))return {status:'invalid',...snapshot()};
  buffer+=key;if(buffer.length<s.answer.length)return {status:'pending',...snapshot()};
  if(buffer!==s.answer){message='だいじょうぶ！ 一緒に確かめよう。'+divisionHint(s,buffer);wrong++;buffer='';return {status:'wrong',...snapshot()}}
  for(const [id,value] of s.writes)values[id]=value;
  index++;buffer='';message='';return {status:index===plan.steps.length?'complete':'correct',...snapshot()};
 }
 return {snapshot,press};
}
