// Builds the lighter far-away versions used by v0.13.2. Offline only; nothing here runs in the game.
//   node tools/make_lods.mjs <repo folder>        (needs @gltf-transform/core, /extensions, /functions and meshoptimizer; see package.json devDependencies)
// Characters: assets/models/<name>.glb  ->  assets/models/lod/<name>_far.glb (roughly a fifth of the triangles).
//   The skeleton, joint order, weights and animations are untouched, so the game binds these meshes to the SAME skeleton as the full model.
//   Goat and deer were ten separate coloured pieces each (ten draws per animal); their colours are first written into the vertices so the pieces can be merged (lod/<name>_0.glb). Same look, one draw.
// World: the ark hull, the distant hills and the village gardens-and-market mesh get one simplified far version each in assets/world/far/.
import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {weld,simplify,prune,dedup,joinPrimitives,quantize,compactPrimitive} from '@gltf-transform/functions';import {MeshoptSimplifier} from 'meshoptimizer';import fs from 'fs';import path from 'path';
const R=process.argv[2]||'.';await MeshoptSimplifier.ready;const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);
const tris=doc=>doc.getRoot().listMeshes().reduce((s,m)=>s+m.listPrimitives().reduce((a,p)=>a+(p.getIndices()?p.getIndices().getCount():p.getAttribute('POSITION').getCount())/3,0),0);
const report=[];fs.mkdirSync(path.join(R,'assets/models/lod'),{recursive:true});
for(const name of ['explorer','noah','sheep','rabbit','goat','deer']){
  const src=path.join(R,'assets/models',name+'.glb');let base=await io.read(src);const t0=tris(base),prims0=base.getRoot().listMeshes().reduce((s,m)=>s+m.listPrimitives().length,0);
  if(prims0>1){const white=base.createMaterial(name+' vertex colour').setRoughnessFactor(.9).setMetallicFactor(0);
    for(const m of base.getRoot().listMeshes())for(const p of m.listPrimitives()){const c=p.getMaterial().getBaseColorFactor(),n=p.getAttribute('POSITION').getCount(),arr=new Float32Array(n*3);
      for(let i=0;i<n;i++){arr[i*3]=c[0];arr[i*3+1]=c[1];arr[i*3+2]=c[2]}p.setAttribute('COLOR_0',base.createAccessor().setType('VEC3').setArray(arr).setBuffer(base.getRoot().listBuffers()[0]));p.setMaterial(white)}
    for(const m of base.getRoot().listMeshes()){const old=m.listPrimitives(),one=joinPrimitives(old);for(const p of old){m.removePrimitive(p);p.dispose()}m.addPrimitive(one)}
    await base.transform(prune({keepAttributes:true}));await io.write(path.join(R,'assets/models/lod',name+'_0.glb'),base)}   // merged full-detail version (goat, deer)
  const prims1=base.getRoot().listMeshes().reduce((s,m)=>s+m.listPrimitives().length,0);const row={name,full:t0,drawsBefore:prims0,drawsAfter:prims1};
  {const doc=await io.read(prims0>1?path.join(R,'assets/models/lod',name+'_0.glb'):src);
    await doc.transform(weld(),simplify({simplifier:MeshoptSimplifier,ratio:.2,error:.012,lockBorder:false}));
    for(const m of doc.getRoot().listMeshes())for(const p of m.listPrimitives())compactPrimitive(p);                                                // drop the vertices the simplified mesh no longer uses
    for(const m of doc.getRoot().listMaterials()){m.setBaseColorTexture(null);m.setNormalTexture(null);m.setMetallicRoughnessTexture(null)}        // the game reuses the full model's material and texture
    for(const a of doc.getRoot().listAnimations()){for(const c of a.listChannels())c.dispose();for(const q of a.listSamplers())q.dispose();a.dispose()}                                                                                      // and its animations
    await doc.transform(prune({keepAttributes:true}),quantize({pattern:/^(NORMAL|TEXCOORD|COLOR)(_\d+)?$/,quantizeNormal:8,quantizeTexcoord:12,quantizeColor:8}));
    const out=path.join(R,'assets/models/lod',`${name}_far.glb`);await io.write(out,doc);row.far=tris(doc);row.bytes=fs.statSync(out).size}
  report.push(row)}
// ---- world far versions
const KEEP={'Ark_hull_300_cubits':[.12,.006],'Distant_rolling_hills.001':[.2,.004],'Village_gardens_and_market':[.2,.006]};   // the village walls and the yard barely simplify (flat-shaded, already lean), so they keep one version
const w=await io.read(path.join(R,'assets/world/source/noahs-valley-world-mobile.glb'));const scene=w.getRoot().listScenes()[0];const before={};
for(const n of scene.listChildren()){if(!(n.getName() in KEEP)){n.dispose();continue}before[n.getName()]=n.getMesh().listPrimitives().reduce((a,p)=>a+p.getIndices().getCount()/3,0)}
for(const n of w.getRoot().listNodes()){if(!(n.getName() in KEEP))n.dispose()}
await w.transform(prune());
for(const n of scene.listChildren()){const [ratio,error]=KEEP[n.getName()];const one=await io.readBinary(await io.writeBinary(w));   // simplify each mesh with its own setting
  for(const m of one.getRoot().listScenes()[0].listChildren())if(m.getName()!==n.getName())m.dispose();await one.transform(prune(),weld(),simplify({simplifier:MeshoptSimplifier,ratio,error}));for(const m of one.getRoot().listMeshes())for(const p of m.listPrimitives())compactPrimitive(p);
  await one.transform(prune(),quantize({quantizePosition:14,quantizeNormal:8,quantizeColor:8}));   // static scenery: positions can be stored compactly too
  const out=path.join(R,'assets/world/far',n.getName().replace(/[^\w]/g,'_')+'.glb');fs.mkdirSync(path.dirname(out),{recursive:true});await io.write(out,one);report.push({name:n.getName(),full:before[n.getName()],far:tris(one),bytes:fs.statSync(out).size})}
fs.writeFileSync(path.join(R,'assets/models/lod/lod-report.json'),JSON.stringify(report,null,1));console.table(report);
