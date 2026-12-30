(()=>{
 const cfg=window.MANABI_BACKEND_CONFIG,ids=['secondTermReviewLearn','secondTermReviewHard'];
 if(cfg?.mode!=='preview'||!ids.every(id=>cfg.staticLocalGameIds?.includes(id)))return;
 const key=(id,k)=>'manabi_public_preview:'+id+':'+k;
 const read=(id,k,f)=>{try{return JSON.parse(localStorage.getItem(key(id,k)))??f}catch{return f}};
 const write=(id,k,v)=>localStorage.setItem(key(id,k),JSON.stringify(v));
 const publicReview=()=>window.MANABI_ENV?.preview===true&&!window.ManabiPreviewVisibilityTest&&!new URL(location.href).searchParams.has('adminTest');
 const status=id=>publicReview()||read(id,'visible',false)?'published':'hidden';
 const changed='second-term-visibility';
 if(new URL(location.href).searchParams.get('review')==='1')for(const id of ids)write(id,'visible',true);
 const subscribe=(id,fn)=>{const cb=()=>fn(status(id));window.addEventListener(changed,cb);window.addEventListener('storage',cb);cb();return()=>{window.removeEventListener(changed,cb);window.removeEventListener('storage',cb)}};
 window.ManabiSecondTermPreview=Object.freeze({ids,status,subscribe,setPublished(id,v){write(id,'visible',Boolean(v));window.dispatchEvent(new Event(changed))},setCampaign(id,v){write(id,'campaign',v?{start:Date.now(),end:Date.now()+3600000}:null)},policy(id,at){const c=read(id,'campaign',null);return {multiplier:c&&c.start<=at&&at<c.end?2:1,cap:50}},analysis:id=>read(id,'analysis',{}),record(id,kind,correct){try{const a=read(id,'analysis',{}),r=a[kind]??={attempts:0,correct:0};r.attempts++;r.correct+=Number(correct);write(id,'analysis',a)}catch{}},play(id){try{const a=read(id,'analysis',{});a.plays=(a.plays||0)+1;write(id,'analysis',a)}catch{}}});
 const old=window.ManabiPublicSettings;if(old)window.ManabiPublicSettings=Object.freeze({...old,subscribeGame(id,receive,reject){if(!ids.includes(id))return old.subscribeGame(id,receive,reject);return Promise.resolve(subscribe(id,value=>receive({exists:()=>true,data:()=>({status:value}),metadata:{fromCache:false}})))}});
})();
