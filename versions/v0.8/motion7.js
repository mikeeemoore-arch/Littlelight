// Little Light / Noah's Valley — real-time environmental animation.
// Works with the full and mobile GLBs from Little-Light-Open-World.zip.
// No dependency other than the game's existing Three.js. No extra geometry,
// external textures, animation mixers, per-instance CPU updates or fetches.
const WIND_CONFIG=Object.freeze({
  tree:    {amplitude:.29, frequency:.72, exponent:2.0},
  bush:    {amplitude:.10, frequency:1.05, exponent:1.5},
  grass:   {amplitude:.145,frequency:1.65, exponent:1.35},
  flower:  {amplitude:.105,frequency:1.38, exponent:1.7}
});

// Shared GPU functions: same code also compiled in the included WebGL2 tests.
// All distances are metres, time is seconds. Root-local Y remains unchanged.
const WIND_GLSL=`
uniform float llTime;
uniform float llStrength;
uniform float llAmplitude;
uniform float llFrequency;
uniform float llExponent;
uniform float llPlantHeight;
vec3 llWindDeform(vec3 p, mat4 worldFromLocal) {
  vec3 origin = worldFromLocal[3].xyz;
  vec2 site = origin.xz;
  float weight = pow(clamp(max(p.y, 0.0) / max(llPlantHeight, .05), 0.0, 1.0), llExponent);
  float gust = .58 + .42 * sin(llTime * .36 - dot(site, vec2(.037,.021)));
  float mainWave = sin(llTime * llFrequency - dot(site, vec2(.17,.096)));
  float fineWave = sin(llTime * (llFrequency*2.31) + dot(site,vec2(.31,-.19)));
  float sideWave = sin(llTime * (llFrequency*.78) - dot(site,vec2(.055,.25)));
  // Vary phase by location. One broad prevailing wind plus smaller flutter.
  vec2 worldPush = vec2(.88,.47) * (mainWave * .75 + fineWave * .16 + .18)
                 + vec2(-.47,.88) * sideWave * .24;
  vec3 q = vec3(worldPush.x,0.0,worldPush.y) * llAmplitude * gust * weight * llStrength;
  // Convert world-direction gust into each rotated and scaled glTF instance's
  // local coordinates; roots remain pinned and all plants bend with the wind.
  vec3 ax=worldFromLocal[0].xyz, az=worldFromLocal[2].xyz;
  p.x += dot(q,ax)/max(dot(ax,ax),.00001);
  p.z += dot(q,az)/max(dot(az,az),.00001);
  return p;
}
`;
const WATER_VERTEX_GLSL=`
uniform float llTime;
uniform float llFlowSpeed;
varying vec3 llWaterWorld;
float llWaterLift(vec2 p) {
  float adv = p.x - llTime * llFlowSpeed;
  return .014*sin(adv*1.7 + p.y*2.1) + .009*sin(adv*4.3-p.y*3.7);
}
`;
const WATER_FRAGMENT_GLSL=`
uniform float llTime;
uniform float llFlowSpeed;
varying vec3 llWaterWorld;
vec3 llRiverColor(vec3 base, vec2 p) {
  float x=p.x;
  // This centerline is identical to the delivered valley-placement map.
  float center=-4.0-6.0*sin(x*.033+.25)-2.6*sin(x*.071-.8);
  float across=p.y-center;
  float width=4.1+.6*sin(x*.063);
  float adv=x-llTime*llFlowSpeed;
  // Long directional ripple crests advect downstream (east) along the channel.
  float bend=sin(adv*.91+across*.55)*.64+sin(adv*1.82-across*.7)*.22;
  float ripple=sin(across*5.6 + bend + sin(adv*.52)*.37);
  float broad=sin(across*2.15 + sin(adv*.85+across*.3)*.78);
  float pulse=sin(adv*2.1 + across*3.3 + sin(across*4.1)*1.1);
  float lines=smoothstep(.78,.985,ripple) * smoothstep(.03,.87,pulse);
  float fine=smoothstep(.68,.97,sin(across*10.3+sin(adv*2.7)*.62)) *
             smoothstep(.26,.9,sin(adv*3.6+across*1.7));
  float edge=smoothstep(.70,.96,abs(across)/width);
  float foam=edge*smoothstep(.42,.89,sin(adv*2.4+across*5.1))* .27;
  vec3 shaded=base*(.91+.075*broad+.055*ripple);
  // Original glTF material is opaque and painterly; these are softly colored
  // water glints, not photorealistic reflection or refraction.
  vec3 glint=vec3(.54,.79,.76);
  return mix(shaded,glint,clamp(lines*.28+fine*.12+foam,0.,.48));
}
`;

