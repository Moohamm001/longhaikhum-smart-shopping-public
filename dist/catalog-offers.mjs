// Fully synthetic catalog. These are not actual product listings, real prices or affiliate links.
const offer=(id,group,name,price,extra={})=>({id:'demo-'+id,group,name:'ตัวอย่าง · '+name,price,priceType:'fixed',url:'https://example.invalid/demo/'+id,affiliate:false,note:'รายการสมมติสำหรับสาธิตเท่านั้น',asOf:'ข้อมูลสมมติ',...extra});
export const newOffers=[
 offer('tissue','tissue','กระดาษเช็ดหน้า',40),
 offer('soap','soap','สบู่',35),
 offer('soap-alt','soap','สบู่แพ็กใหญ่',90,{priceType:'from'}),
 offer('trash','trash','ถุงขยะ',55),
 offer('pillow','pillow','หมอน',180,{priceType:'range',maxPrice:250}),
 offer('light','lightbulb','หลอดไฟ',70),
 offer('organizer','organizer','กล่องจัดของ',95),
 offer('notebook','notebook','สมุด',45),
 offer('bottle','drink-bottle','กระบอกน้ำ',120),
 offer('moka','moka','หม้อชงกาแฟ',260),
 offer('beans','beans','เมล็ดกาแฟ',null),
 offer('mop','mop','ไม้ถูพื้น',null),
 offer('mug','mug','แก้วแต่งโต๊ะ',100),
 offer('food-box','food-box','กล่องข้าว',75),
];
