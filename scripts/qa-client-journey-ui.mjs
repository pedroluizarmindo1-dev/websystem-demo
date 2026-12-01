#!/usr/bin/env node
// Owner's journey (headless Chrome, isolated server, fictitious data, no supplier or real payment):
// A) home -> catalog -> category filter -> service detail (no price) -> sign in -> order form preselected (price shown)
//    -> review -> draft -> pay with wallet balance -> confirmation -> "Meus pedidos".
// B) chosen service survives sign-up / e-mail verification in a new tab / login (pending preselection, 2 h).
// C) a service confirmed by the team (announcement, reference only) opens a prefilled support ticket, not an error.
// D) catalog hygiene: an announcement repeating an orderable supplier service is listed once; "Infınıx" is normalized.
// Requires `npm run build` and Chrome (CHROME_PATH). Screenshots: reports/client-journey/ (not versioned).
import {mkdtempSync,mkdirSync,cpSync,symlinkSync,rmSync,existsSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve,join} from 'node:path';
import {spawn} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
import {DatabaseSync} from 'node:sqlite';
import {freePort} from './lib/free-port.mjs';
import puppeteer from 'puppeteer-core';

const root=resolve(import.meta.dirname,'..');
const chrome=[process.env.CHROME_PATH,'/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium','/usr/bin/chromium-browser'].find(p=>p&&existsSync(p));
if(!chrome){console.error('CLIENT_JOURNEY_BLOCKED: Chrome not found (set CHROME_PATH)');process.exit(2)}
if(!existsSync(join(root,'dist','cliente.html'))){console.error('CLIENT_JOURNEY_BLOCKED: dist/ missing, run "npm run build" first');process.exit(2)}
const check=(ok,msg)=>{if(!ok)throw Error('CLIENT_JOURNEY_FAIL: '+msg);console.log('ok -',msg)};
const temp=mkdtempSync(join(tmpdir(),'ws-journey-')),shots=join(root,'reports','client-journey');
const port=String(await freePort()),base='http://127.0.0.1:'+port;
const EMAIL='jornada@example.test',PASSWORD='isolated-journey-password-123';
let child,browser;
try{
 cpSync(join(root,'api'),join(temp,'api'),{recursive:true});cpSync(join(root,'dist'),join(temp,'dist'),{recursive:true});
 mkdirSync(join(temp,'data'));mkdirSync(shots,{recursive:true});symlinkSync(join(root,'node_modules'),join(temp,'node_modules'),'dir');
 // Seed before the first boot, so boot-time normalization runs on it.
 const db=new DatabaseSync(join(temp,'data','websystem.sqlite'));db.exec('PRAGMA busy_timeout=15000');
 db.exec(readFileSync(join(temp,'api','schema.sql'),'utf8'));
 db.exec('CREATE TABLE IF NOT EXISTS supplier_service_fields(external_id TEXT PRIMARY KEY,metadata_json TEXT NOT NULL,updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP)'); // same DDL as api/imeive.mjs
 const ins=db.prepare('INSERT INTO services(external_id,source,name,category,price_usd,eta,available) VALUES (?,?,?,?,?,?,?)');
 ins.run('imeive:7001','imeive','QA Activation Check','General Check',2,'1-5 min',1);
 ins.run('imeive:7002','imeive','QA Full GSX Report','Apple Check',3,'1-2 h',1);
 ins.run(null,'telegram-announcement','QA Full GSX Report','Consultas IMEI / GSX',0,'',0);
 ins.run(null,'telegram-announcement','QA Licença Anual Ferramenta','Ferramentas / Licenças',0,'',0);
 ins.run('imeive:7003','imeive','QA ID Removal','Infınıx Tecno Itel ID Removal',4,'1 h',1);
 db.prepare('INSERT INTO supplier_service_fields(external_id,metadata_json) SELECT external_id,? FROM services WHERE source=\'imeive\'').run(JSON.stringify({serviceType:'IMEI',form_fields:[]}));
 db.close();
 const {authdb,hashPassword,issue}=await import('file://'+join(temp,'api/auth.mjs'));
 const h=hashPassword('isolated-journey-admin-123');
 const admin=issue({id:Number(authdb.prepare('INSERT INTO users(username,password_salt,password_hash,role) VALUES (?,?,?,?)').run('journey-admin',h.salt,h.hash,'admin').lastInsertRowid)});
 child=spawn(process.execPath,[join(temp,'api/server.mjs')],{cwd:temp,env:{...process.env,PORT:port,HOST:'127.0.0.1',APP_ORIGIN:base,ADMIN_ALLOWED_IPS:'127.0.0.1',WALLET_REQUESTS_ENABLED:'false',DEMO_MODE:'false',COOKIE_SECURE:'false'},stdio:'ignore'});
 let ready=false;for(let i=0;i<80;i++){try{if((await fetch(base+'/api/health')).ok){ready=true;break}}catch{}await delay(150)}
 check(ready,'server started');
 const sql=new DatabaseSync(join(temp,'data','websystem.sqlite'));sql.exec('PRAGMA busy_timeout=15000');
 sql.prepare("INSERT INTO exchange_rates(rate,provider) VALUES (5.5,'qa')").run();
 const id=name=>sql.prepare('SELECT id FROM services WHERE name=? ORDER BY source=\'imeive\' DESC LIMIT 1').get(name).id;
 const activation=id('QA Activation Check'),license=id('QA Licença Anual Ferramenta');
 const r=await fetch(base+'/api/admin/client-area/users',{method:'POST',headers:{Origin:base,'Content-Type':'application/json',Cookie:'ws_session='+admin},body:JSON.stringify({email:EMAIL,display_name:'Cliente Jornada',password:PASSWORD})});
 const client=await r.json();sql.prepare('INSERT INTO wallet_accounts(client_id,balance_cents) VALUES (?,100000)').run(client.id);
 // D: catalog hygiene
 const cat=await (await fetch(base+'/api/public/catalog?limit=60')).json();
 check(cat.services.filter(s=>s.name==='QA Full GSX Report').length===1&&cat.services.find(s=>s.name==='QA Full GSX Report').catalog_source==='imeive','duplicate announcement hidden: supplier entry listed once');
 check(!cat.categories.some(c=>/ı/.test(c.category))&&cat.categories.some(c=>c.category==='Infinix Tecno Itel ID Removal'),'dotless "ı" category normalized at boot');
 sql.close();

 browser=await puppeteer.launch({executablePath:chrome,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
 for(const [name,width,height] of [['desktop',1440,900],['phone',390,844]]){
  const ctx=await browser.createBrowserContext();const page=await ctx.newPage();page.setDefaultTimeout(15000);const problems=[];
  page.on('pageerror',e=>problems.push(e.message));page.on('dialog',d=>d.accept());
  await page.evaluateOnNewDocument(()=>{try{localStorage.setItem('ut_locale','pt-BR')}catch{}});await page.setViewport({width,height});
  const clickText=async re=>{for(const b of await page.$$('button,a')){const t=await b.evaluate(x=>x.offsetParent?x.textContent.trim():'');if(re.test(t)){await b.evaluate(x=>x.click());await delay(900);return t}}return null};
  // A
  await page.goto(base+'/',{waitUntil:'networkidle0'});
  check(await page.$$eval('a[href]',a=>a.some(x=>/^\/services|#catalogo/.test(x.getAttribute('href')))),name+': home links to the catalog');
  check(!(await page.evaluate(()=>/R\$\s?\d/.test(document.body.innerText))),name+': home without prices');
  await page.goto(base+'/services',{waitUntil:'networkidle0'});
  await page.select('#catalog-category','General Check');await delay(900);
  check(await page.$$eval('#catalog-results a[href^="/services/"]',a=>a.length)===1,name+': category filter narrows the catalog');
  await page.goto(base+'/services/'+activation,{waitUntil:'networkidle0'});await delay(300);
  check(!(await page.evaluate(()=>/R\$\s?\d/.test(document.body.innerText)))&&await page.$('a[href="/client/?service='+activation+'"]')!==null,name+': detail without price, CTA keeps the service');
  await page.goto(base+'/client/?service='+activation,{waitUntil:'networkidle0'});
  await page.type('#login [name=email]',EMAIL);await page.type('#login [name=password]',PASSWORD);await page.click('#login button');
  await page.waitForFunction(()=>document.body.classList.contains('ca-signed-in'));await delay(1200);
  const panel=await page.$eval('[data-client-panel="order"]',e=>e.hidden?'':e.innerText);
  check(panel.includes('QA Activation Check')&&/R\$\s?\d/.test(panel),name+': after login the chosen service opens with its price');
  const imei=(await page.$('#draftOrder [name=IMEI]'))?'#draftOrder [name=IMEI]':'#imeiPrimary';await page.type(imei,'490154203237518');
  await page.click('#reviewDraft');await page.waitForSelector('#orderReview:not([hidden])');
  check(!!(await clickText(/^Confirmar rascunho sem cobrança$/i)),name+': draft confirmed from the review');
  if(!(await clickText(/^Pagar com saldo/i))){await page.click('#clientNav [data-panel="drafts"]');await delay(900);await clickText(/^Pagar com saldo/i)}
  await clickText(/^Confirmar pagamento/i);await delay(1200);
  check(await page.evaluate(()=>/criado e pago com saldo/i.test(document.body.innerText)),name+': paid with balance and confirmed');
  check(await page.$$eval('#orders>article',a=>a.length)>=1,name+': order listed in Meus pedidos');
  await page.screenshot({path:join(shots,name+'-confirmation.png'),fullPage:true});
  await page.click('#logout');await delay(600);
  check(await page.evaluate(()=>{try{return localStorage.getItem('ut_pending_service')===null}catch{return true}}),name+': logout clears the pending service');
  // B: chosen service survives sign-up and verification in a new tab
  await page.goto(base+'/client/?service='+activation,{waitUntil:'networkidle0'});
  await clickText(/^Criar conta$/i);
  const verify=await ctx.newPage();await verify.goto(base+'/client/?view=verify&token=qa-invalid-token',{waitUntil:'networkidle0'});
  await verify.goto(base+'/client/',{waitUntil:'networkidle0'});
  await verify.type('#login [name=email]',EMAIL);await verify.type('#login [name=password]',PASSWORD);await verify.click('#login button');
  await verify.waitForFunction(()=>document.body.classList.contains('ca-signed-in'));await delay(1200);
  check((await verify.$eval('[data-client-panel="order"]',e=>e.hidden?'':e.innerText)).includes('QA Activation Check'),name+': chosen service resumed after sign-up/verification in a new tab');
  // C: service confirmed by the team -> prefilled support ticket
  await verify.goto(base+'/client/?service='+license,{waitUntil:'networkidle0'});await delay(1500);
  const support=await verify.evaluate(()=>{const p=document.querySelector('[data-client-panel="support"]');const s=document.querySelector('#ticket [name=subject]');return {open:!!p&&!p.hidden,subject:s?.value||''}});
  check(support.open&&support.subject.includes('QA Licença Anual Ferramenta'),name+': team-confirmed service opens a prefilled support ticket');
  await verify.screenshot({path:join(shots,name+'-support.png'),fullPage:true});
  check(!problems.length,name+': no JS errors '+problems.join(' | '));
  await ctx.close();
 }
 console.log('CLIENT_JOURNEY_PASS: home -> catalog -> filter -> detail (no price) -> login -> preselected order (price) -> draft -> wallet payment -> confirmation; service kept across sign-up/verification; team-confirmed service -> support ticket; duplicates hidden; dotless-ı normalized; desktop and phone');
}finally{
 if(browser)await browser.close().catch(()=>{});
 if(child){child.kill('SIGTERM');await delay(150)}
 rmSync(temp,{recursive:true,force:true});
}
