import {readPlatforms} from './siri.js';

self.onmessage=async({data:headers})=>{
 try{
  const response=await fetch('https://proxy.busone.app/trenitalia/siri-et.xml',{headers,cache:'no-store'});
  if(!response.ok)throw Error('HTTP '+response.status);
  self.postMessage({data:readPlatforms(await response.text())});
 }catch(error){self.postMessage({error:error.message})}
};
