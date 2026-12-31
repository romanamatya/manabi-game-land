const event=window.ManabiNewYear;
function draw(){
 const prev=document.getElementById('newyearEntry');if(!event?.available()){prev?.remove();return}
 if(prev)return;
 const a=document.createElement('a');a.id='newyearEntry';a.href='newyear.html';a.className='ny-entry';const img=document.createElement('img');img.src='assets/newyear2027/fuku-sheep.webp';img.alt='';const label=document.createElement('strong');label.textContent='お正月広場';const img2=document.createElement('img');img2.src='assets/newyear2027/golden-sheep.webp';img2.alt='';a.append(img,label,img2);
 const adventure=document.querySelector('.adventure-event'),grid=document.querySelector('.subject-grid');if(adventure)adventure.append(a);else if(grid)grid.after(a);else document.querySelector('main')?.append(a);
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>queueMicrotask(draw),{once:true});else queueMicrotask(draw);
window.addEventListener('pageshow',draw);setInterval(draw,30000);
