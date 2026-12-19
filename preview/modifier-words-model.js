// Human-authored bunsetsu and their direct dependency. No random word combination.
export const GAME='modifierWords';
export const TYPES=Object.freeze(['すぐ後ろ','一つ離れた言葉','二つ以上離れた言葉','別の修飾語']);
const CUES={color:'何の色を表しているのかな？',size:'何の大きさを表しているのかな？',number:'何の数を表しているのかな？',shape:'何の形を表しているのかな？',quality:'どんなものかを説明しているのかな？',manner:'どのようにしたのかな？',time:'いつしたことなのかな？',place:'どこで何をしたのかな？',degree:'どの言葉の程度を表しているのかな？',destination:'どこへ何をしたのかな？',object:'何をしたのかな？'};
const REASONS={color:'色',size:'大きさ',number:'数',shape:'形',quality:'様子や特徴',manner:'動作の様子',time:'時',place:'場所',degree:'程度',destination:'行き先',object:'動作の対象'};
// [bunsetsu separated by |, red index, target index, relation]
const rows=[
[
['赤い|花が|庭に|さいている。',0,1,'color'],
['弟は|大きな|犬を|なでた。',1,2,'size'],
['机に|三つの|りんごを|置いた。',1,2,'number'],
['白い|雲が|空に|うかぶ。',0,1,'color'],
['妹が|丸い|石を|拾った。',1,2,'shape'],
['父は|新しい|本を|買った。',1,2,'quality'],
['校庭で|長い|なわを|見つけた。',1,2,'size'],
['青い|かばんを|姉が|持った。',0,1,'color'],
['友達と|小さな|船を|作った。',1,2,'size'],
['四本の|えんぴつを|箱に|入れた。',0,1,'number'],
['母が|温かい|スープを|作った。',1,2,'quality'],
['黄色い|花を|先生が|かざった。',0,1,'color'],
['公園に|高い|木が|ある。',1,2,'size'],
['弟が|部屋で|静かに|ねむる。',2,3,'manner'],
['兄が|道を|ゆっくり|歩いた。',2,3,'manner'],
['庭で|二羽の|すずめが|鳴いた。',1,2,'number'],
['古い|切手を|父が|集める。',0,1,'quality'],
['私は|四角い|紙を|折った。',1,2,'shape'],
['鳥が|細い|枝に|止まった。',1,2,'size'],
['おばあさんが|白い|ぼうしを|かぶった。',1,2,'color'],
['山に|美しい|花が|さく。',1,2,'quality'],
['五つの|星を|絵に|かいた。',0,1,'number'],
['兄が|厚い|本を|読んだ。',1,2,'size'],
['学校で|楽しい|話を|聞いた。',1,2,'quality'],
['妹は|赤い|リボンを|結んだ。',1,2,'color'],
['校門に|大きな|時計が|ある。',1,2,'size'],
['小さな|魚を|川で|見た。',0,1,'size'],
['お店で|甘い|おかしを|買った。',1,2,'quality'],
['父は|黒い|くつを|はいた。',1,2,'color'],
['二つの|箱を|弟が|運んだ。',0,1,'number']
],
[
['弟が|ゆっくり|坂道を|歩いた。',1,3,'manner'],
['白い|小さな|花が|さいた。',0,2,'color'],
['姉が|昨日|本を|借りた。',1,3,'time'],
['三つの|赤い|りんごを|食べた。',0,2,'number'],
['妹が|公園で|なわとびを|した。',1,3,'place'],
['大きな|青い|風船が|飛んだ。',0,2,'size'],
['父は|急いで|手紙を|書いた。',1,3,'manner'],
['黄色い|丸い|ボールを|買った。',0,2,'color'],
['兄が|朝|水を|飲んだ。',1,3,'time'],
['二本の|長い|なわを|買った。',0,2,'number'],
['友達が|静かに|本を|読んだ。',1,3,'manner'],
['赤い|小さな|花を|つんだ。',0,2,'color'],
['小さな|白い|犬が|ほえた。',0,2,'size'],
['母が|台所で|夕食を|作った。',1,3,'place'],
['丸い|白い|皿を|洗った。',0,2,'shape'],
['赤い|丸い|実が|なった。',0,2,'color'],
['弟が|さっき|絵を|かいた。',1,3,'time'],
['長い|黒い|ひもを|切った。',0,2,'size'],
['私は|丁ねいに|文字を|書いた。',1,3,'manner'],
['五羽の|白い|鳥が|飛んだ。',0,2,'number'],
['姉が|図書室で|本を|読んだ。',1,3,'place'],
['丸い|赤い|石を|拾った。',0,2,'shape'],
['先生が|大声で|名前を|呼んだ。',1,3,'manner'],
['青い|新しい|かばんを|買った。',0,2,'color'],
['兄が|ゆっくり|ドアを|開けた。',1,3,'manner'],
['四つの|小さな|皿を|並べた。',0,2,'number'],
['弟は|昨夜|星を|見た。',1,3,'time'],
['黄色い|細い|ひもを|切った。',0,2,'color'],
['白い|長い|ひもを|結んだ。',0,2,'color'],
['妹は|楽しそうに|歌を|歌った。',1,3,'manner']
],
[
['弟が|昨日|公園で|友達と|遊んだ。',1,4,'time'],
['母が|朝|台所で|ご飯を|作った。',1,4,'time'],
['ゆっくり|兄が|坂道を|歩いた。',0,3,'manner'],
['校庭で|児童が|元気に|走った。',0,3,'place'],
['三つの|小さな|赤い|りんごが|ある。',0,3,'number'],
['父が|昨夜|庭で|星を|見た。',1,4,'time'],
['静かに|弟が|本を|読んだ。',0,3,'manner'],
['図書室で|妹が|絵本を|読んだ。',0,3,'place'],
['白い|細い|長い|ひもを|買った。',0,3,'color'],
['今日|姉が|学校で|賞を|もらった。',0,4,'time'],
['ていねいに|友達が|文字を|書いた。',0,3,'manner'],
['川で|父が|魚を|つった。',0,3,'place'],
['丸い|赤い|大きな|風船が|飛んだ。',0,3,'shape'],
['明日|妹が|家で|絵を|かく。',0,4,'time'],
['急いで|兄が|駅へ|向かった。',0,3,'manner'],
['公園で|弟が|友達と|遊んだ。',0,3,'place'],
['二つの|新しい|青い|箱を|買った。',0,3,'number'],
['先生が|今朝|教室で|本を|読んだ。',1,4,'time'],
['はっきり|先生が|名前を|呼んだ。',0,3,'manner'],
['体育館で|児童が|なわとびを|した。',0,3,'place'],
['小さな|丸い|黄色い|実を|拾った。',0,3,'size'],
['弟が|午後|庭で|花を|うえた。',1,4,'time'],
['大切に|姉が|手紙を|しまった。',0,3,'manner'],
['家で|母が|ピアノを|ひいた。',0,3,'place'],
['四つの|白い|丸い|皿を|並べた。',0,3,'number'],
['兄が|昨日|台所で|皿を|洗った。',1,4,'time'],
['ゆっくり|祖父が|新聞を|読んだ。',0,3,'manner'],
['庭で|妹が|花を|植えた。',0,3,'place'],
['青い|大きな|丸い|ボールを|見つけた。',0,3,'color'],
['父が|明後日|家で|机を|直す。',1,4,'time']
],
[
['庭に|とても|大きな|木が|ある。',1,2,'degree'],
['公園に|とても|高い|木が|ある。',1,2,'degree'],
['妹は|とても|小さな|花を|見つけた。',1,2,'degree'],
['とても|長い|橋が|かかっている。',0,1,'degree'],
['教室に|かなり|古い|時計が|ある。',1,2,'degree'],
['とても|広い|公園が|ある。',0,1,'degree'],
['兄は|とても|重い|箱を|運んだ。',1,2,'degree'],
['とても|明るい|部屋で|読書した。',0,1,'degree'],
['川に|とても|細い|橋が|ある。',1,2,'degree'],
['とても|冷たい|水を|飲んだ。',0,1,'degree'],
['父は|とても|高い|山に|登った。',1,2,'degree'],
['とても|にぎやかな|町に|住んでいる。',0,1,'degree']
]
];
const clean=s=>s.replace(/[。！？]$/,'');
export const BANK=Object.freeze(rows.flatMap((group,kind)=>group.map(([line,modifier,target,relation],i)=>{
 const parts=Object.freeze(line.split('|').map(clean));
 return Object.freeze({id:kind+'-'+i,kind,parts,modifier,target,relation,answer:parts[target],text:parts.join('　')+'。'});
})));
const byId=new Map(BANK.map(q=>[q.id,q]));
export function canonicalPrompt(p){if(!p||!byId.has(p.id))throw Error('invalid-modifier-question');return {id:p.id};}
export function grade(p,answer){try{return byId.get(canonicalPrompt(p).id).answer===answer}catch{return false}}
function shuffle(xs,rng){const a=[...xs];for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
export function question(p,position=0,rng=Math.random){const r=byId.get(canonicalPrompt(p).id),choices=shuffle(r.parts.filter((_,i)=>i!==r.modifier&&i!==r.target),rng);choices.splice(position,0,r.answer);return {...r,prompt:{id:r.id},choices};}
export function hint(q,attempt){
 const red=q.parts[q.modifier],target=q.answer,reason=REASONS[q.relation];
 if(attempt===1)return {heading:'ヒント 1：考えてみよう',lines:['「'+red+'」は、'+CUES[q.relation]]};
 if(attempt===2)return {heading:'ヒント 2：つなげて読もう',lines:q.choices.map((w,i)=>'ABCD'[i]+'　'+red+' ＋ '+w)};
 return {heading:'ヒント 3：正しいつながり',lines:['「'+red+target+'」とつながるね。','「'+red+'」は「'+target+'」の'+reason+'をくわしく説明しているよ。']};
}
export function createDeck(rng=Math.random){
 let kinds=[],last=null;const queues=Array.from({length:4},()=>[]),positions={3:[],4:[]};
 return {next(){
  if(!kinds.length)kinds=shuffle([0,0,0,1,1,1,2,2,2,3],rng);
  const k=kinds.pop();if(!queues[k].length){queues[k]=shuffle(BANK.filter(q=>q.kind===k),rng);if(queues[k].at(-1)?.id===last)[queues[k][0],queues[k][queues[k].length-1]]=[queues[k].at(-1),queues[k][0]];}
  const row=queues[k].pop(),n=row.parts.length-1;if(!positions[n].length)positions[n]=shuffle(Array.from({length:n},(_,i)=>i),rng);
  last=row.id;return question(row,positions[n].pop(),rng);
 }};
}
