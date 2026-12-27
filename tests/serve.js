// One tiny static server for every test. Give it the single-file build (dist/index.html) or the modular build's folder (dist-modular).
const http=require('http'),fs=require('fs'),path=require('path');
const TYPES={'.html':'text/html','.js':'application/javascript','.json':'application/json','.glb':'model/gltf-binary','.png':'image/png','.jpg':'image/jpeg'};
module.exports=function serve(target,port){const abs0=path.resolve(target),abs=fs.statSync(abs0).isDirectory()?abs0:path.dirname(abs0),dir=abs;   // a single-file build is served with the files beside it (dist/m2)
  return http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);const f=dir?path.join(dir,u==='/'?'index.html':u):abs;
    if(dir&&!f.startsWith(dir)){r.writeHead(403);return r.end()}
    fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);r.end()}else{r.writeHead(200,{'Content-Type':TYPES[path.extname(f)]||'application/octet-stream'});r.end(d)}})}).listen(port)};
