import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const expected=new Map([
 [3,'金ぞくルーキー'],
 [5,'ねつのハンター'],
 [10,'金ぞくマスター'],
 [15,'伝熱の達人'],
 [25,'金ぞくの覇王'],
]);
function metalTitles(file) {
 const sandbox={window:{ManabiProfileCatalog:[]}};
 vm.runInNewContext(fs.readFileSync(file,'utf8'),sandbox,{timeout:2000});
 const game=sandbox.window.ManabiProfileCatalog.find(game=>game.id==='metalHeat');
 assert.ok(game,'metalHeat catalog entry must exist');
 return game.titles;
}
test('metal heat titles and legacy achievement IDs remain stable in source and preview',()=>{
 for(const file of ['shared-src/site/profile-catalog.js','preview/profile-catalog.js']){
  const titles=metalTitles(file);
  assert.equal(titles.length,5);
  for(const t of titles){
   assert.equal(t.name,expected.get(t.at),file+': '+t.at);
   assert.equal(t.id,'metalHeat:'+t.at);
   assert.equal(t.image,'assets/metal-heat-titles/'+t.at+'.svg');
  }
 }
});
