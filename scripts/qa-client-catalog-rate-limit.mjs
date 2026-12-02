#!/usr/bin/env node
// Isolated regression for the per-client rate limit on the priced catalog (/api/client/catalog and
// /api/client/services/:id). Fictitious data only: isolated SQLite, no supplier call, no PIX, no real money.
// Client B exhausts its own budget (120/min) and gets 429; client A, from the same IP, keeps getting 200,
// proving the bucket is per logged-in client and not per IP. Anonymous access stays 401.
import {mkdtempSync,mkdirSync,cpSync,symlinkSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve,join} from 'node:path';
import {spawn} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
import {DatabaseSync} from 'node:sqlite';
import {freePort} from './lib/free-port.mjs';

const root=resolve(import.meta.dirname,'..');
const check=(ok,msg)=>{if(!ok)throw Error('CATALOG_LIMIT_FAIL: '+msg);console.log('ok -',msg)};
const LIMIT=120;
let child,temp;
try{
 temp=mkdtempSync(join(tmpdir(),'ws-catlimit-'));
 cpSync(join(root,'api'),join(temp,'api'),{recursive:true});mkdirSync(join(temp,'data'));symlinkSync(join(root,'node_modules'),join(temp,'node_modules'),'dir');
 const port=String(await freePort()),base='http://127.0.0.1:'+port;
 const {authdb,hashPassword,issue}=await import('file://'+join(temp,'api/auth.mjs'));
 const h=hashPassword('isolated-catlimit-admin-123');
 const admin=issue({id:Number(authdb.prepare('INSERT INTO users(username,password_salt,password_hash,role) VALUES (?,?,?,?)').run('catlimit-admin',h.salt,h.hash,'admin').lastInsertRowid)});
 child=spawn(process.execPath,[join(temp,'api/server.mjs')],{cwd:temp,env:{...process.env,NODE_ENV:'test',PORT:port,HOST:'127.0.0.1',APP_ORIGIN:base,ADMIN_ALLOWED_IPS:'127.0.0.1',DEMO_MODE:'false',COOKIE_SECURE:'false',WALLET_REQUESTS_ENABLED:'false',MAZZOPAY_ENABLED:'false'},stdio:['ignore','ignore','pipe']});
 let ready=false;for(let i=0;i<80;i++){try{if((await fetch(base+'/api/health')).ok){ready=true;break}}catch{}await delay(150)}
 check(ready,'isolated server started');
 const db=new DatabaseSync(join(temp,'data','websystem.sqlite'));db.exec('PRAGMA busy_timeout=5000');
 const sid=Number(db.prepare("INSERT INTO services(external_id,source,name,category,price_usd,available,eta) VALUES ('imeive:qa-limit','imeive','QA Limit Service','QA',2,1,'1-5 min')").run().lastInsertRowid);
 const get=async(path,cookie)=>(await fetch(base+path,{headers:{Origin:base,...(cookie?{Cookie:cookie}:{})}})).status;
 const adminCookie='ws_session='+admin;
 const makeClient=async email=>{const u=await fetch(base+'/api/admin/client-area/users',{method:'POST',headers:{Origin:base,'Content-Type':'application/json',Cookie:adminCookie},body:JSON.stringify({email,display_name:'Cliente QA',password:'isolated-client-password-123'})});check(u.status<300,'client created '+email);
  const r=await fetch(base+'/api/client/login',{method:'POST',headers:{Origin:base,'Content-Type':'application/json'},body:JSON.stringify({email,password:'isolated-client-password-123'})});check(r.ok,'login '+email);return r.headers.get('set-cookie').split(';')[0]};
 const A=await makeClient('limit.a@example.test'),B=await makeClient('limit.b@example.test');
 check(await get('/api/client/catalog')===401,'anonymous priced catalog stays 401');
 check(await get('/api/client/catalog',A)===200&&await get('/api/client/services/'+sid,A)===200,'client A reads catalog and service detail');
 const codes=[];for(let i=0;i<LIMIT;i++)codes.push(await get(i%2?'/api/client/catalog':'/api/client/services/'+sid,B));
 check(codes.every(c=>c===200),'client B: '+LIMIT+' requests within the budget succeed (catalog + detail share it)');
 const over=await fetch(base+'/api/client/catalog',{headers:{Origin:base,Cookie:B}});
 check(over.status===429&&Number(over.headers.get('retry-after'))>0,'client B over the budget gets 429 with Retry-After');
 check(await get('/api/client/services/'+sid,B)===429,'service detail shares the same per-client bucket');
 check(await get('/api/client/catalog',A)===200,'client A on the same IP is not affected (bucket per client, not per IP)');
 check(await get('/api/public/catalog')===200,'public (priceless) catalog keeps its own limiter');
 db.close();
 console.log('CATALOG_LIMIT_PASS: per-client budget on the priced catalog, 429 + Retry-After, isolation between clients on one IP');
}finally{
 if(child){child.kill('SIGTERM');await delay(150)}
 if(temp)rmSync(temp,{recursive:true,force:true});
}
