import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const source=(base,file)=>fs.readFileSync(new URL('../'+base+file,import.meta.url),'utf8');
function fixture(values={}){const data=new Map(Object.entries(values));return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,String(v)),removeItem:k=>data.delete(k),keys:p=>[...data.keys()].filter(k=>k.startsWith(p)),data}}
for(const base of ['','shared-src/site/']){
 const ctx=vm.createContext({structuredClone,Date});
 for(const f of ['economy-core.js','storage-adapters.js'])vm.runInContext(source(base,f),ctx);
 const core=ctx.ManabiEconomyCore,adapters=ctx.ManabiStorageAdapters;
 const key='mgl_economy_v1',journal='mgl_economy_commit_v2';
 test(base+'unreadable wallet remains intact and UI can render',()=>{
  const s=fixture({[key]:'{damaged',mgl_points:'17'}),a=adapters.create(s,core,'production');
  assert.equal(a.displaySnapshot().balances.math,17);
  assert.throws(()=>a.snapshot(),/invalid-wallet/);
  assert.throws(()=>a.commit(core.initial()),/invalid-wallet/);
  assert.equal(s.getItem(key),'{damaged');
  assert.equal(s.getItem('mgl_points'),'17');
 });
 test(base+'conflicting interrupted commit allows display but never rewrites data',()=>{
  const w=core.initial();w.balances.math=17;w.owned=['icon-005'];
  const saved=JSON.stringify(w),pending=JSON.stringify({beforeMath:'15',nextMath:'16',beforeWallet:null,nextWallet:saved});
  const s=fixture({[key]:saved,[journal]:pending,mgl_points:'17'}),a=adapters.create(s,core,'production');
  assert.equal(a.displaySnapshot().balances.math,17);
  assert(a.displaySnapshot().owned.includes('icon-005'));
  assert.throws(()=>a.snapshot(),/review-required/);
  assert.throws(()=>a.commit(w),/review-required/);
  assert.equal(s.getItem(journal),pending);assert.equal(s.getItem(key),saved);
 });
 test(base+'one damaged pending answer does not prevent other pending answers',()=>{
  const prefix='mgl_point_pending:economy:',good={id:'good',game:'alphabet',prompt:'A',answer:'a'};
  const s=fixture({[prefix+'bad']:'{damaged',[prefix+'null']:'null',[prefix+'good']:JSON.stringify(good)});
  const q=adapters.pointFallback({ManabiPointStorage:s},{},'production',s).queue('economy');
  assert.equal(q.list().length,1);assert.equal(q.list()[0].id,'good');
  q.remove('good');assert.equal(s.getItem(prefix+'bad'),'{damaged');assert.equal(s.getItem(prefix+'null'),'null');
 });
 test(base+'older browser can clone question data and inspect properties',()=>{
  const window={MANABI_ENV:{preview:false},addEventListener(){},dispatchEvent(){}},s=fixture(),document={currentScript:{src:'https://example.invalid/environment-runtime.js'},documentElement:{style:{}},addEventListener(){}};
  const env=vm.createContext({window,document,location:{href:'https://example.invalid/index.html',pathname:'/index.html'},localStorage:s,sessionStorage:fixture(),URL,Event:class{}});
  vm.runInContext('Object.hasOwn=undefined; Array.prototype.at=undefined; globalThis.structuredClone=undefined;',env);
  vm.runInContext(source(base,'environment-runtime.js'),env);
  assert.equal(vm.runInContext("const input={a:[1,undefined,3]}; const cloned=structuredClone(input); cloned.a[0]=9; Object.hasOwn(cloned,'a')&&input.a[0]===1&&cloned.a.at(-1)===3&&cloned.a[1]===undefined",env),true);
 });
 if(!base)test('invalid old Japanese wallet no longer aborts initialization; no point overwrite',()=>{
  const raw=JSON.stringify({version:0,balance:200,used:1}),s=fixture({mgl_kotowaza_points_v1:raw,mgl_points:'7'});
  const a=adapters.create(s,core,'production');assert.equal(a.displaySnapshot().balances.math,7);
  assert.throws(()=>a.snapshot(),/legacy-japanese-wallet-review-required/);
  assert.throws(()=>a.commit(core.initial()),/legacy-japanese-wallet-review-required/);
  assert.equal(s.getItem('mgl_kotowaza_points_v1'),raw);assert.equal(s.getItem(key),null);
 });
}
