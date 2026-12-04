import express from 'express';
import dotenv from 'dotenv';
import {randomBytes,scryptSync,timingSafeEqual,createHmac} from 'node:crypto';
import {mkdirSync,readFileSync,writeFileSync,renameSync,existsSync} from 'node:fs';
import {dirname} from 'node:path';
import {initialProducts} from '../src/catalog.js';
import {migrateCatalog} from './migrate-catalog.mjs';
dotenv.config({quiet:true});
const app=express(),port=Number(process.env.PORT||3001);
const origin=process.env.SITE_ORIGIN||'http://localhost:5173';
const file=process.env.STORE_PATH||'data/store.json';
mkdirSync(dirname(file),{recursive:true});
const db=existsSync(file)?JSON.parse(readFileSync(file,'utf8')):{products:initialProducts,orders:[]};
migrateCatalog(db);
function save(){writeFileSync(file+'.tmp',JSON.stringify(db,null,2),'utf8');renameSync(file+'.tmp',file);}
function confirmPaid(order,status){if(order.paidAt)return;order.status=status;order.paidAt=new Date().toISOString();if(status==='Paid')for(const line of order.items){const product=db.products.find(p=>p.id===line.id);if(product)product.stock=Math.max(0,product.stock-line.qty);}save();}
save();
const password=process.env.ADMIN_PASSWORD;
if(!password||password.length<12)throw new Error('Set a unique ADMIN_PASSWORD of at least 12 characters in .env');
const salt=randomBytes(16),passwordHash=scryptSync(password,salt,64),sessions=new Map(),attempts=new Map();
const paypalConfigured=!!(process.env.PAYPAL_CLIENT_ID&&process.env.PAYPAL_CLIENT_SECRET);
const stripeConfigured=!!(process.env.STRIPE_SECRET_KEY&&process.env.STRIPE_WEBHOOK_SECRET);
const paypalBase=process.env.PAYPAL_ENV==='live'?'https://api-m.paypal.com':'https://api-m.sandbox.paypal.com';
const money=n=>Math.round(n*100)/100;
function stripOrder(o){const {address,...safe}=o;return safe;}
function cookie(req){return req.headers.cookie?.split(';').map(s=>s.trim()).find(s=>s.startsWith('wj_session='))?.slice(11);}
function requireAdmin(req,res,next){const token=cookie(req),session=sessions.get(token);if(!session||session.expires<Date.now()){sessions.delete(token);return res.status(401).json({error:'Please sign in.'});}next();}
function error(res,message,status=400){return res.status(status).json({error:message});}
async function paypalToken(){const r=await fetch(paypalBase+'/v1/oauth2/token',{method:'POST',headers:{Authorization:'Basic '+Buffer.from(process.env.PAYPAL_CLIENT_ID+':'+process.env.PAYPAL_CLIENT_SECRET).toString('base64'),'Content-Type':'application/x-www-form-urlencoded'},body:'grant_type=client_credentials',signal:AbortSignal.timeout(20000)});if(!r.ok)throw new Error('PayPal authentication failed');return (await r.json()).access_token;}
// Verify Stripe's signature against the raw payload before accepting a payment event.
app.post('/api/payments/stripe/webhook',express.raw({type:'application/json'}),(req,res)=>{
 const signature=req.headers['stripe-signature']||'',parts=signature.split(','),t=parts.find(x=>x.startsWith('t='))?.slice(2),hashes=parts.filter(x=>x.startsWith('v1=')).map(x=>x.slice(3));
 if(!process.env.STRIPE_WEBHOOK_SECRET||!t||Math.abs(Date.now()/1000-Number(t))>300)return error(res,'Invalid webhook',400);
 const expected=createHmac('sha256',process.env.STRIPE_WEBHOOK_SECRET).update(t+'.').update(req.body).digest('hex');
 if(!hashes.some(h=>h.length===expected.length&&timingSafeEqual(Buffer.from(h),Buffer.from(expected))))return error(res,'Invalid signature',400);
 try{const event=JSON.parse(req.body.toString('utf8'));if(['checkout.session.completed','checkout.session.async_payment_succeeded'].includes(event.type)){const session=event.data.object,order=db.orders.find(o=>o.stripeId===session.id);if(order&&session.payment_status==='paid'&&session.amount_total===Math.round(order.total*100)&&session.currency==='usd'){confirmPaid(order,session.livemode?'Paid':'Sandbox — paid');}}res.json({received:true});}catch{error(res,'Invalid payload');}
});
app.use(express.json({limit:'50kb'}));
app.use('/api',(req,res,next)=>{res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');if(!['GET','HEAD'].includes(req.method)&&req.headers.origin&&![origin,`http://${req.headers.host}`,`https://${req.headers.host}`].includes(req.headers.origin))return error(res,'Origin not allowed',403);next();});
app.get('/api/health',(req,res)=>res.json({ok:true}));
app.get('/api/products',(req,res)=>res.json(db.products.filter(p=>p.active)));
app.get('/api/payment-config',(req,res)=>res.json({paypal:paypalConfigured,stripe:stripeConfigured,paypalEnvironment:process.env.PAYPAL_ENV||'sandbox',stripeEnvironment:process.env.STRIPE_SECRET_KEY?.startsWith('sk_live_')?'live':'sandbox'}));
app.post('/api/admin/login',(req,res)=>{
 const key=req.ip,history=attempts.get(key)||{count:0,start:Date.now()};if(Date.now()-history.start>15*60*1000){history.count=0;history.start=Date.now();}if(history.count>=10)return error(res,'Too many attempts. Try again in 15 minutes.',429);
 const valid=typeof req.body.password==='string'&&req.body.password.length<=200&&req.body.username===(process.env.ADMIN_USER||'admin')&&timingSafeEqual(scryptSync(req.body.password,salt,64),passwordHash);
 if(!valid){history.count++;attempts.set(key,history);return error(res,'Incorrect username or password.',401);}attempts.delete(key);const token=randomBytes(32).toString('hex');sessions.set(token,{expires:Date.now()+8*60*60*1000});res.setHeader('Set-Cookie',`wj_session=${token}; HttpOnly; SameSite=Strict; Path=/api; Max-Age=28800${origin.startsWith('https:')?'; Secure':''}`);res.json({ok:true});
});
app.get('/api/admin/session',requireAdmin,(req,res)=>res.json({ok:true}));
app.post('/api/admin/logout',requireAdmin,(req,res)=>{sessions.delete(cookie(req));res.setHeader('Set-Cookie','wj_session=; HttpOnly; SameSite=Strict; Path=/api; Max-Age=0');res.json({ok:true});});
app.get('/api/admin/products',requireAdmin,(req,res)=>res.json(db.products));
app.get('/api/admin/orders',requireAdmin,(req,res)=>res.json([...db.orders].reverse()));
app.patch('/api/admin/products/:id',requireAdmin,(req,res)=>{
 const p=db.products.find(p=>p.id===req.params.id);if(!p)return error(res,'Product not found',404);
 const {name,price,stock,active}=req.body;if(typeof name!=='string'||!name.trim()||name.length>120||!Number.isFinite(price)||price<2||price>500||!Number.isInteger(stock)||stock<0||stock>100000||typeof active!=='boolean')return error(res,'Use a name, price $2–$500 and a nonnegative integer stock.');
 Object.assign(p,{name:name.trim(),price:money(price),stock,active});save();res.json(p);
});
app.patch('/api/admin/orders/:id',requireAdmin,(req,res)=>{
 const o=db.orders.find(o=>o.id===req.params.id);if(!o)return error(res,'Order not found',404);
 if(!['Shipped','Completed'].includes(req.body.status))return error(res,'Choose a fulfillment status. Payment status is set by the provider.');
 if(!['Paid','Shipped','Completed'].includes(o.status))return error(res,'Only confirmed paid orders can be fulfilled.');
 const tracking=String(req.body.tracking||'').slice(0,150),carrier=String(req.body.carrier||'').slice(0,80);if(req.body.status==='Shipped'&&(!tracking||!carrier))return error(res,'Carrier and tracking number are required.');
 Object.assign(o,{status:req.body.status,tracking,carrier});save();res.json(o);
});
app.post('/api/orders',(req,res)=>{
 const {email,name,address,city,region,postal,country,items,method,accepted}=req.body;
 const fields=[name,address,city,region,postal];if(typeof email!=='string'||!/^\S+@\S+\.\S+$/.test(email)||email.length>200||fields.some(v=>typeof v!=='string'||!v.trim()||v.length>200)||country!=='US'||accepted!==true||!['paypal','card'].includes(method)||!Array.isArray(items)||!items.length||items.length>100)return error(res,'Please complete the address, email, payment method and terms.');
 const unique=new Set(),lines=[];for(const item of items){const p=db.products.find(p=>p.id===item.id&&p.active);if(!p||!Number.isInteger(item.qty)||item.qty<1||item.qty>Math.min(20,p.stock)||unique.has(item.id))return error(res,'A product is unavailable or its quantity is invalid.');unique.add(item.id);lines.push({id:p.id,name:p.name,price:p.price,qty:item.qty,image:p.image});}
 const subtotal=money(lines.reduce((s,i)=>s+i.price*i.qty,0)),shipping=subtotal>=100?0:8;
 const order={id:'WJ-'+Date.now().toString(36).toUpperCase()+'-'+randomBytes(3).toString('hex').toUpperCase(),accessToken:randomBytes(24).toString('hex'),createdAt:new Date().toISOString(),returnOrigin:req.headers.origin||origin,email:email.trim().toLowerCase(),name:name.trim(),address:{address:address.trim(),city:city.trim(),region:region.trim(),postal:postal.trim(),country},items:lines,subtotal,shipping,total:money(subtotal+shipping),method,status:'Awaiting payment',tracking:'',carrier:''};
 db.orders.push(order);save();res.status(201).json({id:order.id,accessToken:order.accessToken,total:order.total});
});
app.post('/api/orders/track',(req,res)=>{const o=db.orders.find(o=>o.id===String(req.body.id||'').trim().toUpperCase()&&o.email===String(req.body.email||'').trim().toLowerCase());if(!o)return error(res,'No matching order. Check your reference and email.',404);const {accessToken,email,name,...safe}=stripOrder(o);res.json(safe);});
function owned(req){return db.orders.find(o=>o.id===req.body.id&&o.accessToken===req.body.accessToken);}
app.post('/api/payments/start',async(req,res)=>{
 const o=owned(req);if(!o)return error(res,'Order not found',404);if(o.status==='Paid'||o.status==='Shipped'||o.status==='Completed')return error(res,'Order already paid.');
 try{
  const returnUrl=(o.returnOrigin||origin)+`/?payment=return&order=${encodeURIComponent(o.id)}&key=${o.accessToken}`;
  const cancelUrl=(o.returnOrigin||origin)+`/?payment=cancel&order=${encodeURIComponent(o.id)}&key=${o.accessToken}`;
  if(o.method==='paypal'&&paypalConfigured){const token=await paypalToken();const response=await fetch(paypalBase+'/v2/checkout/orders',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json','PayPal-Request-Id':o.id},body:JSON.stringify({intent:'CAPTURE',purchase_units:[{reference_id:o.id,amount:{currency_code:'USD',value:o.total.toFixed(2)}}],payment_source:{paypal:{experience_context:{return_url:returnUrl,cancel_url:cancelUrl,user_action:'PAY_NOW'}}}}),signal:AbortSignal.timeout(20000)});const body=await response.json();if(!response.ok)throw new Error('PayPal checkout unavailable.');const approval=body.links?.find(l=>['payer-action','approve'].includes(l.rel))?.href;if(!approval)throw new Error('PayPal approval link missing.');o.paypalId=body.id;save();return res.json({url:approval});}
  if(o.method==='card'&&stripeConfigured){const body=new URLSearchParams({mode:'payment',success_url:returnUrl,cancel_url:cancelUrl,customer_email:o.email,client_reference_id:o.id,'metadata[order_id]':o.id,'payment_method_types[0]':'card','line_items[0][price_data][currency]':'usd','line_items[0][price_data][unit_amount]':String(Math.round(o.total*100)),'line_items[0][price_data][product_data][name]':'Wujia Home Order '+o.id,'line_items[0][quantity]':'1'});const response=await fetch('https://api.stripe.com/v1/checkout/sessions',{method:'POST',headers:{Authorization:'Bearer '+process.env.STRIPE_SECRET_KEY,'Content-Type':'application/x-www-form-urlencoded','Idempotency-Key':o.id},body,signal:AbortSignal.timeout(20000)});const result=await response.json();if(!response.ok||!result.url)throw new Error('Card checkout unavailable.');o.stripeId=result.id;save();return res.json({url:result.url});}
  o.status='Demo — unpaid';save();res.json({url:(o.returnOrigin||origin)+`/?payment=demo&order=${encodeURIComponent(o.id)}&key=${o.accessToken}`});
 }catch(e){console.error('Payment setup error:',e.message);error(res,'Unable to reach the payment provider. Your order is saved and unpaid; please retry.',502);}
});
app.post('/api/payments/confirm',async(req,res)=>{
 const o=owned(req);if(!o)return error(res,'Order not found',404);
 try{if(o.paypalId&&o.status==='Awaiting payment'){const token=await paypalToken();const response=await fetch(paypalBase+`/v2/checkout/orders/${o.paypalId}/capture`,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json','PayPal-Request-Id':o.id+'-capture'},body:'{}',signal:AbortSignal.timeout(20000)});let body=await response.json();if(!response.ok){const read=await fetch(paypalBase+`/v2/checkout/orders/${o.paypalId}`,{headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(20000)});body=await read.json();}const capture=body.purchase_units?.[0]?.payments?.captures?.find(c=>c.status==='COMPLETED');if(body.status==='COMPLETED'&&capture?.amount?.currency_code==='USD'&&Number(capture.amount.value)===o.total){confirmPaid(o,process.env.PAYPAL_ENV==='live'?'Paid':'Sandbox — paid');}}
 res.json(stripOrder({...o,accessToken:undefined}));}catch{error(res,'Payment confirmation is pending. Please check tracking shortly.',502);}
});
app.use((err,req,res,next)=>{console.error(err.message);res.status(400).json({error:'Invalid request.'});});
app.listen(port,'127.0.0.1',()=>console.log(`Wujia API ready on http://127.0.0.1:${port}`));


