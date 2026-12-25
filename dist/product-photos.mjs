// Exact SKU photos are only listed after a source explicitly authorizes display outside Shopee.
// Keep this public manifest limited to image path, exact product ID and nonprivate provenance.
// Do not put API credentials, private letters, tokens or scraped URLs in this static site.
export const approvedProductPhotos=Object.freeze({});
export function approvedPhoto(productId, registry=approvedProductPhotos){
 const entry=registry[productId];
 if(!entry||entry.productId!==productId||entry.permission!=='affiliate-creative'||typeof entry.attribution!=='string'||!entry.attribution.trim()||typeof entry.source!=='string'||!entry.source.startsWith('https://')||!/^media\/approved\/[a-zA-Z0-9_-]+\.(?:jpg|jpeg|png|webp)$/.test(entry.path))return null;
 return entry;
}
