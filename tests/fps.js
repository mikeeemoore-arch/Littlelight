// Real-loop frame rate in the headless browser. Usage: node tests/fps.js <built html> <label> [gfx] [flags]
// This is SOFTWARE rendering on a 2-core cloud machine: useful for comparing builds and settings, never a phone number.
const {chromium}=require('playwright-core');const fs=require('fs');const http=require('http');const path=require('path');
const file=path.resolve(process.argv[2]),label=process.argv[3],gfx=process.argv[4]||'auto',flags=process.argv[5]||'';
const srv=http.createServer((q,r)=>{fs.readFile(file,(e,d)=>{r.writeHead(200,{'Content-Type':'text/html'});r.end(d)})}).listen(8778);
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:844,height:390}});const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(([gfx,flags])=>{try{const s=JSON.parse(localStorage.getItem('little-light-save')||'null');if(s){s.gfx=gfx;localStorage.setItem('little-light-save',JSON.stringify(s))}else window.__wantGfx=gfx}catch(e){}flags.split(',').forEach(f=>{if(!f)return;const [k,v]=f.split('=');window[k]=v===undefined?1:+v})},[gfx,flags]);
const lib=n=>fs.readFileSync(path.resolve(__dirname,'../node_modules/three/'+n));
await p.route('**/*',r=>{const u=r.request().url();if(u.includes('three.min.js'))return r.fulfill({body:lib('build/three.min.js'),contentType:'application/javascript'});if(u.includes('GLTFLoader.js'))return r.fulfill({body:lib('examples/js/loaders/GLTFLoader.js'),contentType:'application/javascript'});if(u.includes('SkeletonUtils.js'))return r.fulfill({body:lib('examples/js/utils/SkeletonUtils.js'),contentType:'application/javascript'});if(u.startsWith('http://localhost:8778'))return r.continue();return r.abort()});
const t0=Date.now();await p.goto('http://localhost:8778/');await p.waitForFunction(()=>window.__ll&&window.__ll.loaded>=5,null,{timeout:180000});await p.waitForTimeout(3000);const load=Date.now()-t0;await p.click('#bPlay');
if(gfx!=='auto')await p.evaluate(g=>{const b=document.getElementById('bGfx');for(let i=0;i<3&&!b.textContent.includes(g);i++)b.click()},gfx).catch(()=>{});
const meas=async(sec)=>p.evaluate(sec=>new Promise(res=>{const ts=[];let last=performance.now(),t0=last;function f(t){ts.push(t-last);last=t;if(t-t0<sec*1000)requestAnimationFrame(f);else{ts.sort((a,b)=>a-b);const L=window.__ll;res({fps:+(ts.length/((t-t0)/1000)).toFixed(1),med:+ts[ts.length>>1].toFixed(0),p95:+ts[Math.floor(ts.length*.95)].toFixed(0),info:L.info&&(()=>{const i=L.info();return[i.calls,i.tris]})(),gq:L.gqNow?L.gqNow():null,pr:+(document.getElementById('gl').width/innerWidth).toFixed(2)})}}requestAnimationFrame(f)}),sec);
const out={label,gfx,flags,loadMs:load};out.first8s=await meas(8);out.next8s=await meas(8);
await p.evaluate(()=>{const L=window.__ll,P=L.P;P.x=17;P.z=-22;P.fy=L.terr(17,-22)});await p.waitForTimeout(1500);out.arkYard8s=await meas(8);
await p.evaluate(()=>{const L=window.__ll,P=L.P;P.x=62;P.z=44;P.fy=L.terr(62,44)});await p.waitForTimeout(1500);out.forest8s=await meas(8);
console.log(JSON.stringify(out),errs.slice(0,3));await b.close();srv.close()})();
