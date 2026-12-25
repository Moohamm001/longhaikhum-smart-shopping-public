import {sampleGroups} from './catalog-taxonomy.mjs';
import {demoMode} from './config.mjs';
import {newOffers} from './catalog-offers.mjs';
export const asOf = 'ข้อมูลสมมติ';
export const modes = [
  {id:'save',label:'ประหยัดสุด',description:'เลือกตัวเลือกที่ราคาเริ่มต้นต่ำกว่า'},
  {id:'value',label:'คุ้มค่า',description:'เลือกช่วงราคากลาง โดยไม่เกินงบ'},
  {id:'treat',label:'ตามใจ',description:'ลองตัวเลือกช่วงราคาสูงขึ้น ถ้างบพอ'}
];
export const priorities = [
  {id:'essential',label:'จำเป็น',short:'จำเป็น',description:'ขาดแล้วกระทบชีวิตประจำวัน งาน หรือความปลอดภัย'},
  {id:'helpful',label:'เพิ่มความสะดวก',short:'สะดวกขึ้น',description:'ช่วยให้ชีวิตง่ายขึ้น แต่มีของใช้แทนได้ก็ไม่ต้องซื้อ'},
  {id:'want',label:'ตามใจ / ฟุ่มเฟือย',short:'รอได้',description:'ซื้อเพื่อความชอบหรืออัปเกรด รอได้จนกว่างบจะพร้อม'}
];
export const lifestyles = [
  {id:'all',label:'ทั้งหมด',icon:'grid',detail:'ทุกด้านของชีวิต'},
  {id:'food',label:'อาหาร & น้ำ',icon:'food',detail:'ของจำเป็นทุกวัน'},
  {id:'personal',label:'ของใช้ส่วนตัว',icon:'personal',detail:'สุขอนามัยพื้นฐาน'},
  {id:'clean',label:'ทำความสะอาด',icon:'clean',detail:'ดูแลบ้านและเสื้อผ้า'},
  {id:'home',label:'บ้าน & คอนโด',icon:'home',detail:'ของใช้ในที่พัก'},
  {id:'sleep',label:'นอน & พักผ่อน',icon:'bed',detail:'ของใช้ก่อนนอน'},
  {id:'work',label:'งาน & เรียน',icon:'desk',detail:'โต๊ะและอุปกรณ์'},
  {id:'travel',label:'เดินทาง',icon:'travel',detail:'ของที่พกติดตัว'},
  {id:'safe',label:'ความปลอดภัย',icon:'shield',detail:'เผื่อเหตุฉุกเฉิน'},
  {id:'kitchen',label:'ครัว & ทำอาหาร',icon:'food',detail:'ทำอาหารเอง'},
  {id:'health',label:'สุขภาพทั่วไป',icon:'health',detail:'กิจวัตรดูแลตัวเอง'},
  {id:'daily',label:'ของใช้ซื้อซ้ำ',icon:'box',detail:'เติมของเมื่อหมด'},
  {id:'coffee',label:'กาแฟ & งานอดิเรก',icon:'coffee',detail:'ความสุขเล็ก ๆ'},
  {id:'fun',label:'แฟชั่น & บันเทิง',icon:'fun',detail:'ของที่รอได้'}
];
export const groups=sampleGroups;
export const retiredOfferGroups=Object.freeze({});
const groupIds=new Set(groups.map(g=>g.id));
const offerIds=new Set(), approvedOffers=[];
export function validOfferUrl(value){
 try{const url=new URL(value);if(url.protocol!=='https:'||url.username||url.password)return false;
 return demoMode ? url.hostname==='example.invalid' : (url.hostname==='shopee.co.th'||url.hostname.endsWith('.shopee.co.th')||url.hostname==='shope.ee'||url.hostname.endsWith('.shope.ee'));
 }catch{return false;}
}
for(const p of newOffers){
 if(!p||typeof p.id!=='string'||offerIds.has(p.id)||!groupIds.has(p.group)||typeof p.name!=='string'||!p.name.trim()||typeof p.note!=='string'||typeof p.asOf!=='string'||!['fixed','from','range'].includes(p.priceType)||typeof p.affiliate!=='boolean'||!(p.price===null||(typeof p.price==='number'&&Number.isFinite(p.price)&&p.price>0)))continue;
 if(p.priceType==='range'&&p.price!==null&&(!Number.isFinite(p.maxPrice)||p.maxPrice<p.price))continue;
 if(!validOfferUrl(p.url)|| (demoMode&&p.affiliate))continue;
 offerIds.add(p.id);approvedOffers.push({...p});
}
export const products=approvedOffers;
