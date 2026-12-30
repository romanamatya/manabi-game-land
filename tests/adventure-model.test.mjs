import test from 'node:test';
import assert from 'node:assert/strict';
import {unitsFor,unitProgress,subjectProgress,mapPosition,subjects} from '../shared-src/site/adventure-model.js';
const catalog=[{id:'keisan',subject:'math'},{id:'distribution',subject:'math'},{id:'fractionBasics',subject:'math'}];
const titles=[{at:3,earned:true},{at:5,earned:false}];
const row=(id,status,best,earned,ts=titles)=>({id,status,best,earned,total:2,titles:ts});
test('public-only unit and class completion; no false completion of empty unit',()=>{
 const units=unitsFor('math',catalog);assert.deepEqual(units.map(x=>x.id),['calculation','fractions']);
 const rows=[row('keisan','published',3,1),row('distribution','hidden',5,2),row('fractionBasics','published',0,0,titles.map(t=>({...t,earned:false})))];
 assert.equal(unitProgress(units[0],rows).state,'started');
 assert.equal(unitProgress(units[1],rows).state,'untried');
 assert.equal(subjectProgress('math',catalog,rows).total,2);
 const complete=rows.map(g=>({...g,best:5,earned:2,titles:titles.map(t=>({...t,earned:true}))}));
 assert.equal(subjectProgress('math',catalog,complete).crown,true);
 assert.equal(subjectProgress('math',catalog,[]).crown,false);
});
test('highest title clear and all titles distinction; future catalog entry',()=>{
 const unit=unitsFor('math',catalog)[0];
 assert.equal(unitProgress(unit,[row('keisan','published',5,1,[{at:3,earned:false},{at:5,earned:true}])]).state,'cleared');
 assert.equal(unitsFor('japanese',[{id:'future',subject:'japanese',name:'新単元'}])[0].games[0],'future');
 assert.equal(mapPosition(10).x>mapPosition(9).x,true);
 assert.equal(mapPosition(0).y,mapPosition(2).y);
 assert.equal(subjects.length,5);
});