function classify(name='') {
  if(/^River_surface(?:$|[._])/i.test(name))return 'water';
  if(/^River_reflections(?:$|[._])/i.test(name))return 'oldGlints';
  if(/^(?:Tree_variant|tree\d)/i.test(name))return 'tree';
  if(/^(?:Bush_variant|bush\d)/i.test(name))return 'bush';
  if(/^(?:Grass_variant|grass\d)/i.test(name))return 'grass';
  if(/^(?:Wildflower_variant|flower\d)/i.test(name))return 'flower';
  return null;
}
const sanitize=s=>String(s??'').replace(/\s/g,'_').replace(/[\[\].:/]/g,'');
// Instanced meshes have tile names, not "tree", etc. Resolve original GLTF
// node/mesh metadata rather than animating every mesh sharing a green material.
function buildMotionTargetIndex(gltfJSON) {
  const byNode=new Map(),byName=new Map(),byMesh=new Map();
  for(let i=0;i<(gltfJSON?.meshes?.length??0);i++){const k=classify(gltfJSON.meshes[i].name);if(k)byMesh.set(i,k);}
  for(let i=0;i<(gltfJSON?.nodes?.length??0);i++){
    const n=gltfJSON.nodes[i], m=gltfJSON.meshes?.[n.mesh];
    const kind=classify(m?.name)||classify(n.name);
    if(!kind)continue;
    byNode.set(i,kind);
    if(n.name){byName.set(n.name,kind);byName.set(sanitize(n.name),kind);}
  }
  return {byNode,byName,byMesh};
}
function resolveMotionKind(gltf, obj, index=buildMotionTargetIndex(gltf.parser?.json)) {
  const extra=obj.userData?.littleLightMotion;
  if(extra && (extra in WIND_CONFIG||extra==='water'||extra==='oldGlints'))return extra;
  const a=gltf.parser?.associations?.get?.(obj);
  if(a?.nodes!==undefined && index.byNode.has(a.nodes))return index.byNode.get(a.nodes);
  if(a?.meshes!==undefined && index.byMesh.has(a.meshes))return index.byMesh.get(a.meshes);
  return index.byName.get(obj.name)||index.byName.get(sanitize(obj.name))||
    classify(obj.geometry?.name)||classify(obj.name);
}
function insertAfter(source, marker, text) {
  if(!source.includes(marker))throw new Error('Little Light motion shader: missing '+marker);
  return source.replace(marker,marker+'\n'+text);
}
function patchWind(shader, uniform) {
  Object.assign(shader.uniforms,uniform);
  shader.vertexShader=insertAfter(shader.vertexShader,'#include <common>',WIND_GLSL);
  shader.vertexShader=insertAfter(shader.vertexShader,'#include <begin_vertex>',`
    mat4 llWorldFromLocal = modelMatrix;
    #ifdef USE_INSTANCING
      llWorldFromLocal = modelMatrix * instanceMatrix;
    #endif
    transformed = llWindDeform(transformed,llWorldFromLocal);
  `);
}
function patchWater(shader,time,flow) {
  shader.uniforms.llTime=time;
  shader.uniforms.llFlowSpeed=flow;
  shader.vertexShader=insertAfter(shader.vertexShader,'#include <common>',WATER_VERTEX_GLSL);
  shader.vertexShader=insertAfter(shader.vertexShader,'#include <begin_vertex>',`
    llWaterWorld = (modelMatrix * vec4(transformed,1.0)).xyz;
    // The delivered water mesh has identity transform, Y up, no instances.
    transformed.y += llWaterLift(llWaterWorld.xz);
  `);
  shader.fragmentShader=insertAfter(shader.fragmentShader,'#include <common>',WATER_FRAGMENT_GLSL);
  shader.fragmentShader=insertAfter(shader.fragmentShader,'#include <color_fragment>',`
    diffuseColor.rgb = llRiverColor(diffuseColor.rgb,llWaterWorld.xz);
  `);
}
// Attach once, after the existing GLTFLoader resolves the environment.
// This uses its GLTF parser metadata for both static and instanced objects.
function installValleyMotion(gltf,{THREE,mobile=false,windStrength=1,riverSpeed=.92}={}) {
  if(!gltf?.scene||!THREE)throw new Error('Pass the original GLTFLoader result and your existing THREE namespace.');
  const root=gltf.scene;
  if(root.userData?.littleLightMotionInstalled)throw new Error('Valley motion already installed; call dispose() before reinstalling.');
  const index=buildMotionTargetIndex(gltf.parser?.json);
  const time={value:0}, strength={value:Math.max(0,windStrength)}, flow={value:Math.max(0,riverSpeed)};
  const restore=[],created=new Set(),cache=new Map(),stats={tree:0,bush:0,grass:0,flower:0,water:0,oldGlints:0,instances:0};
  const heightFor=o=>{
    const g=o.geometry; if(!g.boundingBox)g.computeBoundingBox();
    return Math.max(.05,g.boundingBox.max.y);
  };
  function getMat(source,kind,h) {
    const key=(source.uuid||source.id)+'|'+kind+'|'+h.toFixed(3);
    if(cache.has(key))return cache.get(key);
    const m=source.clone(), prev=source.onBeforeCompile;
    const prevKey=typeof source.customProgramCacheKey==='function'?source.customProgramCacheKey():'';
    const conf=WIND_CONFIG[kind];
    let uni=null;
    if(conf)uni={llTime:time,llStrength:strength,
      llAmplitude:{value:conf.amplitude},llFrequency:{value:conf.frequency},
      llExponent:{value:conf.exponent},llPlantHeight:{value:h}};
    m.onBeforeCompile=function(shader,renderer) {
      if(typeof prev==='function')prev.call(this,shader,renderer);
      if(kind==='water')patchWater(shader,time,flow);
      else patchWind(shader,uni);
    };
    // Per-program distinction from the original Material and between shader types.
    m.customProgramCacheKey=()=>prevKey+'|little-light-motion-v1|'+(kind==='water'?'water':'wind');
    if(kind==='water'){
      m.roughness=.4;m.metalness=0;m.transparent=false;m.depthWrite=true;
    }
    m.needsUpdate=true;created.add(m);
    const rec={material:m,uni};cache.set(key,rec);return rec;
  }
  const shadows=new Map();
  function shadowFor(kind,source,h,uni){
    const key=kind+'|'+h.toFixed(3)+'|'+source.side;
    if(shadows.has(key))return shadows.get(key);
    const depth=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:source.side});
    const distance=new THREE.MeshDistanceMaterial({side:source.side});
    for(const m of [depth,distance]){
      m.onBeforeCompile=s=>patchWind(s,uni);
      m.customProgramCacheKey=()=> 'little-light-motion-v1-wind-shadow';
      created.add(m);
    }
    const rec={depth,distance};shadows.set(key,rec);return rec;
  }
  root.traverse(o=>{
    if(!o.isMesh&&!o.isInstancedMesh)return;
    const kind=resolveMotionKind(gltf,o,index);
    if(!kind)return;
    stats[kind]++;stats.instances+=o.isInstancedMesh?o.count:1;
    const prior={o,material:o.material,visible:o.visible,castShadow:o.castShadow,
      receiveShadow:o.receiveShadow,depth:o.customDepthMaterial,distance:o.customDistanceMaterial};
    restore.push(prior);
    if(kind==='oldGlints'){o.visible=false;return;}
    const h=kind==='water'?1:heightFor(o);
    const old=Array.isArray(o.material)?o.material:[o.material];
    const next=old.map(m=>getMat(m,kind,h));
    o.material=Array.isArray(prior.material)?next.map(x=>x.material):next[0].material;
    // For the provided mobile assets, retain original instancing and avoid
    // per-grass shadow maps. Trees can cast matching deformed shadows on desktop.
    if(mobile||kind!=='tree')o.castShadow=false;
    else if(o.castShadow){
      const shadow=shadowFor(kind,old[0],h,next[0].uni);
      o.customDepthMaterial=shadow.depth;o.customDistanceMaterial=shadow.distance;
    }
    // Expand culling margin by a conservative wind allowance, avoiding pop-in
    // near the frustum when GPU-only animation moves vertices.
    if(kind!=='water'){
      if(o.isInstancedMesh && o.computeBoundingSphere){
        o.computeBoundingSphere();
        if(o.boundingSphere){prior.sphere=o.boundingSphere.clone();o.boundingSphere.radius+=1.0;}
      }else{
        const geo=o.geometry;
        if(!geo.boundingSphere)geo.computeBoundingSphere();
        // Shared geometry may be used by multiple objects; do not inflate its
        // bounds repeatedly or mutate the shared geometry.
        prior.frustum=o.frustumCulled;
        o.frustumCulled=false;
      }
    }
  });
  if(!stats.water || !stats.tree || !stats.grass){
    // Don't silently claim success if a future GLB stripped the source names.
    for(const x of restore)restoreOne(x);
    for(const m of created)m.dispose();
    throw new Error('Valley motion targets not identified: '+JSON.stringify(stats)+'; use the provided GLBs and original GLTFLoader result.');
  }
  root.userData.littleLightMotionInstalled=true;
  let paused=false,disposed=false;
  function restoreOne(x){
    const o=x.o;o.material=x.material;o.visible=x.visible;o.castShadow=x.castShadow;
    o.receiveShadow=x.receiveShadow;o.customDepthMaterial=x.depth;o.customDistanceMaterial=x.distance;
    if(x.sphere)o.boundingSphere=x.sphere;
    if(x.frustum!==undefined)o.frustumCulled=x.frustum;
  }
  return {
    stats:Object.freeze({...stats}),
    update(dt){if(!disposed&&!paused&&Number.isFinite(dt)&&dt>=0)time.value=(time.value+dt)%36000;},
    setTime(t){if(!disposed&&Number.isFinite(t))time.value=Math.max(0,t)%36000;},
    setPaused(p){paused=!!p;},
    setWindStrength(n){if(Number.isFinite(n))strength.value=Math.max(0,Math.min(3,n));},
    setRiverSpeed(n){if(Number.isFinite(n))flow.value=Math.max(0,Math.min(4,n));},
    dispose(){if(disposed)return;disposed=true;for(const x of restore)restoreOne(x);for(const m of created)m.dispose();delete root.userData.littleLightMotionInstalled;}
  };
}
