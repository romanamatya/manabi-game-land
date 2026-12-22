import {client,errorText} from './spark-auth.js?v=availability-read-fix-20261102';
const cfg=window.MANABI_SPARK_CONFIG,renameEnabled=cfg?.adminFeatures?.playerRename===true,managementEnabled=cfg?.managementEnabled===true;
const $=id=>document.getElementById(id),names=window.ManabiUpgradeShared?.names||{},catalog=(window.ManabiProfileCatalog||[]).filter(g=>g.id!=='suichoku');
const statusLabels={published:'公開中',preparing:'公開準備中',hidden:'非公開',unknown:'未確認'};
let api,data,active='players',pending=null,busy=false;
const node=(tag,text)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=String(text);return n};
const btn=(text,fn)=>{const b=node('button',text);b.type='button';b.onclick=fn;return b};
const date=v=>v?new Date(v).toLocaleString('ja-JP',{timeZone:'Asia/Tokyo'}):'—';
function lock(){data=null;$('workspace').hidden=true;$('login').hidden=false;$('content').replaceChildren();$('logout').hidden=true;$('account').textContent=''}
async function refresh(){try{data=await api.call('admin:snapshot');$('workspace').hidden=false;$('login').hidden=true;$('logout').hidden=false;$('account').textContent=cfg?.mode==='preview'?'確認用・管理者':'本番・管理者';draw()}catch(e){lock();$('status').textContent=errorText(e)}}
function table(headers,rows){const t=node('table'),h=node('thead'),tr=node('tr');headers.forEach(x=>tr.append(node('th',x)));h.append(tr);t.append(h);const body=node('tbody');rows.forEach(row=>{const r=node('tr');row.forEach(v=>{const c=node('td');if(v instanceof Node)c.append(v);else c.textContent=v??'—';r.append(c)});body.append(r)});t.append(body);return t}
function panel(title){$('content').replaceChildren(node('h2',title));return $('content')}
function ask(title,description,submit){$('dialogTitle').textContent=title;$('dialogFields').replaceChildren(node('p',description));$('dialogError').textContent='';pending=async()=>submit();$('confirmDialog').showModal()}
$('execute').onclick=async()=>{if(busy||!pending)return;busy=true;$('execute').disabled=true;try{await pending();$('confirmDialog').close();$('status').textContent='保存しました';await refresh()}catch(e){$('dialogError').textContent=e.message||errorText(e);if(e.code==='campaign-partial')await refresh()}finally{busy=false;$('execute').disabled=false}};
$('cancel').onclick=()=>{if(!busy)$('confirmDialog').close()};
function nicknameTab(){const n=panel('ニックネーム変更');if(!renameEnabled){n.append(node('p','名前変更の権限設定が未完了です。'));return}const rows=(data.players||[]).map(p=>{const name=node('div',p.nickname||'（名前なし）');name.append(node('small',p.uid));const change=btn('変更',()=>{const value=prompt('新しいニックネーム',p.nickname||'');if(value===null)return;ask('ニックネーム変更',`対象：${p.nickname||p.uid}。既存の記録・共有ランキングを保持します。`,()=>api.call('admin:rename',{uid:p.uid,nickname:value,expectedNickname:p.nickname||'',confirm:true}))});return[name,date(p.lastPlayedAt),change]});n.append(table(['児童','最終利用','操作'],rows));if(data.playerCursor)n.append(btn('次の100人',async()=>{const page=await api.call('admin:players',{cursor:data.playerCursor});data.players.push(...page.rows);data.playerCursor=page.cursor;draw()}))}
function campaignTab(){const n=panel('ゲームのポイントキャンペーン');if(!managementEnabled||!data.managementReady){n.append(node('p','管理Rulesと権限の有効化後に利用できます。'));return}const grid=node('div');grid.className='campaign-games';catalog.filter(g=>g.id!=='worldFlags'&&g.id!=='compassDirections'&&g.id!=='changePatterns'&&!window.ManabiSecondTermPreview?.ids.includes(g.id)).forEach(g=>{const l=node('label'),c=node('input');c.type='checkbox';c.value=g.id;l.append(c,node('span',g.name));grid.append(l)});const start=node('input');start.type='datetime-local';start.required=true;const end=node('input');end.type='datetime-local';end.required=true;const startLabel=node('label','開始日時');startLabel.append(start);const endLabel=node('label','終了日時');endLabel.append(end);const save=btn('対象ゲームで開始予約',()=>{const games=[...grid.querySelectorAll('input:checked')].map(x=>x.value),startAt=new Date(start.value).getTime(),endAt=new Date(end.value).getTime();if(!games.length||!Number.isFinite(startAt)||!Number.isFinite(endAt)||endAt<=startAt){$('status').textContent='ゲームと正しい開始・終了日時を選択してください';return}ask('キャンペーンを設定',`対象ゲーム：${games.map(id=>names[id]||id).join('、')}。1ゲーム1日最大50ポイントです。`,()=>api.call('admin:campaign',{games,enabled:true,startAt,endAt,confirm:true}))});n.append(node('p','正解1問につき2ポイント。通常時を含め、1ゲーム1日50ポイントが上限です。'),grid,startLabel,endLabel,save,node('h3','開催状況'),table(['対象ゲーム','状態','開始','終了','設定者'],(()=>{const ended=new Set((data.campaigns||[]).flatMap(c=>c.endedCampaignIds||[]));return (data.campaigns||[]).filter(c=>c.enabled||c.endedCampaignIds?.length).flatMap(c=>(c.games||[]).map(g=>[names[g]||g,!c.enabled||ended.has(c.id)?'終了':Date.now()<c.startAt?'開始待ち':Date.now()<c.endAt?'開催中':'終了',date(c.startAt),date(c.endAt),c.actor]))})()));const ended=new Set((data.campaigns||[]).flatMap(c=>c.endedCampaignIds||[]));const live=(data.campaigns||[]).find(c=>c.enabled&&!ended.has(c.id)&&Date.now()<c.endAt);if(live)n.append(btn('開催中キャンペーンを途中終了',()=>ask('キャンペーンを終了',`対象：${live.games.map(g=>names[g]||g).join('、')}`,()=>api.call('admin:campaign',{games:live.games,enabled:false,startAt:live.startAt,endAt:live.endAt,confirm:true}))))}
function noticeTab(){const n=panel('ホーム画面のお知らせ');if(!managementEnabled||!data.managementReady){n.append(node('p','管理Rulesと権限の有効化後に利用できます。'));return}const title=node('input'),body=node('textarea'),publish=node('input');title.maxLength=80;body.maxLength=3000;title.value=data.notice?.title||'';body.value=data.notice?.body||'';publish.type='checkbox';publish.checked=data.notice?.published===true;for(const [text,input]of [['タイトル',title],['本文',body],['ホームに公開',publish]]){const l=node('label',text);l.append(input);n.append(l)}n.append(btn('保存',()=>ask('お知らせを保存','現在のお知らせを更新します。',()=>api.call('admin:notice',{title:title.value,body:body.value,published:publish.checked,confirm:true}))),btn('削除',()=>ask('お知らせを削除','現在のお知らせを非公開にします。',()=>api.call('admin:notice',{title:title.value,body:body.value,published:false,deleted:true,confirm:true}))))}
function applyVisibility(games,status,label){if(!games.length){$('status').textContent='ゲームを選択してください';return}if(games.includes('missingAlphabet')){if(games.length!==1){$('status').textContent='ぬけたアルファベットは、一括変更の負荷を避けるため個別に設定してください。';return}ask('公開設定を変更',`${label}を「${statusLabels[status]}」に変更します。`,()=>api.call('admin:visibility',{game:'missingAlphabet',status,confirm:true}));return}ask('公開設定を変更',`${label}の${games.length}ゲームを「${statusLabels[status]}」に変更します。`,()=>api.call('admin:visibilityBatch',{games,status,confirm:true}))}
function availabilityTab(){const n=panel('ゲームの公開設定');changePatternsSettings(n);secondTermSettings(n);connectingWordsSettings(n);modifierWordsSettings(n);worldFlagsSettings(n);compassSettings(n);if(cfg?.mode==='preview'&&cfg.gameIds?.includes('verticalParallel'))lineQuizSettings(n);if(cfg?.mode==='preview')for(const id of ['fractionBasics','fractionTransform'])if(cfg.managedVisibilityGameIds?.includes(id))fractionVisibility(n,id);if(cfg?.mode==='preview')for(const id of ['fractionTransformInput','fractionCompare','fractionCalculationInput'])if(cfg.managedVisibilityGameIds?.includes(id))individualPreviewVisibility(n,id);if(!managementEnabled||!data.managementReady){n.append(node('p','管理Rulesと権限の有効化後に利用できます。'));return}const bulk=node('section'),batchGames=data.games.filter(g=>g.id!=='missingAlphabet').map(g=>g.id);bulk.append(node('p','一括操作は既存ゲームを対象にします。ぬけたアルファベットは個別に設定できます。'));bulk.append(btn('すべて公開',()=>applyVisibility(batchGames,'published','一括変更対象ゲーム')),btn('すべて準備中',()=>applyVisibility(batchGames,'preparing','一括変更対象ゲーム')),btn('すべて非公開',()=>applyVisibility(batchGames,'hidden','一括変更対象ゲーム')));const selectedStatus=node('select');[['published','公開中'],['preparing','準備中'],['hidden','非公開']].forEach(([value,label])=>{const option=node('option',label);option.value=value;selectedStatus.append(option)});bulk.append(selectedStatus,btn('選択したゲームに適用',()=>{const games=[...n.querySelectorAll('input[data-game-select]:checked')].map(x=>x.value);applyVisibility(games,selectedStatus.value,'選択したゲーム')}));n.append(bulk,table(['選択','ゲーム','現在の状態','個別変更'],(data.games||[]).map(g=>{const check=node('input');check.type='checkbox';check.value=g.id;check.dataset.gameSelect='true';check.setAttribute('aria-label',(names[g.id]||g.id)+'を一括変更の対象にする');const s=node('select');[['unknown','未確認'],['published','公開中'],['preparing','公開準備中'],['hidden','非公開']].forEach(([v,t])=>{const o=node('option',t);o.value=v;o.selected=(g.status||'unknown')===v;if(v==='unknown')o.disabled=true;s.append(o)});s.onchange=()=>{const value=s.value;s.value=g.status||'unknown';if(['published','preparing','hidden'].includes(value))applyVisibility([g.id],value,names[g.id]||g.id)};return[check,names[g.id]||g.id,statusLabels[g.status]||statusLabels.unknown,s]})))}
function connectingWordsSettings(host){
 const settings=window.ManabiConnectingWordsPreview;if(!settings)return;
 const published=settings.status()==='published';
 host.append(node('p','二つのことがらをつなぐ言葉：確認用の公開・キャンペーン設定はこのブラウザーのみです。'));
 host.append(table(['確認用ゲーム','現在の状態','個別変更'],[['二つのことがらをつなぐ言葉',statusLabels[settings.status()],btn(published?'非公開にする':'このブラウザーで公開する',()=>ask('確認用公開設定','このブラウザーの公開状態を変更します。',()=>settings.setPublished(!published)))]]));
 host.append(btn('国語ポイント2倍（1時間）',()=>ask('確認用キャンペーン','1時間だけ2倍にします。',()=>settings.setCampaign(true))),btn('2倍キャンペーンを終了',()=>ask('確認用キャンペーン','2倍を終了します。',()=>settings.setCampaign(false))));
}
function modifierWordsSettings(host){
 const settings=window.ManabiModifierWordsPreview;if(!settings)return;
 const published=settings.status()==='published';
 host.append(node('p','修飾語：確認用の公開・キャンペーン設定はこのブラウザーのみです。'));
 host.append(table(['確認用ゲーム','現在の状態','個別変更'],[['修飾語',statusLabels[settings.status()],btn(published?'非公開にする':'このブラウザーで公開する',()=>ask('確認用公開設定','このブラウザーの公開状態を変更します。',()=>settings.setPublished(!published)))]]));
 host.append(btn('国語ポイント2倍（1時間）',()=>ask('確認用キャンペーン','1時間だけ2倍にします。',()=>settings.setCampaign(true))),btn('2倍キャンペーンを終了',()=>ask('確認用キャンペーン','2倍を終了します。',()=>settings.setCampaign(false))));
}
function secondTermSettings(host){
 const api=window.ManabiSecondTermPreview;if(!api)return;
 host.append(node('h3','2学期のまとめ（この確認用ブラウザー）'));
 for(const id of api.ids){
  const name=catalog.find(g=>g.id===id)?.name||id,published=api.status(id)==='published';
  host.append(table(['ゲーム','公開状態','個別設定','ポイント'],[[name,published?'公開':'非公開',btn(published?'非公開':'公開',()=>ask('確認用公開設定',name,()=>api.setPublished(id,!published))),btn(api.policy(id,Date.now()).multiplier===2?'2倍終了':'2倍を1時間開始',()=>ask('確認用キャンペーン',name,()=>api.setCampaign(id,api.policy(id,Date.now()).multiplier!==2)))]]));
 }
}
function changePatternsSettings(host) {
 const settings = window.ManabiChangePatternsPreview;
 if (!settings) return;
 const activeCampaign = settings.campaignPolicy(Date.now()).multiplier===2;
 const campaignControls=node('div');
 campaignControls.append(node('p',activeCampaign?'確認用：2倍キャンペーン実施中':'確認用：通常ポイント'),
  btn('2倍キャンペーンを1時間開始',()=>ask('確認用キャンペーン','変わり方調べの、このブラウザーだけのポイント2倍を開始します。',()=>settings.setCampaign(true))),
  btn('2倍キャンペーンを終了',()=>ask('確認用キャンペーン','変わり方調べの2倍設定を終了します。',()=>settings.setCampaign(false))));
 host.append(campaignControls);
 const published = settings.status() === 'published';
 const label = published ? '非公開にする' : 'このブラウザーで公開する';
 host.append(node('p','変わり方調べの設定は、この確認用ブラウザーにのみ適用されます。'));
 host.append(table(['確認用ゲーム','現在の状態','個別変更'],[['変わり方調べ',
  statusLabels[settings.status()],btn(label,()=>ask('確認用の公開設定','この確認用ブラウザーで「変わり方調べ」を'+label+'。',()=>settings.setPublished(!published)))]]));
}
function individualPreviewVisibility(n,id) {
 const name=catalog.find(game=>game.id===id)?.name;
 if(!name)return;
 const status=node('span','確認中…'),actions=node('div');
 n.append(table(['確認用ゲーム','現在の状態','個別変更'],[[name,status,actions]]));
 api.call('admin:fraction-input:read',{id}).then(current=>{
  if(!status.isConnected)return;
  status.textContent=statusLabels[current]||statusLabels.unknown;
  for(const [next,label] of [['published','公開する'],['preparing','公開準備中にする'],['hidden','非公開にする']]){
   const button=btn(label,()=>ask('公開設定を変更',name+'を確認用環境で'+label+'。',()=>api.call('admin:fraction-input:set',{id,status:next,confirm:true})));
   button.disabled=next===current;
   actions.append(button);
  }
 }).catch(error=>{status.textContent=errorText(error)});
}
function fractionVisibility(n,id) {
 const name=window.ManabiProfileCatalog.find(game=>game.id===id).name;
 const status=node('span','確認中…'),actions=node('div');
 n.append(table(['確認用ゲーム','現在の状態','個別変更'],[[name,status,actions]]));
 api.call('admin:fraction-visibility:read',{id}).then(value=>{
  if(!status.isConnected)return;
  status.textContent=value.registered?(statusLabels[value.status]||statusLabels.unknown):'未登録';
  if(!value.registered){
   actions.append(btn('ゲームを登録',()=>ask('確認用ゲームの登録',name+'を確認用Firebaseに登録します。',()=>api.call('admin:fraction-visibility:register',{id,confirm:true}))));
   return;
  }
  const targets=value.status==='unknown'?['preparing','hidden']:['published','preparing','hidden'];
  for(const next of targets){
   const label=statusLabels[next]+'にする';
   const button=btn(label,()=>ask('公開設定を変更',name+'を'+label+'。',()=>api.call('admin:fraction-visibility:set',{id,status:next,confirm:true})));
   button.disabled=next===value.status;actions.append(button);
  }
 }).catch(e=>{status.textContent=errorText(e)});
}
function lineQuizSettings(n) {
 const status=node('span','読み込み中…'),actions=node('div');
 n.append(table(['ゲーム','現在の状態','個別変更'],[['垂直・平行ラインクイズ！',status,actions]]));
 api.call('admin:line-quiz:read').then(value=>{
  if(!status.isConnected)return;
  status.textContent=statusLabels[value]||statusLabels.unknown;
  for(const [next,label] of [['published','公開する'],['hidden','非公開にする']]){
   const button=btn(label,()=>ask('公開設定を変える',label+'。対象は確認用の垂直・平行ラインクイズ！です。',()=>api.call('admin:line-quiz:visibility',{status:next,confirm:true})));
   button.disabled=next===value;actions.append(button);
  }
 }).catch(error=>{status.textContent=errorText(error)});
}
function analysisTab() {
 const panelNode=panel('学習分析');
 const compass=window.ManabiCompassDirectionsPreview;if(compass){const a=compass.analysis();panelNode.append(node('h3','方角マスター！'),node('p','プレイ '+(a.plays||0)+'回'),table(['出題形式','回答','正解'],[1,2,3,4].map(i=>['形式'+i,a['形式'+i]?.attempts||0,a['形式'+i]?.correct||0])))}
 const flags=window.ManabiWorldFlagsPreview;
 if(flags){const a=flags.analysis();panelNode.append(node('h3','世界の国旗マスター！'),node('p','この確認用ブラウザー：プレイ '+(a.plays||0)+' 回'),table(['モード','回答数','正答数','正答率'],[['level1','レベル1'],['level2','レベル2'],['level3','レベル3'],['challenge','120秒チャレンジ']].map(([id,label])=>{const r=a[id]||{attempts:0,correct:0};return [label,r.attempts,r.correct,r.attempts?Math.round(100*r.correct/r.attempts)+'%':'—']})));}
 const modifier=window.ManabiModifierWordsPreview;
 if(modifier){const a=modifier.analysis();panelNode.append(node('h3','修飾語'),node('p','この確認用ブラウザー：プレイ '+(a.plays||0)+' 回'),table(['出題形式','回答数','正答数','正答率'],['すぐ後ろ','一つ離れた言葉','二つ以上離れた言葉','別の修飾語'].map((label,i)=>{const r=a[i]||{attempts:0,correct:0};return [label,r.attempts,r.correct,r.attempts?Math.round(100*r.correct/r.attempts)+'%':'—']})));}

 const connecting=window.ManabiConnectingWordsPreview;
 if(connecting){const a=connecting.analysis();panelNode.append(node('h3','二つのことがらをつなぐ言葉'),node('p','この確認用ブラウザー：プレイ '+(a.plays||0)+' 回'),table(['出題形式','回答数','正答数','正答率'],['一つの文','二つの文','つけ足し','順番','具体例','選択','理由の説明'].map((label,i)=>{const r=a[i]||{attempts:0,correct:0};return [label,r.attempts,r.correct,r.attempts?Math.round(100*r.correct/r.attempts)+'%':'—']})));}

 const second=window.ManabiSecondTermPreview;
 if(second)for(const id of second.ids){
  const data=second.analysis(id),name=catalog.find(g=>g.id===id)?.name,record=JSON.parse(localStorage.getItem('manabi_public_preview:mgl_'+id)||'{}');
  panelNode.append(node('h3',name),node('p','このブラウザー：プレイ '+(data.plays||0)+' 回・最高 '+(record.best||0)+' 問・称号 '+(record.titles?.length||0)+'/5'));
  panelNode.append(table(['分野','回答数','正答数','正答率'],['わり算','計算のきまり','分数','がい数','平行四辺形','ひし形','わり算の文章問題','1つの式','分数の文章問題','倍','垂直・平行'].map((label,i)=>{const r=data[i]||{attempts:0,correct:0};return [label,r.attempts,r.correct,r.attempts?Math.round(100*r.correct/r.attempts)+'%':'—']})));
 }

 const settings = window.ManabiChangePatternsPreview;
 if (settings) {
  const data = settings.analysis();
  const patterns = ['和が一定','差が一定','倍の関係'];
  const stages = ['表','変わり方','関係式','式の利用'];
  panelNode.append(node('h3','変わり方調べ'),node('p','この確認用ブラウザーの記録'),
   table(['出題','段階','回答数','正解数'],patterns.flatMap((pattern,kind)=>stages.map((stage,index)=>{
    const row = data[kind+':'+index];
    return [pattern,stage,row?.attempts??0,row?.correct??0];
   }))));
 }
 const game=catalog.find(game=>game.id==='fractionCalculationInput');
 if (!game) return;
 const status=node('p','集計中…');
 panelNode.append(node('h3',game.name),status);
 api.call('admin:fraction-calculation-analysis').then(result=>{
  if (!status.isConnected) return;
  status.replaceWith(table(['出題','回答数','正解数','正答率'],
   [['たし算',result.addTotal,result.addCorrect],['ひき算',result.subtractTotal,result.subtractCorrect]]
    .map(([label,total,correct])=>[label,total,correct,total ? Math.round(100*correct/total)+'%' : '—'])));
 }).catch(error=>{status.textContent=errorText(error)});
}
const analysisButton=$('analysisTab');
if (analysisButton) analysisButton.hidden=!(cfg?.mode==='preview' && cfg.managedVisibilityGameIds?.includes('fractionCalculationInput'));
function draw(){for(const b of document.querySelectorAll('[data-tab]'))b.setAttribute('aria-current',String(b.dataset.tab===active));({players:nicknameTab,campaigns:campaignTab,notices:noticeTab,availability:availabilityTab,analysis:analysisTab})[active]()}
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{active=b.dataset.tab;draw()});
$('passwordLogin').onsubmit=async e=>{e.preventDefault();try{api=await client();await api.login($('adminPassword').value);await refresh()}catch(err){$('loginError').textContent=errorText(err)}};
$('logout').onclick=async()=>{await api?.logout();lock()};
try{api=await client();api.watch(user=>{if(user)void refresh();else lock()})}catch(err){lock();$('loginError').textContent=errorText(err)}


