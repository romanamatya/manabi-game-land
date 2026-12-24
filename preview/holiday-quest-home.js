import {available,readState} from './holiday-quest-storage.js?v=b8325d22db68';
const rewards=[['bingo','クリスマスビンゴ','bingo/complete_owl.png'],['spirit','雪のせいれい','spirit/00_egg.png']];
function refresh(){
 const entry=document.getElementById('christmasEntry');
 if(!entry)return;
 const group=entry.querySelector('.santa-delivery-rewards,.xmas-rewards-pair');
 if(!available()){entry.querySelectorAll('[data-holiday-home]').forEach(x=>x.remove());entry.classList.remove('holiday-four-rewards');return;}
 if(!group)return;
 entry.classList.add('holiday-four-rewards');
 let earned=false;try{earned=readState().rewards.includes('spirit-complete')}catch{}
 for(const [mode,label,asset] of rewards){
  let item=group.querySelector('[data-holiday-home="'+mode+'"]');
  if(!item){
   item=document.createElement('span');item.className='xmas-entry-reward holiday-home-reward';item.dataset.holidayHome=mode;
   const im=document.createElement('img');im.alt=label;
   const caption=document.createElement('span');caption.textContent=label;
   item.append(im,caption);group.append(item);
  }
  const path='assets/holiday-quest/'+(mode==='spirit'&&earned?'spirit/03_final.png':asset);
  if(item.querySelector('img').getAttribute('src')!==path)item.querySelector('img').src=path;
 }
}
refresh();window.addEventListener('pageshow',refresh);window.addEventListener('storage',refresh);
setInterval(refresh,500);
