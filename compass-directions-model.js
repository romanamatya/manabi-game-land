export const GAME='compassDirections', GOAL=25;
export const DIRECTIONS=Object.freeze(['北','北東','東','南東','南','南西','西','北西']);
export const VECTORS=Object.freeze([[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1]].map(Object.freeze));
export const CARDINAL=Object.freeze([0,2,4,6]), ALL=Object.freeze([0,1,2,3,4,5,6,7]);
export const PLACES=Object.freeze([['学校','🏫'],['公園','🌳'],['病院','🏥'],['図書館','📚'],['店','🏪'],['郵便局','🏣'],['駅','🚉']].map(Object.freeze));
export const opposite=d=>(d+4)%8;
export const level=streak=>streak<5?4:streak<10?8:0;
export function directionBetween(a,b){const dx=b.x-a.x,dy=b.y-a.y;if((!dx&&!dy)||(dx&&dy&&Math.abs(dx)!==Math.abs(dy)))return -1;return VECTORS.findIndex(([x,y])=>x===Math.sign(dx)&&y===Math.sign(dy))}
function shuffle(a,rng){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function pick(a,rng){return a[Math.floor(rng()*a.length)]}
function mapFor(d,rng){
 const [dx,dy]=VECTORS[d],pairs=[];
 for(let y=0;y<5;y++)for(let x=0;x<5;x++)for(let k=1;k<=3;k++){const tx=x+dx*k,ty=y+dy*k;if(tx>=0&&tx<5&&ty>=0&&ty<5)pairs.push([{x,y},{x:tx,y:ty}])}
 const [base,target]=pick(pairs,rng),ids=shuffle(PLACES.map((_,i)=>i),rng), cells=shuffle(Array.from({length:25},(_,i)=>({x:i%5,y:Math.floor(i/5)})).filter(p=>![base,target].some(v=>v.x===p.x&&v.y===p.y)),rng);
 return [{...base,place:ids[0]},{...target,place:ids[1]},...cells.slice(0,2).map((p,i)=>({...p,place:ids[i+2]}))];
}
export function questionFrom({kind,count,answer},rng=Math.random){
 const dirs=count===4?CARDINAL:ALL;
 if(![1,2,3,4].includes(kind)||![4,8].includes(count)||!dirs.includes(answer))throw Error('invalid-question');
 const choices=kind===2?[...dirs]:shuffle([answer,...shuffle(dirs.filter(d=>d!==answer),rng).slice(0,3)],rng);
 return {kind,count,answer,choices,...(kind===3?{places:mapFor(answer,rng)}:kind===4?{given:opposite(answer)}:{})};
}
// Balanced direction bags keep all directions represented, even with repeated random draws.
export function createDeck(rng=Math.random,last=-1){
 const bags=new Map();let patternBag=[],lastKind=0;
 function draw(key,values){let bag=bags.get(key);if(!bag?.length){bag=shuffle(values,rng);bags.set(key,bag)}let i=bag.findIndex(d=>d!==last);if(i<0){bag=shuffle(values.filter(d=>d!==last),rng);bags.set(key,bag);i=0}return bag.splice(i,1)[0]}
 return {next(streak=0,challenge=false){
  const phase=challenge?0:level(streak);const count=phase||pick([4,8],rng);
  let kind;if(phase){kind=lastKind===1?2:lastKind===2?1:pick([1,2],rng)}else{if(!patternBag.length)patternBag=shuffle([1,1,1,2,2,2,3,3,3,4],rng);kind=patternBag.pop()}
  const answer=draw(count,count===4?CARDINAL:ALL);last=answer;lastKind=kind;return questionFrom({kind,count,answer},rng);
 }};
}
export function canonicalPrompt(q){
 if(!q||![1,2,3,4].includes(q.kind)||![4,8].includes(q.count))throw Error('invalid-question');
 const dirs=q.count===4?CARDINAL:ALL;
 if(!dirs.includes(q.answer)||!Array.isArray(q.choices)||new Set(q.choices).size!==q.choices.length||q.choices.length!==(q.kind===2?dirs.length:4)||!q.choices.every(d=>dirs.includes(d))||!q.choices.includes(q.answer))throw Error('invalid-choices');
 const out={kind:q.kind,count:q.count,answer:q.answer,choices:[...q.choices]};
 if(q.kind===4){if(!dirs.includes(q.given)||opposite(q.given)!==q.answer)throw Error('invalid-opposite');out.given=q.given}
 if(q.kind===3){if(!Array.isArray(q.places)||q.places.length!==4||new Set(q.places.map(p=>p.place)).size!==4||new Set(q.places.map(p=>p.x+','+p.y)).size!==4||q.places.some(p=>!Number.isInteger(p.x)||!Number.isInteger(p.y)||p.x<0||p.y<0||p.x>4||p.y>4||!Number.isInteger(p.place)||!PLACES[p.place]))throw Error('invalid-map');if(directionBetween(q.places[0],q.places[1])!==q.answer)throw Error('invalid-direction');out.places=q.places.map(({x,y,place})=>({x,y,place}))}
 return out;
}
export function grade(q,answer){try{const p=canonicalPrompt(q);return Number.isInteger(answer)&&p.choices.includes(answer)&&answer===p.answer}catch{return false}}
export function hint(q){const d=q.answer;return ['上が北だよ。','北と東の間を考えよう。','右が東だよ。','南と東の間を考えよう。','下が南だよ。','南と西の間を考えよう。','左が西だよ。','北と西の間を考えよう。'][d]}
