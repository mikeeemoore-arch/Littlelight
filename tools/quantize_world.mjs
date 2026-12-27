import {NodeIO} from '@gltf-transform/core';import {KHRMeshQuantization,EXTMeshGPUInstancing} from '@gltf-transform/extensions';import {quantize,dedup,prune} from '@gltf-transform/functions';
const io=new NodeIO().registerExtensions([KHRMeshQuantization,EXTMeshGPUInstancing]);const doc=await io.read(process.argv[2]);
// keep every position exactly as delivered (the wind and water shaders rely on real metres and untouched node transforms); shrink only normals, colours and texture coordinates
await doc.transform(quantize({pattern:/^(NORMAL|COLOR|TEXCOORD)(_\d+)?$/,quantizeNormal:8,quantizeColor:8,quantizeTexcoord:12}),prune());
await io.write(process.argv[3],doc);
