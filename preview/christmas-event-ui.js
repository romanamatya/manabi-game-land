(()=>{
 const event=window.ManabiChristmas,c=window.ManabiChristmasCore;if(!event||!c)return;
 const base=new URL('.',document.currentScript.src),$=id=>document.getElementById(id),asset=name=>new URL('assets/christmas-2026/'+name,base).href;
 const el=(tag,txt,cls)=>{const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;if(cls)n.className=cls;return n};
 const wallet=()=>{try{return window.ManabiEconomy?.snapshot()||JSON.parse(window.manabiStorage?.getItem('mgl_economy_v1')||'{}')}catch{return {}}};
 const state=()=>wallet().christmas2026||c.fresh();
 const names=['国語','算数','社会','理科','英語'],routes=['japanese','math','social','science','language'];
 let sampleStage=null,entry,lastKey='';
 function render(){
  const cfg=event.settings(),now=event.active(),decor=event.decorate?event.decorate():c.active()&&cfg.decor;
  document.documentElement.classList.toggle('xmas',decor);
  const s=state(),total=s.total,goal=cfg.goal||100,stage=c.stage(total,goal);const key=JSON.stringify([cfg,now,decor,s.counts,total,sampleStage,wallet().owned]);if(key===lastKey)return;lastKey=key;
  if(document.body.classList.contains('mq-home')){
   if(!entry){entry=el('a',undefined,'xmas-entry');entry.href=new URL('christmas-plaza.html',base);entry.id='christmasEntry';const im=el('img');im.alt='';const info=el('div');info.className='xmas-entry-info';info.append(el('strong','クリスマス広場'),el('span','問題に答えて、自分のツリーを完成させよう！','xmas-entry-lead'),el('span',undefined,'xmas-entry-progress'));const gift=el('span',undefined,'xmas-entry-reward');const rewardArt=el('img');rewardArt.src=asset('santa.png');rewardArt.alt='';const portrait=el('span',undefined,'reward-portrait');rewardArt.className='reward-icon';portrait.append(rewardArt);gift.append(portrait,el('span','サンタ'));if(window.MANABI_ENV?.preview){const reward=el('span',undefined,'xmas-entry-reward delivery-home-reward'),art=el('img');art.src=new URL('assets/christmas-delivery/reward.png',base).href;art.alt='聖夜のトナカイ';reward.append(art,el('span','聖夜のトナカイ'));const group=el('span',undefined,'xmas-rewards-pair');group.append(gift,reward);entry.append(im,info,group,el('span','イベントにチャレンジ','xmas-link'));info.querySelector('.xmas-entry-lead').textContent='期間限定アイコンをゲットしよう！';}else entry.append(im,info,gift,el('span','イベントにチャレンジ','xmas-link'));document.querySelector('.subject-grid')?.after(entry)}
   entry.hidden=!now;if(now){entry.querySelector('img').src=asset('tree-'+stage+'.png');const done=c.SUBJECTS.filter(k=>s.counts[k]>=cfg.individual).length;entry.querySelector('.xmas-entry-progress').textContent='ツリー '+Math.min(total,goal)+' / '+goal+'pt　・　プレゼント '+done+' / 5 個'}
  }
  if($('plazaTree')){
   $('plazaMain').hidden=!now;$('eventEnded').hidden=now;if(!now)return;
   const shown=sampleStage===null?stage:sampleStage,shownTotal=sampleStage===null?total:Math.floor(goal*sampleStage/4);
   const tree=$('plazaTree'),src=asset('tree-'+shown+'.png');if(tree.src!==src)tree.src=src;tree.alt=['飾りのないツリー','飾り付きツリー','点灯したツリー','プレゼント付きツリー','完成したツリー'][shown];
   $('treeTotal').textContent=shownTotal.toLocaleString('ja-JP');$('treeGoal').textContent=' / '+goal.toLocaleString('ja-JP')+'pt';$('treeProgress').max=goal;$('treeProgress').value=Math.min(goal,shownTotal);$('treePercent').textContent=Math.min(100,Math.floor(shownTotal/goal*100))+'％';
   $('treeMessage').textContent=shownTotal>=goal?'自分のクリスマスツリーが完成したよ！': 'あと '+(goal-shownTotal).toLocaleString('ja-JP')+'ptで完成！';
   $('treeReward').hidden=false;$('treeReward').classList.toggle('achieved',shownTotal>=goal);$('treeRewardText').textContent=shownTotal>=goal?'ツリー完成！ 聖夜のゴールドドラゴン':goal+'ptでツリー完成！ スペシャルアイコンがもらえるよ！';$('sampleNotice').textContent=sampleStage===null?'1問正解で1イベントpt。この端末に保存されます。':'成長段階の見本です。報酬・実際の記録は変化しません。';
   $('milestones').replaceChildren(...['開始','飾り','点灯','プレゼント','完成'].map((name,i)=>{const n=el('span');n.append(el('b',Math.floor(goal*i/4).toLocaleString('ja-JP')),el('br'),el('span',name));return n}));
  }
  if($('giftGrid')){
   $('missionMain').hidden=!now;$('eventEnded').hidden=now;if(!now)return;
   $('giftGrid').replaceChildren(...c.SUBJECTS.map((sub,i)=>{const n=el('a');n.href=new URL(routes[i]+'.html',base);const count=s.counts[sub],target=cfg.individual||10,done=count>=target;if(done)n.classList.add('done');n.append(el('span',done?'🎁':'🔒','gift'),el('strong',names[i]),el('span',Math.min(count,target)+' / '+target+'問'));const bar=el('progress');bar.max=target;bar.value=Math.min(count,target);n.append(bar);return n}));
   $('missionReward').textContent=c.SUBJECTS.every(k=>s.counts[k]>=cfg.individual)?'サンタクロースを獲得しました。':'5教科すべてクリアすると、スペシャルアイコン「サンタクロース」がもらえるよ！';
  }
  if($('xmasAdminStats')){$('xmasAdminStats').textContent='個人イベント正解数：'+total+'問 ／ 個人達成：'+(c.SUBJECTS.every(k=>s.counts[k]>=cfg.individual)?'達成':'未達成')+' ／ 獲得・購入：'+(wallet().owned?.filter(id=>id.startsWith('xmas2026-')).length||0)+'個';}
 }
 if($('stageSamples')&&event.review!==false){for(let i=0;i<5;i++){const b=el('button',String(i+1)+'段階');b.type='button';b.onclick=()=>{sampleStage=i;render()};$('stageSamples').append(b)}const b=el('button','実際の記録');b.onclick=()=>{sampleStage=null;render()};$('stageSamples').append(b)}
 if(document.body.dataset.christmasAdmin==='review'){const panel=el('section',undefined,'xmas-admin');panel.append(el('h2','クリスマスイベント（端末内確認）'),el('p','ここでの設定はこの確認端末のみ。全児童への設定変更は行いません。'));const cfg=event.settings();for(const [id,name] of [['decor','装飾'],['event','イベント'],['shop','限定ショップ']]){const l=el('label',name),b=el('input');b.type='checkbox';b.checked=cfg[id];b.onchange=()=>event.saveReviewSettings({[id]:b.checked});l.append(b);panel.append(l)}for(const [id,name] of [['individual','教科目標'],['goal','ツリーの目標']]){const l=el('label',name),b=el('input');b.type='number';b.min='1';b.max='100000';b.value=cfg[id];b.onchange=()=>{const n=Number(b.value);if(Number.isInteger(n)&&n>=1&&n<=100000)event.saveReviewSettings({[id]:n})};l.append(b);panel.append(l)}panel.append(el('p','終了：2027年1月1日 0:00（日本時間）'));const info=el('p');info.id='xmasAdminStats';panel.append(info);document.body.append(panel)}
 window.addEventListener('manabi-economy-change',render);window.addEventListener('manabi-christmas-change',render);window.addEventListener('storage',render);document.addEventListener('visibilitychange',render);let lastActive=event.active(),lastShop=event.shopOpen();setInterval(()=>{const a=event.active(),b=event.shopOpen();if(a!==lastActive||b!==lastShop){lastActive=a;lastShop=b;window.dispatchEvent(new Event('manabi-christmas-change'))}},1000);render();
})();
