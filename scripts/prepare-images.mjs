import sharp from 'sharp';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {initialProducts,replacedProductIds,vaseReplacementIds} from '../src/catalog.js';
const paths=JSON.parse(readFileSync('tmp/image-paths.json','utf8'));
mkdirSync('public/assets/products',{recursive:true});
for(const [category,path] of Object.entries(paths)){
 const {width,height}=await sharp(path).metadata();
 // The storage sheet has a taller final row; boundaries were checked against the source image.
 const rowFractions=category==='organization'?[0,.25,.49,.707,1]:[0,.25,.5,.75,1];
 for(let i=0;i<16;i++){
  if(Object.hasOwn(replacedProductIds,`${category}-${i+1}`)||Object.hasOwn(vaseReplacementIds,`${category}-${i+1}`))continue;
  const col=i%4,row=Math.floor(i/4),left=Math.floor(col*width/4),right=Math.floor((col+1)*width/4),top=Math.floor(rowFractions[row]*height),bottom=Math.floor(rowFractions[row+1]*height);
  await sharp(path).extract({left,top,width:right-left,height:bottom-top}).resize(640,640,{fit:'contain',background:'#f6f3eb'}).webp({quality:88}).toFile(`public/assets/products/${category}-${i+1}.webp`);
 }
}
writeFileSync('public/assets/products/manifest.json',JSON.stringify({source:'Built-in imagegen; unbranded product photography',format:'webp',count:initialProducts.length,categories:Object.keys(paths),replacements:replacedProductIds,vases:vaseReplacementIds,furniture:initialProducts.filter(p=>p.type==='furniture').map(p=>p.id)},null,2),'utf8');
console.log('Prepared original WebP product images; kept the separately generated replacement images.');