function worldFlagsSettings(host){
 const settings=window.ManabiWorldFlagsPreview;if(!settings)return;
 const published=settings.status()==='published';
 host.append(node('p','世界の国旗マスター！：確認用の公開・キャンペーン設定はこのブラウザーのみです。'));
 host.append(table(['確認用ゲーム','現在の状態','個別変更'],[['世界の国旗マスター！',statusLabels[settings.status()],btn(published?'非公開にする':'このブラウザーで公開する',()=>ask('確認用公開設定','このブラウザーの公開状態を変更します。',()=>settings.setPublished(!published)))]]));
 host.append(btn('社会ポイント2倍（1時間）',()=>ask('確認用キャンペーン','1時間だけ2倍にします。',()=>settings.setCampaign(true))),btn('2倍キャンペーンを終了',()=>ask('確認用キャンペーン','2倍を終了します。',()=>settings.setCampaign(false))));
}

function compassSettings(host){const settings=window.ManabiCompassDirectionsPreview;if(!settings)return;const published=settings.status()==='published';host.append(node('h3','方角マスター！'),table(['確認用ゲーム','現在の状態','個別変更'],[['方角マスター！',statusLabels[settings.status()],btn(published?'非公開にする':'このブラウザーで公開する',()=>ask('確認用公開設定','このブラウザーの公開状態を変更します。',()=>settings.setPublished(!published)))]]),btn('社会ポイント2倍（1時間）',()=>ask('確認用キャンペーン','1時間だけ2倍にします。',()=>settings.setCampaign(true))),btn('2倍キャンペーンを終了',()=>ask('確認用キャンペーン','2倍を終了します。',()=>settings.setCampaign(false))))}
