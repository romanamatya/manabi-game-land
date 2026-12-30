(()=>{
 const core=globalThis.ManabiChristmasCore,cfg=window.MANABI_BACKEND_CONFIG;
 if(!core||cfg?.mode!=='preview'||cfg.expectedProjectId!=='manabi-game-landcheck')return;
 const storage=()=>window.manabiStorage,settingsKey='mgl_christmas2026_review_settings',read=()=>{try{return JSON.parse(storage()?.getItem(settingsKey)||'null')}catch{return null}};
 const settings=()=>({...core.settingsDefault(),...read()});
 const previewEnd=Date.parse('2026-12-31T00:00:00+09:00');
 const active=(at=Date.now())=>at<previewEnd&&core.active(at)&&settings().event;
 const shopOpen=()=>active()&&settings().shop;
 const decorate=(at=Date.now())=>at<previewEnd&&core.active(at)&&settings().decor;
 window.ManabiChristmas=Object.freeze({settings,active,shopOpen,decorate,record:(w,subject,id,at)=>active(at)?core.record(w,subject,id,at,settings()):w,saveReviewSettings(p){storage()?.setItem(settingsKey,JSON.stringify({...settings(),...p}));window.dispatchEvent(new Event('manabi-christmas-change'))}});
})();
