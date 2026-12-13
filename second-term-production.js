(()=>{
 const cfg=window.MANABI_BACKEND_CONFIG,ids=['secondTermReviewLearn','secondTermReviewHard'],storage=window.manabiStorage;
 if(cfg?.mode!=='production'||!storage||!ids.every(id=>cfg.staticLocalGameIds?.includes(id)))return;
 const key=id=>id+':analysis';
 function update(id,fn){if(!ids.includes(id))return;try{const a=JSON.parse(storage.getItem(key(id))||'{}')||{};fn(a);storage.setItem(key(id),JSON.stringify(a))}catch{}}
 window.ManabiSecondTermProduction=Object.freeze({subscribe(id,fn){fn(ids.includes(id)?'published':'hidden');return()=>{}},policy(){return {multiplier:1,cap:50}},record(id,kind,correct){update(id,a=>{const r=a[kind]??={attempts:0,correct:0};r.attempts++;r.correct+=Number(correct)})},play(id){update(id,a=>a.plays=(a.plays||0)+1)}});
})();
