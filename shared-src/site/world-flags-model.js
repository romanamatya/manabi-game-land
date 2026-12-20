export const GAME='worldFlags';
const regions=[
['アジア','AF:アフガニスタン AM:アルメニア AZ:アゼルバイジャン BH:バーレーン BD:バングラデシュ BT:ブータン BN:ブルネイ KH:カンボジア CN:中国 CY:キプロス GE:ジョージア IN:インド ID:インドネシア IR:イラン IQ:イラク IL:イスラエル JP:日本 JO:ヨルダン KZ:カザフスタン KW:クウェート KG:キルギス LA:ラオス LB:レバノン MY:マレーシア MV:モルディブ MN:モンゴル MM:ミャンマー NP:ネパール KP:北朝鮮 OM:オマーン PK:パキスタン PS:パレスチナ PH:フィリピン QA:カタール SA:サウジアラビア SG:シンガポール KR:韓国 LK:スリランカ SY:シリア TJ:タジキスタン TH:タイ TL:東ティモール TR:トルコ TM:トルクメニスタン AE:アラブ首長国連邦 UZ:ウズベキスタン VN:ベトナム YE:イエメン'],
['ヨーロッパ','AL:アルバニア AD:アンドラ AT:オーストリア BY:ベラルーシ BE:ベルギー BA:ボスニア・ヘルツェゴビナ BG:ブルガリア HR:クロアチア CZ:チェコ DK:デンマーク EE:エストニア FI:フィンランド FR:フランス DE:ドイツ GR:ギリシャ HU:ハンガリー IS:アイスランド IE:アイルランド IT:イタリア LV:ラトビア LI:リヒテンシュタイン LT:リトアニア LU:ルクセンブルク MT:マルタ MD:モルドバ MC:モナコ ME:モンテネグロ NL:オランダ MK:北マケドニア NO:ノルウェー PL:ポーランド PT:ポルトガル RO:ルーマニア RU:ロシア SM:サンマリノ RS:セルビア SK:スロバキア SI:スロベニア ES:スペイン SE:スウェーデン CH:スイス UA:ウクライナ GB:イギリス VA:バチカン'],
['アフリカ','DZ:アルジェリア AO:アンゴラ BJ:ベナン BW:ボツワナ BF:ブルキナファソ BI:ブルンジ CV:カーボベルデ CM:カメルーン CF:中央アフリカ TD:チャド KM:コモロ CG:コンゴ共和国 CD:コンゴ民主共和国 CI:コートジボワール DJ:ジブチ EG:エジプト GQ:赤道ギニア ER:エリトリア SZ:エスワティニ ET:エチオピア GA:ガボン GM:ガンビア GH:ガーナ GN:ギニア GW:ギニアビサウ KE:ケニア LS:レソト LR:リベリア LY:リビア MG:マダガスカル MW:マラウイ ML:マリ MR:モーリタニア MU:モーリシャス MA:モロッコ MZ:モザンビーク NA:ナミビア NE:ニジェール NG:ナイジェリア RW:ルワンダ ST:サントメ・プリンシペ SN:セネガル SC:セーシェル SL:シエラレオネ SO:ソマリア ZA:南アフリカ SS:南スーダン SD:スーダン TZ:タンザニア TG:トーゴ TN:チュニジア UG:ウガンダ ZM:ザンビア ZW:ジンバブエ'],
['北アメリカ','AG:アンティグア・バーブーダ BS:バハマ BB:バルバドス BZ:ベリーズ CA:カナダ CR:コスタリカ CU:キューバ DM:ドミニカ国 DO:ドミニカ共和国 SV:エルサルバドル GD:グレナダ GT:グアテマラ HT:ハイチ HN:ホンジュラス JM:ジャマイカ MX:メキシコ NI:ニカラグア PA:パナマ KN:セントクリストファー・ネービス LC:セントルシア VC:セントビンセント及びグレナディーン諸島 TT:トリニダード・トバゴ US:アメリカ'],
['南アメリカ','AR:アルゼンチン BO:ボリビア BR:ブラジル CL:チリ CO:コロンビア EC:エクアドル GY:ガイアナ PY:パラグアイ PE:ペルー SR:スリナム UY:ウルグアイ VE:ベネズエラ'],
['オセアニア','AU:オーストラリア FJ:フィジー KI:キリバス MH:マーシャル諸島 FM:ミクロネシア連邦 NR:ナウル NZ:ニュージーランド PW:パラオ PG:パプアニューギニア WS:サモア SB:ソロモン諸島 TO:トンガ TV:ツバル VU:バヌアツ']
];
export const REGIONS=regions.map(r=>r[0]);
export const COUNTRIES=Object.freeze(regions.flatMap(([region,list])=>list.split(' ').map(pair=>{const [code,name]=pair.split(':');return Object.freeze({code,name,region})})));
export const BY_CODE=Object.fromEntries(COUNTRIES.map(c=>[c.code,c]));
export const BASIC='JP US CN KR GB FR DE IT BR AU CA IN'.split(' ');
export const FAMOUS=[...BASIC,...'ES MX TH VN PH EG TR CH SE AR NZ RU'.split(' ')];
const similar=['AU NZ','FR IT MX','CN VN','DE EG','JP KR','CH TR','IN TH RU','GB AU NZ','AR SE','CA JP','ES EG','PH US','BR IN'];
const avoid=['TD RO','ID MC','NL LU','IE CI']; // very similar or reversed flags, avoid ambiguous challenge distractors
const hints={JP:'白い背景の真ん中に赤い丸があるよ。',US:'星と赤・白のしま模様があるよ。',CN:'赤い背景に大きな星と4つの小さな星があるよ。',KR:'赤と青の丸と、四すみに黒い線があるよ。',GB:'赤・白・青の線が重なっているよ。',FR:'左から青・白・赤の3色だよ。',DE:'上から黒・赤・黄色の3色だよ。',IT:'左から緑・白・赤の3色。ピザで有名な国だね。',BR:'緑の背景に黄色いひし形と青い丸があるよ。',AU:'青い背景にイギリスの国旗と白い星があるよ。',CA:'真ん中にカエデの葉があるよ。',IN:'オレンジ・白・緑の3色で、真ん中に青い車輪のような模様があるよ。',ES:'赤と黄色の横じまで、左寄りに紋章があるよ。',MX:'緑・白・赤の3色で、真ん中にワシの紋章があるよ。',TH:'赤・白・青の横じま。真ん中の青が太いよ。',VN:'赤い背景に黄色い星が1つあるよ。',PH:'青と赤の横じま、白い三角形に太陽と星があるよ。',EG:'赤・白・黒の横じまの真ん中に金色のワシがあるよ。',TR:'赤い背景に白い月と星があるよ。',CH:'赤い四角の真ん中に白い十字があるよ。',SE:'青い背景に黄色い十字があるよ。',AR:'水色・白・水色の横じまに太陽があるよ。',NZ:'青い背景にイギリスの国旗と赤い星があるよ。',RU:'上から白・青・赤の横じまだよ。'};
export function hint(code){return hints[code]||BY_CODE[code].region+'にある国だよ。'}
export function shuffle(list,rng=Math.random){let a=[...list];for(let i=a.length-1;i>0;i--){let j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
export function scope(level){return level===4?COUNTRIES.map(c=>c.code):level===1?BASIC:FAMOUS}
export function question(code,level,rng=Math.random){
 const pool=scope(level),blocked=new Set(avoid.filter(g=>g.split(' ').includes(code)).flatMap(g=>g.split(' ')));
 const candidates=pool.filter(c=>c!==code&&!blocked.has(c));
 const near=similar.filter(g=>g.split(' ').includes(code)).flatMap(g=>g.split(' ')).filter(c=>candidates.includes(c));
 const preferred=level===3?[...new Set(near)]:[];
 const far=level===1?candidates.filter(c=>!near.includes(c)):candidates;
 const others=[...shuffle(preferred,rng),...shuffle(far.filter(c=>!preferred.includes(c)),rng),...shuffle(candidates,rng)];
 return {code,choices:shuffle([code,...[...new Set(others)].slice(0,3)],rng),level};
}
export function createDeck(level,weak={},rng=Math.random,last=null,used=[]){
 let remaining=shuffle(scope(level).filter(c=>!used.includes(c)),rng);
 return {next(){if(level===4&&!remaining.length)return null;if(!remaining.length)remaining=shuffle(scope(level),rng);let candidates=remaining.filter(c=>c!==last);if(!candidates.length&&level!==4){remaining=shuffle(scope(level),rng);candidates=remaining.filter(c=>c!==last)}if(!candidates.length)candidates=remaining;
 // In practice, give difficult countries up to four times the weight without excluding others.
 let code;if(level===4)code=candidates[0];else{const all=scope(level).filter(c=>c!==last),weighted=all.flatMap(c=>Array(remaining.includes(c)?1+Math.min(3,Number(weak[c])||0):Math.min(3,Number(weak[c])||0)).fill(c));code=weighted.length?weighted[Math.floor(rng()*weighted.length)]:candidates[0]}
 remaining=remaining.filter(c=>c!==code);last=code;return question(code,level,rng)}};
}
export function canonicalPrompt(p){if(!p||!scope(p.level).includes(p.code)||!Array.isArray(p.choices)||p.choices.length!==4||new Set(p.choices).size!==4||!p.choices.includes(p.code)||p.choices.some(c=>!scope(p.level).includes(c)))throw Error('invalid-world-flag');return {code:p.code,level:p.level,choices:[...p.choices]}}
export function grade(p,a){try{return canonicalPrompt(p).code===a}catch{return false}}

// Automatic progression: 12 basic flags, 12 additional flags, then 16 mixed questions.
export const GOAL=40;
export function practiceLevel(streak){return streak>=GOAL?null:streak>=24?3:streak>=12?2:1}
export function practiceQuestion(streak,seen=[],weak={},rng=Math.random,last=null){
 const level=practiceLevel(streak);if(!level)return null;
 const targets=level===1?BASIC:level===2?FAMOUS.filter(c=>!BASIC.includes(c)):FAMOUS;
 let available=targets.filter(c=>!seen.includes(c)&&c!==last);
 if(!available.length)available=targets.filter(c=>c!==last);
 const weighted=available.flatMap(c=>Array(1+Math.min(3,Math.max(0,Number(weak[c])||0))).fill(c));
 return question(weighted[Math.floor(rng()*weighted.length)],level,rng);
}
