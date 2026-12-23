/* Personal event; each correct answer earns one event point on this device. */
(function(root){
 const START=Date.parse('2026-12-22T00:00:00+09:00'),END=Date.parse('2027-01-01T00:00:00+09:00');
 const SUBJECTS=['japanese','math','social','science','english'];
 const PRODUCTS=[['santa','サンタクロース',0],['reindeer','トナカイ',300],['snowman','雪だるま',500],['dragon','クリスマスドラゴン',1000],['gold-dragon','聖夜のゴールドドラゴン',0]].map(([name,label,price])=>({id:'xmas2026-'+name,name:label,kind:'icon',price,seasonal:true,image:'assets/christmas-2026/'+name+'.png'}));
 const settingsDefault=()=>({decor:true,event:true,shop:true,goal:100,individual:10});
 const active=(at=Date.now(),start=START)=>Number.isFinite(at)&&at>=start&&at<END;
 const emptyCounts=()=>Object.fromEntries(SUBJECTS.map(s=>[s,0]));
 const day=at=>new Date(at+9*3600000).toISOString().slice(0,10);
 const fresh=()=>({counts:emptyCounts(),claims:{},total:0,days:{}});
 const positive=n=>Number.isSafeInteger(n)&&n>0?n:0;
 function state(wallet,start,creditDay=day(start)){
  const s=wallet.christmas2026??=fresh();
  if(!s.days){s.days={};s.days[day(start)]={...emptyCounts(),...s.counts};}
  // Old cached pages could still increase aggregate counts without updating days.
  const attributed=emptyCounts();for(const row of Object.values(s.days))for(const sub of SUBJECTS)attributed[sub]+=positive(row[sub]);
  const old=SUBJECTS.some(sub=>positive(s.counts?.[sub])>attributed[sub]);
  if(old){const row=s.days[creditDay]??=emptyCounts();for(const sub of SUBJECTS)row[sub]+=Math.max(0,positive(s.counts?.[sub])-attributed[sub]);}
  return s;
 }
 function totals(s){s.counts=emptyCounts();for(const row of Object.values(s.days))for(const sub of SUBJECTS)s.counts[sub]+=positive(row[sub]);s.total=SUBJECTS.reduce((n,sub)=>n+s.counts[sub],0);}
 // Daily earned points are a floor, never an additional credit for the same day.
 // The highest per-game evidence is used when a legacy and current ledger mirror each other.
 function reconcile(wallet,games,at=Date.now(),settings=settingsDefault(),start=START,extra=[]){
  if(!settings.event||!active(at,start))return wallet;
  const perDay={};
  for(const ledger of [wallet.daily,...extra]){
   const date=ledger?.date;if(typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date)||date<day(start)||date>day(at)||date>=day(END))continue;
   for(const [game,value] of Object.entries(ledger.games||{})){const sub=Object.hasOwn(games,game)?games[game]:null;if(!SUBJECTS.includes(sub)||!Number.isSafeInteger(value)||value<=0||value>50)continue;const row=perDay[date]??={};row[game]=Math.max(row[game]||0,value);}
  }
  if(!Object.keys(perDay).length&&!wallet.christmas2026)return wallet;
  const s=state(wallet,start,day(at));
  for(const [date,byGame] of Object.entries(perDay)){const floor=emptyCounts();for(const [game,value] of Object.entries(byGame))floor[games[game]]+=value;const row=s.days[date]??=emptyCounts();for(const sub of SUBJECTS)row[sub]=Math.max(positive(row[sub]),floor[sub]);}
  totals(s);return grants(wallet,settings);
 }
 function grants(wallet,settings=settingsDefault()){
  const s=wallet.christmas2026;if(!s)return wallet;
  if(SUBJECTS.every(k=>s.counts[k]>=settings.individual)&&!wallet.owned.includes(PRODUCTS[0].id))wallet.owned.push(PRODUCTS[0].id);
  if(s.total>=settings.goal&&s.total>0&&!wallet.owned.includes(PRODUCTS[4].id))wallet.owned.push(PRODUCTS[4].id);
  return wallet;
 }
 function record(wallet,subject,id,at,settings=settingsDefault(),start=START){
  if(!settings.event||!active(at,start)||!SUBJECTS.includes(subject)||typeof id!=='string'||!id||id.length>100)return wallet;
  const s=state(wallet,start,day(at));
  if(Object.hasOwn(s.claims,id))return wallet;
  Object.defineProperty(s.claims,id,{value:true,enumerable:true,configurable:true,writable:true});const date=day(at),row=s.days[date]??=emptyCounts();row[subject]=positive(row[subject])+1;totals(s);
  return grants(wallet,settings);
 }
 function stage(total,goal=100){return Math.max(0,Math.min(4,Math.floor(total/(goal/4))))}
 const api={START,END,SUBJECTS,PRODUCTS,active,fresh,record,reconcile,stage,settingsDefault,grants};
 if(typeof module==='object'&&module.exports)module.exports=api;root.ManabiChristmasCore=api;
})(globalThis);
