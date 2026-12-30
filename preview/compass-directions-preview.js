// Same browser-scoped preview convention as the other review games. No Firebase writes.
(()=>{
 const id='compassDirections',cfg=window.MANABI_BACKEND_CONFIG;
 if(cfg?.mode!=='preview'||cfg.expectedProjectId!=='manabi-game-landcheck'||!cfg.staticLocalGameIds?.includes(id))return;
 const key=k=>'manabi_public_preview:'+id+':'+k;
 const read=(k,f)=>{try{return JSON.parse(localStorage.getItem(key(k)))??f}catch{return f}};
 const write=(k,v)=>localStorage.setItem(key(k),JSON.stringify(v));
 // Explicit review link opts this browser in only; default is always hidden.
 if(new URL(location.href).searchParams.get('review')==='1')write('visible',true);
 const publicReview=()=>window.MANABI_ENV?.preview===true&&!window.ManabiPreviewVisibilityTest&&!new URL(location.href).searchParams.has('adminTest');
 const status=()=>publicReview()||read('visible',false)===true?'published':'hidden',event='compass-directions-visibility';
 const subscribe=fn=>{const cb=()=>fn(status());window.addEventListener(event,cb);window.addEventListener('storage',cb);cb();return()=>{window.removeEventListener(event,cb);window.removeEventListener('storage',cb)}};
 window.ManabiCompassDirectionsPreview=Object.freeze({status,subscribe,setPublished(v){write('visible',v===true);window.dispatchEvent(new Event(event))},setCampaign(v){write('campaign',v===true?{start:Date.now(),end:Date.now()+3600000}:null)},policy(at=Date.now()){const c=read('campaign',null);return {multiplier:c&&c.start<=at&&at<c.end?2:1,cap:50}},analysis:()=>read('analysis',{}),record(kind,correct){const a=read('analysis',{}),row=a[kind]??={attempts:0,correct:0};row.attempts++;row.correct+=Number(correct);write('analysis',a)},play(){const a=read('analysis',{});a.plays=(a.plays||0)+1;write('analysis',a)}});
 const old=window.ManabiPublicSettings;
 if(old)window.ManabiPublicSettings=Object.freeze({...old,subscribeGame(game,receive,reject){if(game!==id)return old.subscribeGame(game,receive,reject);return Promise.resolve(subscribe(value=>receive({exists:()=>true,data:()=>({status:value}),metadata:{fromCache:false}})))}});
})();
