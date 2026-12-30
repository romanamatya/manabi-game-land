(() => {
 const env=window.MANABI_ENV, config=window.MANABI_BACKEND_CONFIG;
 if(env?.preview!==true||config?.expectedProjectId!=='manabi-game-landcheck'||new URL(location.href).searchParams.has('adminTest')||window.ManabiPreviewVisibilityTest)return;
 const settings=window.ManabiPublicSettings;if(!settings)return;
 // Snapshot of the 31 normal game IDs registered on the live production root.
 // Isolated confirmation only: do not access production Firebase or change its visibility.
 const ids=new Set(['keisan','pref-name','pref-place','alphabet','missingAlphabet','distribution','distribution2','exchangeAssociation','kotowaza','multiplicationProperties','shapeExpressions','suichoku','verticalParallel','parallelPair','keisanSummary','quadrilateral','heikouPair','shikakkeSecrets','fractionBasics','fractionTransform','fractionTransformInput','metalHeat','fractionCompare','fractionCalculationInput','changePatterns','secondTermReviewLearn','secondTermReviewHard','connectingWords','modifierWords','worldFlags','compassDirections']);
 const snapshot={exists:()=>true,data:()=>({status:'published'}),metadata:{fromCache:false}};
 window.ManabiPublicSettings=Object.freeze({...settings,subscribeGame(id,receive,reject){if(!ids.has(id))return settings.subscribeGame(id,receive,reject);receive(snapshot);return Promise.resolve(()=>{});}});
})();
