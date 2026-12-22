/* The review event is intentionally device-local. Production requires a separate trusted backend. */
(function(root){
 const START=Date.parse('2026-12-22T00:00:00+09:00'),END=Date.parse('2027-01-01T00:00:00+09:00');
 const SUBJECTS=['japanese','math','social','science','english'];
 const PRODUCTS=[['santa','サンタクロース',0],['reindeer','トナカイ',300],['snowman','雪だるま',500],['dragon','クリスマスドラゴン',1000],['gold-dragon','聖夜のゴールドドラゴン',0]].map(([name,label,price])=>({id:'xmas2026-'+name,name:label,kind:'icon',price,seasonal:true,image:'assets/christmas-2026/'+name+'.png'}));
 const settingsDefault=()=>({decor:true,event:true,shop:true,goal:2000,individual:10});
 const active=(at=Date.now(),start=START)=>Number.isFinite(at)&&at>=start&&at<END;
 const fresh=()=>({counts:Object.fromEntries(SUBJECTS.map(s=>[s,0])),claims:{},total:0});
 function grants(wallet,settings=settingsDefault()){
  const s=wallet.christmas2026;if(!s)return wallet;
  if(SUBJECTS.every(k=>s.counts[k]>=settings.individual)&&!wallet.owned.includes(PRODUCTS[0].id))wallet.owned.push(PRODUCTS[0].id);
  if(s.total>=settings.goal&&s.total>0&&!wallet.owned.includes(PRODUCTS[4].id))wallet.owned.push(PRODUCTS[4].id);
  return wallet;
 }
 function record(wallet,subject,id,at,settings=settingsDefault(),start=START){
  if(!settings.event||!active(at,start)||!SUBJECTS.includes(subject)||typeof id!=='string'||!id||id.length>100)return wallet;
  const s=wallet.christmas2026??=fresh();
  if(Object.hasOwn(s.claims,id))return wallet;
  Object.defineProperty(s.claims,id,{value:true,enumerable:true,configurable:true,writable:true});s.counts[subject]++;s.total++;
  return grants(wallet,settings);
 }
 function stage(total,goal=2000){return Math.max(0,Math.min(4,Math.floor(total/(goal/4))))}
 const api={START,END,SUBJECTS,PRODUCTS,active,fresh,record,stage,settingsDefault,grants};
 if(typeof module==='object'&&module.exports)module.exports=api;root.ManabiChristmasCore=api;
})(globalThis);
