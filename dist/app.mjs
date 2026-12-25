import {demoMode} from './config.mjs';
import {groups,products,modes,lifestyles,priorities,asOf} from './data.mjs';
import {DEFAULT_STATE,readState,saveState,normalizeState,plan,groupStatus,effectivePriority,offersFor,currency,setEstimate,markPurchase,undoPurchase,startNewRound,validMoney} from './planner.mjs';
import {TIPS,normalizeSaved,filterTips} from './feed.mjs';
import {searchOffers,matchingChecklist,suggestCategory,matchesGroup} from './search.mjs';
import {KITS,kitOffers,kitTotal,kitUnknown,addKit} from './kits.mjs';
import {typeArt,categoryArt} from './artwork.mjs';
import {describeOffer} from './descriptions.mjs';
import {PAIN_POINTS,painBenefit} from './pain-points.mjs';
import {approvedPhoto} from './product-photos.mjs';
import {sharedKit,shareUrl,guideUrl} from './share.mjs';
import {record} from './analytics-local.mjs';
const $=id=>document.getElementById(id);
const make=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el};
const svg=id=>{const s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('aria-hidden','true');const u=document.createElementNS('http://www.w3.org/2000/svg','use');u.setAttribute('href','#i-'+id);s.append(u);return s}
const btn=(label,cls,fn,pressed=null)=>{const b=make('button',cls,label);b.type='button';b.onclick=fn;if(pressed!==null)b.setAttribute('aria-pressed',String(pressed));return b}
const keyed=(el,key)=>{el.dataset.focusKey=key;return el};
function focusSnapshot(){const el=document.activeElement;if(document.documentElement.dataset.input!=='keyboard'||!el)return null;return {node:el,key:el.dataset.focusKey||null,view:el.closest('[id^="view-"]')?.id||null,parent:el.closest('[id]')?.id||null,label:el.textContent?.trim()};}
function restoreFocus(snapshot){if(!snapshot||snapshot.node.isConnected)return;const root=snapshot.view?$(snapshot.view):document;const visible=el=>el?.isConnected&&!el.closest('[hidden]')&&el.getClientRects().length>0;const keyedTarget=snapshot.key?[...root.querySelectorAll('[data-focus-key]')].find(el=>el.dataset.focusKey===snapshot.key&&visible(el)):null;const parent=snapshot.parent?$(snapshot.parent):null;const byLabel=parent?[...parent.querySelectorAll('button,summary,a')].find(el=>el.textContent.trim()===snapshot.label&&visible(el)):null;const target=keyedTarget||byLabel||(visible(parent)&&parent.matches('button,input,select,a,summary')?parent:null)||root.querySelector('h1[tabindex]');target?.focus({preventScroll:true});}
const groupById=new Map(groups.map(g=>[g.id,g]));
const selectedPriorities={essential:'จำเป็น',helpful:'สะดวกขึ้น',want:'รอได้'};
let store;try{store=window.localStorage}catch{}
const track=event=>record(store,event);track('visit');
let state=readState(store),saved=[];try{saved=normalizeSaved(JSON.parse(store.getItem('longhaikhum-demo-saved-v1')||'[]'))}catch{}
let currentAmount=null,budgetEditing=null;
let view='feed',query='',category='all',cap=null,priority='all',sort='recommended',expanded=false,moreCats=false,browse=false,catalogLimit=16,listLimit=24,savedLimit=20,undoState=null,toastTimer,kit=null,discover=false;
const reduceMotion=matchMedia('(prefers-reduced-motion: reduce)');
function enter(el,offset=5){if(!reduceMotion.matches&&el?.animate)el.animate([{opacity:.70,transform:'translateY('+offset+'px)'},{opacity:1,transform:'translateY(0)'}],{duration:210,easing:'cubic-bezier(.2,.8,.2,1)'});}
function updateNav(){for(const n of document.querySelectorAll('.desktop-nav,.mobile-nav')){const b=n.querySelector('[aria-current=page]');if(!b)continue;let pill=n.querySelector('.nav-pill');if(!pill){pill=make('span','nav-pill');pill.setAttribute('aria-hidden','true');n.prepend(pill)}const br=b.getBoundingClientRect(),nr=n.getBoundingClientRect();if(br.width===0)continue;const values=[br.left-nr.left-n.clientLeft,br.top-nr.top-n.clientTop,br.width,br.height];for(const [i,key] of ['--pill-x','--pill-y','--pill-w','--pill-h'].entries())pill.style.setProperty(key,values[i]+'px');n.classList.add('pill-ready')}}
addEventListener('resize',updateNav);
addEventListener('pointerdown',()=>{document.documentElement.dataset.input='pointer'},{passive:true,capture:true});
addEventListener('keydown',e=>{if(['Tab','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))document.documentElement.dataset.input='keyboard';},{capture:true});
function setLarge(on){document.documentElement.classList.toggle('large-type',on);$('type-toggle').setAttribute('aria-pressed',String(on));$('type-toggle').setAttribute('aria-label',on?'ใช้ตัวอักษรขนาดปกติ':'เพิ่มขนาดตัวอักษร');try{store.setItem('longhaikhum-demo-large-type',on?'1':'0')}catch{}requestAnimationFrame(updateNav)}
let isLarge=false;try{isLarge=store.getItem('longhaikhum-demo-large-type')==='1'}catch{}
$('type-toggle').onclick=()=>setLarge(!document.documentElement.classList.contains('large-type'));setLarge(isLarge);
const set=(patch)=>{state=normalizeState({...state,...patch});saveState(store,state);render()};
function showView(v){if(!['feed','checklist','budget','saved'].includes(v))v='feed';const changed=view!==v;if(changed&&['budget','checklist'].includes(v))track(v);view=v;for(const x of ['feed','checklist','budget','saved'])$('view-'+x).hidden=x!==v;document.querySelectorAll('.nav-btn').forEach(b=>b.dataset.view===v?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));document.body.dataset.view=v;$('guide-footer').hidden=v!=='feed';window.scrollTo({top:0,behavior:'auto'});render();requestAnimationFrame(updateNav);if(changed){enter($('view-'+v),8);if(document.documentElement.dataset.input==='keyboard')$('view-'+v).querySelector('h1')?.focus({preventScroll:true});}}
document.querySelectorAll('[data-view]').forEach(b=>b.addEventListener('click',e=>{e.preventDefault();showView(b.dataset.view)}));
function toast(text,old,next=false){undoState=old;$('toast-next').hidden=!next;$('undo-text').textContent=text;$('undo-btn').hidden=!old;$('undo-toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{$('undo-toast').hidden=true;undoState=null},7000)}
$('toast-next').onclick=()=>{$('undo-toast').hidden=true;showView('budget')};
$('undo-btn').onclick=()=>{if(undoState){state=undoState;saveState(store,state);undoState=null;render()}$('undo-toast').hidden=true};
function status(g,value){if(groupStatus(state,g)==='bought')return;const old=state;set({statuses:{...state.statuses,[g.id]:value}});toast(value==='need'?'เพิ่มในแผนแล้ว':value==='own'?'บันทึกว่ามีแล้ว':'นำออกจากรายการแล้ว',old,value==='need'&&view!=='budget')}
function add(p){const g=groupById.get(p.group);if(groupStatus(state,g)==='bought'){toast('ซื้อของประเภทนี้แล้วในรอบนี้',null,true);return;}const old=state;set({picks:{...state.picks,[p.group]:p.id},statuses:{...state.statuses,[p.group]:'need'}});toast('เพิ่มในแผนซื้อแล้ว ยังไม่ได้ซื้อ',old,true)}
function save(p){saved=saved.includes(p.id)?saved.filter(id=>id!==p.id):[...saved,p.id];try{store.setItem('longhaikhum-demo-saved-v1',JSON.stringify(saved))}catch{}render()}
function art(g,small=false){const d=make('div','art'+(small?' art-small':''));const key=g.icon==='water'?'water':g.icon==='basket'?'basket':g.tags?.[0]||'grid';const entry=g.id?typeArt[g.id]:categoryArt[key]||categoryArt.grid;if(entry){const {sheet,index:i}=entry;d.style.backgroundImage='url("media/'+sheet+'.webp")';d.style.backgroundSize='400% 400%';d.style.backgroundPosition=(i%4*100/3)+'% '+(Math.floor(i/4)*100/3)+'%';}else d.append(svg(g.icon||'grid'));d.setAttribute('aria-hidden','true');return d;}
function priceText(p){return p.price===null?demoMode?'ยังไม่มีราคาสมมติ':'เช็กราคาที่ร้าน':p.priceType==='from'?'เริ่ม '+currency(p.price):p.priceType==='range'?currency(p.price)+'–'+currency(p.maxPrice):currency(p.price)}
function productCard(p){const g=groupById.get(p.group),card=make('article','product-card'),visual=art(g);const photo=approvedPhoto(p.id);const visualLink=make(demoMode?'div':'a','product-visual-link');if(!demoMode)visualLink.href=p.url;visualLink.target='_blank';visualLink.rel=(p.affiliate?'sponsored ':'')+'noopener noreferrer';if(!demoMode)visualLink.setAttribute('aria-label','ดูรูปสินค้าจริง '+p.name+' ที่ Shopee (เปิดเว็บไซต์ภายนอก)');visualLink.setAttribute('aria-describedby','commerce-note');if(!demoMode)visualLink.addEventListener('click',()=>track('outbound'));
 const useIllustration=()=>{visual.classList.remove('exact-photo');visual.replaceChildren(svg(g.icon||'grid'),make('span','art-label',demoMode?'ภาพไอคอนตัวอย่าง':'ภาพประกอบ · ดูรูปจริงที่ร้าน'))};
 if(photo){const img=make('img','exact-product-img');img.src=photo.path;img.alt=p.name;img.loading='lazy';img.decoding='async';img.onerror=useIllustration;visual.classList.add('exact-photo');visual.replaceChildren(img,make('span','art-label','ภาพสินค้าจริง'));}else useIllustration();
 visualLink.append(visual);card.append(visualLink);
 const body=make('div','card-body');body.append(make('span','priority-label '+effectivePriority(state,g),selectedPriorities[effectivePriority(state,g)]),make('h3','name',p.name),make('p','product-description',painBenefit(p,g,describeOffer(p,g))),make('strong','price',priceText(p)));
 const ref=make('small','reference',p.price===null?'ยังไม่มีราคาอ้างอิง':'ราคาอ้างอิง '+(p.asOf||asOf));body.append(ref);
 const a=make(demoMode?'button':'a','shop external-shop',demoMode?'ลิงก์ร้านปิดในโหมดสาธิต':'เปิดดูที่ Shopee');if(demoMode){a.disabled=true;a.type='button';}else a.href=p.url;a.target='_blank';a.rel=(p.affiliate?'sponsored ':'')+'noopener noreferrer';if(!demoMode)a.setAttribute('aria-label','ดู '+p.name+' ที่ Shopee (เปิดเว็บไซต์ภายนอก)');a.setAttribute('aria-describedby','commerce-note');if(!demoMode)a.addEventListener('click',()=>track('outbound'));body.append(a);
 const actions=make('div','card-actions');const bought=groupStatus(state,g)==='bought',isIn=state.picks[p.group]===p.id&&groupStatus(state,g)==='need';actions.append(btn(bought?(state.purchases[g.id]?.productId===p.id?'✓ จดยอดแล้ว':state.purchases[g.id]?.productId?'จดรุ่นอื่นแล้ว':'จดประเภทนี้แล้ว'):isIn?'✓ อยู่ในแผนซื้อ':'เพิ่มในแผนซื้อ','add-btn',()=>bought?goBudget(g.id):isIn?goBudget(g.id):add(p),isIn||bought));const b=btn(saved.includes(p.id)?'เอาออกจากที่เก็บ':'เก็บไว้ดูทีหลัง','bookmark',()=>save(p),saved.includes(p.id));b.setAttribute('aria-label',saved.includes(p.id)?'เอาออกจากที่เก็บ '+p.name:'เก็บไว้ดูทีหลัง '+p.name+' ไม่เพิ่มยอดในแผน');b.title=saved.includes(p.id)?'เก็บไว้แล้ว กดเพื่อเอาออก':'เก็บไว้ดูทีหลัง ไม่เพิ่มยอดในแผน';keyed(actions.firstElementChild,'product:'+p.id+':plan');keyed(b,'product:'+p.id+':save');actions.append(b);body.append(actions);const detail=make('details','buy-detail');detail.append(make('summary','','สิ่งที่ควรเช็กก่อนซื้อ'),make('p','',g.description+(p.note?' · '+p.note:'')));body.append(detail);card.append(body);return card;}
const active=()=>({query,category,cap,priority,sort,state});
function filterChange(animate=true){catalogLimit=16;const snapshot=focusSnapshot();renderFeed();restoreFocus(snapshot);if(animate)enter($('catalog'),4)}
function selectCategory(id){kit=null;category=id;filterChange()}
function toggleAdvanced(on){expanded=on;$('advanced').hidden=!on;$('advanced-toggle').setAttribute('aria-expanded',String(on));if(on){$('custom-cap').value=cap??'';$('priority-filter').value=priority;$('sort').value=sort}else if(document.documentElement.dataset.input==='keyboard'&&$('advanced').contains(document.activeElement))$('advanced-toggle').focus({preventScroll:true})}
function selectKit(id){kit=kit===id?null:id;if(kit)track('kit_view');query='';$('search').value='';category='all';cap=null;priority='all';sort='recommended';filterChange();}
async function copyKitLink(id){const url=shareUrl(id);if(!url)return;try{await navigator.clipboard.writeText(url);track('share_copy');toast('คัดลอกลิงก์ชุดแล้ว',null);}catch{const out=make('input','share-fallback');out.value=url;out.readOnly=true;out.setAttribute('aria-label','ลิงก์สำหรับคัดลอก');$('kit-summary').append(out);out.focus();out.select();}}
function renderQuickStart(){
 $('kit-choices').replaceChildren(...KITS.map(k=>{const b=btn(k.label+' · '+currency(kitTotal(k.id))+(kitUnknown(k.id)?' + '+kitUnknown(k.id)+' รอราคา':''), 'kit-chip',()=>selectKit(k.id),kit===k.id);keyed(b,'kit:'+k.id);b.prepend(art({tags:[k.id==='daily'?'daily':k.id]},true));return b}));
 $('kit-summary').hidden=!kit; if(kit){const k=KITS.find(k=>k.id===kit);$('kit-summary').replaceChildren(make('strong','',k.title),make('p','',k.note+' · ยอดที่ทราบราคาโดยประมาณ '+currency(kitTotal(kit))+(kitUnknown(kit)?' · อีก '+kitUnknown(kit)+' รายการยังไม่ทราบราคา':'')+' (ก่อนค่าส่ง)'),btn('เพิ่มชุดในแผน','primary',()=>{const old=state,next=addKit(state,kit);if(!next.count){toast('รายการนี้มีอยู่แล้ว',old);return}set({statuses:next.statuses,picks:next.picks});track('kit_add');toast('เพิ่ม '+next.count+' รายการในแผนแล้ว',old,true)}),btn('ดูสินค้าทั้งหมด','soft-button',()=>{kit=null;filterChange()}));const link=make('a','soft-button guide-inline','อ่านคู่มือชุดนี้');link.href=guideUrl(kit);$('kit-summary').append(link,btn('คัดลอกลิงก์ชุด','soft-button',()=>copyKitLink(kit)));}
 $('discover-panel').hidden=!discover;$('discover-toggle').setAttribute('aria-expanded',String(discover));$('discover-toggle').textContent=discover?'ปิดไอเดีย':'ดูไอเดีย';
 if(discover){$('discover-feed').replaceChildren(...TIPS.map(t=>tipCard(t,true)));}
}
function tipCard(t,withShop=false){const d=make('article','tip-card');d.append(make('h3','',t.title),make('p','',t.text));if(t.video){const v=make('video');v.controls=true;v.preload='none';v.playsInline=true;v.poster=t.image;v.src=t.video;d.append(v);}else{const img=make('img');img.src=t.image;img.alt=t.topic;d.append(img);}d.append(btn(saved.includes(t.id)?'เก็บแล้ว':'เก็บไอเดีย','soft-button',()=>save(t)));if(withShop)d.append(btn('ดูของที่เกี่ยวข้อง','primary',()=>{kit=null;query='';$('search').value='';category=t.category;cap=null;priority='all';sort='recommended';discover=false;if(view!=='feed')showView('feed');else filterChange();$('results-title').scrollIntoView({block:'start',behavior:reduceMotion.matches?'auto':'smooth'})}));return d;}
$('discover-toggle').onclick=()=>{discover=!discover;renderQuickStart();if(discover)enter($('discover-panel'));};
function painAction(id){
 if(id==='budget'){budgetEditing=true;showView('budget');$('budget').focus({preventScroll:true});return;}
 if(id==='checklist'){browse=true;listLimit=24;$('check-search').value='';showView('checklist');return;}
 if(id==='quick'){if(kit!=='daily')selectKit('daily');$('kit-summary').scrollIntoView({block:'nearest',behavior:reduceMotion.matches?'auto':'smooth'});}
}
function renderPainActions(){if($('pain-actions').childElementCount)return;$('pain-actions').replaceChildren(...PAIN_POINTS.map(point=>{const b=btn('', 'pain-card',()=>painAction(point.id));b.append(svg(point.icon));const copy=make('span','pain-copy');copy.append(make('span','pain-title',point.title),make('strong','pain-action',point.action),make('span','pain-detail',point.detail));b.append(copy);b.setAttribute('aria-label',point.title+' — '+point.action);return b}));}
function renderFeed(){
 renderPainActions();renderQuickStart();
 const quick=[['all','ทั้งหมด','grid'],['home','บ้าน','home'],['coffee','กาแฟ','coffee'],['work','ทำงาน','desk'],['daily','ของใช้ประจำ','box']];
 $('quick-goals').replaceChildren(...quick.map(([id,label,ico])=>{const b=btn(label,'goal-chip',()=>selectCategory(id),category===id);keyed(b,'goal:'+id);b.prepend(art({icon:ico,tags:[id==='all'?'grid':id]},true));return b}));
 $('price-caps').replaceChildren(...[[null,'ทุกราคา'],[300,'฿300'],[500,'฿500'],[1000,'฿1,000']].map(([p,label])=>keyed(btn(label,'chip',()=>{kit=null;cap=p;filterChange()},cap===p),'cap:'+p)));
 $('categories').hidden=!moreCats;$('categories-toggle').setAttribute('aria-expanded',String(moreCats));$('categories-toggle').textContent=moreCats?'ย่อหมวด':'ดูทุกหมวด';
 if(moreCats)$('categories').replaceChildren(...lifestyles.map(l=>{const b=btn(l.label,'category-btn',()=>selectCategory(l.id),category===l.id);keyed(b,'category:'+l.id);b.prepend(art({icon:l.icon,tags:[l.id==='all'?'grid':l.id]},true));return b}));
 const results=kit?kitOffers(kit):searchOffers(active());const unpricedHidden=!kit&&cap!==null?searchOffers({...active(),cap:null}).filter(p=>p.price===null).length:0;const pn=$('price-notice');pn.hidden=!unpricedHidden;pn.replaceChildren();if(unpricedHidden){pn.append(make('p','',unpricedHidden+' สินค้าไม่ทราบราคา จึงยังไม่แสดงในงบนี้'),btn('ดูทุกราคา','soft-button',()=>{cap=null;filterChange()}))};$('catalog-count').textContent=results.length+' สินค้า · '+results.filter(p=>p.price!==null).length+' มีราคาอ้างอิง';
 const chips=[];if(kit)chips.push(['ชุด '+KITS.find(k=>k.id===kit).label,()=>{kit=null;filterChange()}]);if(query)chips.push(['คำค้น: '+query,()=>{query='';$('search').value='';filterChange()}]);if(category!=='all')chips.push([lifestyles.find(l=>l.id===category).label,()=>{category='all';filterChange()}]);if(cap!==null)chips.push(['ไม่เกิน '+currency(cap),()=>{cap=null;filterChange()}]);if(priority!=='all')chips.push([selectedPriorities[priority],()=>{priority='all';filterChange()}]);if(sort!=='recommended')chips.push([sort==='low'?'ราคาต่ำก่อน':'ราคาสูงก่อน',()=>{sort='recommended';filterChange()}]);$('active-filters').replaceChildren(...chips.map(([label,fn])=>btn(label+' ×','tag',fn)));
 $('clear-search').hidden=!query;$('reset-filters').hidden=!chips.length;
 const empty=make('div','empty-state');empty.append(make('h3','',unpricedHidden?'ยังไม่มีราคาที่ยืนยันว่าอยู่ในงบ':'ยังไม่พบสินค้าที่ตรงกัน'));const matched=matchingChecklist(query).filter(g=>!offersFor(g).length);const suggestion=suggestCategory(query);
 if(unpricedHidden)empty.append(make('p','','มีสินค้าที่เกี่ยวข้อง แต่เรายังไม่ทราบราคา'),btn('ดูสินค้าที่เกี่ยวข้อง','primary',()=>{cap=null;filterChange()}));
 else if(matched.length){empty.append(make('p','','มีในเช็กลิสต์แล้ว แต่ยังไม่มีลิงก์ที่ตรวจสอบแล้ว'));for(const g of matched.slice(0,4)){const line=make('div','missing-item');line.append(make('strong','',g.name),btn(groupStatus(state,g)==='need'?'✓ อยู่ในรายการ':'ใส่รายการ','soft-button',()=>status(g,groupStatus(state,g)==='need'?'skip':'need')));empty.append(line)}}
 else {empty.append(make('p','','ลองคำที่สั้นลง หรือเลือกหมวดใกล้เคียง'));if(suggestion)empty.append(btn('ดูหมวด '+lifestyles.find(l=>l.id===suggestion).label,'primary',()=>{cap=null;selectCategory(suggestion)}));}
 if(!unpricedHidden&&cap!==null)empty.append(btn('เอาตัวกรองราคาออก','soft-button',()=>{cap=null;filterChange()}));empty.append(btn('ดูสินค้าทั้งหมด','soft-button',resetFilters),btn('ดูเช็กลิสต์','soft-button',()=>{browse=true;$('check-search').value=query;showView('checklist')}));
 $('catalog').replaceChildren(...(results.length?results.slice(0,catalogLimit).map(productCard):[empty]));
 $('catalog-more').replaceChildren(...(results.length>catalogLimit?[btn('ดูสินค้าเพิ่ม ('+Math.min(16,results.length-catalogLimit)+')','soft-button',()=>{catalogLimit+=16;renderFeed()})]:[]));
 const tips=filterTips(category,priority,query);$('tip-feed').replaceChildren(...tips.map(t=>tipCard(t)));
}
function resetFilters(){kit=null;query='';category='all';cap=null;priority='all';sort='recommended';$('search').value='';toggleAdvanced(false);filterChange()}
let searchTimer; $('search').oninput=e=>{kit=null;query=e.target.value;filterChange(false);clearTimeout(searchTimer);if(query.trim())searchTimer=setTimeout(()=>track('search'),450)};
$('clear-search').onclick=()=>{query='';$('search').value='';filterChange();$('search').focus()};
$('advanced-toggle').onclick=()=>toggleAdvanced(!expanded);
$('cancel-advanced').onclick=()=>toggleAdvanced(false);
$('apply-advanced').onclick=()=>{const v=$('custom-cap').value;kit=null;cap=v===''?null:Math.max(0,Math.min(100000,Number(v)||0));priority=$('priority-filter').value;sort=$('sort').value;toggleAdvanced(false);filterChange()};
$('categories-toggle').onclick=()=>{moreCats=!moreCats;renderFeed()};$('reset-filters').onclick=resetFilters;
function goBudget(groupId=null){showView('budget');if(groupId)requestAnimationFrame(()=>{const target=document.getElementById('plan-'+groupId);target?.scrollIntoView({block:'center',behavior:reduceMotion.matches?'auto':'smooth'});target?.focus({preventScroll:true})});}
function browseGroup(g){kit=null;query=g.name;$('search').value=query;category='all';cap=null;priority='all';sort='low';showView('feed');requestAnimationFrame(()=>$('results-title').scrollIntoView({block:'start',behavior:reduceMotion.matches?'auto':'smooth'}));}
function externalShop(product,label='เปิดดูที่ Shopee'){if(demoMode||!product?.url)return null;const a=make('a','shop plan-shop external-shop',label);a.href=product.url;a.target='_blank';a.rel=(product.affiliate?'sponsored ':'')+'noopener noreferrer';a.setAttribute('aria-label',label+' — '+product.name+' (เปิดเว็บไซต์ภายนอก)');a.setAttribute('aria-describedby','commerce-note');a.addEventListener('click',()=>track('outbound'));return a;}
function confirmLocal(label,description,action){const oldTitle=$('round-title').textContent;const dialog=$('round-dialog');$('round-title').textContent=label;dialog.querySelector('p').textContent=description;$('round-confirm').textContent='ยืนยัน';$('round-confirm').onclick=()=>{dialog.close();$('round-title').textContent=oldTitle;action()};dialog.showModal();}
$('round-cancel').onclick=()=>$('round-dialog').close();
function editAmount(row,mode){
 currentAmount={groupId:row.group.id,productId:row.product?.id??null,mode};
 const buy=mode==='purchase';$('amount-title').textContent=buy?'จดยอดที่จ่ายจริง':'ใส่ราคาไว้ในแผน';
 $('amount-item').textContent=row.product?.name||row.group.name;
 $('amount-label').textContent=buy?'ยอดที่จ่ายที่ร้าน (บาท)':'ราคาโดยประมาณ (บาท)';
 $('amount-help').textContent=buy?'กรอกยอดที่คุณจ่ายที่ร้านแล้ว (รวมค่าส่งของชิ้นนี้ ถ้ามี) การจดนี้ไม่ใช่การส่งคำสั่งซื้อหรือชำระเงิน':'กรอกราคาที่คุณเช็กจากร้านเอง หากมีค่าส่งหรือส่วนลดให้ปรับยอดตามจริงได้';
 $('amount-input').value=buy?(groupStatus(state,row.group)==='bought'?row.cost:''):(row.cost??'');
 $('amount-submit').textContent=buy?'บันทึกยอดที่จ่าย':'บันทึกราคาประมาณ';
 $('amount-dialog').showModal();$('amount-input').focus();
}
$('amount-cancel').onclick=()=>$('amount-dialog').close();
$('amount-form').onsubmit=e=>{e.preventDefault();if(!currentAmount||!validMoney($('amount-input').value))return;const {groupId,productId,mode}=currentAmount;const val=$('amount-input').value,old=state,next=mode==='purchase'?markPurchase(state,groupId,val,productId):setEstimate(state,groupId,val,productId);$('amount-dialog').close();currentAmount=null;set(next);toast(mode==='purchase'?'จดยอดที่จ่ายแล้ว':'บันทึกราคาประมาณแล้ว',old);};
function flowNext(r){
 const hn=$('home-next');hn.hidden=!r.needed&&!r.paid.length;hn.replaceChildren(make('div','flow-copy',r.needed?r.needed+' รายการในแผน · '+(r.unpriced.length?'ยังไม่ทราบราคา '+r.unpriced.length+' รายการ':'ดูงบก่อนซื้อ'):'ทำแผนครบแล้ว'),btn(r.needed?'ดูแผนซื้อ':'ดูยอดซื้อจริง','primary',()=>goBudget()));
 const ln=$('list-next');ln.replaceChildren(make('div','flow-copy',r.needed?r.needed+' รายการที่ยังต้องซื้อ':'ยังไม่มีของที่ต้องซื้อ'),btn(r.needed||r.paid.length?'ดูแผนซื้อและงบ':'เลือกของที่ต้องการ','primary',()=>r.needed||r.paid.length?goBudget():showView('feed')));
 const sn=$('saved-next');sn.replaceChildren(make('div','flow-copy','การเก็บไว้ดูทีหลังไม่เพิ่มยอดในแผน เพิ่มในแผนซื้อเฉพาะสิ่งที่ขาด'),btn(r.needed?'ดูแผนซื้อ':'ค้นหาของที่ใช่','primary',()=>r.needed?goBudget():showView('feed')));
}
function renderList(){
 $('browse-toggle').textContent=browse?'ดูเฉพาะรายการของฉัน':'ดูเช็กลิสต์ทั้งหมด';$('browse-toggle').setAttribute('aria-pressed',String(browse));$('check-search-wrap').hidden=!browse;$('migration-note').hidden=!state.migrated;
 const q=$('check-search').value.trim().toLowerCase();const list=groups.filter(g=>browse?(!q||matchesGroup(g,q)):groupStatus(state,g)!=='skip');
 list.sort((a,b)=>['need','bought','own','skip'].indexOf(groupStatus(state,a))-['need','bought','own','skip'].indexOf(groupStatus(state,b)));
 const rows=list.slice(0,listLimit).map(g=>{const s=groupStatus(state,g),pick=products.find(p=>p.id===state.picks[g.id]),r=make('article','list-row');const top=make('div','list-top');top.append(art(g,true));const name=make('div','list-name');const paid=state.purchases[g.id],manual=state.manualPrices[g.id];name.append(make('h3','',pick?pick.name:g.name),make('small','',paid?'ซื้อแล้ว · '+currency(paid.amount):manual?'ราคาใส่เอง '+currency(manual.amount):pick?priceText(pick):offersFor(g).length?'มีสินค้าให้เลือก':'ยังไม่มีลิงก์ที่ตรวจสอบแล้ว'));if(s!=='bought'&&offersFor(g).length)name.append(btn('ดูตัวเลือก','inline-shop',()=>browseGroup(g)));top.append(name);r.append(top);
 const controls=make('div','list-actions');
 if(s==='bought'){controls.append(btn('✓ จดยอดแล้ว','list-button',()=>goBudget(g.id),true),btn('ดูยอดจริง','list-button',()=>goBudget(g.id)));}
 else {controls.append(btn(s==='need'?'✓ ต้องซื้อ':'ต้องซื้อ','list-button',()=>{if(s!=='need')status(g,'need')},s==='need'),btn(s==='own'?'✓ มีแล้ว':'มีแล้ว','list-button',()=>status(g,s==='own'?'skip':'own'),s==='own'));if(s==='need')controls.append(btn('ดูแผนซื้อ','list-button',()=>goBudget(g.id)));if(s!=='skip')controls.append(btn('นำออก','list-button remove',()=>status(g,'skip')));}
 [...controls.children].forEach((button,i)=>keyed(button,'check:'+g.id+':'+i));r.append(controls);const details=make('details','buy-detail');details.append(make('summary','','รายละเอียดและระดับความจำเป็น'),make('p','',g.description));const label=make('label','','ระดับความจำเป็น'),sel=make('select');for(const p of priorities){const o=make('option','',p.label);o.value=p.id;o.selected=effectivePriority(state,g)===p.id;sel.append(o)}keyed(sel,'check:'+g.id+':priority');sel.onchange=()=>set({priorities:{...state.priorities,[g.id]:sel.value}});label.append(sel);details.append(label);r.append(details);return r});
 const empty=make('div','empty-state');empty.append(make('h3','','ยังไม่มีรายการ'),make('p','','ค้นหาของที่ต้องใช้ หรือเปิดเช็กลิสต์เพื่อเริ่มวางแผน'),btn('หาสินค้า','primary',()=>showView('feed')));$('checklist-items').replaceChildren(...(rows.length?rows:[empty]));$('check-more').replaceChildren(...(list.length>listLimit?[btn('ดูรายการเพิ่ม','soft-button',()=>{listLimit+=24;renderList()})]:[]));
}
$('browse-toggle').onclick=()=>{browse=!browse;listLimit=24;renderList()};$('check-search').oninput=()=>{listLimit=24;renderList()};
function budgetLine(row,type){
 const g=row.group,p=row.product,card=make('article','plan-item '+type);card.id='plan-'+g.id;card.tabIndex=-1;
 const top=make('div','plan-item-head');top.append(art(g,true));const copy=make('div','plan-item-copy');
 const statusText=type==='paid'?'จดยอดแล้ว':type==='unpriced'?'รอตรวจราคา':type==='deferred'?'เกินงบ / รอได้':row.source==='manual'?'ราคาที่ใส่เอง':'อยู่ในแผน';
 copy.append(make('span','plan-status '+type,statusText),make('h3','',p?.name||g.name));if(type==='paid'||row.cost!==null&&row.cost!==undefined)copy.append(make('strong','plan-price',currency(row.cost)));else copy.append(make('strong','plan-price','ยังไม่ทราบราคา'));
 if(type==='selected'&&row.source==='catalog')copy.append(make('small','',priceText(p)+' · ราคาอ้างอิง ยังไม่รวมค่าส่ง'));
 if(type==='unpriced')copy.append(make('small','',offersFor(g).length?'ยังไม่รวมในงบจนกว่าจะใส่ราคาหรือเลือกสินค้า':'ยังไม่มีลิงก์ที่ตรวจสอบแล้ว · ใส่ราคาเองเพื่อวางแผนได้'));
 top.append(copy);card.append(top);
 const actions=make('div','plan-actions');
 if(type==='paid'){
  actions.append(btn('แก้ยอดจริง','soft-button',()=>editAmount(row,'purchase')),btn('ยกเลิกการจดยอด','soft-button',()=>{const old=state;set(undoPurchase(state,g.id));toast('ย้ายกลับไปยังรายการต้องซื้อแล้ว',old)}));[...actions.children].forEach(button=>keyed(button,'budget:'+g.id+':'+button.textContent));card.append(actions);return card;
 }
 const shop=externalShop(p,type==='unpriced'?'เปิดเช็กราคาที่ Shopee':'เปิดดูที่ Shopee');if(shop)card.append(shop);
 const next=type==='unpriced'?'ใส่ราคาที่เช็กแล้ว':type==='deferred'?(offersFor(g).length?'หาตัวเลือกอื่น':'ใส่ราคาที่เช็กแล้ว'):'จดยอดที่จ่าย (ถ้าซื้อแล้ว)';
 const act=btn(next,(type==='selected'?'soft-button':'primary')+' plan-primary',()=>type==='unpriced'||(type==='deferred'&&!offersFor(g).length)?editAmount(row,'estimate'):type==='deferred'?browseGroup(g):editAmount(row,'purchase'));keyed(act,'budget:'+g.id+':primary');card.append(act);
 const more=make('details','plan-more');more.append(make('summary','','จัดการรายการ'));
 if(offersFor(g).length&&type!=='deferred')actions.append(btn(p?'เปลี่ยนตัวเลือก':'เลือกสินค้าที่ตรงกัน','soft-button',()=>browseGroup(g)));
 if(type!=='unpriced'&&!(type==='deferred'&&!offersFor(g).length))actions.append(btn(row.source==='manual'?'แก้ราคาประมาณ':'ใส่ราคาที่เช็กแล้ว','soft-button',()=>editAmount(row,'estimate')));
 if(row.source==='manual')actions.append(btn('ใช้ราคาอ้างอิงแทน','soft-button',()=>{const old=state,manualPrices={...state.manualPrices};delete manualPrices[g.id];set({manualPrices});toast('กลับไปใช้ราคาอ้างอิงแล้ว',old)}));
 if(type!=='selected')actions.append(btn('จดยอดที่จ่าย (ถ้าซื้อแล้ว)','soft-button',()=>editAmount(row,'purchase')));
 actions.append(btn('นำออกจากแผน','soft-button',()=>status(g,'skip')));[...actions.children].forEach(button=>keyed(button,'budget:'+g.id+':'+button.textContent));more.append(actions);card.append(more);return card;
}
function jumpPlan(type){const section=document.getElementById('plan-section-'+type);section?.scrollIntoView({block:'start',behavior:reduceMotion.matches?'auto':'smooth'});section?.focus({preventScroll:true});}
function budgetSection(wrap,title,sub,rows,type){if(!rows.length)return;const section=make('section','plan-section');section.id='plan-section-'+type;section.tabIndex=-1;section.append(make('h2','',title+' · '+rows.length),make('p','plan-section-sub',sub));for(const row of rows)section.append(budgetLine(row,type));wrap.append(section)}
function renderBudget(){
 const configOpen=budgetEditing??(state.budget===null);$('budget-config').hidden=!configOpen;$('edit-budget').textContent=configOpen?'ปิดการตั้งงบ':state.budget===null?'ตั้งงบ':'แก้งบ';$('edit-budget').setAttribute('aria-expanded',String(configOpen));
 $('budget').value=state.budget??'';$('presets').replaceChildren(...[500,1000,1500,3000].map(v=>keyed(btn(currency(v),'chip',()=>set({budget:v}),state.budget===v),'preset:'+v)));
 $('modes').replaceChildren(...modes.map(m=>keyed(btn(m.label,'chip',()=>set({mode:m.id}),state.mode===m.id),'mode:'+m.id)));
 const r=plan(state),need=r.needed,incomplete=r.unpriced.length+r.deferred.length;
 $('after-plan-feedback').hidden=true;
 flowNext(r);
 const navBudget=document.querySelector('.mobile-nav [data-view=budget]');navBudget.querySelector('span').textContent=need?'งบ · '+need:'งบ';navBudget.setAttribute('aria-label',need?'งบ '+need+' รายการ'+(incomplete?' ยังไม่รวม '+incomplete+' รายการ':''):'งบ');$('budget-mini').hidden=(!need&&!r.paid.length&&state.budget===null)||view==='budget';$('mini-label').textContent=need?need+' รายการ · '+(incomplete?incomplete+' ยังไม่รวม':'วางแผนแล้ว'):r.paid.length?'ซื้อแล้ว '+r.paid.length+' รายการ':'ยังไม่มีรายการ';$('mini-value').textContent=state.budget===null?(r.spent+r.total?'ประมาณ '+currency(r.spent+r.total):'ดูงบ'):(incomplete?'เหลือเบื้องต้น ':'เหลือประมาณ ')+currency(r.remaining);
 const wrap=$('budget-details');wrap.replaceChildren();const head=make('div','total-box plan-total');head.append(make('span','','งบซื้อของรอบนี้'),make('strong','',state.budget===null?'ยังไม่ตั้งงบ':currency(state.budget)));
 const stats=make('div','budget-stat-grid');for(const [label,amount] of [['ยอดจ่ายจริงที่จด',r.spent],['ยอดในแผน (ประมาณ)',r.total]]){const v=make('div','budget-stat');v.append(make('span','',label),make('strong','',currency(amount)));stats.append(v)}head.append(stats);
 if(state.budget!==null){head.append(make('p',r.remaining<0?'budget-warning':'budget-left',r.remaining<0?'เกินงบแล้ว '+currency(-r.remaining):(incomplete?'งบเหลือเบื้องต้น ':'งบเหลือหลังแผน ')+currency(r.remaining)));const bar=make('div','budget-progress');const paid=make('div','paid-progress'),planned=make('div','planned-progress');const denom=Math.max(1,state.budget,r.spent+r.total);paid.style.width=(r.spent/denom*100)+'%';planned.style.width=(r.total/denom*100)+'%';bar.append(paid,planned);bar.setAttribute('aria-label','ยอดจ่ายจริงและยอดที่วางแผน');head.append(bar)}
 if(incomplete){head.append(btn(r.unpriced.length?'ยังไม่ทราบราคา '+r.unpriced.length+' รายการ':'ดู '+r.deferred.length+' รายการที่เกินงบ','budget-warning plan-jump',()=>jumpPlan(r.unpriced.length?'unpriced':'deferred')));if(r.unpriced.length&&r.deferred.length)head.append(btn('ดู '+r.deferred.length+' รายการที่เกินงบ','soft-button plan-jump',()=>jumpPlan('deferred')));}else if(r.selected.length)head.append(btn('ดู '+r.selected.length+' รายการในงบ','primary plan-jump',()=>jumpPlan('selected')));else if(r.paid.length)head.append(btn('ดูรายการที่ซื้อแล้ว','soft-button plan-jump',()=>jumpPlan('paid')));wrap.append(head);
 if(r.unpriced.length)wrap.append(make('p','unknown-plan-note','ยังไม่ทราบราคา '+r.unpriced.length+' รายการ · ไม่รวมในยอดประมาณหรือเงินที่เหลือ อย่าเพิ่งถือว่าอยู่ในงบทั้งหมด'));
 const nav=make('div','plan-next-actions');nav.append(btn('เพิ่มของที่ยังขาด','soft-button',()=>{browse=true;listLimit=24;$('check-search').value='';showView('checklist')}),btn('ค้นหาสินค้า','soft-button',()=>showView('feed')));wrap.append(nav,make('p','small-disclosure','ราคาที่เตรียมซื้อเป็นราคาอ้างอิงหรือราคาที่คุณกรอกเอง ไม่ใช่ยอดชำระจริง'));
 budgetSection(wrap,'เช็กราคาก่อน','ตรวจราคาแล้วกรอกยอดประมาณ หรือเลือกสินค้าที่ตรงกัน',r.unpriced,'unpriced');
 budgetSection(wrap,'รายการในงบ',demoMode?'ตัวอย่างยอดเพื่อฝึกวางแผน ไม่ใช่ราคาจากร้านค้า':'ดูสินค้าใน Shopee แล้วตัดสินใจเอง จะกลับมาจดยอดจริงก็ได้',r.selected,'selected');
 budgetSection(wrap,'พักไว้ก่อน','งบที่เหลือยังไม่พอสำหรับรายการนี้ เลือกรุ่นอื่นหรือปรับงบ',r.deferred,'deferred');
 budgetSection(wrap,'ยอดที่จ่ายจริง','รายการที่คุณจดเองหลังซื้อที่ร้าน ไม่ใช่คำสั่งซื้อบนเว็บนี้',r.paid,'paid');
 if(!need){const done=make('div','plan-finished');done.append(make('h3','',r.paid.length?'ทำแผนครบแล้ว':'เริ่มจากสิ่งที่ต้องซื้อ'),make('p','',r.paid.length?'บันทึกประวัติไว้แล้วเริ่มรอบใหม่ได้เมื่อพร้อม':'เลือกของที่ขาดจริงจากเช็กลิสต์ ไม่ต้องซื้อสิ่งที่มีแล้ว'),btn(r.paid.length?'เริ่มรอบใหม่':'เปิดเช็กลิสต์','primary',()=>r.paid.length?startRoundDialog():(browse=true,showView('checklist'))));wrap.append(done);}
 else if(r.paid.length)wrap.append(btn('เริ่มรอบใหม่','soft-button',startRoundDialog));
 if(state.history.length){const history=make('details','budget-extra');history.append(make('summary','','ประวัติรอบที่ผ่านมา ('+state.history.length+')'));for(const h of state.history.slice().reverse())history.append(make('p','',h.date+' · '+h.count+' รายการ · '+currency(h.spent)));wrap.append(history)}
}
function startRoundDialog(){confirmLocal('เริ่มซื้อของรอบใหม่?','บันทึกยอดซื้อแล้วของรอบนี้ในประวัติ ย้ายสิ่งที่ซื้อแล้วเป็น “มีแล้ว” และคงรายการที่ยังขาดไว้',()=>{const old=state;set(startNewRound(state));toast('เริ่มรอบใหม่แล้ว',old)});}
$('edit-budget').onclick=()=>{budgetEditing=!(budgetEditing??(state.budget===null));renderBudget();if(budgetEditing)$('budget').focus({preventScroll:true})};$('close-budget-config').onclick=()=>{budgetEditing=false;renderBudget()};$('budget').onchange=e=>set({budget:e.target.value===''?null:Number(e.target.value)});$('clear-budget').onclick=()=>{budgetEditing=false;set({budget:null})};
function renderSaved(){const items=products.filter(p=>saved.includes(p.id));$('saved-feed').replaceChildren(...items.slice(0,savedLimit).map(productCard),...TIPS.filter(t=>saved.includes(t.id)).map(t=>tipCard(t,true)));if(!saved.length){const empty=make('div','empty-state');empty.append(make('h3','','ยังไม่ได้เก็บอะไรไว้'),make('p','','เก็บของที่สนใจมาเทียบภายหลังได้ โดยไม่กระทบงบ'),btn('ค้นหาของที่ต้องการ','primary',()=>showView('feed')));$('saved-feed').append(empty)};$('saved-more').replaceChildren(...(items.length>savedLimit?[btn('ดูเพิ่ม','soft-button',()=>{savedLimit+=20;renderSaved()})]:[]))}
function render(){const snapshot=focusSnapshot();renderBudget();if(view==='feed')renderFeed();if(view==='checklist')renderList();if(view==='saved')renderSaved();restoreFocus(snapshot)}
const initialKit=sharedKit(location.search);if(initialKit){kit=initialKit;track('kit_view');}
showView('feed');
