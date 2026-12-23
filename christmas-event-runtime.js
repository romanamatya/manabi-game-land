(()=>{const core=globalThis.ManabiChristmasCore,cfg=window.MANABI_BACKEND_CONFIG;
if(!core||cfg?.mode!=='production'||cfg.expectedProjectId!=='manabi-game-land')return;
const settings=()=>core.settingsDefault(),start=Date.parse('2026-12-23T00:00:00+09:00'),active=(at=Date.now())=>core.active(at,start)&&settings().event;
function reconcile(w,storage,at=Date.now()){
 const read=k=>{try{return JSON.parse(storage?.getItem(k)||'null')}catch{return null}};
 const math=read('mgl_math_added_daily_v1'),japanese=read('mgl_kotowaza_points_v1');
 const extra=[{date:math?.day,games:Object.fromEntries(Object.entries(math?.games||{}).map(([id,g])=>[id,g?.count]))},{date:japanese?.date,games:{kotowaza:japanese?.used}}];
 return core.reconcile(w,window.ManabiEconomyCore?.games||{},at,settings(),start,extra);
}
window.ManabiChristmas=Object.freeze({review:false,settings,active,reconcile,shopOpen:()=>active()&&settings().shop,record:(w,subject,id,at)=>active(at)?core.record(w,subject,id,active()?Date.now():at,settings(),start):w});
})();
