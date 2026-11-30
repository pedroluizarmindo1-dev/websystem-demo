// Free local TCP port for an isolated QA server, safe when tests run in parallel.
// - Ports come from a range below the OS ephemeral range, so listen(0) users (mock providers, Chrome, other tools)
//   are never handed a port that a test has picked but not bound yet.
// - Each port is reserved atomically until this process exits. Stale locks are skipped.
// - The port is checked bindable before it is returned.
import {createServer} from 'node:net';
import {mkdirSync,readFileSync,rmdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const lockDir=join(tmpdir(),'ws-qa-ports'),held=new Set();
const lockPath=port=>join(lockDir,String(port));
const release=port=>{
 rmdirSync(lockPath(port));
 held.delete(port);
};
process.once('exit',()=>{for(const port of held)try{release(port)}catch{}});
const range=()=>{try{const lo=Number(readFileSync('/proc/sys/net/ipv4/ip_local_port_range','utf8').trim().split(/\s+/)[0]);if(lo>12000)return [10000,Math.min(lo-1,29999)]}catch{}return [20000,29999]};
const canBind=(port,host)=>new Promise(resolve=>{const s=createServer();s.unref();s.once('error',()=>resolve(false));s.listen(port,host,()=>s.close(()=>resolve(true)))});
const claim=port=>{
 try{mkdirSync(lockPath(port))}catch(e){
  if(e.code==='EEXIST')return false;
  throw e;
 }
 held.add(port);
 return true;
};
export const freePort=async(host='127.0.0.1')=>{
 mkdirSync(lockDir,{recursive:true});const [lo,hi]=range();
 for(let i=0;i<200;i++){
  const port=lo+Math.floor(Math.random()*(hi-lo+1));
  if(!claim(port))continue;
  if(await canBind(port,host))return port;
  release(port);
 }
 throw Error('freePort: no free port after 200 attempts');
};
