import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('./public/', import.meta.url));
const types = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.webmanifest':'application/manifest+json'};
const server = http.createServer(async (req, res) => {
  if (!['GET','HEAD'].includes(req.method)) {
    res.writeHead(405,{Allow:'GET, HEAD'}).end();
    return;
  }
  let filename;
  try {
    const pathname = decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    filename = path.resolve(root,'.'+(pathname==='/'?'/index.html':pathname));
    if (path.relative(root,filename).startsWith('..') || !types[path.extname(filename)]) throw Error();
    const data = await readFile(filename);
    res.writeHead(200,{'Content-Type':types[path.extname(filename)],'Cache-Control':'no-cache','Content-Length':data.length});
    res.end(req.method==='HEAD'?undefined:data);
  } catch {
    res.writeHead(404).end();
  }
});
server.listen(Number(process.env.PORT || 3000),'0.0.0.0',()=>console.log('Marine Examiner listening on '+server.address().port));
