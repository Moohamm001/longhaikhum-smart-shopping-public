import {KITS} from './kits.mjs';
const ORIGIN=typeof document!=='undefined'?new URL('.',document.baseURI).href:'https://example.invalid/';
export function sharedKit(search){
 const id=new URLSearchParams(search).get('kit');
 return KITS.some(k=>k.id===id)?id:null;
}
export function shareUrl(id,origin=ORIGIN){
 if(!KITS.some(k=>k.id===id))return null;
 const u=new URL('.',origin);u.searchParams.set('kit',id);return u.href;
}
export const guideUrl=id=>KITS.some(k=>k.id===id)?'./guides/'+id+'.html':null;
