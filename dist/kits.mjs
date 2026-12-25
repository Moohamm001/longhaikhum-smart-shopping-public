import {products,groups} from './data.mjs';
import {groupStatus} from './planner.mjs';
const byId=new Map(products.map(p=>[p.id,p]));
export const KITS=[
{id:'daily',label:'เติมของใช้',icon:'box',title:'เติมของใช้พื้นฐาน',note:'ทิชชู่ สบู่ และถุงขยะ',ids:['demo-tissue','demo-soap','demo-trash']},
{id:'home',label:'เข้าบ้านใหม่',icon:'home',title:'เริ่มจัดบ้านให้อยู่สบาย',note:'หมอน หลอดไฟ ถุงขยะ และกล่องจัดของ',ids:['demo-pillow','demo-light','demo-trash','demo-organizer']},
{id:'work',label:'ไปทำงาน',icon:'desk',title:'ของที่หยิบไปทำงานได้ทุกวัน',note:'สมุดและกระบอกน้ำ',ids:['demo-notebook','demo-bottle']}
];
export function kitOffers(id){return (KITS.find(k=>k.id===id)?.ids||[]).map(x=>byId.get(x)).filter(Boolean);}
export function kitUnknown(id){return kitOffers(id).filter(p=>p.price===null).length;}
export function kitTotal(id){return kitOffers(id).reduce((sum,p)=>sum+(p.price??0),0);}
export function addKit(state,id){
 const statuses={...state.statuses},picks={...state.picks};let count=0;
 for(const p of kitOffers(id)){const g=groups.find(g=>g.id===p.group);if(groupStatus(state,g)!=='skip')continue;statuses[g.id]='need';picks[g.id]=p.id;count++}
 return {statuses,picks,count};
}
