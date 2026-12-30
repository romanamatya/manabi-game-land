import {END,active,completeLines,fresh,persist,validate} from './holiday-quest-core.js?v=c3ccd9b433f6';
// Approved seasonal release. Keep existing per-environment local storage, wallet, rules and rankings separate.
export const START=Date.parse('2026-12-24T00:00:00+09:00');
export const now=()=>Date.now();
export const available=()=>(window.MANABI_ENV?.environment==='preview'||window.MANABI_ENV?.environment==='production')&&active(now(),START)&&!(window.MANABI_ENV?.preview===true&&now()>=Date.parse('2026-12-31T00:00:00+09:00'));
export function playerKey(){
 const name=window.manabiStorage?.getItem('mgl_nickname');
 if(!name||!name.trim())throw Error('player required');
 const localId=window.manabiStorage?.getItem('localPlayerId')||'device';
 return 'mgl_holiday_quest:2026:'+encodeURIComponent(localId)+':'+encodeURIComponent(name.trim());
}
export function readState(){const raw=window.ManabiPointStorage.getItem(playerKey()),s=raw===null?fresh():JSON.parse(raw);if(!validate(s))throw Error('invalid state');return s;}
export async function saveState(key,transform){
 const work=()=>{if(!available())throw Error('event unavailable');if(playerKey()!==key)throw Error('player changed');return persist(window.ManabiPointStorage,key,transform)};
 return navigator.locks?.request?navigator.locks.request('holiday-quest:'+window.ManabiPointStorage.scope+':'+key,work):work();
}
