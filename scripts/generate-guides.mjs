import {mkdirSync,writeFileSync} from 'node:fs';
import {KITS,kitOffers,kitTotal,kitUnknown} from '../dist/kits.mjs';
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const money=x=>new Intl.NumberFormat('th-TH',{style:'currency',currency:'THB'}).format(x);
mkdirSync(new URL('../dist/guides/',import.meta.url),{recursive:true});
for(const k of KITS){
 const items=kitOffers(k.id).map(p=>'<li>'+esc(p.name)+' · '+(p.price===null?'ไม่ทราบราคา':money(p.price))+'</li>').join('');
 const html='<!doctype html><html lang="th"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>'+esc(k.title)+' | ลองให้คุ้ม</title><link rel="stylesheet" href="../styles.css"></head><body><main class="guide-page"><article class="budget-card"><a href="../">ลองให้คุ้ม</a><h1>'+esc(k.title)+'</h1><p>'+esc(k.note)+'</p><p>ตัวอย่างข้อมูลสมมติ ไม่ใช่สินค้าและราคาจริง</p><ul>'+items+'</ul><p>ยอดตัวอย่าง '+money(kitTotal(k.id))+' · ไม่ทราบราคา '+kitUnknown(k.id)+' รายการ</p><a class="primary guide-cta" href="../?kit='+esc(k.id)+'">เปิดชุดและเลือกของที่ขาด</a><p><a href="../privacy.html">ความเป็นส่วนตัว</a></p></article></main></body></html>';
 writeFileSync(new URL('../dist/guides/'+k.id+'.html',import.meta.url),html);
}
