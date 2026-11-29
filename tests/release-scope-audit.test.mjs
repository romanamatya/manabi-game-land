import test from 'node:test';
import assert from 'node:assert/strict';
import {classify} from '../tools/release-scope-audit.mjs';

test('Firestore Rules change never becomes an unattended release',()=>{
 const r=classify(['firebase/production-fraction-input-visibility-candidate.rules']);
 assert.equal(r.needsSecurityReview,true);
 assert.equal(r.autoPublishEligible,false);
 assert.equal(r.categories.rules.length,1);
});
test('Authentication and environment configuration changes require review',()=>{
 const r=classify(['environments/production.json','shared-src/site/spark-auth.js']);
 assert.equal(r.categories.identityOrData.length,2);
 assert.equal(r.needsSecurityReview,true);
});
test('Workflow edits cannot self-authorize a release',()=>{
 const r=classify(['.github/workflows/full-test.yml']);
 assert.equal(r.categories.deployment.length,1);
 assert.equal(r.autoPublishEligible,false);
});
test('Game-only changes remain not automatically authorized until runtime checks exist',()=>{
 const r=classify(['shared-src/site/games/newgame.html','shared-src/site/newgame.js','tests/newgame.test.mjs']);
 assert.equal(r.needsSecurityReview,false);
 assert.equal(r.autoPublishEligible,false);
});
test('Unknown files fail closed',()=>{
 const r=classify(['unexpected/configuration']);
 assert.equal(r.needsSecurityReview,true);
 assert.equal(r.categories.other.length,1);
});
