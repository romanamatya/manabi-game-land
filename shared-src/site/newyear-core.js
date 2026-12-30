/* Preview-only personal New Year event; no remote state or new aggregation. */
(function(root,factory){const c=factory(root);if(typeof module==='object'&&module.exports)module.exports=c;else root.ManabiNewYear=c})(typeof globalThis!=='undefined'?globalThis:this,function(root){
'use strict';
const START=Date.parse('2027-01-01T00:00:00+09:00'),END=Date.parse('2027-01-18T00:00:00+09:00');
const GATES=[5,10,15,20,25],CHESTS=[3,13,23],FORTUNES=[7,17,27];
const PRODUCTS=[{id:'newyear2027-fuku-sheep',name:'福ひつじ',kind:'icon',image:'assets/newyear2027/fuku-sheep.webp',price:500,subject:null,newyearReward:'fuku'},{id:'newyear2027-golden-sheep',name:'黄金の羊武者',kind:'icon',image:'assets/newyear2027/golden-sheep.webp',price:500,subject:null,newyearReward:'sugoroku'}];
const active=(t=Date.now())=>t>=START&&t<END;
const enabled=()=>root.MANABI_ENV?.preview===true;
// The confirmation site opens one day early; the production schedule stays unchanged.
const PREVIEW_START=Date.parse('2026-12-31T00:00:00+09:00');
const available=(t=Date.now())=>enabled()&&t>=PREVIEW_START&&t<END;
const fresh=()=>({version:1,fuku:0,sugoroku:{pos:0,roll:0,pending:false,gates:[],chests:[],fortunes:{},done:false},celebrated:[]});
const clone=s=>JSON.parse(JSON.stringify(s));
function valid(s){if(!s||s.version!==1||!Number.isInteger(s.fuku)||s.fuku<0||s.fuku>70||!Array.isArray(s.celebrated)||new Set(s.celebrated).size!==s.celebrated.length||s.celebrated.some(x=>!['fuku','sugoroku'].includes(x)))return false;const b=s.sugoroku;
 return !!b&&Number.isInteger(b.pos)&&b.pos>=0&&b.pos<=30&&Number.isInteger(b.roll)&&b.roll>=0&&b.roll<=6&&typeof b.pending==='boolean'&&typeof b.done==='boolean'&&Array.isArray(b.gates)&&b.gates.every((x,i)=>x===GATES[i]&&x<=b.pos&&!(x===b.pos&&b.pending))&&Array.isArray(b.chests)&&new Set(b.chests).size===b.chests.length&&b.chests.every(x=>CHESTS.includes(x)&&x<=b.pos&&!(x===b.pos&&b.pending))&&b.fortunes&&Object.entries(b.fortunes).every(([k,v])=>FORTUNES.includes(Number(k))&&Number(k)<=b.pos&&!(Number(k)===b.pos&&b.pending)&&Number.isInteger(v)&&v>=0&&v<4)&&(b.done===(b.pos===30&&!b.pending)&&(!b.done||b.gates.length===5))&&(b.pos!==0||(!b.pending&&b.roll===0))&&(b.pos===0||b.roll>=1)&&GATES.filter(g=>g<b.pos).every(g=>b.gates.includes(g))&&(!GATES.includes(b.pos)||b.pending||b.gates.includes(b.pos))&&(!s.celebrated.includes('fuku')||s.fuku===70)&&(!s.celebrated.includes('sugoroku')||b.done);
}
function key(){const st=root.manabiStorage,n=st?.getItem('mgl_nickname')?.trim();if(!n)throw Error('player-required');return 'mgl_newyear2027:'+encodeURIComponent(st.getItem('localPlayerId')||'device')+':'+encodeURIComponent(n)}
function read(disk=root.ManabiPointStorage,k=key()){const raw=disk.getItem(k),s=raw===null?fresh():JSON.parse(raw);if(!valid(s))throw Error('invalid-newyear-save');return s}
async function update(k,fn){const task=()=>{if(!available()||k!==key())throw Error('event-unavailable');const old=read(root.ManabiPointStorage,k),next=fn(clone(old));if(!valid(next))throw Error('invalid-transition');const json=JSON.stringify(next);if(json!==JSON.stringify(old)){root.ManabiPointStorage.setItem(k,json);if(root.ManabiPointStorage.getItem(k)!==json)throw Error('save-failed')}return next};if(root.navigator?.locks?.request)return root.navigator.locks.request('newyear:'+root.ManabiPointStorage.scope+':'+k,task);return task()}
function fukuCorrect(s,n){if(n===s.fuku+1&&n<=70)s.fuku++;return s}
function roll(s,d){const b=s.sugoroku;if(b.done||b.pending||!Number.isInteger(d)||d<1||d>6)return s;const end=Math.min(30,b.pos+d),gate=GATES.find(g=>g>b.pos&&g<=end&&!b.gates.includes(g));b.pos=gate??end;b.roll=d;b.pending=true;return s}
function boardCorrect(s,n,fortune){const b=s.sugoroku;if(!b.pending||n!==b.pos||b.done)return s;if(GATES.includes(n)&&!b.gates.includes(n))b.gates.push(n);if(CHESTS.includes(n)&&!b.chests.includes(n))b.chests.push(n);if(FORTUNES.includes(n)&&b.fortunes[n]===undefined)b.fortunes[n]=fortune;if(n===30&&b.gates.length!==5)throw Error('gates-required');b.pending=false;b.done=n===30;return s}
function complete(s,mode){return mode==='fuku'?s.fuku===70:mode==='sugoroku'&&s.sugoroku.done}
function eligible(mode){try{return available()&&complete(read(),mode)}catch{return false}}
function chestEligible(n){try{return available()&&CHESTS.includes(n)&&read().sugoroku.chests.includes(n)}catch{return false}}
return {START,END,GATES,CHESTS,FORTUNES,PRODUCTS,active,enabled,available,fresh,valid,key,read,update,fukuCorrect,roll,boardCorrect,complete,eligible,chestEligible}
});
