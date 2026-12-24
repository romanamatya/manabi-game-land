export const END=Date.parse('2027-01-01T00:00:00+09:00');
export const GROUPS=['分数','漢字','都道府県','冬の生き物','英語','修飾語','四捨五入','暗号解読','水と空気','方角','わり算','防災','つなぐ言葉','小数','英会話','図形','地域の文化','読解','温まり方','変わり方','月と星','ことわざ','計算の順序','超難問'];
export const REWARDS=[{id:'bingo-1',threshold:1,name:'雪の冒険者',asset:'01_snow.png'},{id:'bingo-3',threshold:3,name:'聖夜の挑戦者',asset:'03_tree.png'},{id:'bingo-6',threshold:6,name:'聖夜の勇者',asset:'06_bell.png'},{id:'bingo-complete',threshold:24,name:'聖夜の賢者',asset:'complete_owl.png'},{id:'spirit-complete',threshold:60,name:'聖夜の雪ぎつね',asset:'03_final.png'}];
const clone=x=>JSON.parse(JSON.stringify(x));
const jp=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit'});
export const dayKey=(now=Date.now())=>jp.format(new Date(now));
export const active=(now,start)=>Number.isFinite(start)&&now>=start&&now<END;
export const fresh=()=>({schema:1,bingo:Array(24).fill(0),spirit:{correct:[],dates:[]},rewards:[]});
export const boardToGroup=i=>i===12?null:i>12?i-1:i;
export const groupToBoard=i=>i>=12?i+1:i;
export const lines=Array.from({length:5},(_,i)=>[Array.from({length:5},(_,j)=>5*i+j),Array.from({length:5},(_,j)=>5*j+i)]).flat().concat([[0,6,12,18,24],[4,8,12,16,20]]);
export const completeLines=s=>lines.flatMap((l,i)=>l.every(n=>n===12||s.bingo[boardToGroup(n)]===5)?[i]:[]);
export const unlocked=s=>s.bingo.filter(n=>n===5).length;
export const stage=s=>s.spirit.dates.length;
export const spiritOpen=(s,now)=>stage(s)<3&&(!s.spirit.dates.length||s.spirit.dates.at(-1)<dayKey(now));
export const currentBingo=(s,group)=>Number.isInteger(group)&&group>=0&&group<24&&s.bingo[group]<5?'B'+String(group*5+s.bingo[group]+1).padStart(3,'0'):null;
export const currentSpirit=(s,now)=>spiritOpen(s,now)?'S'+String(s.spirit.correct.length+1).padStart(3,'0'):null;
function addRewards(s){
 const n=completeLines(s).length, matches=REWARDS.filter(r=>r.id==='bingo-complete'?unlocked(s)===24:r.id==='spirit-complete'?stage(s)===3:n>=r.threshold);
 for(const r of matches)if(!s.rewards.includes(r.id))s.rewards.push(r.id);
 return s;
}
export function transition(s,{mode,group,id,correct,now,start}){
 if(!active(now,start))return s;
 const expected=mode==='bingo'?currentBingo(s,group):mode==='spirit'?currentSpirit(s,now):null;
 if(!expected||id!==expected||typeof correct!=='boolean')return s;
 const n=clone(s);
 if(mode==='bingo'){n.bingo[group]=correct?n.bingo[group]+1:0;}
 else if(correct){n.spirit.correct.push(id);if(n.spirit.correct.length%20===0)n.spirit.dates.push(dayKey(now));}
 return addRewards(n);
}
export function validate(s){
 if(!s||s.schema!==1||!Array.isArray(s.bingo)||s.bingo.length!==24||s.bingo.some(n=>!Number.isInteger(n)||n<0||n>5))return false;
 if(!s.spirit||!Array.isArray(s.spirit.correct)||!Array.isArray(s.spirit.dates)||s.spirit.correct.length>60||s.spirit.dates.length!==Math.floor(s.spirit.correct.length/20)||s.spirit.correct.some((id,i)=>id!=='S'+String(i+1).padStart(3,'0')))return false;
 if(s.spirit.dates.some((d,i,a)=>!/^\d{4}-\d\d-\d\d$/.test(d)||(i>0&&a[i-1]>=d)))return false;
 if(!Array.isArray(s.rewards)||new Set(s.rewards).size!==s.rewards.length||s.rewards.some(id=>!REWARDS.some(r=>r.id===id)))return false;
 return JSON.stringify(addRewards(clone(s)).rewards)===JSON.stringify(s.rewards)&&s.rewards.every(id=>addRewards({...clone(s),rewards:[]}).rewards.includes(id));
}
export function fractionGrade(response,solutions){
 // Keep the original denominator, enforce proper mixed fractional part.
 const {whole='',num='',den=''}=response||{};
 const vals=[whole,num,den].map(String);
 if(vals.some(v=>v!==''&&!/^\d+$/.test(v)))return {status:'invalid'};
 if(vals.every(v=>v==='')||(num===''&&den!=='')||(num!==''&&den===''))return {status:'incomplete'};
 const w=whole===''?null:Number(whole),n=num===''?null:Number(num),d=den===''?null:Number(den);
 if(d===0||n===0||(w!==null&&n!==null&&(n>=d||w===0))||(w===null&&n!==null&&n%d===0))return {status:'incorrect'};
 return {status:solutions.some(([a,b,c])=>a===w&&b===n&&c===d)?'correct':'incorrect'};
}
export function score(q,input){
 if(q.fractions)return fractionGrade(input,q.fractions);
 if(q.choices)return {status:input==null||input===''?'incomplete':q.choices.includes(input)&&input===q.answer?'correct':'incorrect'};
 if(q.numeric){if(input==null||input==='')return {status:'incomplete'};return {status:/^\d+(?:\.\d+)?$/.test(String(input))&&Number(input)===Number(q.answer)?'correct':'incorrect'};}
 return {status:input==null||input===''?'incomplete':input===q.answer?'correct':'incorrect'};
}
export function persist(storage,key,transform){
 // No overwrite on corrupt existing state; storage failures must not display success.
 const raw=storage.getItem(key),old=raw===null?fresh():JSON.parse(raw);
 if(!validate(old))throw Error('invalid saved state');
 const next=transform(old);
 if(!validate(next))throw Error('invalid next state');
 if(JSON.stringify(next)!==JSON.stringify(old)){
  const data=JSON.stringify(next);storage.setItem(key,data);
  if(storage.getItem(key)!==data)throw Error('save failed');
 }
 return {old,next,newRewards:next.rewards.filter(r=>!old.rewards.includes(r))};
}

// Convert every fraction in an expression, including mixed and compound expressions.
export function mathParts(value){
 const text=String(value).replace(/\$/g,'');
 const re=/(?:(\d+))?\\frac\{(\d+)\}\{(\d+)\}/g;
 const result=[];let at=0;
 for(const m of text.matchAll(re)){
  if(m.index>at)result.push({text:text.slice(at,m.index)});
  result.push({whole:m[1]??'',num:m[2],den:m[3]});at=m.index+m[0].length;
 }
 if(at<text.length)result.push({text:text.slice(at)});
 return result;
}
