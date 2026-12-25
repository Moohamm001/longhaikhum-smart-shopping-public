// Synthetic demo fixture only. Extend this file with your own generalized catalog.
const group=(id,name,icon,priority,tags,description)=>({id,name,icon,priority,tags,description});
export const sampleGroups=[
 group('tissue','กระดาษเช็ดหน้า','tissue','essential',['personal','daily','home'],'เช็กของคงเหลือก่อนเติม'),
 group('soap','สบู่','personal','essential',['personal','daily'],'เลือกขนาดตามความต้องการ'),
 group('trash','ถุงขยะ','box','essential',['home','daily','clean'],'วัดขนาดถังก่อนเลือก'),
 group('pillow','หมอน','bed','essential',['sleep','home'],'เลือกให้เหมาะกับท่านอน'),
 group('lightbulb','หลอดไฟ','shield','essential',['safe','home'],'ตรวจชนิดขั้วและกำลังไฟ'),
 group('organizer','กล่องจัดของ','basket','helpful',['home','work'],'วัดพื้นที่จัดเก็บ'),
 group('notebook','สมุด','desk','helpful',['work'],'พิจารณาขนาดที่จะใช้'),
 group('drink-bottle','กระบอกน้ำ','water','helpful',['work','travel','health'],'ตรวจขนาดและการทำความสะอาด'),
 group('moka','Moka Pot','moka','helpful',['coffee','kitchen'],'เลือกปริมาณที่เหมาะสม'),
 group('beans','เมล็ดกาแฟ','beans','helpful',['coffee'],'เลือกปริมาณตามการใช้'),
 group('mop','ไม้ถูพื้น','clean','essential',['clean','home'],'เลือกชนิดตามพื้น'),
 group('mug','แก้วแต่งโต๊ะ','coffee','want',['coffee','home'],'ใช้ของเดิมก่อนซื้อ'),
 group('food-box','กล่องข้าว','food','helpful',['food','kitchen'],'ตรวจขนาดและวัสดุ')
];
