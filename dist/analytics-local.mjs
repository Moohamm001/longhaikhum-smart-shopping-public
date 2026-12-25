// Owner/QA device-only counters. No networking, identity, full URLs, search terms or tracking IDs.
export const OPT_KEY='lhk-demo-qa-counts-on', COUNT_KEY='lhk-demo-qa-counts-v1';
export const EVENTS=['visit','search','outbound','kit_view','kit_add','checklist','budget','share_copy','guide_view'];
export const blankCounts=()=>Object.fromEntries(EVENTS.map(x=>[x,0]));
export function readCounts(store){const out=blankCounts();try{const raw=JSON.parse(store.getItem(COUNT_KEY)||'{}');for(const k of EVENTS)if(Number.isInteger(raw[k])&&raw[k]>=0)out[k]=raw[k]}catch{}return out;}
export function enabled(store){try{return store.getItem(OPT_KEY)==='1'}catch{return false}}
export function record(store,event){if(!EVENTS.includes(event)||!enabled(store))return false;try{const next=readCounts(store);next[event]++;store.setItem(COUNT_KEY,JSON.stringify(next));return true}catch{return false}}
export function setEnabled(store,on){try{store.setItem(OPT_KEY,on?'1':'0');return true}catch{return false}}
export function resetCounts(store){try{store.removeItem(COUNT_KEY);return true}catch{return false}}
