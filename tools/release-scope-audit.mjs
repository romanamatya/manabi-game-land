#!/usr/bin/env node
// Read-only release risk classifier. This does NOT grant deploy permissions.
import {execFileSync} from 'node:child_process';

export function classify(files) {
  const categories = {rules:[], identityOrData:[], deployment:[], productionSite:[], previewOrAssets:[], other:[]};
  for (const file of files) {
    if (/^(firebase\/|\.firebaserc$)/.test(file) || /\.rules$/.test(file)) categories.rules.push(file);
    else if (/^(environments\/|shared-src\/site\/(data-contract|firebase-|player-|economy|storage-|spark-auth|management-|public-|account-|profile-)|(?:firebase-store|player-sync|legacy-player|economy-core|spark-auth|management-store)\.)/.test(file)) categories.identityOrData.push(file);
    else if (/^(\.github\/|tools\/(build-site|site-environment|release-|firestore-rules|update-preview)|package(-lock)?\.json$)/.test(file)) categories.deployment.push(file);
    else if (/^(games\/|assets\/|index\.html$|math-[^/]+\.html$|(?:[a-z0-9-]+)\.(?:js|css|html)$)/i.test(file)) categories.productionSite.push(file);
    else if (/^(preview\/|shared-src\/site\/|tests\/|docs\/)/.test(file)) categories.previewOrAssets.push(file);
    else categories.other.push(file);
  }
  const needsSecurityReview = categories.rules.length > 0 || categories.identityOrData.length > 0 || categories.deployment.length > 0 || categories.other.length > 0;
  return {files:files.length,categories,needsSecurityReview,autoPublishEligible:false,
    reason:needsSecurityReview
      ? 'Rules, authentication, data, deployment or unclassified files require explicit review.'
      : 'Static scope alone does not authorize publication; runtime and site provenance checks are required.'};
}

if (process.argv[1] && import.meta.url === new URL('file://' + process.argv[1]).href) {
  const base = process.env.RELEASE_BASE_SHA;
  const head = process.env.RELEASE_HEAD_SHA;
  if (!/^[0-9a-f]{40}$/.test(base||'') || !/^[0-9a-f]{40}$/.test(head||'')) {
    console.error('A verified base SHA and head SHA are required.'); process.exit(2);
  }
  const names = execFileSync('git',['diff','--name-only','--diff-filter=ACDMRT',base+'...'+head],{encoding:'utf8'})
    .split('\n').filter(Boolean);
  const report = classify(names);
  console.log(JSON.stringify(report,null,2));
  if (process.env.GITHUB_STEP_SUMMARY) {
    const {appendFileSync} = await import('node:fs');
    appendFileSync(process.env.GITHUB_STEP_SUMMARY,
      '## Release risk classification (read-only)\n\n'+
      '| Scope | Changed files |\n|---|---:|\n'+
      Object.entries(report.categories).map(([k,v])=>'| '+k+' | '+v.length+' |').join('\n')+
      '\n\n**Automatic production publish: disabled.** '+report.reason+'\n');
  }
}
