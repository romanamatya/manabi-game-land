// Published local game. No new Firestore permissions or cross-device writes.
(()=>{
 const cfg=window.MANABI_BACKEND_CONFIG,storage=window.manabiStorage,id='compassDirections',key=id+':analysis';
 if(cfg?.mode!=='production'||cfg.expectedProjectId!=='manabi-game-land'||!storage||!cfg.staticLocalGameIds?.includes(id))return;
 function update(fn){try{const a=JSON.parse(storage.getItem(key)||'{}')||{};fn(a);storage.setItem(key,JSON.stringify(a))}catch{}}
 window.ManabiCompassDirectionsProduction=Object.freeze({subscribe(fn){fn('published');return()=>{}},policy(){return {multiplier:1,cap:50}},record(kind,correct){update(a=>{const row=a[kind]??={attempts:0,correct:0};row.attempts++;row.correct+=Number(correct)})},play(){update(a=>a.plays=(a.plays||0)+1)}});
})();
