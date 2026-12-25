import {groups,products} from './data.mjs';
export const TIPS=[
 {id:'tip-coffee',tags:['coffee','kitchen'],title:'ลองจัดมุมชงกาแฟ',text:'เลือกอุปกรณ์ที่มีอยู่ก่อนตั้งงบ',image:'media/demo-coffee.svg',topic:'กาแฟ',icon:'coffee',category:'coffee'},
 {id:'tip-tissue',tags:['home','personal','daily'],title:'ลองสำรวจของที่ขาด',text:'เช็กปริมาณของเดิมก่อนใส่รายการในแผน',image:'media/demo-tissue.svg',topic:'ของใช้',icon:'tissue',category:'home'}
];
export const validIds=new Set([...TIPS.map(t=>t.id),...products.map(p=>p.id)]);
export const normalizeSaved=values=>Array.isArray(values)?[...new Set(values.filter(v=>validIds.has(v)))]:[];
export function filterTips(lifestyle,priority,query=''){
 const q=query.trim().toLowerCase();return TIPS.filter(t=>(lifestyle==='all'||t.tags.includes(lifestyle))&&(priority==='all'||(t.id==='tip-tissue'?priority==='essential':priority==='helpful'))&&(!q||[t.title,t.topic,t.text].join(' ').toLowerCase().includes(q)));
}
export function filterProducts(scope,query=''){
 const ids=new Set(scope.map(g=>g.id));const q=query.trim().toLowerCase();
 return products.filter(p=>ids.has(p.group)&&(!q||[p.name,p.note,groups.find(g=>g.id===p.group).name].join(' ').toLowerCase().includes(q)));
}
