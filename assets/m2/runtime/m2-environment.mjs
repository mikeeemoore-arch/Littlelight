/* Three.js effects and reusable state-independent helpers. No globals, no mission flags.
   Pass the SAME THREE module used by the game. Game owns update loop/disposal. */
export function createM2Weather(THREE, parent, {quality=0,seed=913}={}) {
 let seedState=seed>>>0;const random=()=>((seedState=Math.imul(1664525,seedState)+1013904223>>>0)/4294967296);
 const capacity=quality===0?480:quality===1?320:quality===2?180:90;
 const data=new Float32Array(capacity*6),drops=Array.from({length:capacity},()=>({x:(random()-.5)*34,y:random()*18,z:(random()-.5)*34,s:6+random()*3}));
 const geom=new THREE.BufferGeometry();const attr=new THREE.BufferAttribute(data,3);attr.setUsage(THREE.DynamicDrawUsage);geom.setAttribute('position',attr);
 const mat=new THREE.LineBasicMaterial({color:0xd8e9ee,transparent:true,opacity:.28,depthWrite:false});
 const rain=new THREE.LineSegments(geom,mat);rain.name='M2_soft_rain';rain.frustumCulled=false;rain.visible=false;parent.add(rain);
 let disposed=false;
 return {setRain(on){rain.visible=!!on;},setQuality(q){geom.setDrawRange(0,2*Math.min(capacity,[480,320,180,90][q]??90));},
 update(dt,camera){if(disposed||!rain.visible)return;dt=Math.max(0,Math.min(dt,.05));rain.position.copy(camera.position);rain.position.y=0;
  for(let i=0;i<capacity;i++){let d=drops[i];d.y-=d.s*dt;d.x+=dt*.65;
   if(d.y<camera.position.y-7){d.y=camera.position.y+12+random()*4;d.x=(random()-.5)*34;d.z=(random()-.5)*34}
   if(d.x>17)d.x=-17;
   let o=i*6;data.set([d.x,d.y,d.z,d.x+.045,d.y+.46,d.z],o);
  }attr.needsUpdate=true;
 },dispose(){disposed=true;parent.remove(rain);geom.dispose();mat.dispose();}};
}
export function attachFloodWater(THREE,mesh){
 // Replace only dedicated sea node material; preserve imported geometry and all other objects.
 const old=mesh.material;
 const uniforms={uTime:{value:0},uBase:{value:new THREE.Color(0x618c9d)},uDeep:{value:new THREE.Color(0x466979)}};
 const material=new THREE.ShaderMaterial({uniforms,
  vertexShader:`varying vec3 vP; uniform float uTime; void main(){vec3 p=position; p.y+=0.10*sin(p.x*.18+p.z*.09+uTime*.85)+0.06*sin(p.z*.27-uTime*.73);vP=p;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
  fragmentShader:`varying vec3 vP;uniform float uTime;uniform vec3 uBase,uDeep;void main(){float w=sin(vP.x*.30+vP.z*.33+uTime*.65)*sin(vP.z*.23-uTime*.54);float lines=smoothstep(.77,.99,w);vec3 c=mix(uDeep,uBase,.65+.23*w);c=mix(c,vec3(.52,.68,.73),lines*.18);gl_FragColor=vec4(c,1.); #include <colorspace_fragment> }`.replace(' #include','\n#include').replace('fragment> }','fragment>\n}'),
  side:THREE.DoubleSide
 });mesh.material=material;
 return {update(dt){uniforms.uTime.value=(uniforms.uTime.value+Math.max(0,Math.min(dt,.05)))%10000;},dispose(){mesh.material=old;material.dispose();}};
}
export function makeRainbow(THREE,{radius=45,width=6,segments=80,position=[36,5,110],yaw=0}={}){
 // Single translucent geometry, softly faded edges, biblical story reveal only (not earned by player).
 const colors=[0xe97866,0xeeb779,0xf2de8b,0xa7c894,0x8eb9d5,0x9b91c8,0xc1a4d3].map(c=>new THREE.Color(c));
 const p=[],c=[],a=[],idx=[],bands=colors.length;
 for(let k=0;k<=bands;k++){let r=radius-width*k/bands;for(let i=0;i<=segments;i++){let t=Math.PI*i/segments;let col=colors[Math.min(bands-1,k)];p.push(r*Math.cos(t),r*Math.sin(t),0);c.push(col.r,col.g,col.b);a.push(Math.sin(Math.PI*i/segments)*Math.sin(Math.PI*(k+.15)/(bands+.3)));}}
 for(let k=0;k<bands;k++)for(let i=0;i<segments;i++){let x=k*(segments+1)+i,y=x+segments+1;idx.push(x,x+1,y,x+1,y+1,y);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setAttribute('aFade',new THREE.Float32BufferAttribute(a,1));g.setIndex(idx);
 const u={reveal:{value:0}};
 const m=new THREE.ShaderMaterial({uniforms:u,vertexColors:true,transparent:true,side:THREE.DoubleSide,depthWrite:false,vertexShader:`attribute float aFade;varying vec3 vC;varying float vA;void main(){vC=color;vA=aFade;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec3 vC;varying float vA;uniform float reveal;void main(){gl_FragColor=vec4(vC,vA*reveal*.58);\n#include <colorspace_fragment>\n}`});
 const mesh=new THREE.Mesh(g,m);mesh.name='M2_covenant_rainbow';mesh.position.set(...position);mesh.rotation.y=yaw;mesh.visible=false;
 return {mesh,setReveal(value){u.reveal.value=Math.max(0,Math.min(1,value));mesh.visible=u.reveal.value>0;},dispose(){mesh.removeFromParent();g.dispose();m.dispose();}};
}
export function gateAnimator(THREE,gateRoot,spec,initial='open'){
 gateRoot.position.set(spec.hinge.x,spec.hinge.y,spec.hinge.z);let open=initial==='open';let angle=open?spec.openYaw:spec.closedYaw;gateRoot.rotation.y=angle;
 return {setOpen(value){open=!!value;},get isOpen(){return open;},
 update(dt){const target=open?spec.openYaw:spec.closedYaw;angle=THREE.MathUtils.lerp(angle,target,1-Math.exp(-9*Math.min(Math.max(dt,0),.05)));gateRoot.rotation.y=angle;},
 // Caller checks occupant and updates authoritative dynamic collision only when safe.
 get collider(){const l=spec.width/2;return {type:'box',x:spec.hinge.x+l*Math.cos(angle),z:spec.hinge.z-l*Math.sin(angle),halfX:l,halfZ:.095,yaw:angle};},
 get settled(){return Math.abs(angle-(open?spec.openYaw:spec.closedYaw))<.02;}};
}
export function makeGridHeight(grid){
 return (x,z)=>{let X=Math.max(0,Math.min(grid.columns-1,(x-grid.xMin)/grid.xStep)),Z=Math.max(0,Math.min(grid.rows-1,(z-grid.zMin)/grid.zStep));let x0=Math.min(grid.columns-2,Math.floor(X)),z0=Math.min(grid.rows-2,Math.floor(Z)),u=X-x0,v=Z-z0,i=z0*grid.columns+x0,h=grid.heights;
 // Grid uses triangles along a -> d. Interpolates actual mesh, not bilinear nonplanar surface.
 return v>=u?h[i]*(1-v)+h[i+grid.columns]*(v-u)+h[i+grid.columns+1]*u:h[i]*(1-u)+h[i+1]*(u-v)+h[i+grid.columns+1]*v;};
}
