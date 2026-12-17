// One tree record owns the visible model, obstacle and harvest state at every LOD.
const Grove=(()=>{
 const T=THREE,V=T.Vector3,tau=Math.PI*2;
 const queued=[],items=[],batches=new Map(),moving=new Set(),changed=new Set();
 const tmp=new T.Object3D(),axis=new V(),roll=new T.Quaternion(),Y=new V(0,1,0),tint=new T.Color();
 const kinds=['pine','snow','oak','apple','bloom','amber','palm','bush','dry','rock','redrock','cactus','tuft'];
 let seed=76287,ready=false,dirty=true,lastX=Infinity,lastZ=Infinity,lastQuality='';
 const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 function reserve(x,z,kind,size=1){queued.push({x,z,kind,size})}
 const palettes={
  pine:[0x105344,0x197c50,0x3da950],snow:[0x16465c,0x367988,0xd5f3ff],
  oak:[0x266832,0x559d27,0x8cbe2f],apple:[0x1a693e,0x4c9f39,0x96ca47],
  bloom:[0xba3753,0xfa6075,0xffac91],amber:[0x9c3d17,0xe37215,0xffbb27],
  palm:[0x0b5839,0x1f9943,0x84e340],bush:[0x1d6035,0x3d9337,0x80c342],
  dry:[0x89511d,0xaf7c33,0xeeae3e],rock:[0x484553,0x68626a,0x908582],
  redrock:[0x803123,0xb85229,0xe28744],cactus:[0x11684f,0x218761,0x69b85a],tuft:[0x40752a,0x70aa38,0xc3de45]
 };
 const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
 const wind={value:0},focus={value:new V()};
 const transient=[];
 material.onBeforeCompile=s=>{
  s.uniforms.groveTime=wind;
  s.uniforms.groveFocus=focus;
  // Stipple only the fragments between the follow camera and the captain.
  s.vertexShader='varying vec3 groveWorld;\n'+s.vertexShader;
  s.fragmentShader='varying vec3 groveWorld;uniform vec3 groveFocus;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    vec3 ray=groveFocus-cameraPosition;
    float len2=max(.01,dot(ray,ray));
    float t=dot(groveWorld-cameraPosition,ray)/len2;
    if(len2<196. && t>0. && t<.96){
      float d=distance(groveWorld,cameraPosition+t*ray);
      if(d<1.18){
        float grid=fract(dot(floor(gl_FragCoord.xy),vec2(.75487766,.56984029)));
        if(grid>.10+.9*smoothstep(.6,1.18,d))discard;
      }
    }`);
  s.vertexShader='uniform float groveTime;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
   #ifdef USE_INSTANCING
   float breeze=sin(groveTime*1.67+instanceMatrix[3].x*.24+instanceMatrix[3].z*.14);
   transformed.x+=.0042*max(0.,position.y-1.6)*position.y*breeze;
   groveWorld=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
   #endif`)
 };
 // Build the local geometry once per family and level. Root pivots lie at ground level.
 function shape(kind,lod){
  const vertices=[],colors=[],pal=palettes[kind],fine=lod===0,far=lod===2;
  const col=new T.Color(),up=new V(0,1,0),rot=new T.Quaternion();
  function face(p,q,r,c,k=1){
   col.setHex(c).multiplyScalar(k);
   for(const v of [p,q,r]){vertices.push(...v);colors.push(col.r,col.g,col.b)}
  }
  function ring(x,y,z,rx,rz,n,shift=0,rough=0){
   const pts=[];
   for(let j=0;j<n;j++){
    const a=shift+j*tau/n,t=1+rough*Math.sin(j*13.9+x+z+y);
    pts.push([x+rx*Math.cos(a)*t,y+rough*.5*Math.sin(3*a+z),z+rz*Math.sin(a)*t])
   }return pts
  }
  function join(a,b,c,k=1){
   for(let j=0;j<a.length;j++){
    const n=(j+1)%a.length,t=k*(.96+.06*Math.sin(j*1.8));
    face(a[j],b[j],b[n],c,t);face(a[j],b[n],a[n],c,t)
   }
  }
  function fan(p,loop,c,top=true,shade=1){
   for(let j=0;j<loop.length;j++){
    const n=(j+1)%loop.length;face(p,loop[top?n:j],loop[top?j:n],c,shade*(.96+.06*Math.cos(j)))
   }
  }
  function stem(a,b,r,s,c,n=fine?8:5){
   const dir=new V(...b).sub(new V(...a)).normalize();rot.setFromUnitVectors(up,dir);
   const get=(p,r)=>ring(0,0,0,r,r,n).map(q=>new V(...q).applyQuaternion(rot).add(new V(...p)).toArray());
   const low=get(a,r),high=get(b,s);join(low,high,c);if(fine)fan(b,high,c)
  }
  function crown(x,y,z,r,h,d,c,detail=0){
   const n=far?5:detail?5:fine?9:6;
   const mid=ring(x,y,z,r,d,n,.32,.11);
   if(!far&&fine&&!detail){
    const lo=ring(x,y-h*.51,z,r*.84,d*.84,n,.19,.085),hi=ring(x,y+h*.54,z,r*.78,d*.78,n,.48,.12);
    fan([x,y-h,z],lo,c,false,.64);join(lo,mid,c,.83);join(mid,hi,c,1.01);fan([x+.11,y+h,z],hi,c,true,1.13)
   }else{fan([x,y-h,z],mid,c,false,.77);fan([x+.07,y+h,z],mid,c,true,1.08)}
  }
  function trunk(h,r=.42){
   if(far){stem([0,-.52,0],[0,h,0],r,r*.68,0x81502c,4);return}
   stem([0,-.6,0],[0,.43,0],r*1.58,r,0x633721);
   stem([0,.42,0],[.09,h,0],r,.21,0x884227);
   if(fine){
    for(let i=0;i<5;i++){
     const a=i*2.39,u=Math.cos(a),v=Math.sin(a);
     stem([0,.58,0],[u*.99,-.17,v*.99],.24,.07,0x66311e,5);
     const y=.65+(i%4)*.68;
     stem([u*r*.87,y,v*r*.87],[u*r*.73,y+.61,v*r*.73],.042,.024,0x572917,4)
    }
   }
  }
  if(kind==='pine'||kind==='snow'){
   trunk(4.5,.37);
   const layers=far?2:fine?5:3,n=far?6:fine?15:8;
   for(let j=0;j<layers;j++){
    const t=j/(layers-1),y=2+t*3.93,r=2.24-t*1.17,h=far?4.7-t*1.8:3.26-t*.46;
    const base=ring(0,y,0,r,r,n,1.3*j,.14);
    if(fine)for(let k=0;k<n;k++){const a=base[k];a[1]+=.15*Math.cos(k*3.4);if(k%2){a[0]*=.8;a[2]*=.8}}
    const c=pal[Math.min(2,Math.floor(t*2.3))];
    if(!far)fan([0,y+.34,0],base,pal[0],false,.75);
    if(!far){
     const belt=ring(0,y+h*.32,0,r*.63,r*.63,n,j*1.3,.13);
     join(base,belt,c,.86);
     fan([0,y+h,0],belt,kind==='snow'?0xeafaff:pal[Math.min(2,j+1)],true,1.05)
    }else fan([0,y+h,0],base,c)
   }
  }else if(kind==='palm'){
   const at=f=>[f*f*.83,6.7*f-.18,.12*f];
   const count=far?1:fine?11:4;
   for(let i=0;i<count;i++){
    const t=i/count;stem(at(t),at((i+1)/count),.42-.16*t,.39-.16*(i+1)/count,i%2?0xa4622b:0x864723,far?4:7)
   }
   for(let i=0;i<(far?7:12);i++){
    const a=i*2.3999,dx=Math.sin(a),dz=Math.cos(a),reach=3.36+.56*Math.sin(4*i);
    const point=(t,w,b)=>[.83+dx*reach*t+dz*w,6.52+Math.sin(t*2.8)*1.32+t*((i%3)*.74-1.42)+b,.12+dz*reach*t-dx*w];
    const m=far?1:fine?7:3;
    if(far){face(point(0,0,0),point(.57,.74,.1),point(1,0,-.3),pal[i%3]);face(point(0,0,0),point(1,0,-.3),point(.57,-.74,.1),pal[i%3]);continue}
    for(let j=0;j<m;j++)for(const side of [-1,1]){
     const t=j/m,u=(j+1)/m,w=t=>side*(.06+.6*Math.sin(Math.PI*t));
     const p=point(t,0,.07),q=point(u,0,.04),l=point(t,w(t),-.12),r=point(u,w(u)*.86,-.14);
     face(p,q,r,pal[i%3]);face(p,r,l,pal[i%3],.87);
     if(fine&&j>0&&j<m-1)face(l,r,point(u+.1,w(t)*1.2,-.37),pal[i%3],.88)
    }
   }
   if(!far)for(let i=0;i<4;i++)crown(.83+Math.sin(1.57*i)*.42,6.24,.12+Math.cos(1.57*i)*.43,.31,.42,.3,0xad6319,1)
  }else if(kind==='rock'||kind==='redrock'){
   const n=fine?10:far?5:7;
   const a=ring(0,-.54,0,1.28,1.13,n,0,.15),b=ring(-.05,.51,0,1.31,1.02,n,.04,.16),c=ring(.24,1.36,-.1,.84,.78,n,.22,.15);
   join(a,b,pal[0]);join(b,c,pal[1]);fan([.2,1.58,0],c,pal[2]);
   if(fine){crown(-.94,.17,.46,.74,.67,.67,pal[1]);crown(.65,.26,-.77,.68,.78,.63,pal[2])}
  }else if(kind==='tuft'){
   for(let i=0;i<8;i++){
    const a=i*2.4,r=i*.078,dx=Math.sin(a),dz=Math.cos(a),x=dx*r,z=dz*r;
    face([x-.07*dz,-.09,z+.07*dx],[x+.07*dz,-.09,z-.07*dx],[x+.17*dx,.22+.24*Math.abs(Math.sin(i*3.72)),z+.17*dz],pal[i%3])
   }
  }else if(kind==='cactus'){
   stem([0,-.45,0],[0,2.95,0],.36,.29,pal[1]);crown(0,2.96,0,.3,.28,.3,pal[2],1);
   for(const side of [-1,1]){
    const y=1.36+.39*side;
    stem([0,y,0],[side*.78,y+.23,0],.19,.17,pal[0]);stem([side*.78,y+.22,0],[side*.78,y+1.14,0],.18,.15,pal[1]);
    if(fine)crown(side*.77,y+1.2,0,.19,.19,.18,0xff6237,1)
   }
  }else if(kind==='bush'||kind==='dry'){
   crown(0,.52,0,1.12,.78,.97,pal[1]);
   if(!far)for(let i=0;i<5;i++){
    const a=i*2.4;crown(Math.sin(a)*.67,.43+.07*i,Math.cos(a)*.63,.65,.59,.63,pal[i%3],1)
   }
   if(fine)for(let j=0;j<16;j++){
    const a=j*2.4,r=.5+.4*Math.sin(j*5.2);
    crown(Math.sin(a)*r,1.17-.3*r,Math.cos(a)*r,.12,.17,.13,j%4?pal[2]:0xffb33b,1)
   }
  }else{
   trunk(5.1);
   if(far)crown(0,5.23,0,3.04,3.22,2.96,pal[1]);
   else{
    for(let j=0;j<5;j++){
     const a=j*2.4,x=Math.cos(a),z=Math.sin(a),y=4.25+.35*(j%3);
     stem([0,2.39+.22*j,0],[x*1.86,y,z*1.86],.22,.13,0x794022,5);
     crown(x*1.53,y+.49,z*1.53,1.82,1.79,1.85,j%2?pal[1]:pal[0]);
    }
    crown(.12,6.28,0,2.45,2.08,2.36,pal[2]);
    if(fine)for(let j=0;j<12;j++){
     const a=j*2.4,x=Math.cos(a),z=Math.sin(a),t=j%3;
     crown(x*(2.3-.46*t),5.41+t*.72,z*(2.3-.46*t),1.04,.91,1.13,pal[t%2?2:1],1);
     if(kind==='apple')crown(x*2.97,4.58+.31*t,z*2.97,.23,.27,.25,0xf43e16,1)
    }
   }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();geo.computeBoundingSphere();return geo
 }
 function build(){
  if(ready)return;ready=true;
  const occupied=new Map(),cell=(x,z)=>Math.floor(x/8)+Math.floor(z/8)*1024;
  const pending=[],byType={};
  const claims=new Map(),crossings=HarborWorld.bridges.concat(Trails.spans);
  for(const [x,z] of STRUCTURE_CHEST_SPOTS.concat(PADS)){
   const k=cell(x,z);if(!claims.has(k))claims.set(k,[]);claims.get(k).push([x,z])
  }
  function plant(x,z,kind,size,fixed=false,yOverride){
   const y=yOverride??H(x,z),rock=kind==='rock'||kind==='redrock',bush=kind==='bush'||kind==='dry',tuft=kind==='tuft';
   const cactus=kind==='cactus',tree=!rock&&!bush&&!cactus&&!tuft;
   if(y<.48||Math.abs(x)>1185||Math.abs(z)>795)return;
   if(crossings.some(s=>{
    const d=(x-s.x)*s.dx+(z-s.z)*s.dz;
    return d>-4&&d<s.n+4&&Math.abs((z-s.z)*s.dx-(x-s.x)*s.dz)<7
   }))return;
   if(fixed&&(x<622||x>982||z< -146||z>310)&&Trails.distance(x,z)<5.4)return;
   if(!fixed){
    const limit=tuft?5.8:rock?9.8:tree?8:6.7;
    if(Trails.distance(x,z)<limit||Math.abs(y-Hs(x,z,y+.6))>.1)return;
    if(Regions.reserved(x,z)){
     if(x>622&&z> -146&&z<310)return;
     if(Math.abs(x+450)<40&&Math.abs(z+501)<26||Math.abs(x+102)<39&&Math.abs(z-630)<29||
       Math.abs(z+576)<9&&x> -525&&x< -296||Math.abs(x+858)<86&&Math.abs(z-60)<46||
       z>480&&z<676&&x> -174&&x<45&&!tuft)return
    }
    const slope=Math.abs(H(x+1.5,z)-H(x-1.5,z))+Math.abs(H(x,z+1.5)-H(x,z-1.5));
    if(slope>(tuft?3.7:rock?3.2:tree?2.45:1.75))return;
    if(POI.some((p,i)=>Math.abs(x-p.x)<(i<frontierStart?16:23)&&Math.abs(z-p.z)<(i<frontierStart?16:24)))return
   }
   const r=(rock?1.26:tree?.39:cactus?.39:bush?.83:.13)*size,pad=tuft?.25:r+.82;
   if(FrontierWorld.boxNear(x,z).some(q=>x+pad>q[0]&&x-pad<q[1]&&z+pad>q[2]&&z-pad<q[3]&&q[8]>y+.2&&q[7]<y+(tree?6:1.65)))return;
   if(FrontierWorld.circleNear(x,z).some(q=>(q[0]-x)**2+(q[1]-z)**2<(q[2]+pad)**2))return;
   const k=cell(x,z);
   for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
    const id=k+a+b*1024,cs=claims.get(id),ns=occupied.get(id);
    if(cs&&!tuft)for(const p of cs)if((p[0]-x)**2+(p[1]-z)**2<(r+1.95)**2)return;
    if(ns)for(const q of ns){
     const space=r+q.r+(tree&&q.tree?3.3:tuft?.12:.62);
     if((q.x-x)**2+(q.z-z)**2<space*space)return
    }
   }
   const height=tree?(kind==='palm'?6.1:5.25):cactus?3.15:bush?1.25:1.53;
   const health=rock?Infinity:tree?60:cactus?30:20;
   const q={x,y,z,kind,size,r,height:height*size,tree,rock,bush,tuft,hp:health,max:health,
    yaw:random()*tau,color:new T.Color().setRGB(.62+.2*random(),.68+.21*random(),.66+.23*random()),state:0};
   if(!tuft){
    if(!occupied.has(k))occupied.set(k,[]);occupied.get(k).push(q);
    const col=[x,z,r];col.lo=y-.47;col.hi=y+q.height;col.grove=q;q.col=col;pending.push(col)
   }
   items.push(q);byType[kind]=(byType[kind]||0)+1
  }
  for(const q of queued)plant(q.x,q.z,q.kind,q.size,true);
  queued.length=0;
  // A second pass covers the long bare slopes behind the city and the outer coast.
  const region=(x,z,y)=>{
   if(z< -405||y>46)return 'snow';
   if(z>405&&x<490)return 'dry';
   if(x< -554)return 'palm';
   if(y<3.8)return 'palm';
   if(x>630)return random()<.32?'amber':'oak';
   return y>23||z< -158?'pine':x>238?'amber':z>142?'bloom':'oak'
  };
  for(let z=-776;z<785;z+=10)for(let x=-1176;x<1180;x+=10){
   const u=x+random()*9,v=z+random()*9,y=H(u,v);
   if(y<.92)continue;
   const type=region(u,v,y),f=.46+.25*Math.sin(u*.036+v*.046)+.2*Math.cos(v*.072-u*.026);
   const roll=random(),east=u>570&&u<1110&&v<205;
   if(roll<.089)plant(u,v,type==='dry'?'redrock':'rock',.83+random()*1.34);
   else if(roll<(east?.78:Math.max(.26,f+.13))){
    const kind=type==='dry'?'cactus':type==='oak'&&random()<.2?'apple':type;
    plant(u,v,kind,.68+random()*.72)
   }
   if(random()<.66||east){
    const m=x+random()*10,n=z+random()*10;
    plant(m,n,type==='dry'?'dry':'bush',.55+random()*.81)
   }
   if(y<35&&type!=='dry'&&type!=='snow')for(let j=0;j<2;j++)plant(x+random()*10,z+random()*10,'tuft',.6+random()*.85)
  }
  // Scrub clings to the steeper banks outside the built-up blocks.
  for(let i=0;i<5200;i++){
   const x=random()*2318-1159,z=random()*1510-755,y=H(x,z);
   if(y<1.6||y>39||z< -410||Regions.reserved(x,z)||Trails.distance(x,z)<6.6)continue;
   const d=Math.hypot(H(x+1,z)-H(x-1,z),H(x,z+1)-H(x,z-1));
   if(d<.87||d>2.05)continue;
   plant(x,z,z>405&&x<490?'dry':'bush',.72+random()*.56,true);
   for(let j=0;j<4;j++)plant(x+random()*4-2,z+random()*4-2,'tuft',.84+random()*.83)
  }
  Trails.woodland(items);
  for(const q of pending)COL.push(q);
  FrontierWorld.invalidate();
  for(const kind of kinds){
   const n=byType[kind];if(!n)continue;
   const variants=[];
   for(let i=0;i<(kind==='tuft'?1:3);i++){
    const m=new T.InstancedMesh(shape(kind,i),material,n+(kind==="palm"?11:0));
    m.frustumCulled=false;m.count=0;m.name=kind+' · '+i;m.receiveShadow=i<2;m.castShadow=i===0&&kind!=='tuft';
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);sc.add(m);variants.push(m)
   }
   batches.set(kind,variants)
  }
  makeChips();refresh(cam.position,true)
 }
 function matrix(q,angle=0,shrink=1,shift=0){
  if(!q.batch)return;
  tmp.position.set(q.x+shift*(q.fx||0),q.y,q.z+shift*(q.fz||0));
  tmp.scale.setScalar(q.size*shrink);
  tmp.quaternion.setFromAxisAngle(Y,q.yaw);
  if(angle!==0){
   axis.set(q.fz,0,-q.fx).normalize();
   tmp.quaternion.premultiply(roll.setFromAxisAngle(axis,angle))
  }
  tmp.updateMatrix();q.batch.setMatrixAt(q.idx,tmp.matrix);q.batch.instanceMatrix.needsUpdate=true
 }
 function refresh(p,force=false){
  const quality=window.gameQuality?.()||'high';
  if(!force&&!dirty&&quality===lastQuality&&(lastX-p.x)**2+(lastZ-p.z)**2<121)return;
  lastX=p.x;lastZ=p.z;lastQuality=quality;dirty=false;
  const high=quality==='high',low=quality==='low',near=low?42:high?105:78,mid=low?110:high?295:190;
  const far=low?(riding?850:230):high?3300:870;
  for(const arr of batches.values())for(const m of arr)m.count=0;
  for(const q of items){
   q.batch=null;if(q.state===2)continue;
   const d=(p.x-q.x)**2+(p.z-q.z)**2;
   if(d>far*far||q.tuft&&d>mid*mid||q.bush&&d>(high?660:mid)**2)continue;
   const m=q.batch=batches.get(q.kind)[q.tuft||d<near*near?0:d<mid*mid?1:2];
   q.idx=m.count++;matrix(q)
  }
  for(const arr of batches.values())for(const m of arr){
   m.visible=m.count>0
  }
 }
 const chips=[];let debris;
 function makeChips(){
  debris=new T.InstancedMesh(new T.OctahedronGeometry(1),new T.MeshLambertMaterial({color:0xffffff}),320);
  debris.count=0;debris.frustumCulled=false;sc.add(debris)
 }
 function scatter(q,ground=false){
  if(cam.position.distanceToSquared(tmp.position.set(q.x,q.y,q.z))>160**2)return;
  const length=ground?q.height*.69:0,count=ground?30:q.bush?16:10;
  for(let i=0;i<count&&chips.length<320;i++){
   const leaf=ground||q.bush,v=leaf?palettes[q.kind][i%3]:i%2?0xa66636:0xffbb60;
   const x=q.x+length*q.fx+(random()-.5)*1.5,z=q.z+length*q.fz+(random()-.5)*1.5;
   chips.push({x,z,y:Math.max(H(x,z),q.y)+.65+random()*(ground?1.38:.48),vx:(random()-.5)*6+q.fx*1.6,vz:(random()-.5)*6+q.fz*1.6,
    vy:1+random()*4,t:0,life:.52+random()*.83,k:random()*.12+.055,v})
  }
 }
 function advanceChips(dt){
  for(let i=chips.length-1;i>=0;i--){
   const q=chips[i];q.t+=dt;
   if(q.t>=q.life){chips[i]=chips.at(-1);chips.pop();continue}
   q.x+=q.vx*dt;q.z+=q.vz*dt;q.vy-=12*dt;q.y+=q.vy*dt;
   const ground=H(q.x,q.z);if(q.y<ground){q.y=ground+.03;q.vy*= -.22;q.vx*=.63;q.vz*=.63}
  }
  for(let i=0;i<chips.length;i++){
   const q=chips[i],r=q.k*Math.min(1,(q.life-q.t)*4);
   tmp.position.set(q.x,q.y,q.z);tmp.rotation.set(i+q.t*7,q.t*5,i*.7);tmp.scale.set(r*1.4,r*.39,r*.75);tmp.updateMatrix();
   debris.setMatrixAt(i,tmp.matrix);debris.setColorAt(i,tint.setHex(q.v))
  }
  debris.visible=!!chips.length;debris.count=chips.length;
  if(debris.visible)debris.instanceMatrix.needsUpdate=debris.instanceColor.needsUpdate=true
 }
 function fell(q,dx,dz,car=false){
  if(!q||q.state||q.rock||q.tuft)return false;
  const len=Math.hypot(dx,dz)||1;
  q.fx=dx/len;q.fz=dz/len;q.state=1;q.hp=0;q.age=0;q.car=car;
  q.duration=q.bush?.38:car?.88:1.17;
  const reach=q.height*.77,slope=(H(q.x+q.fx*reach,q.z+q.fz*reach)-q.y)/Math.max(1,reach);
  q.limit=T.MathUtils.clamp(1.33-Math.atan(slope),.81,1.76);
  q.landed=false;moving.add(q);changed.add(q);FrontierWorld.retire(q.col);
  if(BOT_NAV.ready){
   const n=BOT_NAV,ix=Math.round((q.x-n.minX)/n.step),iz=Math.round((q.z-n.minZ)/n.step);
   for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++)n.blocked[(iz+v)*n.cols+ix+u]=2
  }
  scatter(q);SoundSlots.world(car?(q.bush?'car_hit_bush':'car_hit_tree'):(q.bush?'bush_break':'tree_snap'),q,q.bush?.36:.74,q.bush?'pickaxe_hit':'wall_break');return true
 }
 function hit(x,y,z,dx,dz,strength){
  for(const c of FrontierWorld.circleNear(x,z)){
   const q=c.grove;if(!q||q.state||y<c.lo-.24||y>c.hi+.43)continue;
   if((x-q.x)**2+(z-q.z)**2>(q.r+.42)**2)continue;
   snd('pickaxe_hit',.62);
   if(q.rock){burst(x,y,z,0xcbc8ad,5);return true}
   q.hp=Math.max(0,q.hp-strength);q.fx=dx;q.fz=dz;changed.add(q);q.age=0;
   if(q.hp>0){moving.add(q);scatter(q)}else fell(q,dx,dz);
   addMat('wood',q.bush?3:q.hp>0?6:16);
   const bar=$('dur');bar.style.display='block';$('durf').style.width=100*q.hp/q.max+'%';
   $('durt').textContent=(q.bush?'Куст':q.tree?'Дерево':'Кактус')+'  '+q.hp+' / '+q.max;
   clearTimeout(dto);dto=setTimeout(()=>bar.style.display='none',q.hp?1100:350);
   return true
  }
  return false
 }
 function tick(camera,dt){
  if(!ready)return;
  if(paused)dt=0;
  focus.value.copy(pl.position);focus.value.y+=1.18;wind.value+=dt;refresh(camera.position);
  for(const q of moving){
   q.age+=dt;
   if(q.state===0){
    const t=q.age/.38;matrix(q,t>=1?0:Math.sin(t*9)*.082*(1-t));if(t>=1)moving.delete(q);continue
   }
   const u=q.age/q.duration,t=Math.min(1,u),e=.16*t+.84*t*t;
   let a=q.limit*e;
   if(u>=1){
    const v=(u-1)*q.duration;
    if(!q.landed){q.landed=true;scatter(q,true);if(!q.bush)SoundSlots.world('tree_land',q,.52,'pickaxe_hit')}
    a-=.11*Math.exp(-v*5)*Math.abs(Math.sin(v*11));
    if(v>(q.bush?.12:.72)){q.state=2;matrix(q,0,0);moving.delete(q);continue}
   }
   const scale=q.bush?1-sm(.33,1.31,u):1-sm(.26,.72,(u-1)*q.duration);
   matrix(q,a,scale,q.car?.25*t:0)
  }
  advanceChips(dt)
 }
 function eventIsland(x,z){
  if(transient.length||!ready)return;
  for(let i=0;i<11;i++){
   const a=i*2.4,r=16+2*Math.cos(i),size=.87+.24*Math.sin(i);
   const q={x:x+r*Math.sin(a),z:z+r*Math.cos(a),y:1.86,size,kind:'palm',height:6.1*size,
    tree:true,r:.39*size,state:0,max:60,hp:60,yaw:a,color:new T.Color(.79,.83,.76)};
   const col=q.col=[q.x,q.z,q.r];col.hi=q.y+q.height;col.lo=1.35;col.grove=q;
   items.push(q);COL.push(col);transient.push(q)
  }
  dirty=true;FrontierWorld.invalidate()
 }
 function reset(){
  for(const q of changed){q.hp=q.max;q.state=0;q.col.inactive=false;q.age=0}
  for(const q of transient){
   const a=items.indexOf(q),b=COL.indexOf(q.col);
   if(a>=0)items.splice(a,1);if(b>=0)COL.splice(b,1)
  }
  transient.length=0;
  changed.clear();moving.clear();chips.length=0;if(debris)debris.count=0;dirty=true;FrontierWorld.invalidate()
 }
 return {items,batches,build,tick,reserve,reset,hit,fell,eventIsland,get moving(){return moving.size}}
})();
