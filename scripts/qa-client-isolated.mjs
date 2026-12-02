#!/usr/bin/env node
// Two-client end-to-end isolation: isolated filesystem, SQLite and HTTP server.
import {mkdtempSync,cpSync,mkdirSync,symlinkSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve,join} from 'node:path';
import {spawn} from 'node:child_process';
import {randomBytes,scryptSync} from 'node:crypto';
import {setTimeout as delay} from 'node:timers/promises';
import {freePort} from './lib/free-port.mjs';
import {normalizeCatalog} from '../api/imeive.mjs';
const root=resolve(import.meta.dirname,'..'),dir=mkdtempSync(join(tmpdir(),'ws-clients-'));
let child;
const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
try{
 cpSync(join(root,'api'),join(dir,'api'),{recursive:true});
 mkdirSync(join(dir,'data'));symlinkSync(join(root,'node_modules'),join(dir,'node_modules'),'dir');
 const {DatabaseSync}=await import('node:sqlite');
 const db=new DatabaseSync(join(dir,'data','websystem.sqlite'));
 db.exec((await import('node:fs')).readFileSync(join(dir,'api/schema.sql'),'utf8'));
 db.exec('PRAGMA busy_timeout=15000');
 // Client schema is created by server on startup; seed after startup.
 const port=String(await freePort()),origin='https://unlockertools.tech',base='http://127.0.0.1:'+port;
 child=spawn(process.execPath,[join(dir,'api/server.mjs')],{cwd:dir,env:{...process.env,HOST:'127.0.0.1',PORT:port,APP_ORIGIN:origin,ADMIN_ALLOWED_IPS:'127.0.0.1',WALLET_REQUESTS_ENABLED:'false'},stdio:'pipe'});
 let serverLog='';child.stdout.resume();child.stderr.on('data',d=>{serverLog=(serverLog+d).slice(-2000)});
 let ready=false;
 for(let i=0;i<120&&child.exitCode===null;i++){try{if((await fetch(base+'/api/health',{signal:AbortSignal.timeout(500)})).ok){ready=true;break}}catch{}await delay(250)}
 assert(ready,'API failed to start'+(child.exitCode!==null?' (server exited with code '+child.exitCode+')':' within the wait window')+(serverLog?': '+serverLog.trim().split('\n').slice(-5).join(' | '):''));
 const users=[];
 for(const i of [1,2]){
  const salt=randomBytes(24).toString('hex'),password='client-password-test-'+i+'-long',hash=scryptSync(password,salt,64).toString('hex');
  const id=Number(db.prepare('INSERT INTO client_users(email,display_name,password_salt,password_hash) VALUES (?,?,?,?)').run('client'+i+'@example.test','QA Client '+i,salt,hash).lastInsertRowid);
  const order=Number(db.prepare('INSERT INTO orders(customer_name,device_model) VALUES (?,?)').run('QA Client '+i,'Test Device '+i).lastInsertRowid);
  db.prepare('INSERT INTO client_order_links(client_id,order_id) VALUES (?,?)').run(id,order);
  users.push({email:'client'+i+'@example.test',password,id,order});
 }
 async function request(path,{cookie='',method='GET',body}={}){
  const r=await fetch(base+'/api/client'+path,{method,headers:{Origin:origin,Cookie:cookie,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});
  return {status:r.status,data:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]||''};
 }
 for(const u of users){const r=await request('/login',{method:'POST',body:{email:u.email,password:u.password}});assert(r.status===200,'Client login failed');u.cookie=r.cookie}
 const [a,b]=users;
 for(const u of users){
  const r=await request('/orders',{cookie:u.cookie});assert(r.status===200&&r.data.length===1&&r.data[0].id===u.order,'Client order leakage');
 }
 // Order history must be persisted and visible only to the linked client.
 db.prepare('INSERT INTO audit_logs(entity,entity_id,action,detail) VALUES (?,?,?,?)').run('orders',a.order,'created','');
 db.prepare('UPDATE orders SET status=?,updated_at=CURRENT_TIMESTAMP WHERE id=?').run('em_processamento',a.order);
 db.prepare('INSERT INTO audit_logs(entity,entity_id,action,detail) VALUES (?,?,?,?)').run('orders',a.order,'status','em_processamento');
 let history=await request('/orders/'+a.order+'/history',{cookie:a.cookie});
 assert(history.status===200&&history.data.history.length===2&&history.data.history[1].status==='em_processamento','Order status history not returned');
 assert(history.data.history_complete===false,'Historical coverage must not be overstated');
 history=await request('/orders/'+a.order+'/history',{cookie:b.cookie});
 assert(history.status===404,'Cross-client order history disclosed');
 history=await request('/orders/'+a.order+'/history');
 assert(history.status===401,'Unauthenticated order history disclosed');
 let r=await request('/tickets',{cookie:a.cookie,method:'POST',body:{subject:'Unauthorized order',description:'Isolation test',order_id:b.order}});
 assert(r.status===403,'Cross-client ticket linked to another client order');
 r=await request('/tickets',{cookie:a.cookie,method:'POST',body:{subject:'Own order',description:'Test support request',order_id:a.order}});
 assert(r.status===201,'Own support ticket creation failed');
 const ticketId=r.data.id;
 r=await request('/tickets',{cookie:b.cookie});assert(r.status===200&&r.data.length===0,'Cross-client ticket disclosure');
 r=await request('/tickets',{cookie:a.cookie});assert(r.status===200&&r.data.some(t=>t.id===ticketId),'Own ticket missing');
 const supplierGroup={GROUPTYPE:'SERVER',SERVICES:{
  'qa-license':{SERVICENAME:'QA Supplier License',CREDIT:1,'Requires.Custom':{
   0:{fieldname:'LOGIN',fieldtype:'text',required:1},
   1:{fieldname:'PLAN',fieldtype:'dropdown',fieldoptions:'New,Existing',required:'1'}
  }},
  'qa-legacy':{SERVICENAME:'QA Legacy License',CREDIT:1,form_fields:[{name:'ACCOUNT',fieldtype:'text',required:true}]},
  'qa-large':{SERVICENAME:'QA Large Options',CREDIT:1,'Requires.Custom':[
   {fieldname:'OPTION',fieldtype:'radio',required:1,fieldoptions:Array.from({length:75},(_,i)=>i+'-'+('x'.repeat(114)))}
  ]},
  'qa-mixed':{SERVICENAME:'QA Mixed Fields',CREDIT:1,
   form_fields:[{fieldname:'PLAN',fieldtype:'dropdown',fieldoptions:['New','Existing'],required:true}],
   'Requires.Custom':[{fieldname:'PLAN',fieldtype:'dropdown',fieldoptions:'New,Existing'},{fieldname:'LOGIN',fieldtype:'text',required:1}]
  }
 }};
 const imported=normalizeCatalog([{LIST:{Licenses:supplierGroup}}],'imeiservicelist');
 const [license,legacy,large,mixed]=imported;
 assert(JSON.parse(large.metadata).form_fields[0]?.fieldoptions?.length===75,'Long supplier metadata must retain valid JSON and all options');
 const mixedFields=JSON.parse(mixed.metadata).form_fields;
 assert(mixedFields.length===2&&mixedFields.every(f=>f.required),'Combining both metadata formats must preserve mandatory fields');
 const rows=new Map();
 for(const service of [license,legacy]){
  const id=db.prepare('INSERT INTO services(external_id,source,name,category,price_usd) VALUES (?,?,?,?,?)').run(service.external_id,service.source,service.name,service.category,service.price_usd).lastInsertRowid;
  db.prepare('INSERT INTO supplier_service_fields(external_id,metadata_json) VALUES (?,?)').run(service.external_id,service.metadata);
  rows.set(service.external_id,id);
 }
 const licenseId=rows.get(license.external_id);
 const spec=await request('/service-fields/'+licenseId,{cookie:a.cookie});
 assert(spec.status===200&&!spec.data.requirements_review&&spec.data.type==='SERVER','Import supplier group type and usable custom fields');
 assert(spec.data.fields.some(f=>f.name==='LOGIN'&&f.required),'Official field name and required flag must survive import');
 const plan=spec.data.fields.find(f=>f.name==='PLAN');
 assert(plan?.type==='select'&&plan.required&&plan.options.join('|')==='New|Existing','Comma-separated choices must become independent options');
 assert((await request('/service-fields/'+licenseId)).status===401,'Supplier fields require a session');
 const legacySpec=await request('/service-fields/'+rows.get(legacy.external_id),{cookie:a.cookie});
 assert(legacySpec.data.fields.some(f=>f.name==='ACCOUNT'&&f.required),'Existing form_fields must still work');
 const create=api_fields=>request('/order-drafts',{cookie:a.cookie,method:'POST',body:{
  service_id:licenseId,service_name:license.name,device_model:'QA License',identifier:'QA Client',kind:'api',api_fields
 }});
 assert((await create({PLAN:'New'})).status===400,'Draft must reject missing mandatory supplier field');
 assert((await create({LOGIN:'qa-username',PLAN:'unknown'})).status===400,'Draft must reject an unlisted supplier option');
 const draft=await create({LOGIN:'qa-username',PLAN:'Existing'});
 assert(draft.status===201&&draft.data.charged===false&&draft.data.submitted_to_supplier===false,'Valid custom fields must create an unpaid draft only');
 const stored=JSON.parse(db.prepare('SELECT details_json FROM client_order_drafts WHERE id=?').get(draft.data.id).details_json);
 assert(stored.details.api_fields.LOGIN==='qa-username'&&stored.details.api_fields.PLAN==='Existing','Draft must retain the exact supplier field names and values');
 console.log('SUPPLIER_CUSTOM_FIELDS_PASS: import, group type, large metadata, legacy form_fields, authenticated spec, validation and draft');
 r=await request('/logout',{cookie:a.cookie,method:'POST'});assert(r.status===200,'Logout failed');
 r=await request('/me',{cookie:a.cookie});assert(r.status===401,'Session not revoked on logout');
 console.log('CLIENT_ISOLATION_PASS: login, orders, status history, cross-account access, tickets, logout');
}finally{if(child){child.kill('SIGTERM');await delay(150)}rmSync(dir,{recursive:true,force:true})}