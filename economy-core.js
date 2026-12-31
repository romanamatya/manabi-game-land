(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.ManabiEconomyCore=factory()})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const heikouPair = (() => {
 const epsilon = 1e-9;
 const unit = degrees => [Math.cos(degrees*Math.PI/180), Math.sin(degrees*Math.PI/180)];
 const cross = (a,b) => a[0]*b[1]-a[1]*b[0];
 function geometry(p) {
  const {id, tilt, offsets, bearings} = p || {};
  if(typeof id !== 'string' || !/^heikou-[a-z0-9-]{1,70}$/.test(id)
    || !Number.isInteger(tilt) || Math.abs(tilt)>10
    || !Array.isArray(offsets) || offsets.length!==4
    || offsets.some((v,i)=>!Number.isInteger(v)||Math.abs(v)>342||(i&&v-offsets[i-1]<175))
    || !Array.isArray(bearings) || bearings.length!==4
    || bearings.some(v=>!Number.isInteger(v)||v<60||v>120)) throw Error('invalid-question');
  const transversal = {point:[440,215], direction:unit(tilt)};
  const lines = offsets.map((offset,i)=>({
   point:transversal.point.map((v,k)=>v+offset*transversal.direction[k]),
   direction:unit(tilt+bearings[i]),
  }));
  const pairs = [];
  for(let i=0;i<4;i++)for(let j=i+1;j<4;j++){
   const a=lines[i],b=lines[j];
   if(Math.abs(cross(a.direction,b.direction))>epsilon)continue;
   if(Math.abs(cross(a.direction,b.point.map((v,k)=>v-a.point[k])))<=epsilon)throw Error('duplicate-line');
   pairs.push([i,j]);
  }
  if(pairs.length!==1)throw Error('invalid-answer-count');
  return {prompt:{id,tilt,offsets:[...offsets],bearings:[...bearings]},transversal,lines,answer:pairs[0]};
 }
 return {epsilon,geometry};
})();
const subjects=['japanese','math','social','science','english'];
const games={missingAlphabet:'english',keisan:'math','pref-name':'social','pref-place':'social',alphabet:'english',kotowaza:'japanese',distribution:'math',distribution2:'math',exchangeAssociation:'math',parallelPair:'math'};
games.worldFlags='social';games.compassDirections='social';games.modifierWords='japanese';games.connectingWords='japanese';games.keisanSummary='math';games.multiplicationProperties='math';games.shapeExpressions='math';games.suichoku='math';games.verticalParallel='math';games.quadrilateral='math';games.heikouPair='math';games.shikakkeSecrets='math';games.fractionBasics='math';games.fractionTransform='math';games.fractionTransformInput='math';games.metalHeat='science';games.fractionCompare='math';games.fractionCalculationInput='math';games.changePatterns='math';games.secondTermReviewLearn='math';games.secondTermReviewHard='math';
const shikakkeQuestions = Object.freeze([
  { id: 'diagonals', text: '2本の対角線が必ず垂直に交わる図形は？', answers: ['rhombus','square'] },
  { id: 'adjacent', text: 'となり合う辺が必ず垂直に交わる図形は？', answers: ['square','rectangle'] },
  { id: 'twoPairs', text: '向かい合う2組の辺が必ず平行になる図形は？', answers: ['parallelogram','rhombus','square','rectangle'] },
  { id: 'onePair', text: '向かい合う1組だけの辺が必ず平行になる図形は？', answers: ['trapezoid'] },
  { id: 'rightAngles', text: '4つの角が必ず直角になる図形は？', answers: ['square','rectangle'] },
  { id: 'equalSides', text: '2本の対角線が必ず垂直に交わり、4つの辺の長さが必ず等しい図形は？', answers: ['rhombus','square'] },
].map(question => Object.freeze({ ...question, answers: Object.freeze(question.answers) })));
const catalog=[{"id":"icon-005","number":5,"name":"アイコン No.005","kind":"icon","image":"assets/avatars/icon_005.png","price":100,"subject":null},{"id":"icon-006","number":6,"name":"アイコン No.006","kind":"icon","image":"assets/avatars/icon_006.png","price":100,"subject":null},{"id":"icon-007","number":7,"name":"アイコン No.007","kind":"icon","image":"assets/avatars/icon_007.png","price":100,"subject":null},{"id":"icon-008","number":8,"name":"アイコン No.008","kind":"icon","image":"assets/avatars/icon_008.png","price":100,"subject":null},{"id":"icon-009","number":9,"name":"アイコン No.009","kind":"icon","image":"assets/avatars/icon_009.png","price":100,"subject":null},{"id":"icon-010","number":10,"name":"アイコン No.010","kind":"icon","image":"assets/avatars/icon_010.png","price":100,"subject":null},{"id":"icon-011","number":11,"name":"アイコン No.011","kind":"icon","image":"assets/avatars/icon_011.png","price":100,"subject":null},{"id":"icon-012","number":12,"name":"アイコン No.012","kind":"icon","image":"assets/avatars/icon_012.png","price":100,"subject":null},{"id":"icon-013","number":13,"name":"アイコン No.013","kind":"icon","image":"assets/avatars/icon_013.png","price":100,"subject":null},{"id":"icon-014","number":14,"name":"アイコン No.014","kind":"icon","image":"assets/avatars/icon_014.png","price":100,"subject":null},{"id":"icon-015","number":15,"name":"アイコン No.015","kind":"icon","image":"assets/avatars/icon_015.png","price":100,"subject":null},{"id":"icon-016","number":16,"name":"アイコン No.016","kind":"icon","image":"assets/avatars/icon_016.png","price":100,"subject":null},{"id":"icon-017","number":17,"name":"アイコン No.017","kind":"icon","image":"assets/avatars/icon_017.png","price":200,"subject":null},{"id":"icon-018","number":18,"name":"アイコン No.018","kind":"icon","image":"assets/avatars/icon_018.png","price":200,"subject":null},{"id":"icon-019","number":19,"name":"アイコン No.019","kind":"icon","image":"assets/avatars/icon_019.png","price":200,"subject":null},{"id":"icon-021","number":21,"name":"アイコン No.021","kind":"icon","image":"assets/avatars/icon_021.png","price":200,"subject":null},{"id":"icon-022","number":22,"name":"アイコン No.022","kind":"icon","image":"assets/avatars/icon_022.png","price":200,"subject":null},{"id":"icon-023","number":23,"name":"アイコン No.023","kind":"icon","image":"assets/avatars/icon_023.png","price":200,"subject":null},{"id":"icon-024","number":24,"name":"アイコン No.024","kind":"icon","image":"assets/avatars/icon_024.png","price":200,"subject":null},{"id":"icon-025","number":25,"name":"アイコン No.025","kind":"icon","image":"assets/avatars/icon_025.png","price":200,"subject":null},{"id":"icon-026","number":26,"name":"アイコン No.026","kind":"icon","image":"assets/avatars/icon_026.png","price":300,"subject":null},{"id":"icon-027","number":27,"name":"アイコン No.027","kind":"icon","image":"assets/avatars/icon_027.png","price":300,"subject":null},{"id":"icon-028","number":28,"name":"アイコン No.028","kind":"icon","image":"assets/avatars/icon_028.png","price":300,"subject":null},{"id":"icon-029","number":29,"name":"アイコン No.029","kind":"icon","image":"assets/avatars/icon_029.png","price":300,"subject":null},{"id":"icon-030","number":30,"name":"アイコン No.030","kind":"icon","image":"assets/avatars/icon_030.png","price":300,"subject":null},{"id":"icon-031","number":31,"name":"アイコン No.031","kind":"icon","image":"assets/avatars/icon_031.png","price":300,"subject":null},{"id":"icon-032","number":32,"name":"アイコン No.032","kind":"icon","image":"assets/avatars/icon_032.png","price":300,"subject":null}];
catalog.push(...[{"id": "frame-01", "number": 1, "name": "ゴールドリング", "kind": "frame", "image": "assets/frames/frame_01.png", "price": 50, "subject": "math", "iconScale": 0.677734375}, {"id": "frame-02", "number": 2, "name": "ブルーダブルリング", "kind": "frame", "image": "assets/frames/frame_02.png", "price": 50, "subject": "social", "iconScale": 0.673828125}, {"id": "frame-03", "number": 3, "name": "ブロンズリング", "kind": "frame", "image": "assets/frames/frame_03.png", "price": 50, "subject": "english", "iconScale": 0.681640625}, {"id": "frame-04", "number": 4, "name": "レインボーリング", "kind": "frame", "image": "assets/frames/frame_04.png", "price": 50, "subject": "japanese", "iconScale": 0.681640625}, {"id": "frame-05", "number": 5, "name": "ネイビーリング", "kind": "frame", "image": "assets/frames/frame_05.png", "price": 50, "subject": "science", "iconScale": 0.65234375}, {"id": "frame-06", "number": 6, "name": "桜", "kind": "frame", "image": "assets/frames/frame_06.png", "price": 150, "subject": "japanese", "iconScale": 0.70703125}, {"id": "frame-07", "number": 7, "name": "葉っぱ", "kind": "frame", "image": "assets/frames/frame_07.png", "price": 150, "subject": "science", "iconScale": 0.693359375}, {"id": "frame-08", "number": 8, "name": "星", "kind": "frame", "image": "assets/frames/frame_08.png", "price": 150, "subject": "math", "iconScale": 0.6953125}, {"id": "frame-09", "number": 9, "name": "リボン", "kind": "frame", "image": "assets/frames/frame_09.png", "price": 150, "subject": "english", "iconScale": 0.75}, {"id": "frame-10", "number": 10, "name": "ハート", "kind": "frame", "image": "assets/frames/frame_10.png", "price": 150, "subject": "social", "iconScale": 0.68359375}, {"id": "frame-11", "number": 11, "name": "王冠", "kind": "frame", "image": "assets/frames/frame_11.png", "price": 300, "subject": "social", "iconScale": 0.66796875}, {"id": "frame-12", "number": 12, "name": "クリスタル", "kind": "frame", "image": "assets/frames/frame_12.png", "price": 300, "subject": "math", "iconScale": 0.63671875}, {"id": "frame-13", "number": 13, "name": "月と星", "kind": "frame", "image": "assets/frames/frame_13.png", "price": 300, "subject": "english", "iconScale": 0.650390625}, {"id": "frame-14", "number": 14, "name": "翼", "kind": "frame", "image": "assets/frames/frame_14.png", "price": 300, "subject": "science", "iconScale": 0.68359375}, {"id": "frame-15", "number": 15, "name": "虹と雲", "kind": "frame", "image": "assets/frames/frame_15.png", "price": 300, "subject": "japanese", "iconScale": 0.703125}]);
const limitedRewards=[{"id": "icon-022", "number": 22, "name": "ふくろう", "game": "keisan", "subject": "math", "at": 20, "title": "計算博士", "field": "bestStreak", "image": "assets/avatars/icon_022.png", "limited": true}, {"id": "icon-031", "number": 31, "name": "ドラゴン", "game": "pref-name", "subject": "social", "at": 47, "title": "全国制覇", "field": "prefNameBestStreak", "image": "assets/avatars/icon_031.png", "limited": true}, {"id": "icon-010", "number": 10, "name": "ライオン", "game": "pref-place", "subject": "social", "at": 47, "title": "日本地図王", "field": "prefPlaceBestStreak", "image": "assets/avatars/icon_010.png", "limited": true}, {"id": "icon-032", "number": 32, "name": "ユニコーン", "game": "alphabet", "subject": "english", "at": 26, "title": "アルファベットマスター", "field": "alphabetBestStreak", "image": "assets/avatars/icon_032.png", "limited": true}];
limitedRewards.push({"id":"icon-023","number":23,"name":"小鳥","game":"kotowaza","subject":"japanese","at":20,"title":"飛ぶ鳥を落とす勢い","displayTitle":"飛ぶ鳥を落とす いきおい","field":"kotowazaBestStreak","image":"assets/avatars/icon_023.png","limited":true});
limitedRewards.push({id:'icon-007',number:7,name:'スター',game:'distribution',subject:'math',at:25,title:'数式の覇者',displayTitle:'数式の はしゃ',field:'distributionBestStreak',image:'assets/avatars/icon_007.png',limited:true});
const limitedFrames=[{id:'frame-11',number:11,name:'王冠',game:'distribution',subject:'math',at:25,title:'数式の覇者',displayTitle:'数式の はしゃ',field:'distributionBestStreak',image:'assets/frames/frame_11.png',iconScale:0.66796875,limited:true,kind:'limited-frame'}];
limitedRewards.push({"id": "limited-keisanSummary-pumpkin-ghost", "name": "かぼちゃゴースト", "game": "keisanSummary", "subject": "math", "at": 30, "title": "計算のきまりマスター", "field": "keisanSummaryBestStreak", "image": "assets/limited_icon_pumpkin_ghost.png", "limited": true});limitedFrames.push({"id": "limited-keisanSummary-halloween-night", "name": "ハロウィンナイトフレーム", "game": "keisanSummary", "subject": "math", "at": 30, "title": "計算のきまりマスター", "field": "keisanSummaryBestStreak", "image": "assets/limited_frame_halloween_night.png", "limited": true, "kind": "limited-frame", "iconScale": 0.64});
const titleFrameRewards=[{id:'frame-14',number:14,name:'翼',game:'pref-name',subject:'social',at:30,title:'日本の達人',field:'prefNameBestStreak'}];
const retiredFrame=catalog.find(i=>i.id==='frame-11');retiredFrame.kind='limited-frame';retiredFrame.price=null;retiredFrame.subject='math';
for(const reward of limitedRewards){const item=catalog.find(p=>p.id===reward.id);if(item)item.kind='limited-icon'}
catalog.push({id:'genki-kun',name:'げんきくん',kind:'icon',image:'assets/avatars/genki-kun.png',price:500,subject:'math',achievement:'changePatterns:25'});
catalog.push({id:'manabi-dragon',name:'まなびドラゴン',kind:'icon',image:'assets/avatars/manabi_dragon.png',price:500,subject:'math',achievement:'secondTermReviewLearn:25'},{id:'math-dragon',name:'算数ドラゴン',kind:'icon',image:'assets/avatars/math_dragon.png',price:1000,subject:'math',achievement:'secondTermReviewHard:25'});
function achievementEligible(item,record={},wallet={owned:[]}){if(!item?.achievement)return true;if(item.id==='genki-kun')return !!genkiEligible(record,wallet);return !!(wallet.owned?.includes(item.id)||record.rewardUnlocked===true||Number(record.best)>=25||Array.isArray(record.titles)&&record.titles.includes(item.achievement))}
function genkiEligible(record={},wallet={owned:[]}){
 return wallet.owned?.includes('genki-kun') || record.genkiUnlocked===true || Number(record.best)>=25 || (Array.isArray(record.titles)&&record.titles.includes('changePatterns:25'));
}
if(globalThis.ManabiChristmas)catalog.push(...globalThis.ManabiChristmasCore.PRODUCTS);
if(globalThis.MANABI_ENV?.environment==='production'){catalog.push(...[{id:'newyear2027-fuku-sheep',name:'福ひつじ',kind:'icon',image:'assets/newyear2027/fuku-sheep.webp',price:500,subject:null,newyearReward:'fuku'},{id:'newyear2027-golden-sheep',name:'黄金の羊武者',kind:'icon',image:'assets/newyear2027/golden-sheep.webp',price:500,subject:null,newyearReward:'sugoroku'}]);games.newyear2027Bonus='math';}
const freeIcons=['cat','rabbit','penguin','robot'];
function dayKey(ms=Date.now()){return new Date(ms+9*3600000).toISOString().slice(0,10)}
function initial(){return {version:1,balances:Object.fromEntries(subjects.map(s=>[s,0])),owned:[],daily:{date:'',games:{}},legacy:{math:0,social:0,english:0},migrationVersion:0}}
function hasClaimed(wallet,id){return Array.isArray(wallet?.claimed)&&wallet.claimed.includes(id)}
function checkWallet(w){if(!w||w.version!==1||!w.balances||!Array.isArray(w.owned))throw Error('invalid-wallet');for(const s of subjects)if(!Number.isSafeInteger(w.balances[s])||w.balances[s]<0)throw Error('invalid-wallet');return w}
function reward(wallet,game,correct,day,policy={multiplier:1,cap:50}){checkWallet(wallet);if(!games[game])throw Error('unknown-game');const w=structuredClone(wallet);if(w.daily.date!==day)w.daily={date:day,games:{}};const used=w.daily.games[game]||0;if(!Number.isInteger(used)||used<0||used>100)throw Error('invalid-daily');if(!((policy.multiplier===1||policy.multiplier===2)&&policy.cap===50))throw Error('invalid-campaign-policy');const granted=correct?Math.max(0,Math.min(policy.multiplier,50-used)):0;w.daily.games[game]=used+granted;w.balances[games[game]]+=granted;if(!Number.isSafeInteger(w.balances[games[game]]))throw Error('invalid-wallet');return {wallet:w,granted,used:used+granted}}
function newyearBonus(wallet,n,key,day){checkWallet(wallet);const event=globalThis.ManabiNewYear;if(!event?.enabled()||!event.chestEligible(n)||key!==event.key())throw Error('not-eligible');const id=key+':'+n,receipts=wallet.newyearChestClaims||[];if(!Array.isArray(receipts))throw Error('invalid-wallet');if(receipts.includes(id))return {wallet,granted:0,already:true};let next=wallet,granted=0;for(let i=0;i<5;i++){const r=reward(next,'newyear2027Bonus',true,day);next=r.wallet;granted+=r.granted}next.newyearChestClaims=[...receipts,id];return {wallet:next,granted,already:false}}
function purchase(wallet,item,subject,eligible=false){checkWallet(wallet);if(item?.newyearReward){const event=globalThis.ManabiNewYear,p=event?.PRODUCTS.find(p=>p.id===item.id&&p.newyearReward===item.newyearReward&&p.price===item.price);if(!p||!event.eligible(p.newyearReward))throw Error('not-for-sale');}if(item?.seasonal&&(!globalThis.ManabiChristmas?.shopOpen()||!globalThis.ManabiChristmasCore.PRODUCTS.some(p=>p.id===item.id&&p.price===item.price&&p.price>0)))throw Error('not-for-sale');if(['genki-kun','manabi-dragon','math-dragon'].includes(item?.id)){const verified=catalog.find(p=>p.id===item.id);if(!eligible||subject!=='math'||item.price!==verified.price)throw Error('not-for-sale');}if(!item||!['icon','frame'].includes(item.kind)||!Number.isSafeInteger(item.price)||item.price<=0||!subjects.includes(subject))throw Error('not-for-sale');if(!Object.values(games).includes(subject))throw Error('subject-unavailable');if(wallet.owned.includes(item.id))throw Error('already-owned');if(wallet.balances[subject]<item.price)throw Error('insufficient-points');const w=structuredClone(wallet);w.balances[subject]-=item.price;w.owned.push(item.id);return w}
function priority(s){const ids=s.o.map((_,i)=>i).filter(i=>s.l<0||(i>=s.l&&i<s.r));return ids.find(i=>s.o[i]>=2)??ids[0]??-1}
function reduce(s,i){const n=[...s.n],o=[...s.o],op=o[i];const v=op===0?n[i]+n[i+1]:op===1?n[i]-n[i+1]:op===2?n[i]*n[i+1]:n[i]/n[i+1];n.splice(i,2,v);o.splice(i,1);let l=s.l,r=s.r;if(l>=0){if(i>=l&&i<r){r--;if(l===r){l=-1;r=-1}}else if(i<l){l--;r--}}return {n,o,l,r}}
const prefectures='北海道 青森県 岩手県 宮城県 秋田県 山形県 福島県 茨城県 栃木県 群馬県 埼玉県 千葉県 東京都 神奈川県 新潟県 富山県 石川県 福井県 山梨県 長野県 岐阜県 岡山県 広島県 山口県 徳島県 香川県 愛媛県 高知県 福岡県 佐賀県 長崎県 熊本県 大分県 宮崎県 鹿児島県 沖縄県 静岡県 愛知県 三重県 滋賀県 京都府 大阪府 兵庫県 奈良県 和歌山県 鳥取県 島根県'.split(' ');
const kotowazaAnswers={"k001":"七転び八起き","k002":"急がば回れ","k003":"ちりも積もれば山となる","k004":"石の上にも三年","k005":"さるも木から落ちる","k006":"転ばぬ先のつえ","k007":"花よりだんご","k008":"馬の耳にねんぶつ","k009":"ねこにこばん","k010":"二とを追う者は、一とをもえず","k011":"一石二鳥","k012":"灯台下暗し","k013":"雨ふって地固まる","k014":"負けるが勝ち","k015":"口はわざわいの元","k016":"うそつきはどろぼうの始まり","k017":"百聞は一見にしかず","k018":"ぜんは急げ","k019":"案ずるよりうむがやすし","k020":"のうある たかは つめをかくす","k021":"三人よれば、もんじゅの知え","k022":"笑う門には福来る","k023":"好きこそ物の上手なれ","k024":"早起きは三文の徳","k025":"後かい先に立たず","k026":"井の中のかわず大海を知らず","k027":"出るくいは打たれる","k028":"のれんにうでおし","k029":"楽あれば苦あり","k030":"鉄は熱いうちに打て","k031":"目を丸くする","k032":"耳がいたい","k033":"鼻が高い","k034":"顔が広い","k035":"頭をひねる","k036":"首を長くする","k037":"手を焼く","k038":"足がぼうになる","k039":"はらを立てる","k040":"むねをなで下ろす","k041":"かたを落とす","k042":"口が軽い","k043":"口がかたい","k044":"目がない","k045":"耳をすます","k046":"水に流す","k047":"油を売る","k048":"道草を食う","k049":"さじを投げる","k050":"ねこをかぶる","k051":"歯が立たない","k052":"身に付く","k053":"板につく","k054":"気が合う","k055":"息が合う","k056":"気が散る","k057":"心をおどらせる","k058":"目に入れてもいたくない","k059":"手にあせをにぎる","k060":"足を引っぱる"};
function parallelPrompt(p){
 if(!p||typeof p.id!=='string'||p.id.length>100||!Array.isArray(p.lines)||p.lines.length!==7)throw Error('invalid-question');
 const lines=p.lines.map(l=>{for(const q of [l?.start,l?.end])if(!q||!Number.isSafeInteger(q.x)||!Number.isSafeInteger(q.y)||q.x<0||q.x>1200||q.y<0||q.y>680)throw Error('invalid-question');if(l.start.x===l.end.x&&l.start.y===l.end.y)throw Error('invalid-question');return {start:{...l.start},end:{...l.end}}});
 let pairs=0;for(let i=0;i<7;i++)for(let j=i+1;j<7;j++){const a=lines[i],b=lines[j],dx=a.end.x-a.start.x,dy=a.end.y-a.start.y,ex=b.end.x-b.start.x,ey=b.end.y-b.start.y;if(dx*ey-dy*ex===0){if((b.start.x-a.start.x)*dy-(b.start.y-a.start.y)*dx===0)throw Error('invalid-question');pairs++}}
 if(pairs!==1)throw Error('invalid-question');return {id:p.id,lines};
}
function missingAlphabetPrompt(value) {
 const {id,lower,start,missingIndex,sequence,choices,correctIndex}=value||{};
 if(typeof id!=='string'||id.length>80||typeof lower!=='boolean'||
    !Number.isInteger(start)||start<0||start>22||
    !Number.isInteger(missingIndex)||missingIndex<0||missingIndex>3||
    !Array.isArray(sequence)||sequence.length!==4||
    !Array.isArray(choices)||choices.length!==4||
    !Number.isInteger(correctIndex)||correctIndex<0||correctIndex>3)throw Error('invalid-question');
 const alphabet=Array.from({length:26},(_,i)=>String.fromCharCode((lower?97:65)+i));
 const answer=alphabet[start+missingIndex];
 const expected=Array.from({length:4},(_,i)=>i===missingIndex?'□':alphabet[start+i]);
 if(sequence.some((letter,i)=>letter!==expected[i])||new Set(choices).size!==4||
    choices.some(letter=>!alphabet.includes(letter)||Math.abs(alphabet.indexOf(letter)-(start+missingIndex))>4)||
    choices[correctIndex]!==answer||id!==[lower?'l':'u',start,missingIndex].join('-'))throw Error('invalid-question');
 return {id,lower,start,missingIndex,sequence:expected,choices:[...choices],answer,correctIndex};
}
// Integer geometry is shared by the quiz and economy, including queued awards on other pages.
function lineQuizAnswers(question) {
 const {relation,count,reference,lines}=question||{};
 if(!['parallel','perpendicular'].includes(relation)||![1,2].includes(count)||
    !Number.isInteger(reference)||reference<0||reference>=7||!Array.isArray(lines)||lines.length!==7)
  throw Error('invalid-question');
 const integer=(value,max)=>Number.isSafeInteger(value)&&Math.abs(value)<=max;
 if(!lines.every(line=>line&&integer(line.x,640)&&integer(line.y,440)&&
    integer(line.dx,3)&&integer(line.dy,3)&&(line.dx||line.dy)))throw Error('invalid-question');
 const answers=[];
 for(let i=0;i<7;i++)for(let j=i+1;j<7;j++){
  const a=lines[i],b=lines[j],cross=a.dx*b.dy-a.dy*b.dx,dot=a.dx*b.dx+a.dy*b.dy;
  if(cross===0&&a.dx*(b.y-a.y)-a.dy*(b.x-a.x)===0)throw Error('duplicate-line');
  if((i===reference||j===reference)&&(relation==='parallel'?cross===0:dot===0))
   answers.push(i===reference?j:i);
 }
 if(answers.length!==count)throw Error('invalid-answer-count');
 return answers;
}
function lineQuizPrompt(p) {
 if(typeof p?.id!=='string'||!p.id||p.id.length>100)throw Error('invalid-question');
 lineQuizAnswers(p);
 const {id,relation,count,reference,lines}=p;
 return {id,relation,count,reference,lines:lines.map(({x,y,dx,dy})=>({x,y,dx,dy}))};
}
// Keep the problem self-contained so the shared points outbox can replay it from any page.
function quadrilateralPrompt(p){
 const id=p?.id;
 const match=typeof id==='string'&&/^quad-(p|r)-(length|angle)-(\d{1,2})-(\d{1,2})-(\d{2,3})-([0-3])-([a-zA-Z0-9-]{1,48})$/.exec(id);
 if(!match)throw Error('invalid-question');
 const [,shape,kind,uRaw,vRaw,angleRaw,targetRaw]=match;
 const u=Number(uRaw),v=Number(vRaw),angle=Number(angleRaw),target=Number(targetRaw);
 if(u<5||u>18||v<5||v>18||(shape==='r'?u!==v:u===v)
   || !((angle>=42&&angle<=78)||(angle>=102&&angle<=138)))throw Error('invalid-question');
 const values=kind==='length'?[u,v,u,v]:[angle,180-angle,angle,180-angle];
 return {id,shape,kind,u,v,angle,target,values,answer:values[target]};
}
function fractionAnswer(prompt) {
 const {type,n,k,a,b,options}=prompt||{};
 const integer=(value,min,max)=>Number.isInteger(value)&&value>=min&&value<=max;
 const between=(value,min,max)=>{if(!integer(value,min,max))throw Error('invalid-fraction-question');};
 const ratio=x=>x+'/'+n;
 between(n,3,10);
 switch(type){
  case 'reverseTape': case 'reversePizza':
   between(n,3,8);between(k,1,2*n-1);return String(k);
  case 'readTape': case 'readPizza':
   between(n,3,8);between(k,1,n-1);return ratio(k);
  case 'unit':
   between(n,3,8);between(k,2,n+2);return ratio(k);
  case 'line':
   between(n,3,6);between(k,1,2*n-1);return ratio(k);
  case 'toFraction': case 'toDecimal':
   between(n,10,10);between(k,1,9);
   return type==='toFraction'?ratio(k):(k/10).toFixed(1);
  case 'add':
   between(n,3,9);between(a,1,n-1);between(b,1,n-a);return ratio(a+b);
  case 'subtract':
   between(n,3,9);between(a,2,n);between(b,1,a-1);return ratio(a-b);
  case 'compare': case 'one': {
   between(n,3,type==='compare'?9:7);
   between(k,1,2*n-1);
   if(!Array.isArray(options)||options.length!==4||new Set(options).size!==4||
      !options.every(value=>typeof value==='string'&&/^[1-9][0-9]?\/[3-9]$/.test(value)&&value.endsWith('/'+n)))throw Error('invalid-fraction-question');
   const tops=options.map(value=>Number(value.split('/')[0]));
   if(type==='one'){
    if(k<n||tops.filter(top=>k===n?top===n:top>n).length!==1)throw Error('invalid-fraction-question');
    return ratio(tops.find(top=>k===n?top===n:top>n));
   }
   if(k===Math.max(...tops)||k===Math.min(...tops))return ratio(k);
   throw Error('invalid-fraction-question');
  }
  default:throw Error('invalid-fraction-question');
 }
}
function fractionTransformAnswer({type, n, k} = {}, input = false) {
 if (!Number.isInteger(n) || n < 2 || n > (input ? 9 : 10) || !Number.isInteger(k)
     || k < (input ? n : 2 * n) || k >= 10 * n) throw Error('invalid-fraction-conversion');
 const whole = Math.floor(k / n), remainder = k % n;
 if (type === 'improperToInteger' && remainder === 0) return String(whole);
 if (type === 'mixedToImproper' && remainder > 0) return k + '/' + n;
 if (type === 'improperToMixed' && remainder > 0) return whole + 'と' + remainder + '/' + n;
 throw Error('invalid-fraction-conversion');
}
function fractionComparisonPrompt(prompt) {
 const {left, right} = prompt || {};
 const valid = pair => Array.isArray(pair) && pair.length === 2 && pair.every(Number.isInteger)
   && pair[1] >= 2 && pair[1] <= 10 && pair[0] > 0 && pair[0] < pair[1];
 if (!valid(left) || !valid(right) || (left[0] === right[0] && left[1] === right[1])) throw Error('invalid-question');
 return {left:[...left], right:[...right]};
}
function fractionCalculationPrompt(prompt) {
 const {operation, d, left, right} = prompt || {};
 if (!['add','subtract'].includes(operation) || !Number.isInteger(d) || d < 2 || d > 9
   || ![left, right].every(value => Number.isInteger(value) && value > 0 && value <= 3 * d)
   || (operation === 'subtract' && left < right)) throw Error('invalid-question');
 return {operation, d, left, right};
}
function fractionCalculationCorrect(prompt, answer) {
 const {operation, d, left, right} = fractionCalculationPrompt(prompt);
 const units = operation === 'add' ? left + right : left - right;
 const remainder = units % d;
 if (remainder === 0) return answer === String(units / d);
 if (answer === units + '/' + d) return true;
 return units > d && answer === Math.floor(units / d) + 'と' + remainder + '/' + d;
}
function changePatternsPrompt(prompt) {
 const {kind, amount, target, stage, first} = prompt || {};
 if (![0, 1, 2].includes(kind) || !Number.isInteger(amount) || !Number.isInteger(target)
   || target < 6 || target > 14 || amount < 2 || amount > 23
   || (kind === 0 ? amount <= target : amount > (kind === 1 ? 8 : 6))) throw Error('invalid-question');
 if(stage!==undefined){
   if(![0,1,2,3].includes(stage)||!Number.isInteger(first)||first<1||first>5||(kind===2&&first!==1)||target<first+5||target>first+9)throw Error('invalid-question');
   return {kind,amount,target,stage,first};
 }
 return {kind, amount, target};
}
function canonicalPrompt(game,p){if(game==='compassDirections'){if(!globalThis.ManabiCompassDirectionsQuestions)throw Error('compass-model-unavailable');return globalThis.ManabiCompassDirectionsQuestions.canonicalPrompt(p);}if(game==='worldFlags'){if(!globalThis.ManabiWorldFlagsQuestions)throw Error('world-flags-model-unavailable');return globalThis.ManabiWorldFlagsQuestions.canonicalPrompt(p);}if(game==='modifierWords'){if(!globalThis.ManabiModifierWordsQuestions)throw Error('modifier-words-model-unavailable');return globalThis.ManabiModifierWordsQuestions.canonicalPrompt(p);}if(game==='connectingWords'){if(!globalThis.ManabiConnectingWordsQuestions)throw Error('connecting-words-model-unavailable');return globalThis.ManabiConnectingWordsQuestions.canonicalPrompt(p);}if(['secondTermReviewLearn','secondTermReviewHard'].includes(game)){const q=globalThis.ManabiSecondTermQuestions?.makeQuestion(p);if(!q||p.hard!==(game==='secondTermReviewHard'))throw Error('invalid-review-question');return q.prompt;}if(game==='changePatterns')return changePatternsPrompt(p);if(game==='fractionCalculationInput')return fractionCalculationPrompt(p);if(game==='fractionCompare')return fractionComparisonPrompt(p);if(game==='metalHeat'){globalThis.ManabiMetalHeatQuestions.answer(p);return {type:p.type,variant:p.variant};}if(game==='fractionTransform'||game==='fractionTransformInput'){fractionTransformAnswer(p,game==='fractionTransformInput');return {type:p.type,n:p.n,k:p.k};}if(game==='fractionBasics'){fractionAnswer(p);const {type,n,k,a,b,options}=p;return {type,n,k,a,b,options:[...options]};}if(game==='shikakkeSecrets'){if(!shikakkeQuestions.some(q=>q.id===p?.questionId))throw Error('invalid-shikakke-question');return {questionId:p.questionId};}if(game==='heikouPair')return heikouPair.geometry(p).prompt;if(game==='quadrilateral')return quadrilateralPrompt(p);if(game==='verticalParallel')return lineQuizPrompt(p);if(game==='missingAlphabet')return missingAlphabetPrompt(p);if(game==='parallelPair')return parallelPrompt(p);if(game==='suichoku'){const angles=[0,15,-15,30,-30],deltas=[-30,-15,0,15,30],modes=['cross','tee','gap'];if(!p||typeof p.id!=='string'||p.id.length>100||!angles.includes(p.baselineAngle)||!Array.isArray(p.candidates)||p.candidates.length!==5||!Number.isInteger(p.correctIndex)||p.correctIndex<0||p.correctIndex>4)throw Error('invalid-question');const indexes=new Set(),usedDeltas=new Set(),perpendicular=[];for(const c of p.candidates){if(!c||!Number.isInteger(c.index)||c.index<0||c.index>4||indexes.has(c.index)||!deltas.includes(c.delta)||usedDeltas.has(c.delta)||!modes.includes(c.mode))throw Error('invalid-question');indexes.add(c.index);usedDeltas.add(c.delta);const a=p.baselineAngle*Math.PI/180,b=(p.baselineAngle+90+c.delta)*Math.PI/180;if(Math.abs(Math.cos(a)*Math.cos(b)+Math.sin(a)*Math.sin(b))<1e-9)perpendicular.push(c.index)}if(indexes.size!==5||perpendicular.length!==1||perpendicular[0]!==p.correctIndex)throw Error('invalid-question');return {id:p.id,baselineAngle:p.baselineAngle,candidates:p.candidates.map(c=>({index:c.index,delta:c.delta,mode:c.mode})),correctIndex:p.correctIndex};}if(game==='keisanSummary'){if(!p||typeof p.id!=='string'||p.id.length>100||typeof p.expected!=='boolean')throw Error('invalid-question');return {id:p.id,expected:p.expected};}if(game==='multiplicationProperties'||game==='shapeExpressions'){let answer;const id=p?.id;if(typeof id!=='string')throw Error('invalid-question');if(game==='multiplicationProperties'&&id.startsWith('mp2-')){const m=/^mp2-([2-9])-([2-9])-(1|2|3|10|100)-(1|2|3|10|100)-([01])$/.exec(id);if(!m)throw Error('invalid-question');const [a,b,fa,fb,mode]=m.slice(1).map(Number),ratio=fa*fb;const valid=(fa===1||fb===1)&&[2,3,10,100].includes(ratio)||(fa===10&&fb===10);if(!valid||(ratio===2&&a*b>30)||(ratio===3&&a*b>20&&a*b!==30))throw Error('invalid-question');return {id,answer:mode?ratio:a*b*ratio}}if(game==='multiplicationProperties'){const m=/^m-([2-9])-([2-9])-([0-4])-([01])$/.exec(id);if(!m)throw Error('invalid-question');const [a,b,type,side]=m.slice(1).map(Number);if(type===1&&side===1)throw Error('invalid-question');const k=type===2?100:type===4?2+(a+b)%8:10,fa=type===1||side===0?k:1,fb=type===1||(type===3&&side===0)||side===1?k:1;answer=type===3?fa*fb:a*b*fa*fb;}else{const m=/^s-([2-7])-([2-7])-(lr|tb)-([1-6])-([hv])-([hv])$/.exec(id);if(!m)throw Error('invalid-question');const rows=Number(m[1]),cols=Number(m[2]),cut=Number(m[4]);if(cut>=(m[3]==='lr'?cols:rows))throw Error('invalid-question');const sizes=m[3]==='lr'?[[cut,rows],[cols-cut,rows]]:[[cols,cut],[cols,rows-cut]],pairs=sizes.map(([w,h],i)=>m[5+i]==='h'?[w,h]:[h,w]);if(pairs.some(([a,b])=>a<2||b<2||a===b))throw Error('invalid-question');answer=pairs.map(pair=>pair.join('×')).join('＋');}return {id,answer}}if(game==='distribution2'||game==='exchangeAssociation'){if(!p||typeof p.id!=='string'||p.id.length>80)throw Error('invalid-question');return p;}if(game==='distribution'){if(!p||![97,98,99,101,102,103,104,105].includes(p.n)||!Number.isInteger(p.m)||p.m<2||p.m>9)throw Error('invalid-question');return {n:p.n,m:p.m}}if(game==='kotowaza'){if(typeof p!=='string'||!Object.hasOwn(kotowazaAnswers,p))throw Error('invalid-question');return p}if(game==='alphabet'){if(typeof p!=='string'||!(/^[A-Z]$/).test(p))throw Error('invalid-question');return p}if(game==='pref-name'||game==='pref-place'){if(!prefectures.includes(p))throw Error('invalid-question');return p}if(game!=='keisan'||!p||!Array.isArray(p.n)||!Array.isArray(p.o)||p.n.length!==4||p.o.length!==3||!p.n.every(n=>Number.isInteger(n)&&n>=1&&n<=12)||!p.o.every(n=>Number.isInteger(n)&&n>=0&&n<=3)||!p.o.some(n=>n<2)||!p.o.some(n=>n>=2))throw Error('invalid-question');if(!((p.l===-1&&p.r===-1)||(Number.isInteger(p.l)&&Number.isInteger(p.r)&&p.l>=0&&p.r<4&&p.r>p.l&&p.r-p.l<=2)))throw Error('invalid-question');const clean={n:[...p.n],o:[...p.o],l:p.l,r:p.r};let s=clean;while(s.o.length){s=reduce(s,priority(s));if(!s.n.every(n=>Number.isInteger(n)&&n>=0&&n<=999))throw Error('invalid-question')}return clean}
function correct(game,p,answer){if(game==='compassDirections')return globalThis.ManabiCompassDirectionsQuestions?.grade(p,answer)===true;if(game==='worldFlags')return globalThis.ManabiWorldFlagsQuestions?.grade(p,answer)===true;if(game==='modifierWords')return globalThis.ManabiModifierWordsQuestions?.grade(p,answer)===true;if(game==='connectingWords')return globalThis.ManabiConnectingWordsQuestions?.grade(p,answer)===true;if(['secondTermReviewLearn','secondTermReviewHard'].includes(game)){try{return globalThis.ManabiSecondTermQuestions.grade(globalThis.ManabiSecondTermQuestions.makeQuestion(canonicalPrompt(game,p)),answer).status==='correct'}catch{return false}}
 if (game === 'changePatterns') {
   try {
     const {kind, amount, target, stage, first} = changePatternsPrompt(p);
     if(stage!==undefined){
       const slope=kind===0?-1:kind===1?1:amount,intercept=kind===2?0:amount;
       const problem={kind,slope,intercept,target,answer:slope*target+intercept,table:Array.from({length:5},(_,i)=>[first+i,slope*(first+i)+intercept])};
       return globalThis.ManabiChangePatternsQuestions?.gradeStage(problem,stage,answer)==='correct';
     }
     return answer === (kind === 0 ? amount - target : kind === 1 ? target + amount : target * amount);
   } catch { return false; }
 }
 if(game==='fractionCalculationInput'){try{return fractionCalculationCorrect(p,answer);}catch{return false;}}
 if(game==='metalHeat'){try{return answer===globalThis.ManabiMetalHeatQuestions.answer(p);}catch{return false;}}
 if (game === 'fractionCompare') {
  try {
   const {left:[a,b], right:[c,d]} = fractionComparisonPrompt(p);
   const difference = a * d - c * b;
   return answer === (difference < 0 ? '＜' : difference > 0 ? '＞' : '＝');
  } catch { return false; }
 }
 if(game==='fractionTransform'||game==='fractionTransformInput'){try{return answer===fractionTransformAnswer(p,game==='fractionTransformInput');}catch{return false;}}
 if(game==='fractionBasics'){try{return answer===fractionAnswer(p);}catch{return false;}}
 if(game==='shikakkeSecrets'){
  const expected=shikakkeQuestions.find(q=>q.id===p?.questionId)?.answers;
  const selected=answer?.selection;
  return !!expected && Array.isArray(selected) && selected.length===expected.length && expected.every(id=>selected.includes(id));
 }
 if(game==='heikouPair'){
  try{const {answer:pair}=heikouPair.geometry(p),chosen=answer?.selection;return Array.isArray(chosen)&&chosen.length===2&&pair.every(i=>chosen.includes(i));}
  catch{return false;}
 }
 if(game==='quadrilateral'){
  try{return answer?.number===quadrilateralPrompt(p).answer;}catch{return false;}
 }
 if(game==='verticalParallel'){
 try{const expected=lineQuizAnswers(p),chosen=answer?.selection;return Array.isArray(chosen)&&chosen.length===expected.length&&expected.every(i=>chosen.includes(i));}
 catch{return false;}
}if(game==='missingAlphabet'){try{return answer?.choice===missingAlphabetPrompt(p).answer}catch{return false}}if(game==='parallelPair'){try{const q=parallelPrompt(p),a=answer?.selection;if(!Array.isArray(a)||a.length!==2||!a.every(i=>Number.isInteger(i)&&i>=0&&i<7)||a[0]===a[1])return false;const [x,y]=a.map(i=>q.lines[i]);return (x.end.x-x.start.x)*(y.end.y-y.start.y)===(x.end.y-x.start.y)*(y.end.x-y.start.x)}catch{return false}}if(game==='suichoku')return answer?.choice===p.correctIndex;if(game==='keisanSummary')return p.expected===true&&answer?.completed===true;if(game==='multiplicationProperties'||game==='shapeExpressions')return answer?.choice===p.answer;if(game==='distribution2'){if(!answer||(!Array.isArray(answer.expression)&&(!answer.ok||!Array.isArray(answer.first))))return false;const text=(answer.expression||answer.first).join('').replaceAll('＋','+').replaceAll('－','-');const pair='('+p.a+p.op+p.b+')',rev='('+p.b+'+'+p.a+')';return [pair+'×'+p.c,p.c+'×'+pair,...(p.op==='+'?[rev+'×'+p.c,p.c+'×'+rev]:[])].includes(text)&&(Array.isArray(answer.expression)||answer.answer===(p.op==='+'?p.a+p.b:p.a-p.b)*p.c)}if(game==='exchangeAssociation')return answer?.choice===p.correct;if(game==='distribution'){try{canonicalPrompt(game,p)}catch{return false}return !!answer&&answer.split===p.n-100&&answer.method==='distributed'}if(game==='kotowaza')return Object.hasOwn(kotowazaAnswers,p)&&answer===kotowazaAnswers[p];if(game==='alphabet')return answer===p.toLowerCase();if(game==='pref-name'||game==='pref-place')return answer===p;if(game!=='keisan'||!Array.isArray(answer)||answer.length!==3)return false;let s=p;for(const i of answer){if(i!==priority(s))return false;s=reduce(s,i)}return s.o.length===0}
return {subjects,games,catalog,limitedRewards,limitedFrames,titleFrameRewards,freeIcons,dayKey,initial,checkWallet,hasClaimed,reward,newyearBonus,purchase,genkiEligible,achievementEligible,lineQuizAnswers,heikouPair,shikakkeQuestions,canonicalPrompt,correct};
});
