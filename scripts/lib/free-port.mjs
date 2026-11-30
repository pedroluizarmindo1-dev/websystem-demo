// Ask the OS for a free local TCP port, so isolated QA servers never collide with another test or a lingering process.
import {createServer} from 'node:net';
export const freePort=(host='127.0.0.1')=>new Promise((resolve,reject)=>{
 const s=createServer();s.unref();s.once('error',reject);
 s.listen(0,host,()=>{const {port}=s.address();s.close(()=>resolve(port))});
});
