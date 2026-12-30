(()=>{
const $=id=>document.getElementById(id),economy=window.ManabiEconomy,core=window.ManabiEconomyCore,model=window.ManabiProfile,identity=window.ManabiIdentity,storage=window.manabiStorage;
const labels={japanese:'国語',math:'算数',social:'社会',science:'理科',english:'英語'};let selected=null,selectedSubject=null,busy=false;
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n};
const errors={'purchase-online-required':'購入にはオンライン接続が必要。ポイントは減っていない。','sync-not-ready':'Firebaseの同期接続後に購入できる。ポイントは減っていない。','not-for-sale':'この商品はポイントでは購入できない。','already-owned':'すでに持っている商品。','insufficient-points':'ポイントが足りない。','subject-unavailable':'この教科のゲームは準備中。'};
function message(e){return errors[e.message]||errors[e.message?.split(': ').pop()]||'保存できなかった。接続を確認して、もう一度試して。'}
// Keep names, pricing and actions in the detail dialog, never in the grid.
const detail=el('dialog',undefined,'shop-detail');
detail.id='shopDetail';detail.setAttribute('aria-labelledby','shopDetailName');document.body.append(detail);
function showDetail(item, art, description, action){
 const heading=el('h2',item.name);heading.id='shopDetailName';
 const close=el('button','閉じる','shop-detail-close');close.type='button';close.onclick=()=>detail.close();
 detail.replaceChildren(art(),heading,el('p',description));
 if(action){
  const button=el('button',action.label,'shop-detail-action');button.type='button';button.disabled=!!action.disabled;
  button.onclick=async()=>{if(busy)return;button.disabled=true;
   try{if(action.purchase){detail.close();openPurchase(item);return}
    busy=true;await action.run();detail.close();$('shopStatus').textContent=item.name+'に変更した。';render();
   }catch(e){$('shopStatus').textContent=message(e);detail.querySelector('.shop-detail-error').textContent=message(e);button.disabled=false}
   finally{busy=false}
  };detail.append(button);
 }
 detail.append(el('p','','shop-detail-error'),close);
 if(!detail.open)detail.showModal();
}
function tile(host,item,art,description,action,{active=false,locked=false}={}){
 const card=el('article',undefined,'product'+(active?' selected':'')+(locked?' locked':''));
 card.dataset.productId=item.id;
 const button=el('button',undefined,'product-art');button.type='button';button.setAttribute('aria-label',item.name+'・'+description);
 button.append(art(68));button.onclick=()=>showDetail(item,()=>art(140),description,action);
 card.append(button);host.append(card);
}
function render(){
 model.syncTitleFrameRewards(storage);const w=economy.snapshot(),profile=model.profile(storage),rows=model.records(storage);
 $('balances').replaceChildren(...Object.entries(labels).map(([id,name])=>{const card=el('div',undefined,'balance');card.append(el('span',name),el('strong',w.balances[id]+' pt'));return card}));
 const legacy=economy.legacyTotals();$('legacyNote').textContent=!window.MANABI_ENV?.preview&&(legacy.math||legacy.social||legacy.english)?'旧ポイントは保持中：算数 '+legacy.math+'pt・社会 '+legacy.social+'pt・英語 '+legacy.english+'pt。移行確認後に所持ポイントへ追加する。':'';
 $('products').replaceChildren();
 for(const item of model.icons.filter(i=>!i.game&&(!i.newyearReward||w.owned.includes(i.id)||window.ManabiNewYear?.eligible(i.newyearReward))&&(!i.achievement||economy.productEligible(i.id))&&(!i.seasonal||w.owned.includes(i.id)||(i.price>0&&window.ManabiChristmas?.shopOpen()))).sort((a,b)=>Number(!!b.achievement)-Number(!!a.achievement))){
  const free=core.freeIcons.includes(item.id),owned=free||w.owned.includes(item.id),active=profile.icon===item.id;
  const description=active?'選択中':owned?(free?'無料・獲得済み':'購入済み'):item.achievement?'算数 '+item.price+'pt':item.price+'pt';
  tile($('products'),item,size=>identity.avatar(item.id,'plain',size),description,owned?{label:active?'選択中':'装備',disabled:active,run:()=>economy.equip(item.id)}:{label:'購入',purchase:true,disabled:!!item.achievement&&w.balances.math<item.price},{active});
 }
 $('frameProducts').replaceChildren();
 for(const item of model.frames.filter(f=>f.shop)){
  const owned=w.owned.includes(item.id),active=profile.frame===item.id;
  tile($('frameProducts'),item,size=>identity.avatar(profile.icon,item.id,size),active?'装備中':owned?'購入済み':item.price+'pt',owned?{label:active?'装備中':'装備',disabled:active,run:()=>economy.equipFrame(item.id)}:{label:'購入',purchase:true},{active});
 }
 document.getElementById('removeFrame')?.remove();const none=el('button','枠を外す');none.id='removeFrame';none.type='button';none.disabled=profile.frame==='plain';none.onclick=()=>{const p=JSON.parse(storage.getItem('mgl_profile')||'{}');p.frame='plain';storage.setItem('mgl_profile',JSON.stringify(p));window.dispatchEvent(new Event('manabi-profile-change'));$('shopStatus').textContent='枠を外した。';render()};$('frameProducts').after(none);
 $('exclusiveIcons').replaceChildren();
 for(const item of model.icons.filter(i=>i.limited||i.legacy)){
  const owned=model.available(item,rows,model.ownedLimited(storage));
  tile($('exclusiveIcons'),item,size=>identity.avatar(item.id,'plain',size),owned?'獲得済み':model.condition(item),null,{locked:!owned});
 }
 for(const item of model.limitedFrames){
  const legacy=w.owned.includes(item.id),owned=model.ownedLimitedFrames(storage).includes(item.id);
  tile($('exclusiveIcons'),item,size=>identity.avatar(profile.icon,item.id,size),legacy?'購入済み・引き続き使用できる':owned?'獲得済み・算数限定':model.condition(item),legacy?{label:'装備',run:()=>economy.equipFrame(item.id)}:null,{locked:!legacy&&!owned});
 }
}
function openPurchase(item){
 selected=item;selectedSubject=null;$('purchaseError').textContent='';
 const chooser=$('purchaseSubjects');chooser.replaceChildren();const w=economy.snapshot(),valid=Object.values(core.games);
 for(const [id,name] of Object.entries(labels)){
  if(item.achievement&&id!=='math')continue;
  const balance=w.balances[id]||0,can=valid.includes(id)&&balance>=item.price;
  const button=el('button',undefined,'subject-option');button.type='button';button.dataset.subject=id;button.disabled=!can;button.setAttribute('aria-pressed','false');
  button.append(el('strong',name),el('span',balance+'pt'),el('small',!valid.includes(id)?'準備中':can?'選べる':'不足'));
  button.onclick=()=>{if(busy)return;selectedSubject=id;chooser.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));updatePurchase()};chooser.append(button);
 }
 $('purchaseSummary').textContent=item.name+'：'+item.price+'pt';$('confirmPurchase').disabled=true;$('purchaseAfter').textContent='ポイントを選んでください。';$('purchaseDialog').showModal();if(window.MANABI_ENV?.preview&&window.ManabiAdventureShopSubject){const match=[...chooser.querySelectorAll('button')].find(b=>b.dataset.subject===window.ManabiAdventureShopSubject&&!b.disabled);match?.click();}
}
function updatePurchase(){
 const w=economy.snapshot(),left=selectedSubject?w.balances[selectedSubject]-selected.price:null;
 $('purchaseAfter').textContent=selectedSubject?'使うポイント：'+labels[selectedSubject]+' '+selected.price+'pt ／ 購入後：'+left+'pt':'ポイントを選んでください。';
 $('confirmPurchase').disabled=!selectedSubject;
}
$('cancelPurchase').onclick=()=>{if(!busy)$('purchaseDialog').close()};$('purchaseDialog').addEventListener('cancel',e=>{if(busy)e.preventDefault()});$('confirmPurchase').onclick=async()=>{if(busy||!selected||!selectedSubject)return;busy=true;$('confirmPurchase').disabled=true;try{await economy.buy(selected.id,selectedSubject);$('purchaseDialog').close();$('shopStatus').textContent=selected.name+'を購入した。使いたいときに選ぼう。';render()}catch(e){$('purchaseError').textContent=message(e);$('confirmPurchase').disabled=false}finally{busy=false}};
window.addEventListener('manabi-christmas-change',render);window.addEventListener('manabi-economy-change',render);window.addEventListener('manabi-profile-change',render);render();if(!economy.testing)economy.refresh().catch(()=>{$('shopStatus').textContent='ポイントへの接続待ち。保存済みの残高を表示中。'});
})();


