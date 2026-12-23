import {KEY,readState,active,advanceMission} from './santa-delivery-model.js';
const disk=()=>window.ManabiPointStorage;
export function eventAvailable(){return window.MANABI_ENV?.preview===false&&window.MANABI_ENV?.expectedProjectId==='manabi-game-land'&&active()&&(!window.MANABI_BACKEND_CONFIG?.accountAccessEnabled||window.ManabiPlayerAccess?.canPlay?.()===true)}
export function getDelivery(){return readState(disk().getItem(KEY))}
export async function updateDelivery(transform){
 const save=()=>{const old=getDelivery();if(!eventAvailable())return {old,next:old};const next=transform(old);
 if(JSON.stringify(old)!==JSON.stringify(next)){disk().setItem(KEY,JSON.stringify(next));const saved=getDelivery();if(JSON.stringify(saved)!==JSON.stringify(next))throw Error('save-failed');}
 return {old,next};};
 return navigator.locks?await navigator.locks.request('santa-delivery:'+disk().scope,save):save();
}
export const updateMission=(action,value)=>updateDelivery(s=>advanceMission(s,action,value));
