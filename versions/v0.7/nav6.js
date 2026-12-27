// Original Little Light world collision and placement adapter.
// Coordinates are in GLTF world space, meters, Y up, negative Z = north.
// No Three.js dependency; integrate into existing fixed-step movement controller.
// No dynamic-body physics: this handles grounded horizontal character movement.
function createValleyNavigation(world, options={}) {
  const radius=options.radius??.23,stepUp=options.stepUp??.43,maxDrop=options.maxDrop??.72;
  const T=world.terrain, B=world.bounds, A=world.ark, C=world.colliders;
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  function terrainY(x,z) {
    let px=clamp((x-T.xMin)/T.cellSize,0,T.columns-1), pz=clamp((z-T.zMin)/T.cellSize,0,T.rows-1);
    const i=Math.min(T.columns-2,Math.floor(px)),j=Math.min(T.rows-2,Math.floor(pz));
    const u=px-i,v=pz-j,o=j*T.columns+i;
    const a=T.heights[o], b=T.heights[o+1], c=T.heights[o+T.columns], d=T.heights[o+T.columns+1];
    // Bilinear interpolation differs from rendered triangles only slightly at 1m sampling.
    return (a*(1-u)+b*u)*(1-v)+(c*(1-u)+d*u)*v;
  }
  function profileY(profile,z) {
    let i=1;
    while(i<profile.length-1 && profile[i][0]<z)i++;
    const a=profile[i-1],b=profile[i];
    let t=clamp((z-a[0])/(b[0]-a[0]),0,1);
    return a[1]+(b[1]-a[1])*t;
  }
  function riverAt(x,z) {
    const R=world.water.centerline,i=clamp(Math.floor(x-B.xMin),0,R.length-2),t=clamp(x-R[i][0],0,1);
    const center=R[i][1]*(1-t)+R[i+1][1]*t, hw=R[i][2]*(1-t)+R[i+1][2]*t;
    return Math.abs(z-center)<hw+radius*.25 && terrainY(x,z)<world.water.y+.15;
  }
  function hullHalfBeam(x) {
    let u=Math.abs((x-A.centerX)/A.halfLength);
    if(u>1)return 0;
    return A.halfBeam*Math.pow(Math.max(.009,1-u**3),.53);
  }
  function surfaceAt(x,z,feetY=Infinity) {
    let y=terrainY(x,z),kind='ground',id='terrain';
    for(const b of world.bridges) {
      if(Math.abs(x-b.x)<=b.width/2 && z>=b.zMin && z<=b.zMax){
        const by=profileY(b.profile,z);
        if(by<=feetY+stepUp){y=by;kind='bridge';id=b.id;}
      }
    }
    const r=A.ramp;
    if(Math.abs(x-r.x)<=r.width/2 && z>=r.zMin && z<=r.zMax){
      const t=(r.zMax-z)/(r.zMax-r.zMin),ry=r.ySouth+(r.yNorth-r.ySouth)*t;
      if(ry<=feetY+stepUp&&ry>=y-.10){y=ry;kind='ramp';id='ark_ramp';}
    }
    const hw=hullHalfBeam(x);
    if(hw>0&& Math.abs(z-A.centerZ)<=hw*.99){
      const dy=A.deckY+A.deckEdgeRise*Math.pow(Math.abs((x-A.centerX)/A.halfLength),5);
      if(dy<=feetY+stepUp&&dy>=y){y=dy;kind='deck';id='ark_deck';}
    }
    return {y,kind,id};
  }
  function overlaps(c,x,z) {
    let dx=x-c.x,dz=z-c.z;
    if(c.type==='circle')return Math.hypot(dx,dz)<c.radius+radius;
    // GLTF Y-axis yaw: +X rotates towards -Z.
    const cos=Math.cos(c.yaw??0),sin=Math.sin(c.yaw??0);
    const lx=cos*dx-sin*dz,lz=sin*dx+cos*dz;
    const qx=Math.max(Math.abs(lx)-c.halfX,0),qz=Math.max(Math.abs(lz)-c.halfZ,0);
    return Math.hypot(qx,qz)<radius;
  }
  function canStand(x,z,feetY) {
    if(x<B.xMin+radius||x>B.xMax-radius||z<B.zMin+radius||z>B.zMax-radius)return null;
    const s=surfaceAt(x,z,feetY);
    if(s.y>feetY+stepUp || s.y<feetY-maxDrop)return null;
    if(s.kind==='ground' && riverAt(x,z))return null;
    // On ramps/deck, collision with ground-only decorations is irrelevant.
    const elevated=s.kind==='deck'||s.kind==='ramp';
    const hw=hullHalfBeam(x);
    if(!elevated && hw>0&&Math.abs(z-A.centerZ)<hw*.98+radius)return null;
    for(const c of C){
      if(elevated && c.kind!=='ramp_rail')continue;
      if(!overlaps(c,x,z))continue;
      return null;
    }
    // Deck edge has no guard across open construction bays. Keep children on the deck.
    if(s.kind==='deck'){
      if(hw*.99-radius<=Math.abs(z-A.centerZ)||Math.abs(x-A.centerX)>A.halfLength-radius){
        // Ramp opening is fine.
        const r=A.ramp;
        if(!(Math.abs(x-r.x)<r.width*.5-radius && z>=r.zMin-.8 && z<=r.zMax))return null;
      }
    }
    return s;
  }
  // p is feet position {x,y,z}. Call per frame with desired horizontal displacement,
  // not velocity. Substeps prevent thin-strip tunneling. A jump controller should
  // keep its airborne vertical offset separate; apply the returned support position.
  function moveGrounded(p,dx,dz) {
    let x=p.x,y=p.y,z=p.z;
    const count=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.14));
    dx/=count;dz/=count;
    for(let i=0;i<count;i++){
      let s=canStand(x+dx,z+dz,y);
      if(s){x+=dx;z+=dz;y=s.y;continue;}
      s=canStand(x+dx,z,y);if(s){x+=dx;y=s.y;}
      s=canStand(x,z+dz,y);if(s){z+=dz;y=s.y;}
    }
    return {x,y,z};
  }
  function anchor(id){const p=world.anchors[id];if(!p)throw Error('Unknown world anchor '+id);return {...p};}
  return {terrainY,surfaceAt,canStand,moveGrounded,anchor,riverAt};
}
