import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {existsSync,readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import sharp from 'sharp';
import {initialProducts,categories,replacedProductIds} from '../src/catalog.js';
import {migrateCatalog} from '../server/migrate-catalog.mjs';
import {furnitureProducts} from '../src/furniture.js';
import {policies} from '../src/policies.js';
assert.equal(initialProducts.length,100);
assert.equal(new Set(initialProducts.map(p=>p.id)).size,100);
assert.equal(furnitureProducts.length,20);
assert.ok(furnitureProducts.every(p=>p.price>=100&&p.price<=500));
assert.equal(policies.terms.sections.length,17);
for(const c of categories)assert.equal(initialProducts.filter(p=>p.category===c.id).length,20);
for(const p of initialProducts){assert.ok(p.price>=2&&p.price<=500);assert.ok(!/towel|bathrobe/i.test(p.name));assert.ok(existsSync('public'+p.image),p.image);assert.equal((await sharp('public'+p.image).metadata()).format,'webp');}
const historicalOrder={items:[{id:'bedding-3',name:'Original product',price:38}]};
const migrationDb={products:[...Object.keys(replacedProductIds).map(id=>({id})),{id:'custom-item',price:88}],orders:[historicalOrder]};
migrateCatalog(migrationDb);
assert.equal(migrationDb.products.length,30);
assert.ok(migrationDb.products.some(p=>p.id==='custom-item'&&p.price===88));
assert.ok(migrationDb.products.every(p=>!Object.hasOwn(replacedProductIds,p.id)));
assert.deepEqual(migrationDb.orders,[historicalOrder]);
migrationDb.products.find(p=>p.id==='oak-bedside-table').price=140;
migrationDb.products.find(p=>p.id===furnitureProducts[0].id).price=499;
migrateCatalog(migrationDb);
assert.equal(migrationDb.products.find(p=>p.id==='oak-bedside-table').price,140);
assert.equal(migrationDb.products.find(p=>p.id===furnitureProducts[0].id).price,499);
assert.equal(migrationDb.products.length,30);
const existingDb={products:[{id:'custom-item',price:88}],orders:[],catalogRevision:'2026-12-04-home-replacements'};
migrateCatalog(existingDb);
assert.equal(existingDb.products.length,21);
assert.equal(existingDb.products.find(p=>p.id==='custom-item').price,88);
assert.equal((await sharp('public/assets/hero.webp').metadata()).format,'webp');
assert.ok(!readFileSync('src/styles.css','utf8').includes('gradient('));
console.log('PASS: 5 categories, 100 mapped WebP images, 20 new furniture products at $100–$500, idempotent catalog migration, hero, 17 terms sections, solid colors.');
const port=3199,base=`http://127.0.0.1:${port}/api`,storePath=resolve('tmp',`check-store-${Date.now()}.json`);
const password='Check-Only-'+Date.now()+'-Secret';
const child=spawn(process.execPath,['server/index.mjs'],{env:{...process.env,PORT:String(port),STORE_PATH:storePath,ADMIN_USER:'check-admin',ADMIN_PASSWORD:password,PAYPAL_CLIENT_ID:'',PAYPAL_CLIENT_SECRET:'',STRIPE_SECRET_KEY:'',STRIPE_WEBHOOK_SECRET:'',SITE_ORIGIN:'http://localhost:5173'},stdio:['ignore','pipe','pipe']});
let logs='';child.stdout.on('data',b=>logs+=b);child.stderr.on('data',b=>logs+=b);
async function request(path,body,method,cookie){const r=await fetch(base+path,{method:method||(body?'POST':'GET'),headers:{'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},...(body?{body:JSON.stringify(body)}:{})});return {status:r.status,data:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]};}
try{
 let ready=false;for(let i=0;i<60;i++){try{if((await request('/health')).status===200){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,100));}assert.ok(ready,logs);
 assert.equal((await request('/admin/orders')).status,401);
 const config=await request('/payment-config');assert.equal(config.data.paypal,false);assert.equal(config.data.stripe,false);
 const wrong=await request('/admin/login',{username:'check-admin',password:'wrong'});assert.equal(wrong.status,401);
 const login=await request('/admin/login',{username:'check-admin',password});assert.equal(login.status,200);assert.ok(login.cookie);
 const p=initialProducts[0];
 for(const price of [2,500,1.99,500.01]){
  const result=await request('/admin/products/'+p.id,{name:p.name,price,stock:11,active:true},'PATCH',login.cookie);
  assert.equal(result.status,price>=2&&price<=500?200:400);
 }
 const patch=await request('/admin/products/'+p.id,{name:p.name,price:95,stock:11,active:true},'PATCH',login.cookie);assert.equal(patch.status,200);
 assert.equal((await request('/products')).data.find(i=>i.id===p.id).price,95);
 const payload={email:'integration@example.invalid',name:'Integration Test',address:'123 Test Street',city:'Test City',region:'CA',postal:'90210',country:'US',method:'paypal',accepted:true,items:[{id:p.id,qty:1,price:.01}]};
 const invalid=await request('/orders',{...payload,items:[{id:p.id,qty:-1}]});assert.equal(invalid.status,400);
 assert.equal((await request('/orders',{...payload,accepted:false})).status,400);
 const created=await request('/orders',payload);assert.equal(created.status,201);assert.equal(created.data.total,103); // $95 server price + $8 shipping, ignoring tampered client price.
 assert.equal((await request('/payments/start',{id:created.data.id,accessToken:'forged'})).status,404);
 const demo=await request('/payments/start',created.data);assert.equal(demo.status,200);assert.ok(demo.data.url.startsWith('http://localhost:5173/?payment=demo'));
 const confirm=await request('/payments/confirm',created.data);assert.equal(confirm.data.status,'Demo — unpaid');
 const track=await request('/orders/track',{id:created.data.id,email:payload.email});assert.equal(track.status,200);assert.equal(track.data.status,'Demo — unpaid');assert.equal(track.data.accessToken,undefined);assert.equal(track.data.address,undefined);
 assert.equal((await request('/orders/track',{id:created.data.id,email:'incorrect@example.invalid'})).status,404);
 const orders=await request('/admin/orders',undefined,undefined,login.cookie);assert.equal(orders.data.length,1);
 assert.equal((await request('/admin/orders/'+created.data.id,{status:'Shipped',carrier:'Test',tracking:'123'},'PATCH',login.cookie)).status,400);
 assert.equal((await request('/payments/stripe/webhook',{})).status,400);
 assert.equal(JSON.parse(readFileSync(storePath,'utf8')).orders[0].status,'Demo — unpaid');
 assert.equal((await request('/admin/logout',{},undefined,login.cookie)).status,200);
 assert.equal((await request('/admin/orders',undefined,undefined,login.cookie)).status,401);
 console.log('PASS: protected admin, login/logout, persistent product edits, server-calculated totals, invalid quantity/consent rejection, payment ownership, demo redirect, unpaid status, private tracking and fulfillment protection.');
}finally{child.kill();}
