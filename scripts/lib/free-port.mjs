// Ask the OS for a free local TCP port, so isolated QA servers never collide with another test or a lingering process.
// The port is released before the test's server binds it, so tests running in parallel could be handed the same port;
// an exclusive lock file per port (released when this process exits; locks of dead processes are reclaimed) prevents that.
import {createServer} from 'node:net';
import {mkdirSync,writeFileSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const lockDir=join(tmpdir(),'ws-qa-ports'),held=new Set();
process.once('exit',()=>{for(const p of held)try{rmSync(join(lockDir,String(p)))}catch{}});
const osPort=host=>new Promise((resolve,reject)=>{
 const s=createServer();s.unref();s.once('error',reject);
 s.listen(0,host,()=>{const {port}=s.address();s.close(()=>resolve(port))});
});
const alive=pid=>{try{process.kill(pid,0);return true}catch(e){return e.code==='EPERM'}};
const claim=port=>{
 const file=join(lockDir,String(port));
 try{writeFileSync(file,String(process.pid),{flag:'wx'});return true}catch{}
 const owner=Number(readFileSync(file,'utf8'));
 if(Number.isSafeInteger(owner)&&owner>0&&alive(owner))return false;
 try{rmSync(file);writeFileSync(file,String(process.pid),{flag:'wx'});return true}catch{return false}
};
export const freePort=async(host='127.0.0.1')=>{
 mkdirSync(lockDir,{recursive:true});
 for(let i=0;i<50;i++){const port=await osPort(host);if(claim(port)){held.add(port);return port}}
 throw Error('freePort: no free port after 50 attempts');
};
