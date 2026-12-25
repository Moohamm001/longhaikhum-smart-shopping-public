import {groups,products} from './data.mjs';
import {effectivePriority} from './planner.mjs';
const aliases={
 moka:['moka','moka pot','โมก้าพ็อต','หม้อโมก้า','หม้อกาแฟ'],beans:['กาแฟ','coffee','เมล็ดกาแฟ'],
 mop:['mop','ไม้ถูพื้น','ม็อบ'],water:['น้ำดื่ม'], 'drink-bottle':['ขวดน้ำ','bottle','กระบอกน้ำ','แก้วน้ำ','แก้วพกพา'],
 'drinking-glass':['แก้วน้ำ','glass','แก้วดื่มน้ำ'],mug:['แก้วน้ำ','แก้วกาแฟ','mug','cup'],'food-box':['lunchbox','lunch box','กล่องข้าว','กล่องอาหาร'],
 soap:['soap','สบู่','แชมพู','shampoo'],'cable-tie':['cable','สายไฟ','จัดสาย','สายรัด'],
 table:['โต๊ะทำงาน','โต๊ะพับ','desk','table'],'desk-stand':['ที่วางโน้ตบุ๊ก','laptop stand'],
 tissue:['tissue','ทิชชู','กระดาษเช็ดหน้า'],laundry:['laundry','ซักผ้า'],'rice-cooker':['หม้อหุงข้าว','rice cooker'],
 'cutting-board':['เขียง','cutting board'],pillow:['pillow','หมอน'],broom:['ไม้กวาด','broom'],
 'tooth-holder':['แก้วแปรงสีฟัน','toothbrush holder'],hanger:['ไม้แขวน','hanger'],
 'bath-towel':['ผ้าเช็ดตัว','towel'], 'extension-cord':['ปลั๊กพ่วง','power strip','extension cord'],
 'coffee-grinder':['เครื่องบดกาแฟ','grinder'],'coffee-scale':['ตาชั่งกาแฟ','coffee scale'],
 'desk-lamp':['ไฟโต๊ะ','desk lamp','โคมไฟทำงาน']
};
const map=new Map(groups.map(g=>[g.id,g]));
const clean=x=>String(x??'').normalize('NFKC').toLowerCase().trim().replace(/\s+/g,' ');
export function matchesGroup(group,q){
 const query=clean(q);if(!query)return true;return [group.name,...(aliases[group.id]||[])].map(clean).some(s=>s.includes(query));
}
export function matchingChecklist(query){return clean(query)?groups.filter(g=>matchesGroup(g,query)):[];}
export function suggestCategory(query){const q=clean(query);if(/เหนื่อย|พักผ่อน|นอนไม่หลับ|อยากนอน/.test(q))return 'sleep';if(/ย้ายบ้าน|บ้านใหม่|ห้องรก|จัดห้อง/.test(q))return 'home';if(/ทำความสะอาด|บ้านสกปรก|ซักผ้า/.test(q))return 'clean';if(/ทำงาน|เรียน|โต๊ะรก/.test(q))return 'work';return null;}
export function matchesQuery(product,q){
 const query=clean(q);if(!query)return true;
 const group=map.get(product.group);
 const fields=[product.name,group?.name,...(aliases[product.group]||[])].map(clean);
 // Match names/item aliases, not vague descriptions; literal query must occur in a field.
 if(fields.some(s=>s.includes(query)))return true;
 // 'กาแฟ moka' combines a category word and a relevant specific alias.
 const words=query.split(' ');return words.length>1&&words.every(word=>fields.some(s=>s.includes(word))||((word==='กาแฟ'||word==='coffee')&&group?.tags.includes('coffee')));
}
export function searchOffers({query='',category='all',cap=null,priority='all',sort='recommended',state={priorities:{}}}={}){
 const rank={essential:0,helpful:1,want:2};
 const filtered=products.filter(p=>{const g=map.get(p.group);return (category==='all'||g.tags.includes(category))&&(priority==='all'||effectivePriority(state,g)===priority)&&(cap===null||(Number.isFinite(p.price)&&p.price<=cap))&&matchesQuery(p,query);});
 const everyday=['tissue','laundry','dish','trash','soap','tooth','mop','bath-towel','drink-bottle','hanger','organizer','beans','moka','notebook','frying-pan','lightbulb'];
 const order=g=>{const i=everyday.indexOf(g);return i<0?everyday.length:i};
 const sorted=filtered.sort((a,b)=>{
 if(sort==='low')return (a.price??Infinity)-(b.price??Infinity)||a.name.localeCompare(b.name,'th');
 if(sort==='high')return (b.price??-Infinity)-(a.price??-Infinity)||a.name.localeCompare(b.name,'th');
 if(!clean(query))return rank[effectivePriority(state,map.get(a.group))]-rank[effectivePriority(state,map.get(b.group))]||(a.price===null)-(b.price===null)||order(a.group)-order(b.group)||(a.price??Infinity)-(b.price??Infinity)||a.name.localeCompare(b.name,'th');
 return rank[effectivePriority(state,map.get(a.group))]-rank[effectivePriority(state,map.get(b.group))]||(a.price===null)-(b.price===null)||a.name.localeCompare(b.name,'th');
 });
 // When browsing recommendations rather than an explicit item query or sort,
 // show one option per item type before variants so the first screen is useful.
 if(sort!=='recommended'||clean(query))return sorted;
 const seen=new Set(),first=[],alternatives=[];
 for(const p of sorted){if(seen.has(p.group))alternatives.push(p);else{seen.add(p.group);first.push(p)}}
 return [...first,...alternatives];
}
