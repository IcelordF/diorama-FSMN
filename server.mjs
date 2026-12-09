import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.dirname(fileURLToPath(import.meta.url));
const types={'.html':'text/html','.js':'text/javascript','.json':'application/json','.css':'text/css','.mjs':'text/javascript','.png':'image/png','.webp':'image/webp','.hdr':'application/octet-stream','.md':'text/plain','.txt':'text/plain','.woff2':'font/woff2'};
const server=http.createServer((req,res)=>{
  let url;
  try {url=decodeURIComponent(new URL(req.url,'http://localhost').pathname)} catch {res.writeHead(400).end();return}
  if(url==='/')url='/index.html';
  if(!(/^\/(src|public|verification)\/[\w./-]+$/.test(url)||['/index.html','/README.md','/SOURCES.md'].includes(url))||url.split('/').includes('..')){res.writeHead(404).end();return}
  const file=path.join(root,url);
  if(!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404).end();return}
  res.setHeader('content-type',types[path.extname(file)]||'application/octet-stream');fs.createReadStream(file).pipe(res);
});
const port=Number(process.env.PORT||5173);
server.listen(port,'0.0.0.0',()=>console.log('Station Atlas is ready at http://localhost:'+port));
