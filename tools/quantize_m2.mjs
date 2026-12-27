import {NodeIO} from '@gltf-transform/core';import {ALL_EXTENSIONS} from '@gltf-transform/extensions';import {dedup,weld,quantize,prune} from '@gltf-transform/functions';
const [,, src,dst]=process.argv;const io=new NodeIO().registerExtensions(ALL_EXTENSIONS);const d=await io.read(src);
const r=d.getRoot();let v=0,t=0;const sem=new Set();for(const m of r.listMeshes())for(const p of m.listPrimitives()){v+=p.getAttribute('POSITION').getCount();t+=p.getIndices()?p.getIndices().getCount()/3:0;p.listSemantics().forEach(s=>sem.add(s))}
console.log(src,'meshes',r.listMeshes().length,'mats',r.listMaterials().length,'tex',r.listTextures().length,'verts',v,'tris',t,[...sem].join());
await d.transform(dedup(),weld(),quantize({quantizePosition:14,quantizeNormal:8,quantizeColor:8,quantizeTexcoord:10}),prune({keepAttributes:true}));
let v2=0;for(const m of r.listMeshes())for(const p of m.listPrimitives())v2+=p.getAttribute('POSITION').getCount();
await io.write(dst,d);console.log(' ->',dst,'verts',v2);
