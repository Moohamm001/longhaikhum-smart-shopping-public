import {groups,products,modes,lifestyles,priorities,retiredOfferGroups} from './data.mjs';
export const STORAGE_KEY = 'longhaikhum-demo-planner-v1';
export const DEFAULT_STATE = {schema:2,budget:null,mode:'value',lifestyle:'all',priorityFilter:'all',priorities:{},statuses:{},picks:{},manualPrices:{},purchases:{},history:[],migrated:false};
const validStatuses = ['need','own','skip','bought'];
export const roundMoney=n=>Math.round((Number(n)+Number.EPSILON)*100)/100;
export const validMoney=v=>(typeof v==='number'||typeof v==='string')&&String(v).trim()!==''&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=1000000;
const validPriority = priorities.map(p=>p.id);
export const currency = value => new Intl.NumberFormat('th-TH',{style:'currency',currency:'THB',minimumFractionDigits:0,maximumFractionDigits:2}).format(value);
export function normalizeState(data) {
  const src = data && typeof data==='object' ? data : {};
  const budget = Number(src.budget);
  const state = {schema:2,migrated:src.migrated===true,budget:Number.isFinite(budget)&&src.budget!==null&&src.budget!==''&&src.budget!==undefined?Math.max(0,Math.min(100000,Math.floor(budget))):DEFAULT_STATE.budget,mode:modes.some(m=>m.id===src.mode)?src.mode:DEFAULT_STATE.mode,lifestyle:lifestyles.some(l=>l.id===src.lifestyle)?src.lifestyle:DEFAULT_STATE.lifestyle,priorityFilter:['all',...validPriority].includes(src.priorityFilter)?src.priorityFilter:'all',priorities:{},statuses:{},picks:{},manualPrices:{},purchases:{},history:[]};
  for(const g of groups) {
    if(validStatuses.includes(src.statuses?.[g.id])) state.statuses[g.id]=src.statuses[g.id];
    if(validPriority.includes(src.priorities?.[g.id])) state.priorities[g.id]=src.priorities[g.id];
    if(products.some(p=>p.group===g.id&&p.id===src.picks?.[g.id])) state.picks[g.id]=src.picks[g.id];
    const retired=retiredOfferGroups[src.picks?.[g.id]]===g.id;
    if(retired&&!state.statuses[g.id])state.statuses[g.id]='need';
    const m=src.manualPrices?.[g.id];
    if(m&&validMoney(m.amount)){
      if((m.productId??null)===(state.picks[g.id]??null))state.manualPrices[g.id]={amount:roundMoney(m.amount),productId:m.productId??null};
      else if(retired&&m.productId===src.picks?.[g.id])state.manualPrices[g.id]={amount:roundMoney(m.amount),productId:null};
    }
    const paid=src.purchases?.[g.id];if(state.statuses[g.id]==='bought'&&paid&&validMoney(paid.amount)){const productId=products.some(p=>p.group===g.id&&p.id===paid.productId)?paid.productId:null;state.purchases[g.id]={amount:roundMoney(paid.amount),productId};}
    if(state.statuses[g.id]==='bought'&&!state.purchases[g.id])state.statuses[g.id]='need';
  }
  if(Array.isArray(src.history))state.history=src.history.filter(x=>x&&typeof x.date==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(x.date)&&Number.isFinite(x.spent)&&x.spent>=0&&Number.isInteger(x.count)&&x.count>=0).slice(-12).map(x=>({date:x.date,spent:roundMoney(x.spent),count:x.count,budget:validMoney(x.budget)?roundMoney(x.budget):null}));
  return state;
}
export function migrateState(raw) {
  const state=normalizeState(raw);
  if(raw&&typeof raw==='object'&&raw.schema!==2){
    for(const g of groups)if(!state.statuses[g.id]&&(!g.defaultSkip&&effectivePriority(state,g)==='essential'||state.picks[g.id]))state.statuses[g.id]='need';
    state.migrated=true;
  }
  return state;
}
export function readState(storage) {
  try {const raw=JSON.parse(storage.getItem(STORAGE_KEY)||'null'),s=migrateState(raw);if(raw&&raw.schema!==2)saveState(storage,s);return s;} catch {return normalizeState(null);}
}
export function saveState(storage,state) {
  try{storage.setItem(STORAGE_KEY,JSON.stringify(normalizeState(state)));return true;}catch{return false;}
}
export function effectivePriority(state,group){return state.priorities[group.id]||group.priority;}
export function groupStatus(state,group) {
  if(state.statuses[group.id])return state.statuses[group.id];
  // Preserve a person's explicit product pick from v1, but don't auto-add nice-to-haves.
  return state.picks[group.id]?'need':'skip';
}
export function visibleGroups(state) {
  return groups.filter(g=>(state.lifestyle==='all'||g.tags.includes(state.lifestyle))&&(state.priorityFilter==='all'||effectivePriority(state,g)===state.priorityFilter));
}
export function offersFor(group) {return products.filter(p=>p.group===group.id);}
export function pricedOffers(offers) {return offers.filter(p=>Number.isFinite(p.price)&&p.price>0);}
export function candidates(group) {return pricedOffers(offersFor(group)).sort((a,b)=>a.price-b.price||a.id.localeCompare(b.id));}
export function chooseProduct(group,mode='value',limit=Infinity,pinned) {
  const variants=candidates(group);
  if(pinned) return variants.find(p=>p.id===pinned&&p.price<=limit)||null;
  const affordable=variants.filter(p=>p.price<=limit);
  if(!affordable.length)return null;
  if(mode==='save')return affordable[0];
  if(mode==='treat')return affordable.at(-1);
  return affordable[Math.floor((affordable.length-1)/2)];
}
// A round is explicit: known estimates for outstanding items are separate from actual paid amounts.
// Unknown prices never count as zero; they remain visibly unresolved.
export function plan(input) {
 const state=normalizeState(input),scope=groups,selected=[],deferred=[],ignored=[],unpriced=[],paid=[];
 for(const g of groups){const bought=state.purchases[g.id];if(groupStatus(state,g)==='bought'&&bought){paid.push({group:g,product:products.find(p=>p.id===bought.productId)||null,cost:bought.amount});}else if(groupStatus(state,g)!=='need')ignored.push({group:g,status:groupStatus(state,g)});}
 const spent=roundMoney(paid.reduce((sum,x)=>sum+x.cost,0));
 let remaining=state.budget===null?Infinity:Math.max(0,roundMoney(state.budget-spent));
 const order=['essential','helpful','want'];
 const need=scope.filter(g=>groupStatus(state,g)==='need').sort((a,b)=>order.indexOf(effectivePriority(state,a))-order.indexOf(effectivePriority(state,b)));
 for(const g of need){
  const priority=effectivePriority(state,g),pinned=offersFor(g).find(p=>p.id===state.picks[g.id])||null,manual=state.manualPrices[g.id];
  if(manual){const row={group:g,product:pinned,priority,cost:manual.amount,source:'manual'};if(manual.amount<=remaining){selected.push(row);remaining=roundMoney(remaining-manual.amount);}else deferred.push({...row,reason:'overBudget'});continue;}
  if(pinned?.price===null||!candidates(g).length){unpriced.push({group:g,priority,product:pinned});continue;}
  const product=chooseProduct(g,'save',remaining,state.picks[g.id]);
  if(!product){const candidate=pinned??candidates(g)[0];deferred.push({group:g,product:candidate,cost:candidate?.price??null,source:'catalog',reason:'overBudget',priority});continue;}
  selected.push({group:g,product,priority,cost:product.price,source:'catalog'});remaining=roundMoney(remaining-product.price);
 }
 // No premium upgrades while a priced need remains over budget; don't overwrite manual/pinned amounts.
 if(!deferred.length)for(const row of selected){
  if(state.picks[row.group.id]||row.source==='manual'||!row.product)continue;
  const product=chooseProduct(row.group,state.mode,remaining+row.cost);
  if(product){remaining=roundMoney(remaining+row.cost-product.price);row.product=product;row.cost=product.price;}
 }
 const total=roundMoney(selected.reduce((sum,row)=>sum+row.cost,0));
 const totals=Object.fromEntries(order.map(id=>[id,roundMoney(selected.filter(x=>x.priority===id).reduce((sum,x)=>sum+x.cost,0))]));
 return {scope,selected,deferred,ignored,unpriced,paid,spent,total,totals,remaining:state.budget===null?null:roundMoney(state.budget-spent-total),count:selected.length,needed:need.length,
 hasVariablePrice:selected.some(x=>x.source==='catalog'&&x.product?.priceType!=='fixed')};
}
export function setEstimate(state,groupId,amount,productId=null){
 const g=groups.find(g=>g.id===groupId);if(!g||!validMoney(amount))return normalizeState(state);
 const current=normalizeState(state);if(groupStatus(current,g)!=='need')return current;
 const p=products.find(p=>p.id===productId&&p.group===groupId);
 const picks={...current.picks};if(p)picks[groupId]=p.id;else delete picks[groupId];
 return normalizeState({...current,picks,manualPrices:{...current.manualPrices,[groupId]:{amount:roundMoney(amount),productId:p?.id??null}}});
}
export function markPurchase(state,groupId,amount,productId=null){
 const g=groups.find(g=>g.id===groupId);if(!g||!validMoney(amount))return normalizeState(state);
 const current=normalizeState(state);if(!['need','bought'].includes(groupStatus(current,g)))return current;
 const p=products.find(p=>p.id===productId&&p.group===groupId);
 const picks={...current.picks};if(p)picks[groupId]=p.id;
 return normalizeState({...current,picks,statuses:{...current.statuses,[groupId]:'bought'},purchases:{...current.purchases,[groupId]:{amount:roundMoney(amount),productId:p?.id??null}}});
}
export function undoPurchase(state,groupId){
 const current=normalizeState(state);const purchases={...current.purchases};delete purchases[groupId];
 return normalizeState({...current,purchases,statuses:{...current.statuses,[groupId]:'need'}});
}
export function startNewRound(state,date=new Date().toISOString().slice(0,10)){
 const next=normalizeState(state),statuses={...next.statuses};
 // Previously purchased items become already-owned; carry unfinished needs and budget preference.
 const manualPrices={...next.manualPrices},paid=Object.values(next.purchases);for(const [id,st] of Object.entries(statuses))if(st==='bought'){statuses[id]='own';delete manualPrices[id];}
 const history=paid.length?[...next.history,{date,spent:roundMoney(paid.reduce((n,x)=>n+x.amount,0)),count:paid.length,budget:next.budget}]:next.history;return normalizeState({...next,statuses,manualPrices,purchases:{},history});
}
