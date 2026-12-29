// From the Noah World Kit 91 (runtime/noah-polish.mjs). Changes for this game: exports removed so it loads as a classic script,
// and three small adaptations for three.js 0.147, each marked below.
// Integrate into the existing Three.js build; caller supplies the same THREE.
// Terrain detail is physical world scale; no asset URL is hard-coded.
async function installGroundDetail({THREE,gltf,textureURL,mobile=false,paint=null}) {
  if(!gltf?.scene)throw Error('Original GLTF result required');
  const detail=await new THREE.TextureLoader().loadAsync(textureURL);
  detail.wrapS=detail.wrapT=THREE.RepeatWrapping;
  if('colorSpace' in detail)detail.colorSpace=THREE.NoColorSpace;else detail.encoding=THREE.LinearEncoding;   // Little Light runs three.js 0.147, which names this setting 'encoding'
  detail.anisotropy=mobile?2:4;
  detail.generateMipmaps=true;
  detail.minFilter=THREE.LinearMipmapLinearFilter;
  // Stage 3 (opening area): the pack's painted grass and clay-path surfaces, laid over the ground inside one circle. If either picture fails to load the ground stays as it was.
  let pGrass=null,pClay=null;
  if(paint){try{[pGrass,pClay]=await Promise.all([paint.grass,paint.clay].map(u=>new THREE.TextureLoader().loadAsync(u)));for(const t of [pGrass,pClay]){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.encoding=THREE.LinearEncoding;t.anisotropy=mobile?2:4;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter}}catch(e){console.warn('painted ground not loaded:',e&&e.message);pGrass=pClay=null}}
  const painted=!!(pGrass&&pClay);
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
        shader.uniforms.llDetail={value:detail};if(painted){shader.uniforms.llGrassTex={value:pGrass};shader.uniforms.llClayTex={value:pClay};shader.uniforms.llArea={value:new THREE.Vector3(paint.area[0],paint.area[1],paint.area[2])}}
        shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 llGroundWorld;');
        shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nllGroundWorld=(modelMatrix*vec4(transformed,1.0)).xyz;');
        shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D llDetail; varying vec3 llGroundWorld;'+(painted?'\nuniform sampler2D llGrassTex;uniform sampler2D llClayTex;uniform vec3 llArea;':''));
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
          float llEdgeRaw=diffuseColor.g-diffuseColor.r;
          diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*mix(vec3(.86,.97,.90),vec3(1.13,1.07,.78),llPatch),llGrass*.85);
          ${painted?`{float llA=1.0-smoothstep(llArea.z*.58,llArea.z,distance(llGroundWorld.xz,llArea.xy));
            if(llA>0.0){vec2 uA=llGroundWorld.xz*.061,uB=llGroundWorld.zx*.23+vec2(.37,.11),uC=llGroundWorld.xz*.15;
              // each surface is mixed with a blurred copy of itself: the painted patches stay, the gritty speckle goes
              vec3 gA=mix(texture2D(llGrassTex,uA).rgb,texture2D(llGrassTex,uA,4.5).rgb,.5);gA*=gA;vec3 gB=mix(texture2D(llGrassTex,uB).rgb,texture2D(llGrassTex,uB,4.5).rgb,.65);gB*=gB;vec3 cT=mix(texture2D(llClayTex,uC).rgb,texture2D(llClayTex,uC,5.0).rgb,.68);cT*=cT;
              float llN=texture2D(llDetail,llGroundWorld.xz*.13+vec2(.2,.7)).g;
              float llN2=texture2D(llDetail,llGroundWorld.xz*.83+vec2(.5,.1)).r;
              float llE=smoothstep(-.034,.034,llEdgeRaw-.016+(llN-.5)*.085+(llN2-.5)*.06);   // grass feathers into the path over a hand's width, in small uneven tongues
              vec3 llG=mix(gA,gB,.42)*vec3(.86,.98,.62)*mix(.8,1.22,llPatch);
              vec3 llC=mix(cT,vec3(dot(cT,vec3(.34))),.22)*vec3(.95,.92,.84)*mix(.95,1.03,llN);
              float llLip=llE*(1.0-llE)*4.0;
              diffuseColor.rgb=mix(diffuseColor.rgb,mix(llC,mix(llG,llG*vec3(.92,.9,.78),(1.0-llE)*.0+llLip*.35),llE)*(1.0-llLip*.06),llA);}}`:''}
        `);
      };
      const key=source.customProgramCacheKey?.()??'';
      mat.customProgramCacheKey=()=>key+'|little-light-ground-detail-v4|'+(mobile?'mobile':'full')+(painted?'|painted':'');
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
  const hemi=new THREE.HemisphereLight(C(0xd2e2ff),C(0xbf9f6a),hemiIntensity);   // Stage 2: cooler sky fill and warmer ground bounce, so shade reads blue and sunlit sides read gold, as in the storybook pages
  const sun=new THREE.DirectionalLight(C(0xffd092),sunIntensity);   // v0.27: a later, more golden sun
  group.add(hemi,sun,sun.target);scene.add(group);
  const sky=C(0xa9d1eb);
  scene.background=sky;scene.fog=new THREE.FogExp2(C(0xc5d8d5),mobile?.0033:.0026);
  sun.castShadow=shadows;
  sun.shadow.mapSize.set(mobile?1024:2048,mobile?1024:2048);
  const span=mobile?24:40;
  Object.assign(sun.shadow.camera,{left:-span,right:span,top:span,bottom:-span,near:1,far:140});
  sun.shadow.bias=-.00025;sun.shadow.normalBias=.032;sun.shadow.radius=4;
  let coveredX=Infinity,coveredZ=Infinity;
  function update(cameraPosition){
    const x=Math.round(cameraPosition.x/5)*5,z=Math.round(cameraPosition.z/5)*5;
    if(x===coveredX&&z===coveredZ)return;
    coveredX=x;coveredZ=z;sun.target.position.set(x,1,z);sun.position.set(x-38,62,z+32);
  }
  update({x:-25,z:83});
  return {group,hemi,sun,update,dispose(){scene.remove(group);sun.shadow.map?.dispose();}};
}
