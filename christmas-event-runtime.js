(()=>{const core=globalThis.ManabiChristmasCore,cfg=window.MANABI_BACKEND_CONFIG;
if(!core||cfg?.mode!=='production'||cfg.expectedProjectId!=='manabi-game-land')return;
const settings=()=>core.settingsDefault(),start=Date.parse('2026-12-23T00:00:00+09:00'),active=(at=Date.now())=>core.active(at,start)&&settings().event;
window.ManabiChristmas=Object.freeze({review:false,settings,active,shopOpen:()=>active()&&settings().shop,record:(w,subject,id,at)=>core.record(w,subject,id,at,settings(),start)});
})();
