import {initialProducts,replacedProductIds} from '../src/catalog.js';

// New IDs keep saved carts from silently turning a retired textile into furniture.
// Historical order lines keep their original names, prices and SKUs.
export function migrateCatalog(db){
 const revision='2026-12-04-home-replacements';
 if(db.catalogRevision===revision)return;
 db.products=db.products.filter(p=>!Object.hasOwn(replacedProductIds,p.id));
 for(const id of Object.values(replacedProductIds)){
  if(!db.products.some(p=>p.id===id))db.products.push({...initialProducts.find(p=>p.id===id)});
 }
 db.catalogRevision=revision;
}
