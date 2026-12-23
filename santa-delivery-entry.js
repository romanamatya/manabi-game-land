import {eventAvailable,getDelivery} from './santa-delivery-storage.js';
const entry=document.getElementById('deliveryEntry');
function update(){entry.hidden=!eventAvailable();if(!entry.hidden){let n=0;try{n=getDelivery().correct.length}catch{}entry.textContent='サンタのプレゼント配達　'+n+'/100問　限定アイコンをゲット！'}}
update();setInterval(update,250);window.addEventListener('pageshow',update);document.addEventListener('visibilitychange',update);
