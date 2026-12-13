import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {makeQuestion,createDeck,grade,hint,parseExpression,divisionSteps,IDS} from '../shared-src/site/second-term-model.js';
const fields=p=>Object.fromEntries(p.fields.map(f=>[f.id,String(p.answers[f.id])]));
for(const hard of [false,true])for(let kind=0;kind<11;kind++)test((hard?'hard':'learn')+' category '+(kind+1)+' — 1000 questions',()=>{
 const unique=new Set();
 for(let i=0;i<1000;i++){
  const p=makeQuestion({kind,hard,seed:Math.imul(i+1,2654435761)>>>0}),a=fields(p),m=p.meta;unique.add(p.text+p.diagram);assert.equal(grade(p,a).status,'correct',p.text);assert.equal(grade(p,{}).status,'incomplete');assert.equal(!hint(p,0),hard);for(let j=1;j<=3;j++)assert.ok(hint(p,j).text.length);
  if(kind===0||kind===6){assert.equal(m.n,m.d*m.q+m.r);assert.ok(m.r>=0&&m.r<m.d&&m.d>=11&&m.d<=30&&m.n<=459);if(kind===0&&!hard){assert.equal(p.fields.length,m.steps.length);for(const v of m.steps)assert.equal(v.v,v.product+v.r)}}
  if(kind===2||kind===8){assert.equal(m.n,m.add?m.a+m.b:m.a-m.b);assert.ok(m.n>=0&&m.d>=2&&m.d<=9);if(kind===2&&m.n%m.d){assert.equal(grade(p,{...a,answer:m.n+'/'+(m.d+1)}).status,'wrong');if(m.n>m.d)assert.equal(grade(p,{...a,answer:Math.floor(m.n/m.d)+'と'+m.n%m.d+'/'+m.d}).status,'correct')}}
  if(kind===3)assert.equal(+a.answer,Math.round(m.n/m.place)*m.place);
  if(kind===4||kind===5){assert.ok(m.angle>0&&m.angle<180);if(kind===5){assert.equal(m.a,m.b);assert.equal(m.ask,'angle')}assert.equal(parseInt(a.answer),m.ask==='angle'?(m.known%2?180-m.angle:m.angle):(m.known%2?m.b:m.a));assert.ok(p.diagram.includes('ア'));assert.ok(p.diagram.includes('polygon'));assert.equal(p.fields[0].type,'choice');assert.equal(p.fields[0].options.length,2);if(m.ask==='angle'){const pts=p.diagram.match(/<polygon points="([^"]+)"/)[1].split(' ').map(e=>e.split(',').map(Number));for(const label of p.diagram.matchAll(/<text x="([^"]+)" y="([^"]+)"[^>]*>(.*?)<\/text>/g)){const x=+label[1],y=+label[2]-4;assert.ok(pts.every(([x0,y0],i)=>{const [x1,y1]=pts[(i+1)%4];return (x1-x0)*(y-y0)-(y1-y0)*(x-x0)>0}))}}assert.notEqual(m.answer,m.other);assert.ok(p.diagram.includes(m.other+(m.ask==='angle'?'°':'cm')));assert.equal(grade(p,{answer:p.fields[0].options.find(v=>v!==a.answer)}).status,'wrong')}
  if(kind===7||kind===9){assert.ok(parseExpression(a.expression));assert.equal(grade(p,{...a,expression:String(p.meta.answer??p.meta.b)}).status,'wrong');assert.equal(grade(p,{...a,expression:'('+a.expression+')'}).status,'correct')}
  if(kind===9)assert.equal(m.b,m.a*m.k);if([6,7,8,9].includes(kind)){assert.ok(m.focus.length);for(const word of m.focus)assert.ok(p.text.includes(word));if(kind===8){assert.ok(p.fields[0].tokens.includes('＋'));assert.ok(p.fields[0].tokens.includes('－'))}assert.equal(p.fields.length,1);assert.equal(p.fields[0].type,'expression');assert.equal(grade(p,{expression:'1+0'}).status,'wrong')}
  if(kind===10){const pairs=[];for(let j=0;j<m.angles.length;j++)for(let k=j+1;k<m.angles.length;k++)if(Math.abs(m.angles[j]-m.angles[k])===(m.parallel?0:90))pairs.push([m.names[j],m.names[k]].sort().join(''));assert.deepEqual(pairs,[p.answers.answer]);assert.equal(new Set(m.given).size,m.given.length);assert.equal(m.given[m.pair[0]]+m.given[m.pair[1]],180);assert.ok(Math.max(...m.angles)-Math.min(...m.angles)<=6)}
 }assert.ok(unique.size>20);
});
test('sequence and safe arithmetic',()=>{let deck=createDeck(false,()=>0);for(let i=0;i<33;i++)assert.equal(deck.next().kind,i%11);assert.equal(parseExpression('alert(1)'),null);assert.equal(parseExpression('2+'),null);assert.equal(parseExpression('1/0',2),null)});
test('economy: verify canonical responses, independent caps, restricted price and purchase rights',async()=>{
 const context={window:{},structuredClone,globalThis:null};context.globalThis=context;context.ManabiSecondTermQuestions={makeQuestion,grade};vm.runInNewContext(fs.readFileSync(new URL('../shared-src/site/economy-core.js',import.meta.url),'utf8'),context);
 const core=context.window.ManabiEconomyCore||context.ManabiEconomyCore;let wallet=core.initial();
 for(const [i,id] of IDS.entries()){let p=makeQuestion({kind:0,seed:123,hard:!!i});assert.equal(core.correct(id,core.canonicalPrompt(id,p.prompt),fields(p)),true);for(let j=0;j<60;j++)wallet=core.reward(wallet,id,true,'2026-12-12',{multiplier:1,cap:50}).wallet;assert.equal(wallet.daily.games[id],50)}
 assert.equal(wallet.balances.math,100);wallet.balances.math=1500;const a=core.catalog.find(i=>i.id==='manabi-dragon'),b=core.catalog.find(i=>i.id==='math-dragon');assert.equal(core.achievementEligible(a,{best:24}),false);assert.equal(core.achievementEligible(a,{best:25}),true);assert.throws(()=>core.purchase(wallet,a,'math',false));assert.throws(()=>core.purchase(wallet,{...a,price:1},'math',true));assert.throws(()=>core.purchase(wallet,a,'english',true));wallet=core.purchase(wallet,a,'math',true);assert.equal(wallet.balances.math,1000);assert.throws(()=>core.purchase(wallet,a,'math',true));wallet=core.purchase(wallet,b,'math',true);assert.equal(wallet.balances.math,0);
});

test('story subtraction accepts sequential subtraction but not an accidental equal value',()=>{for(let seed=0;seed<10000;seed+=101){const p=makeQuestion({kind:7,hard:true,seed});const expr=p.answers.expression;const m=/^(\d+)-\((\d+\*\d+)\+(\d+)\)$/.exec(expr);if(m){assert.equal(grade(p,{...fields(p),expression:m[1]+'-'+m[2]+'-'+m[3]}).status,'correct');assert.equal(grade(p,{...fields(p),expression:p.meta.answer.toString()+'+0'}).status,'wrong');return}}assert.fail('no subtraction scenario')});

test('long division steps including zero quotient digit and remainder',()=>{for(const [n,d,expected] of [[132,12,[1,12,1,1,12,0]],[125,12,[1,12,0,0,0,5]],[85,20,[4,80,5]],[256,24,[1,24,1,0,0,16]]])assert.deepEqual(divisionSteps(n,d).map(s=>s.answer),expected)});

test('released production models, titles and reward art match the reviewed originals',()=>{
 for(const file of ['second-term-model.js','second-term.css',...['learn','hard'].flatMap(kind=>[3,5,10,15,25].map(at=>'assets/second-term-titles/'+kind+'-'+at+'.png')),'assets/avatars/manabi_dragon.png','assets/avatars/math_dragon.png'])assert.deepEqual(fs.readFileSync(file),fs.readFileSync('shared-src/site/'+file),file);
 const context={window:{},structuredClone,globalThis:null};context.globalThis=context;context.ManabiSecondTermQuestions={makeQuestion,grade};vm.runInNewContext(fs.readFileSync('economy-core.js','utf8'),context);const c=context.window.ManabiEconomyCore||context.ManabiEconomyCore;let wallet=c.initial();
 wallet.balances.math=120;wallet.balances.science=45;wallet.owned=['genki-kun','icon-005'];wallet.daily={date:'2026-12-13',games:{changePatterns:24,secondTermReviewLearn:49,secondTermReviewHard:49}};
 for(const [i,id] of IDS.entries()){const p=makeQuestion({kind:0,seed:123,hard:!!i});assert.equal(c.correct(id,c.canonicalPrompt(id,p.prompt),fields(p)),true);for(let j=0;j<3;j++)wallet=c.reward(wallet,id,true,'2026-12-13',{multiplier:1,cap:50}).wallet;assert.equal(wallet.daily.games[id],50)}
 assert.equal(wallet.balances.math,122);assert.equal(wallet.balances.science,45);assert.equal(wallet.daily.games.changePatterns,24);assert.deepEqual(wallet.owned,['genki-kun','icon-005']);assert.equal(c.genkiEligible({},wallet),true);
});
