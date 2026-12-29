/* Little Light Environment 04 — drop-in modules, no external libraries beyond the game's THREE and GLTFLoader.
   Call ONLY for Noah valley with explicit scene/mesh references. Each install returns dispose().
   Do not stack with old ground detail, water material, sky or mountain replacement. */
(function (G) {
  'use strict';
  const terrainVS = `varying vec3 ll04GroundWorld;`;
  const terrainFS = `
    varying vec3 ll04GroundWorld;
    uniform sampler2D ll04Meadow;
    uniform sampler2D ll04Path;
    uniform sampler2D ll04Bank;
    uniform float ll04TerrainStrength;
    vec3 ll04Linear(vec3 c) { return pow(max(c,vec3(0.0)),vec3(2.2)); }
  `;
  const terrainBody = `
    vec2 ll04XZ = ll04GroundWorld.xz;
    // The CURRENT game's macro ground map decides the road shape. No new geometry or path mask.
    vec3 ll04Base = diffuseColor.rgb;
    float ll04Grass = smoothstep(-0.025,0.045,ll04Base.g-ll04Base.r);
    float ll04Mud = (1.0-smoothstep(0.15,1.30,ll04GroundWorld.y))*(1.0-ll04Grass)*0.65;
    vec3 ll04MeadowColor=ll04Linear(texture2D(ll04Meadow,ll04XZ*0.47).rgb);
    vec3 ll04PathColor=ll04Linear(texture2D(ll04Path,ll04XZ*0.34).rgb);
    vec3 ll04BankColor=ll04Linear(texture2D(ll04Bank,ll04XZ*0.40).rgb);
    // Gentle natural fine relief, not aggressive full-screen noise.
    vec3 ll04RatioGrass=clamp(ll04MeadowColor/vec3(0.174,0.259,0.064),0.72,1.34);
    vec3 ll04RatioPath=clamp(ll04PathColor/vec3(0.467,0.289,0.139),0.72,1.34);
    vec3 ll04RatioMud=clamp(ll04BankColor/vec3(0.229,0.224,0.132),0.72,1.34);
    vec3 ll04Ratio=mix(mix(ll04RatioPath,ll04RatioGrass,ll04Grass),ll04RatioMud,ll04Mud);
    float ll04D=length(cameraPosition-ll04GroundWorld);
    float ll04Fine=(1.0-smoothstep(24.0,65.0,ll04D))*ll04TerrainStrength;
    // Broad, unsaturated meadow colors. Existing exact road outlines survive.
    vec3 ll04ArtBase=ll04Base*mix(vec3(0.99,0.99,0.94),vec3(0.91,0.99,0.91),ll04Grass);
    diffuseColor.rgb=ll04ArtBase*mix(vec3(1.0),ll04Ratio,ll04Fine);
  `;
  function insert(shader,marker,code) {
    if(!shader.includes(marker))throw Error('Environment 04 missing shader hook '+marker);
    return shader.replace(marker,marker+'\n'+code);
  }
  function linearTex(T,t) {
    if('colorSpace' in t && T.NoColorSpace!==undefined)t.colorSpace=T.NoColorSpace;
    else t.encoding=T.LinearEncoding;
    return t;
  }
  function srgbTex(T,t) {
    if('colorSpace' in t && T.SRGBColorSpace!==undefined)t.colorSpace=T.SRGBColorSpace;
    else t.encoding=T.sRGBEncoding;
    return t;
  }
  function color(T,h) {
    const c=new T.Color(h);
    if(+T.REVISION<152)c.convertSRGBToLinear();
    return c;
  }
  async function textures(T,base,names,convert,repeat,aniso=2) {
    const L=new T.TextureLoader(),created=[];
    const settled=await Promise.allSettled(names.map(async name=>{
      const t=await L.loadAsync(base+'/'+name);created.push(t);convert(T,t);
      if(repeat){t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=aniso;t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;}
      return t;
    }));
    if(settled.some(x=>x.status==='rejected')){created.forEach(t=>t.dispose());throw Error('Environment 04 missing texture: '+names.join(', '));}
    return settled.map(x=>x.value);
  }
  async function installTerrain({THREE:T,meshes,assetRoot,mobile=true,strength=.80}) {
    if(!meshes?.length||meshes.some(o=>!o.isMesh||Array.isArray(o.material)||!o.material.map||o.isInstancedMesh))throw Error('Pass exact non-instanced terrain mesh/LOD references, one mapped material each.');
    const [meadow,path,bank]=await textures(T,assetRoot,['terrain/meadow-albedo.jpg','terrain/footpath-albedo.jpg','terrain/riverbank-albedo.jpg'],linearTex,true,mobile?2:4);
    const cache=new Map(),restore=[],u={value:strength};let disposed=false;
    try {
      for(const o of meshes){
        const prev=o.material;let mat=cache.get(prev);
        if(!mat){
          mat=prev.clone();const old=prev.onBeforeCompile;const key=prev.customProgramCacheKey?.()||'';
          mat.onBeforeCompile=function(s,r){
            old?.call(this,s,r);
            if(s.vertexShader.includes('llGroundWorld')||s.fragmentShader.includes('llDetail'))throw Error('Dispose the old installGroundDetail before installing pack 04.');
            Object.assign(s.uniforms,{ll04Meadow:{value:meadow},ll04Path:{value:path},ll04Bank:{value:bank},ll04TerrainStrength:u});
            s.vertexShader=insert(s.vertexShader,'#include <common>',terrainVS);
            s.vertexShader=insert(s.vertexShader,'#include <begin_vertex>','ll04GroundWorld=(modelMatrix*vec4(transformed,1.0)).xyz;');
            s.fragmentShader=insert(s.fragmentShader,'#include <common>',terrainFS);
            s.fragmentShader=insert(s.fragmentShader,'#include <map_fragment>',terrainBody);
          };
          mat.customProgramCacheKey=()=>key+'|LL04-ground';
          mat.needsUpdate=true;cache.set(prev,mat);
        }
        restore.push([o,prev,mat]);o.material=mat;
      }
    }catch(e){for(const [o,prev] of restore)o.material=prev;cache.forEach(m=>m.dispose());[meadow,path,bank].forEach(t=>t.dispose());throw e;}
    return {chunks:restore.length,materials:restore, setStrength(v){u.value=Math.max(0,Math.min(1,v));}, dispose(){if(disposed)return;disposed=true;for(const [o,prev,mat] of restore)if(o.material===mat)o.material=prev;cache.forEach(m=>m.dispose());[meadow,path,bank].forEach(t=>t.dispose());}};
  }
  // Live layout-derived lookup. RGBA8 + linear filter, no float-texture or readback dependency.
  // Two channels per value for sufficient precision. Sample with explicit interpolation between texel centers.
  function buildRiverLookup(T,centerline) {
    if(!Array.isArray(centerline)||centerline.length<2)throw Error('Use live placement.water.centerline: [x,z,halfWidth].');
    const c=centerline.map(p=>p.slice(0,3));
    if(c.some((p,i)=>p.length!==3||!p.every(Number.isFinite)||p[2]<=0||(i&&p[0]<=c[i-1][0])))throw Error('River centerline must have strictly increasing X and positive half-width.');
    const xmin=c[0][0],xmax=c[c.length-1][0];
    const zmin=Math.min(...c.map(p=>p[1]))-1,zmax=Math.max(...c.map(p=>p[1]))+1,wmax=Math.max(...c.map(p=>p[2]))+1;
    const N=512, data=new Uint8Array(N*4);
    function pack(value,lo,hi,i){const v=Math.max(0,Math.min(65535,Math.round((value-lo)/(hi-lo)*65535)));data[i]=v>>8;data[i+1]=v&255;}
    let j=0;
    for(let i=0;i<N;i++){
      const x=xmin+(xmax-xmin)*i/(N-1);while(j<c.length-2&&c[j+1][0]<x)j++;
      const a=c[j],b=c[j+1],t=(x-a[0])/(b[0]-a[0]);
      pack(a[1]+(b[1]-a[1])*t,zmin,zmax,i*4);
      pack(a[2]+(b[2]-a[2])*t,0,wmax,i*4+2);
    }
    const tex=new T.DataTexture(data,N,1,T.RGBAFormat);linearTex(T,tex);tex.minFilter=tex.magFilter=T.NearestFilter;tex.generateMipmaps=false;tex.needsUpdate=true;
    return {tex,xmin,xmax,zmin,zmax,wmax,N};
  }
  const waterVertex=`
    varying vec3 ll04WaterWorld;
    #include <fog_pars_vertex>
    void main(){
      ll04WaterWorld=(modelMatrix*vec4(position,1.0)).xyz;
      vec4 mvPosition=modelViewMatrix*vec4(position,1.0);
      gl_Position=projectionMatrix*mvPosition;
      #include <fog_vertex>
    }`;
  const waterFragment=`
    varying vec3 ll04WaterWorld;
    uniform sampler2D ll04RiverLookup;
    uniform sampler2D ll04Ripple;
    uniform float ll04Time;
    uniform float ll04Flow;
    uniform vec4 ll04RiverRange;
    uniform vec2 ll04RiverSize;
    uniform vec3 ll04SunDirection;
    uniform float ll04WaterDetail;
    #include <fog_pars_fragment>
    vec2 ll04Decode(vec4 q){
      return vec2(dot(q.rg,vec2(65280.0,255.0)),dot(q.ba,vec2(65280.0,255.0)))/65535.0;
    }
    vec2 ll04Channel(float x){
      float n=ll04RiverSize.x;
      float xx=clamp((x-ll04RiverRange.x)/(ll04RiverRange.y-ll04RiverRange.x),0.0,1.0)*(n-1.0);
      float i=floor(xx);
      vec2 a=ll04Decode(texture2D(ll04RiverLookup,vec2((i+0.5)/n,0.5)));
      vec2 b=ll04Decode(texture2D(ll04RiverLookup,vec2((min(i+1.0,n-1.0)+0.5)/n,0.5)));
      vec2 v=mix(a,b,fract(xx));
      return vec2(mix(ll04RiverRange.z,ll04RiverRange.w,v.x),max(0.1,v.y*ll04RiverSize.y));
    }
    void main(){
      vec2 p=ll04WaterWorld.xz;
      vec2 ch=ll04Channel(p.x);
      float across=p.y-ch.x;
      float edge=clamp(abs(across)/ch.y,0.0,1.0);
      float deep=1.0-smoothstep(0.50,0.99,edge);
      float t=ll04Time*ll04Flow;
      vec2 uv=vec2((p.x-t*0.74)*0.18,across*0.38);
      vec3 r=texture2D(ll04Ripple,uv).rgb;
      float a=across*4.1+sin((p.x-t*.86)*1.1)*.48;
      float b=across*7.2+sin((p.x-t*.64)*2.0+across*.7)*.53;
      vec3 normal=normalize(vec3(.065*cos((p.x-t)*1.55+across)*ll04WaterDetail,1.0,(.055*cos(a)+.036*cos(b))*ll04WaterDetail));
      vec3 view=normalize(cameraPosition-ll04WaterWorld);
      float fresnel=pow(1.0-clamp(dot(view,normal),0.0,1.0),3.2);
      vec3 shallow=vec3(.205,.36,.237);
      vec3 center=vec3(.042,.19,.205);
      vec3 body=mix(shallow,center,deep)*(.91+.14*r.b+.08*r.g);
      // Approximate sky reflection, opaque and inexpensive; no screen-space-reflection pass.
      vec3 reflected=mix(vec3(.34,.55,.62),vec3(.56,.72,.74),smoothstep(.3,.8,r.r));
      vec3 outCol=mix(body,reflected,.16+.54*fresnel);
      vec3 halfDir=normalize(view+normalize(ll04SunDirection));
      float spec=pow(max(0.0,dot(normal,halfDir)),72.0);
      float glints=smoothstep(.89,1.0,r.r)*smoothstep(.45,.83,r.b);
      float foam=smoothstep(.82,.98,edge)*(1.0-smoothstep(.985,1.0,edge))*smoothstep(.55,.91,r.g);
      outCol+=vec3(.48,.40,.24)*spec*.45*ll04WaterDetail;
      outCol=mix(outCol,vec3(.54,.72,.68),clamp((.11*glints+.16*foam)*ll04WaterDetail,0.0,.23));
      gl_FragColor=vec4(outCol,1.0);
      #include <tonemapping_fragment>
      #include <encodings_fragment>
      #include <fog_fragment>
    }`;
  async function installRiver({THREE:T,mesh,centerline,assetRoot,oldGlints=[],flow=.92,mobile=true,sunDirection=[-.46,.75,.39]}) {
    if(!mesh?.isMesh||mesh.isInstancedMesh||Array.isArray(mesh.material))throw Error('Pass exact original river surface mesh.');
    const lookup=buildRiverLookup(T,centerline);
    let ripple;
    try{[ripple]=await textures(T,assetRoot,['water/river-ripple-rgb.png'],linearTex,true,2);}catch(e){lookup.tex.dispose();throw e;}
    const previous=mesh.material,vis=oldGlints.map(o=>o.visible);let disposed=false;
    const uniforms=T.UniformsUtils.merge([T.UniformsLib.fog,{}]);
    Object.assign(uniforms,{ll04RiverLookup:{value:lookup.tex},ll04Ripple:{value:ripple},ll04Time:{value:0},ll04Flow:{value:flow},ll04RiverRange:{value:new T.Vector4(lookup.xmin,lookup.xmax,lookup.zmin,lookup.zmax)},ll04RiverSize:{value:new T.Vector2(lookup.N,lookup.wmax)},ll04SunDirection:{value:new T.Vector3(...sunDirection).normalize()},ll04WaterDetail:{value:mobile?.66:1}});
    // r147 uses encodings_fragment; modern three versions renamed it.
    const frag=T.ShaderChunk?.colorspace_fragment?waterFragment.replace('encodings_fragment','colorspace_fragment'):waterFragment;
    const mat=new T.ShaderMaterial({uniforms,vertexShader:waterVertex,fragmentShader:frag,side:T.DoubleSide,transparent:false,depthWrite:true,fog:true});
    mesh.material=mat;oldGlints.forEach(o=>o.visible=false);
    return {update(dt){if(!disposed)uniforms.ll04Time.value+=Math.min(.15,Math.max(0,dt||0));},setDetail(v){uniforms.ll04WaterDetail.value=v;},setSunDirection(v){uniforms.ll04SunDirection.value.copy(v).normalize();},dispose(){if(disposed)return;disposed=true;if(mesh.material===mat)mesh.material=previous;oldGlints.forEach((o,i)=>o.visible=vis[i]);mat.dispose();lookup.tex.dispose();ripple.dispose();}};
  }
  async function installMountains({THREE:T,scene,loader,assetRoot,oldHills,quality='mobile'}) {
    if(!['mobile','hero'].includes(quality))throw Error('Unknown mountain quality');
    if(!oldHills?.length)throw Error('Pass old full AND far hill objects; remove their visibility controller separately.');
    const files=['foothills','middle-ridges','far-mountains'];let disposed=false;
    const groups=await Promise.allSettled(files.map(n=>loader.loadAsync(assetRoot+'/mountains/'+n+'-'+quality+'.glb')));
    function disposeRoot(g){g.traverse(o=>{if(o.isMesh){o.geometry.dispose();(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.dispose());}});}
    if(groups.some(x=>x.status==='rejected')){groups.forEach(x=>{if(x.status==='fulfilled')disposeRoot(x.value.scene);});throw Error('Mountain assets not fully loaded; old hills retained.');}
    const root=new T.Group();root.name='LittleLightEnvironment04Mountains';
    for(const v of groups){const g=v.value.scene;g.traverse(o=>{if(o.isMesh){const old=o.material;o.material=new T.MeshLambertMaterial({vertexColors:true,color:0xffffff,fog:true});old.dispose();o.castShadow=false;o.receiveShadow=false;}});root.add(g);}
    const vis=oldHills.map(o=>o.visible);scene.add(root);oldHills.forEach(o=>o.visible=false);
    return {root,dispose(){if(disposed)return;disposed=true;scene.remove(root);oldHills.forEach((o,i)=>o.visible=vis[i]);disposeRoot(root);}};
  }
  async function installAtmosphere({THREE:T,scene,assetRoot,clouds=[],hemi,sun,mobile=true}) {
    if(!hemi?.isHemisphereLight||!sun?.isDirectionalLight)throw Error('Pass the existing valley lights; do NOT create a second rig.');
    const [sky]=await textures(T,assetRoot,['sky/warm-valley-sky.jpg'],srgbTex,false);
    const old={background:scene.background,fog:scene.fog,vis:clouds.map(o=>o.visible),hc:hemi.color.clone(),hg:hemi.groundColor.clone(),hi:hemi.intensity,sc:sun.color.clone(),si:sun.intensity};
    let disposed=false;
    sky.mapping=T.EquirectangularReflectionMapping;
    scene.background=sky;scene.fog=new T.FogExp2(color(T,0xbacfcf),mobile?.00245:.00215);
    hemi.color.copy(color(T,0xe9f2ff));hemi.groundColor.copy(color(T,0xa79a75));hemi.intensity=.94;
    sun.color.copy(color(T,0xffe7c0));sun.intensity=1.38;
    clouds.forEach(o=>o.visible=false);
    // Shadow budgets, quality, position/target update remain owned by the current build.
    return {dispose(){if(disposed)return;disposed=true;scene.background=old.background;scene.fog=old.fog;clouds.forEach((o,i)=>o.visible=old.vis[i]);hemi.color.copy(old.hc);hemi.groundColor.copy(old.hg);hemi.intensity=old.hi;sun.color.copy(old.sc);sun.intensity=old.si;sky.dispose();}};
  }
  G.LLValley04=Object.freeze({installTerrain,installRiver,installMountains,installAtmosphere,buildRiverLookup,shaders:{terrainVS,terrainFS,terrainBody,waterVertex,waterFragment}});
})(globalThis);
