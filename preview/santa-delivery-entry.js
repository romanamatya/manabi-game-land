import {active,KEY,readState} from './santa-delivery-model.js?v=8c475e86fc9c';
const entry=document.getElementById('deliveryEntry');function update(){entry.hidden=!(window.MANABI_ENV?.preview&&active());if(!entry.hidden){let n=0;try{n=readState(window.ManabiPointStorage.getItem(KEY)).correct.length}catch{}entry.textContent='サンタのプレゼント配達　'+n+'/100問　限定アイコンをゲット！'}}update();setInterval(update,1000);
