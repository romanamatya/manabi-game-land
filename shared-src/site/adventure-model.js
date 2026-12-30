// Read-only adventure presentation. Game IDs and award thresholds stay in the existing catalog.
export const subjects = Object.freeze([
 ['japanese','国語','japanese.html',0,'#b92e57'],['math','算数','math.html',1,'#2166be'],
 ['social','社会','social.html',2,'#c47716'],['science','理科','science.html',3,'#188558'],
 ['english','外国語','language.html',4,'#794db9']
].map(([id,name,page,art,color])=>({id,name,page,art,color})));
export const units = Object.freeze({
 math:[
 ['calculation','計算のきまり','math-calculation.html',5,['keisan','distribution','distribution2','exchangeAssociation','multiplicationProperties','shapeExpressions','keisanSummary']],
 ['geometry','四角形・垂直と平行','math-geometry.html',6,['suichoku','parallelPair','verticalParallel','quadrilateral','heikouPair','shikakkeSecrets']],
 ['fractions','分数','math-fractions.html',7,['fractionBasics','fractionTransform','fractionTransformInput','fractionCompare','fractionCalculationInput']],
 ['change-patterns','変わり方調べ','math-change-patterns.html',8,['changePatterns']],
 ['second-term','2学期のまとめ','math-second-term.html',9,['secondTermReviewLearn','secondTermReviewHard']]],
 japanese:[['idioms','ことわざ・慣用句','japanese.html?unit=idioms',10,['kotowaza']],['connect','二つのことがらをつなぐ言葉','japanese.html?unit=connect',10,['connectingWords']],['modifier','修飾語','japanese.html?unit=modifier',10,['modifierWords']]],
 social:[['prefectures','都道府県','social.html?unit=prefectures',11,['pref-name','pref-place']],['flags','世界の国旗','social.html?unit=flags',11,['worldFlags']],['directions','方角','social.html?unit=directions',11,['compassDirections']]],
 science:[['heat','もののあたたまり方','science.html?unit=heat',12,['metalHeat']]],
 english:[['alphabet','アルファベット','language.html?unit=alphabet',13,['alphabet','missingAlphabet']]]
});
export function unitsFor(subject,catalog=[]){
 const known=new Set(catalog.map(g=>g.id)), configured=(units[subject]||[]).map(([id,name,page,art,games])=>({id,name,page,art,games:games.filter(id=>known.has(id))})).filter(u=>u.games.length);
 // Future catalog entries without explicit unit metadata remain reachable.
 const assigned=new Set(configured.flatMap(u=>u.games));
 const missing=catalog.filter(g=>g.subject===subject&&!assigned.has(g.id));
 for(const g of missing)configured.push({id:g.id,name:g.name,page:subjects.find(s=>s.id===subject).page+'?unit='+encodeURIComponent(g.id),art:subject==='math'?5:subject==='japanese'?10:subject==='social'?11:subject==='science'?12:13,games:[g.id]});
 return configured;
}
export function unitProgress(unit,rows){
 const games=rows.filter(g=>unit.games.includes(g.id)&&g.status==='published');
 const attempted=games.some(g=>g.best>0||g.earned>0||g.attempted===true);
 const cleared=games.length>0&&games.every(g=>g.total>0&&g.titles.some(t=>t.at===Math.max(...g.titles.map(t=>t.at))&&t.earned));
 const complete=cleared&&games.every(g=>g.earned===g.total);
 return {...unit,games:games.map(g=>g.id),earned:games.reduce((n,g)=>n+g.earned,0),total:games.reduce((n,g)=>n+g.total,0),state:complete?'complete':cleared?'cleared':attempted?'started':'untried',cleared,complete};
}
export function subjectProgress(subject,catalog,rows){
 const available=unitsFor(subject,catalog).map(u=>unitProgress(u,rows)).filter(u=>u.games.length);
 const done=available.filter(u=>u.cleared).length;
 return {done,total:available.length,crown:available.length>0&&done===available.length,units:available};
}
export function mapPosition(index){return {x:150+index*245,y:index%2===0?125:355}}
