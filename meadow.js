// Open-air landmarks and clustered vegetation in the spaces between settlements.
const Meadow=(()=>{
 const T=THREE,sites=[],chunks=new Map(),groups=[],architecture=new Map();
 let built=false,lastX=Infinity,lastZ=Infinity,lastMode='',seed=582136;
 const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const box=new T.BoxGeometry(),leaf=new T.IcosahedronGeometry(1,1),leafLite=new T.IcosahedronGeometry(1,0),
  bud=new T.OctahedronGeometry(1,0),stem=new T.CylinderGeometry(.45,.5,1,5),
  roof=new T.CylinderGeometry(.19,.71,1,4),mat=new T.MeshLambertMaterial({color:0xffffff,side:T.DoubleSide});
 const obj=new T.Object3D(),white=new T.Color();
 function grassGeo(){
  const v=[];
  for(let j=0;j<5;j++){
   const a=j*2.39996,dx=Math.cos(a),dz=Math.sin(a),x=dx*.22,z=dz*.22;
   v.push(x-dz*.055,0,z+dx*.055,x+dz*.055,0,z-dx*.055,x+dx*.22,.47+(j%3)*.13,z+dz*.22)
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.computeVertexNormals();return g
 }
 const grass=grassGeo();
 function bare(x,z,r){
  const h=H(x,z);
  if(h<1.8||h>65||Math.abs(x)>1180-r||Math.abs(z)>790-r||Regions.reserved(x,z)||FrontierWorld.roadDist(x,z)<r+5)return false;
  // Query the perimeter too, since the collision index is local to each point.
  for(const [u,v] of (r>3?[[x,z],[x-r,z-r],[x-r,z+r],[x+r,z-r],[x+r,z+r],[x-r,z],[x+r,z],[x,z-r],[x,z+r]]:[[x,z]])){
   if(FrontierWorld.boxNear(u,v).some(q=>x+r>q[0]&&x-r<q[1]&&z+r>q[2]&&z-r<q[3]))return false;
   if(FrontierWorld.circleNear(u,v).some(([u,v,s])=>Math.hypot(x-u,z-v)<r+s))return false
  }
  if(STRUCTURE_CHEST_SPOTS.some(([u,v])=>Math.hypot(x-u,z-v)<r+2))return false;
  return !sites.some(q=>Math.hypot(x-q.x,z-q.z)<r+q.r+2)
 }
 function archPut(geo,c,x,y,z,w,h,d,rx=0,ry=0,rz=0){
  if(!architecture.has(geo))architecture.set(geo,[]);
  obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(rx,ry,rz);obj.updateMatrix();
  architecture.get(geo).push([obj.matrix.clone(),c])
 }
 function landmark(x,z,kind){
  const y=Math.max(...[[-4,-3],[-4,3],[4,-3],[4,3],[0,0]].map(([u,v])=>H(x+u,z+v)))+.12;
  const put=archPut,b=(...args)=>archPut(box,...args);
  const solid=(u,h,v,w,d,l)=>HarborWorld.solid(x+u,y+h,z+v,w,d,l);
  const stone=0x758597,wood=0x955731,trim=0xffcf6b,ivory=0xffe3ab;
  const color=[0x26a59d,0xd65d4e,0x7768b4,0xd99838][kind];
  b(stone,x,y-.48,z,9.3,1.1,7.5);
  b(0xc5a77d,x,y+.12,z,9.1,.18,7.3);
  HarborWorld.top(x,y+.21,z,9.1,7.3);
  const B=(c,u,h,v,w,hh,d,rx=0,ry=0,rz=0)=>b(c,x+u,y+h,z+v,w,hh,d,rx,ry,rz);
  if(kind===2){
   // A broken, open stone arch with a small mosaic courtyard.
   for(const side of [-1,1]){
    B(stone,side*3.55,.48,0,1.65,.65,2);
    B(ivory,side*3.55,2.82,0,1.12,4.8,1.45);
    solid(side*3.55,2.82,0,1.12,4.8,1.45);
    for(let h=1;h<5;h+=1.2)B(stone,side*3.55,h,0,1.18,.11,1.5);
   }
   B(stone,0,5.3,0,8.4,.85,1.65);solid(0,5.3,0,8.4,.85,1.65);
   B(trim,0,5.77,0,8.55,.19,1.75);
   put(bud,color,x,y+6.3,z,.55,.68,.52);
  }else{
   for(const u of [-3.65,3.65])for(const v of [-2.75,2.75]){
    B(stone,u,.53,v,.82,.68,.82);B(wood,u,2.93,v,.38,5.05,.38);
    solid(u,2.93,v,.38,5.05,.38);
    B(trim,u,5.16,v,.63,.28,.63)
   }
   // Layered eaves keep a generous clear height above the terrace.
   B(color,0,5.57,0,9.7,.32,7.9);solid(0,5.57,0,9.7,.32,7.9);
   B(trim,0,5.39,0,9.8,.13,8);
   put(roof,color,x,y+6.38,z,8.4,1.45,7.1,0,Math.PI/4,0);
   B(trim,0,7.1,0,2.2,.22,2.1);
   if(kind===0){
    B(wood,0,.64,-2.12,4.6,.75,.9);solid(0,.64,-2.12,4.6,.75,.9);
    B(ivory,0,1.06,-2.12,4.7,.14,.96);
    for(let j=-2;j<=2;j++)put(leaf,j%2?0x66b748:0x309b68,x+j*.85,y+1.4,z-2.12,.55,.46,.48)
   }else if(kind===1){
    B(wood,-1.55,.83,-1.85,3.2,1.25,1.05);solid(-1.55,.83,-1.85,3.2,1.25,1.05);
    B(ivory,-1.55,1.49,-1.85,3.35,.16,1.17);
    B(0x388a9b,-1.55,1.59,-1.85,2.65,.05,.82)
   }else{
    for(const u of [-2.6,2.6]){
     B(wood,u,.72,-1.8,1.6,1.05,1.15);solid(u,.72,-1.8,1.6,1.05,1.15);
     for(let j=-1;j<=1;j++)put(bud,[0xffb743,0xf16868,0x71c66d][(j+3)%3],x+u+j*.42,y+1.38,z-1.8,.29,.36,.29)
    }
   }
  }
  // A chest lies in the open area, clear of supports and counters.
  HarborWorld.stash(x+.75,y+.22,z+.15);
  sites.push({x,z,r:6.3,kind})
 }
 function addPlant(type,x,y,z,s,c,angle=0,tilt=0){
  const k=Math.floor(x/160)+','+Math.floor(z/160);
  if(!chunks.has(k))chunks.set(k,{x:(Math.floor(x/160)+.5)*160,z:(Math.floor(z/160)+.5)*160,bins:new Map(),meshes:[]});
  const bin=chunks.get(k).bins;if(!bin.has(type))bin.set(type,[]);
  obj.position.set(x,y,z);obj.scale.set(s[0],s[1],s[2]);obj.rotation.set(0,angle,tilt);obj.updateMatrix();
  bin.get(type).push([obj.matrix.clone(),c])
 }
 function plants(x,z){
  if(!bare(x,z,1.2))return;
  const h=H(x,z),s=.45+rand()*.8,c=[0x3b9b54,0x59b765,0x2f945e,0x77bd52][Math.floor(rand()*4)],a=rand()*6.28;
  if(rand()<.45){
   Grove.reserve(x,z,z>405&&x<490?'dry':'bush',s);
  }else{
   addPlant('grass',x,h-.04,z,[s*1.3,s*1.2,s*1.3],c,a);
   if(rand()<.72){
    const t=[0xf58bba,0xffce56,0xa790ff,0xff8968][Math.floor(rand()*4)];
    addPlant('stem',x,h+.24*s,z,[.052*s,.48*s,.052*s],0x399957);
    addPlant('bud',x,h+.51*s,z,[.14*s,.12*s,.14*s],t)
   }
  }
 }
 function build(){
  if(built)return;built=true;
  // Spread destinations around settlements and through the outer landscape.
  for(let i=0;i<3200&&sites.length<64;i++){
   const p=POI[i%POI.length],a=rand()*6.28,r=24+rand()*100;
   const x=p.x+Math.cos(a)*r,z=p.z+Math.sin(a)*r;
   if(!bare(x,z,7.5))continue;
   const h=H(x,z);
   if([[-5,-4],[-5,4],[5,-4],[5,4]].some(([u,v])=>Math.abs(H(x+u,z+v)-h)>.65))continue;
   landmark(x,z,sites.length%4)
  }
  FrontierWorld.invalidate();
  for(let i=0;i<1250;i++){
   let x=(rand()-.5)*2340,z=(rand()-.5)*1540;
   if(i<520&&sites.length){
    const s=sites[i%sites.length],a=rand()*6.28,r=9+rand()*22;
    x=s.x+Math.cos(a)*r;z=s.z+Math.sin(a)*r
   }
   const radius=4+rand()*10;
   for(let j=0;j<7;j++){
    const a=rand()*6.28,r=Math.sqrt(rand())*radius;
    plants(x+Math.cos(a)*r,z+Math.sin(a)*r)
   }
  }
  // One instanced draw per architectural material shape.
  for(const [geo,items] of architecture){
   const m=new T.InstancedMesh(geo,mat,items.length);
   items.forEach(([matrix,c],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,white.setHex(c))});
   m.instanceMatrix.needsUpdate=true;m.computeBoundingSphere?.();m.receiveShadow=true;sc.add(m)
  }
  architecture.clear();
  const geo={leaf,grass,bud,stem};
  for(const q of chunks.values()){
   const root=new T.Group();sc.add(root);
   for(const [type,items] of q.bins){
    const m=new T.InstancedMesh(geo[type],mat,items.length);
    items.forEach(([matrix,c],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,white.setHex(c))});
    m.instanceMatrix.needsUpdate=true;m.computeBoundingSphere?.();root.add(m);q.meshes.push([m,type])
   }
   q.bins.clear();q.root=root;groups.push(q)
  }
 }
 function tick(p){
  const mode=window.gameQuality?.()||'high';
  if((p.x-lastX)**2+(p.z-lastZ)**2<64&&mode===lastMode)return;
  lastX=p.x;lastZ=p.z;lastMode=mode;
  const far=mode==='high'?700:mode==='low'?160:340;
  for(const q of groups){
   const d=(q.x-p.x)**2+(q.z-p.z)**2;
   q.root.visible=d<(far+110)**2;
   if(!q.root.visible)continue;
   for(const [m,type] of q.meshes){
    if(type==='leaf')m.geometry=d<115**2?leaf:leafLite;
    if(type==='grass')m.visible=d<250**2;
    if(type==='bud'||type==='stem')m.visible=d<210**2
   }
  }
 }
 return {build,tick,sites,groups}
})();
