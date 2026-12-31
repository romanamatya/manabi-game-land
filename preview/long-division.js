import {createDivisionPlan,createDivisionState,divisionHint} from './long-division-model.js?v=952221b5c080';
const e=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n};
export function mountLongDivision(host,n,d,{onComplete,canInput=()=>true}={}){
 const href=new URL('./long-division.css',import.meta.url).href;
 if(!document.querySelector('link[data-long-division]')){const link=e('link');link.rel='stylesheet';link.href=href;link.dataset.longDivision='';document.head.append(link)}
 const plan=createDivisionPlan(n,d),state=createDivisionState(plan),wrap=e('section','ld-widget'),grid=e('div','ld-grid'),controls=e('div','ld-controls'),label=e('p','ld-instruction'),buffer=e('output','ld-buffer'),feedback=e('p','ld-feedback'),keys=e('div','ld-keys');
 grid.style.setProperty('--ld-digits',plan.digits.length);grid.style.gridTemplateRows=['var(--ld-cell)','var(--ld-cell)',...plan.rows.flatMap(r=>[plan.cells.some(c=>c.row===r.productRow&&c.role==='carry')?'var(--ld-carry)':'0px','var(--ld-cell)','var(--ld-cell)'])].join(' ');
 const rowOf=r=>r<2?r+1:Math.floor((r-2)/2)*3+(r%2===0?4:5);
 const divisor=e('span','ld-divisor',String(d));divisor.style.gridArea='2/1';grid.append(divisor);
 const line=e('span','ld-top-rule');line.style.gridArea='2/2/3/'+(plan.digits.length+2);grid.append(line);
 for(const r of plan.rows){const ln=e('span','ld-rule');ln.style.gridArea=rowOf(r.remainderRow)+'/2/'+(rowOf(r.remainderRow)+1)+'/'+(r.i+3);grid.append(ln)}
 const cellNodes=new Map();
 for(const c of plan.cells){const node=e('span','ld-cell ld-'+c.role,c.value);node.dataset.cell=c.id;node.style.gridArea=(c.role==='carry'?rowOf(c.row)-1:rowOf(c.row))+'/'+(c.col+2);node.setAttribute('aria-label',({quotient:'商',product:'積',remainder:'差',bring:'おろす数',carry:'繰り上がり',dividend:'わられる数'})[c.role]);grid.append(node);cellNodes.set(c.id,node)}
 label.setAttribute('aria-live','polite');buffer.setAttribute('aria-label','入力中の数');feedback.setAttribute('role','status');feedback.setAttribute('aria-live','polite');
 let completing=false,submitted=false;
 const button=(text,key,fn)=>{const b=e('button','ld-key',text);b.type='button';b.dataset.ldKey=key;b.onclick=fn;return b};
 const retry=button('保存をもう一度試す','retry',finish);retry.hidden=true;
 function paint(){
  const s=state.snapshot(),st=s.step;wrap.dataset.step=String(s.index);wrap.dataset.complete=String(s.complete);
  for(const c of plan.cells){const node=cellNodes.get(c.id);node.textContent=s.values[c.id]??'';node.classList.toggle('ld-active',!!st?.targets.includes(c.id));node.classList.toggle('ld-filled',Object.hasOwn(s.values,c.id));node.classList.toggle('ld-borrow-source',st?.kind==='subtract'&&st.borrow&&c.row===st.operandRow&&c.col===st.column-1);node.classList.toggle('ld-borrow-target',st?.kind==='subtract'&&st.borrow&&c.row===st.operandRow&&c.col===st.column)}
  label.textContent=s.complete?'筆算が完成しました。':({quotient:'たてる：商を入力しよう',multiply:'かける：'+st.multiplier+'×'+st.q+(st.carry?' ＋ 繰り上がり':'')+' の答えを入力しよう',subtract:'ひく：右の位から引こう',bring:'おろす：次の数字をおろそう'})[st.kind];
  buffer.textContent=s.buffer||'□';buffer.hidden=s.complete;
  feedback.textContent=s.message||(!s.complete?divisionHint(st):'');feedback.classList.toggle('ld-wrong',!!s.message);
  for(const b of keys.querySelectorAll('button'))b.disabled=s.complete;
 }
 async function finish(){if(completing||submitted||!canInput())return;completing=true;retry.hidden=true;try{const ok=await onComplete?.(plan);if(ok===false){retry.disabled=false;retry.hidden=false}else submitted=true}catch{retry.disabled=false;retry.hidden=false}finally{completing=false}}
 function press(key){if(!canInput()||completing||submitted)return;const result=state.press(key);paint();if(result.status==='complete')void finish()}
 for(const k of '0123456789')keys.append(button(k,k,()=>press(k)));
 keys.append(button('⌫','delete',()=>press('delete')),button('入力を消す','clear',()=>press('clear')));
 controls.append(label,buffer,keys,feedback,retry);wrap.append(grid,controls);host.append(wrap);paint();return {state,plan,element:wrap};
}
