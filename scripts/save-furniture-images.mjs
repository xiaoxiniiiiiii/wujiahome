import sharp from 'sharp';
import {readFileSync,existsSync} from 'node:fs';
import {furnitureProducts} from '../src/furniture.js';
const paths=JSON.parse(readFileSync('tmp/furniture-image-paths.json','utf8'));
let saved=0;
for(const {id,path} of paths){
 if(!furnitureProducts.some(p=>p.id===id)||!path||!existsSync(path))throw Error('Invalid furniture image: '+id);
 await sharp(path).resize(800,800,{fit:'contain',background:'#f6f3eb'}).webp({quality:88}).toFile(`public/assets/products/${id}.webp`);
 saved++;
}
console.log(`Saved ${saved} individual furniture WebP images.`);
if(saved===furnitureProducts.length){
 const tiles=await Promise.all(furnitureProducts.map(async(p,i)=>({input:await sharp(`public${p.image}`).resize(256,256).toBuffer(),left:(i%5)*256,top:Math.floor(i/5)*256})));
 await sharp({create:{width:1280,height:1024,channels:3,background:'#f6f3eb'}}).composite(tiles).webp({quality:90}).toFile('tmp/furniture-review.webp');
 console.log('Prepared a contact sheet for product-image inspection.');
}
