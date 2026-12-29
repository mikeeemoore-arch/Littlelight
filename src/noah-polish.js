// From the Noah World Kit 91 (runtime/noah-polish.mjs). Changes for this game: exports removed so it loads as a classic script,
// and three small adaptations for three.js 0.147, each marked below.
// Integrate into the existing Three.js build; caller supplies the same THREE.
// Terrain detail is physical world scale; no asset URL is hard-coded.
async function installGroundDetail({THREE,gltf,textureURL,mobile=false}) {
  if(!gltf?.scene)throw Error('Original GLTF result required');
  const detail=await new THREE.TextureLoader().loadAsync(textureURL);
  detail.wrapS=detail.wrapT=THREE.RepeatWrapping;
  if('colorSpace' in detail)detail.colorSpace=THREE.NoColorSpace;else detail.encoding=THREE.LinearEncoding;   // Little Light runs three.js 0.147, which names this setting 'encoding'
  detail.anisotropy=mobile?2:4;
  detail.generateMipmaps=true;
  detail.minFilter=THREE.LinearMipmapLinearFilter;
  const terrain=[], materials=new Map();
  gltf.scene.traverse(o=>{
    if(!o.isMesh||!/^Terrain_\d+_\d+/.test(o.name))return;
    const source=o.material;
    if(Array.isArray(source))throw Error('Expected one material per terrain chunk');
    let mat=materials.get(source);
    if(!mat){
      mat=source.clone();const before=source.onBeforeCompile;
      mat.onBeforeCompile=function(shader,renderer){
        before?.call(this,shader,renderer);
        shader.uniforms.llDetail={value:detail};
        shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 llGroundWorld;');
        shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nllGroundWorld=(modelMatrix*vec4(transformed,1.0)).xyz;');
        shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D llDetail; varying vec3 llGroundWorld;');
        shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
          vec2 llUV=llGroundWorld.xz*.65;
          vec3 llTex=texture2D(llDetail,llUV).rgb;
          float llGrass=smoothstep(-.025,.06,diffuseColor.g-diffuseColor.r);
          float llFine=mix(llTex.g,llTex.r,llGrass);
          ${mobile?'':'llFine=mix(llFine,mix(texture2D(llDetail,llUV*0.37+vec2(.29,.41)).g,texture2D(llDetail,llUV*0.37+vec2(.29,.41)).r,llGrass),.22);'}
          diffuseColor.rgb *= clamp(1.0+(llFine-.5)*1.30,.77,1.23);
          // Stage 2: broad painted patches across the meadow (sunny yellow-green against deeper cool green), from the same texture read very large
          float llMac=texture2D(llDetail,llGroundWorld.xz*.0123+vec2(.13,.57)).g*.6+texture2D(llDetail,llGroundWorld.zx*.0371+vec2(.61,.22)).r*.4;
          float llPatch=smoothstep(.40,.62,llMac);
          diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*mix(vec3(.86,.97,.90),vec3(1.13,1.07,.78),llPatch),llGrass*.85);
        `);
      };
      const key=source.customProgramCacheKey?.()??'';
      mat.customProgramCacheKey=()=>key+'|little-light-ground-detail-v2|'+(mobile?'mobile':'full');
      mat.needsUpdate=true;materials.set(source,mat);
    }
    terrain.push({o,source});o.material=mat;
  });
  if(terrain.length!==20){for(const {o,source} of terrain)o.material=source;for(const m of materials.values())m.dispose();detail.dispose();throw Error('Ground detail expected 20 terrain chunks; inspect new world before proceeding. Found '+terrain.length)}
  return {chunks:terrain.length,dispose(){for(const {o,source} of terrain)o.material=source;for(const m of materials.values())m.dispose();detail.dispose();}};
}
// A single warm sun and cool ambient bounce. Replace old lights explicitly;
// do NOT call in addition to the old lighting rig. Leave the game's graphics
// selector responsible for renderer pixel ratio and quality choice.
function createNoahLighting({THREE,scene,mobile=false,shadows=true,hemiIntensity=1.25,sunIntensity=2.1}) {
  const C=h=>new THREE.Color(h).convertSRGBToLinear();   // three.js 0.147: colours are converted by hand
  const group=new THREE.Group();group.name='NoahArtDaylight';
  const hemi=new THREE.HemisphereLight(C(0xcfe2ff),C(0xb39a6c),hemiIntensity);   // Stage 2: cooler sky fill and warmer ground bounce, so shade reads blue and sunlit sides read gold, as in the storybook pages
  const sun=new THREE.DirectionalLight(C(0xffdca6),sunIntensity);
  group.add(hemi,sun,sun.target);scene.add(group);
  const sky=C(0xa9d1eb);
  scene.background=sky;scene.fog=new THREE.FogExp2(C(0xc5d8d5),mobile?.0033:.0026);
  sun.castShadow=shadows;
  sun.shadow.mapSize.set(mobile?1024:2048,mobile?1024:2048);
  const span=mobile?24:40;
  Object.assign(sun.shadow.camera,{left:-span,right:span,top:span,bottom:-span,near:1,far:140});
  sun.shadow.bias=-.00025;sun.shadow.normalBias=.032;sun.shadow.radius=2;
  let coveredX=Infinity,coveredZ=Infinity;
  function update(cameraPosition){
    const x=Math.round(cameraPosition.x/5)*5,z=Math.round(cameraPosition.z/5)*5;
    if(x===coveredX&&z===coveredZ)return;
    coveredX=x;coveredZ=z;sun.target.position.set(x,1,z);sun.position.set(x-38,62,z+32);
  }
  update({x:-25,z:83});
  return {group,hemi,sun,update,dispose(){scene.remove(group);sun.shadow.map?.dispose();}};
}
