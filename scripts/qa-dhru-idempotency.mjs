#!/usr/bin/env node
import assert from 'node:assert/strict';
import {mkdtempSync,cpSync,mkdirSync,symlinkSync,rmSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {spawn} from 'node:child_process';
import {createHash,randomBytes} from 'node:crypto';
import {setTimeout as delay} from 'node:timers/promises';
import {DatabaseSync} from 'node:sqlite';
import {freePort} from './lib/free-port.mjs';
const root=resolve(import.meta.dirname,'..'),temp=mkdtempSync(join(tmpdir(),'ws-dhru-idempotency-'));
let child,stderr='';
try{
 cpSync(join(root,'api'),join(temp,'api'),{recursive:true});
 mkdirSync(join(temp,'data'));symlinkSync(join(root,'node_modules'),join(temp,'node_modules'),'dir');
 const db=new DatabaseSync(join(temp,'data','websystem.sqlite'));db.exec('PRAGMA busy_timeout=15000'); // the server writes at startup too: wait for its lock instead of failing
 db.exec(readFileSync(join(temp,'api','schema.sql'),'utf8'));
 db.prepare("INSERT INTO services(name,category,price_usd) VALUES ('Test','gsm',10)").run();
 const token='ws_'+randomBytes(32).toString('hex');
 const keyHash=createHash('sha256').update(token).digest('hex');
 db.prepare("INSERT INTO reseller_keys(label,token_hash,allowed_ip) VALUES ('Reseller',?,'127.0.0.1')").run(keyHash);
 const secondToken='ws_'+randomBytes(32).toString('hex');
 db.prepare("INSERT INTO reseller_keys(label,token_hash,allowed_ip) VALUES ('Reseller',?,'127.0.0.1')").run(createHash('sha256').update(secondToken).digest('hex'));
 // Simulate legacy data before the application applies the additive schema.
 db.exec("DROP TABLE IF EXISTS reseller_order_owners");
 const legacyOrder=db.prepare("INSERT INTO orders(customer_name,device_model) VALUES ('Reseller','QA-LEGACY')").run().lastInsertRowid;
 const unownedOrder=db.prepare("INSERT INTO orders(customer_name,device_model) VALUES ('Reseller','QA-UNOWNED')").run().lastInsertRowid;
 const legacyKey='request-legacy';
 const hash=value=>createHash('sha256').update(value).digest('hex');
 db.prepare('INSERT INTO reseller_order_requests(reseller_key_id,request_key_hash,request_fingerprint,order_id) VALUES (1,?,?,?)')
  .run(hash(legacyKey),hash(JSON.stringify([1,'QA-LEGACY'])),legacyOrder);
 const port=String(await freePort()),base='http://127.0.0.1:'+port;
 child=spawn(process.execPath,[join(temp,'api/server.mjs')],{cwd:temp,env:{...process.env,HOST:'127.0.0.1',PORT:port,APP_ORIGIN:'https://unlockertools.tech',ADMIN_ALLOWED_IPS:'127.0.0.1',TRUST_PROXY:'loopback'},stdio:'pipe'});
 child.stderr.on('data',d=>{stderr+=d.toString()});
 let ready=false;
 for(let i=0;i<60;i++){try{if((await fetch(base+'/api/health',{signal:AbortSignal.timeout(500)})).ok){ready=true;break}}catch{}await delay(250)}
 assert.ok(ready,'Isolated server ready: '+stderr.slice(-1000));
 // Seed the platform-wide admin ledger: accountinfo must never disclose this aggregate to a reseller.
 db.prepare("INSERT INTO wallet_entries(kind,amount_brl,status) VALUES ('credit',98765.43,'approved')").run();
 const call=async(body,apiToken=token,key)=>{
  const r=await fetch(base+'/api/dhru',{method:'POST',headers:{'Content-Type':'application/json','x-api-key':apiToken,...(key?{'idempotency-key':key}:{})},body:JSON.stringify(body)});
  return {status:r.status,body:await r.json()};
 };
 for(const [apiToken,action] of [[token,'accountinfo'],[secondToken,'balance']]){
  const account=await call({action},apiToken);
  assert.equal(account.status,200,JSON.stringify(account));
  assert.equal(account.body.SUCCESS?.[0]?.Balance,0,'Platform balance must remain isolated');
 }
 const lookup=(id,apiToken)=>call({action:'getimeiorder',id},apiToken);
 assert.equal((await lookup(legacyOrder,token)).status,200,'Migration preserves known legacy owner');
 assert.equal((await lookup(legacyOrder,secondToken)).status,404,'Identical labels do not confer ownership');
 assert.equal((await lookup(unownedOrder,token)).status,404,'Legacy orders without proof of ownership are private');
 const place=(key,imei='QA-DEVICE-01',apiToken=token)=>call({action:'placeimeiorder',serviceid:1,imei},apiToken,key);
 const legacyReplay=await place(legacyKey,'QA-LEGACY');
 assert.equal(legacyReplay.body.SUCCESS?.[0]?.ID,legacyOrder,'Legacy replay retains its existing order');
 const [first,repeat]=await Promise.all([place('request-00000001'),place('request-00000001')]);
 assert.equal(first.status,202,JSON.stringify(first));
 assert.equal(repeat.status,202,JSON.stringify(repeat));
 const orderId=first.body.SUCCESS[0].ID;
 assert.equal(repeat.body.SUCCESS[0].ID,orderId,'Concurrent replay must return same order');
 assert.equal((await place('request-00000001','QA-DEVICE-02')).status,409);
 const other=await place('request-00000001','QA-DEVICE-01',secondToken);
 assert.equal(other.status,202);
 assert.notEqual(other.body.SUCCESS[0].ID,orderId,'Replay keys are scoped to a credential');
 const unkeyed=await place(undefined);
 assert.equal(unkeyed.status,202);
 for(const id of [orderId,unkeyed.body.SUCCESS[0].ID]){
  assert.equal((await lookup(id,token)).status,200);
  assert.equal((await lookup(id,secondToken)).status,404);
 }
 assert.equal((await lookup(other.body.SUCCESS[0].ID,token)).status,404);
 assert.equal(db.prepare('SELECT COUNT(*) n FROM orders').get().n,5,'No duplicate order on replay');
 assert.equal(db.prepare('SELECT COUNT(*) n FROM order_status_history').get().n,3);
 assert.equal(db.prepare('SELECT COUNT(*) n FROM reseller_order_requests').get().n,3);
 assert.equal(db.prepare('SELECT COUNT(*) n FROM reseller_order_owners').get().n,4);
 db.prepare("INSERT INTO exchange_rates(rate,provider) VALUES (5,'QA')").run();
 const nonImeiId=db.prepare("INSERT INTO services(external_id,source,name,category,price_usd) VALUES ('qa:server','imeive','QA Server','server',10)").run().lastInsertRowid;
 db.prepare("INSERT INTO supplier_service_fields(external_id,metadata_json) VALUES ('qa:server',?)").run(JSON.stringify({serviceType:'serverservicelist'}));
 const form=async(action,params,apiToken=token,username='Reseller',path='/api/dhru/api/index.php')=>{
  const body=new URLSearchParams({action,username,apiaccesskey:apiToken,requestformat:'JSON'});
  if(params!=null)body.set('parameters',typeof params==='string'?params:Buffer.from(JSON.stringify(params)).toString('base64'));
  const response=await fetch(base+path,{method:'POST',body});
  assert.equal(response.status,200);
  assert.equal(response.headers.get('dhru-fusion-api-version'),'6.1');
  const payload=await response.json();
  assert.equal(payload.apiversion,'6.1');
  return payload;
 };
 assert.deepEqual((await form('accountinfo')).SUCCESS[0].AccoutInfo,{credit:0,currency:'BRL'});
 assert.ok((await form('accountinfo',null,token,'Wrong')).ERROR);
 const multipart=new FormData();
 for(const [name,value] of Object.entries({username:'Reseller',apiaccesskey:token,action:'accountinfo',parameters:Buffer.from('[]').toString('base64')}))multipart.set(name,value);
 const multipartResponse=await fetch(base+'/api/dhru/api/index.php',{method:'POST',body:multipart});
 assert.deepEqual((await multipartResponse.json()).SUCCESS[0].AccoutInfo,{credit:0,currency:'BRL'});
 assert.equal((await form('imeiservicelist',null,token,'Reseller','/api/dhru')).SUCCESS[0].LIST.gsm.SERVICES[1].SERVICEID,1);
 assert.ok(!(await form('imeiservicelist')).SUCCESS[0].LIST.server);
 assert.ok((await form('placeimeiorder',{ID:nonImeiId,IMEI:'QA-DEVICE-03'})).ERROR);
 assert.ok((await form('placeimeiorder','%%%')).ERROR);
 assert.ok((await form('placeimeiorder',{ID:1,IMEI:'QA-DEVICE-03',QNT:2})).ERROR);
 assert.ok((await form('placeimeiorder',{ID:1,IMEI:'QA-DEVICE-03',NETWORK:'QA'})).ERROR);
 const fusionParams={ID:1,IMEI:'QA-DEVICE-03',QNT:1,client_request_id:'request-fusion-01'};
 const wireOrder=await form('placeimeiorder',fusionParams);
 const reference=wireOrder.SUCCESS?.[0]?.REFERENCEID;
 assert.ok(Number.isSafeInteger(reference));
 assert.equal((await form('placeimeiorder',fusionParams)).SUCCESS[0].REFERENCEID,reference);
 assert.equal((await place(fusionParams.client_request_id,fusionParams.IMEI)).body.SUCCESS[0].ID,reference);
 assert.ok((await form('placeimeiorder',{...fusionParams,IMEI:'QA-DEVICE-04'})).ERROR);
 assert.deepEqual((await form('getimeiorder',{ID:reference})).SUCCESS[0],{STATUS:0,CODE:''});
 assert.ok((await form('getimeiorder',{ID:reference},secondToken)).ERROR);
 db.prepare("UPDATE orders SET status='concluido' WHERE id=?").run(reference);
 assert.equal((await form('getimeiorder',{ID:reference})).SUCCESS[0].STATUS,4);
 assert.equal(db.prepare('SELECT COUNT(*) n FROM orders').get().n,6,'Fusion replay records one order');
 assert.equal(db.prepare('PRAGMA journal_mode').get().journal_mode,'wal');
 assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');
 assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);
 console.log('DHRU_IDEMPOTENCY_PASS: balance isolation, credential ownership, legacy migration, concurrent replay, collision, Fusion v6.1 form and WAL integrity');
 db.close();
}finally{child?.kill('SIGTERM');await delay(150);rmSync(temp,{recursive:true,force:true})}
