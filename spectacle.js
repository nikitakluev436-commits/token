// Island performances. Geometry and effects are shared where possible and released after each event.
const Spectacle=(()=>{
 const T=THREE,V=T.Vector3,root=new T.Group(),textures={},owned=new Set();
 const names={disco:'Диско-арена',tornado:'Торнадо',meteor:'Падение метеорита',supply:'Воздушная поставка',rift:'Разлом гравитации',crab:'Гигантский краб',ice:'Ледяное поле'};
 const hues=[0x53eaff,0xff65c9,0xffcf55,0x9a83ff,0x6effa7];
 const loader=new T.TextureLoader(), shared=new Map(), V0=new V(), V1=new V();
 let serial=0,voiceBusy=false,voiceBlocked=false,iceX=0,iceZ=0,windX=0,windZ=0,current=null,clock=0,next=7,sequence=0,ui=null,toast=null,toastUntil=0,voice=null,dancing=false;
 const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
 const smooth=v=>{v=clamp(v);return v*v*(3-2*v)};
 const rnd=(a,b)=>a+Math.random()*(b-a);
 const addOwned=o=>(owned.add(o),o);
 // A radial fallback also works when local browser security prevents loading image files.
 function fallback(){
  const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');
  const f=g.createRadialGradient(64,64,1,64,64,63);f.addColorStop(0,'#fff');f.addColorStop(.25,'#ffffff78');f.addColorStop(1,'#ffffff00');g.fillStyle=f;g.fillRect(0,0,128,128);
  const t=new T.CanvasTexture(c);if(T.sRGBEncoding)t.encoding=T.sRGBEncoding;return t
 }
 const glow=fallback();
 function texture(name){
  if(!textures[name]){
   const t=loader.load('spectacle_assets/'+name+'.png',()=>{},undefined,()=>{});
   t.wrapS=t.wrapT=T.RepeatWrapping;if(T.sRGBEncoding)t.encoding=T.sRGBEncoding;
   textures[name]=t
  }return textures[name]
 }
 function material(kind,color,opacity=1,map=null){
  const key=[kind,color,opacity,map||''].join('|');if(shared.has(key))return shared.get(key);
  const opts={color:new T.Color(color).convertSRGBToLinear(),transparent:opacity<1,opacity,side:T.DoubleSide,depthWrite:opacity===1};
  if(map)opts.map=map==='glow'?glow:texture(map);
  let m;
  if(kind==='lit')m=new T.MeshPhongMaterial({...opts,shininess:55,specular:0x777777,emissive:opts.color,emissiveIntensity:.13,emissiveMap:opts.map||null});
  else m=new T.MeshBasicMaterial({...opts,...(kind==='light'?{blending:T.NormalBlending,depthWrite:false,transparent:true}:{})});
  shared.set(key,m);return m
 }
 function mesh(parent,geo,mat,x=0,y=0,z=0,own=false){
  if(own)addOwned(geo);const m=new T.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);return m
 }
 function group(parent){const g=new T.Group();parent.add(g);return g}
 const sphere=new T.SphereGeometry(1,22,14),rock=new T.IcosahedronGeometry(1,2),tile=new T.PlaneGeometry(1,1);
 const ring=new T.TorusGeometry(1,.028,7,72),cone=new T.CylinderGeometry(1,.06,1,32,1,true);
 const pebble=new T.IcosahedronGeometry(1,0), dummy=new T.Object3D();
 function halo(g,col,x,y,z,size,map=null){
  const m=new T.Sprite(new T.SpriteMaterial({map:map?texture(map):glow,color:new T.Color(col).convertSRGBToLinear(),transparent:true,blending:T.NormalBlending,depthWrite:false,opacity:.48}));
  addOwned(m.material);g.add(m);m.position.set(x,y,z);m.scale.set(size,size,1);return m
 }
 function circle(g,col,r,y,alpha=.7){
  const m=mesh(g,ring,material('light',col,alpha),0,y,0);
  m.rotation.x=Math.PI/2;m.scale.setScalar(r);return m
 }
 function decal(g,p,r){
  const pos=[],uv=[],idx=[],N=64,R=10;
  for(let j=0;j<=R;j++)for(let i=0;i<=N;i++){
   const a=i/N*Math.PI*2,d=r*j/R,x=Math.cos(a)*d,z=Math.sin(a)*d;
   pos.push(x,Hs(p.x+x,p.z+z)-p.y+.20,z);uv.push(.5+x/(r*2),.5+z/(r*2));
   if(j<R&&i<N){const k=j*(N+1)+i;idx.push(k,k+1,k+N+1,k+1,k+N+2,k+N+1)}
  }
  const geo=new T.BufferGeometry();geo.setIndex(idx);geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  return mesh(g,geo,material('light',0xffffff,.85,'event_sigil'),0,0,0,true)
 }
 function sparks(g,count,mat){
  const m=new T.InstancedMesh(pebble,mat,count);m.frustumCulled=false;g.add(m);
  const seeds=Array.from({length:count},()=>[Math.random(),Math.random(),Math.random(),Math.random()]);
  return {m,seeds}
 }
 function instance(batch,fn){
  for(let i=0;i<batch.seeds.length;i++){
   const s=batch.seeds[i];dummy.position.set(0,0,0);dummy.rotation.set(0,0,0);dummy.scale.setScalar(1);
   fn(dummy,s,i);dummy.updateMatrix();batch.m.setMatrixAt(i,dummy.matrix)
  }batch.m.instanceMatrix.needsUpdate=true
 }
 function light(g,color,x,y,z,power,range){
  const l=new T.PointLight(color,power,range,2);l.position.set(x,y,z);g.add(l);return l
 }
 function pulseRing(g,col,r,y){const m=circle(g,col,r,y,.8);return m}
 function disco(g,e){
  decal(g,e.p,19);
  const ball=group(g);ball.position.y=16;
  mesh(ball,sphere,material('lit',0x58478a)).scale.setScalar(2.2);
  // Individual mirror tiles catch the moving lights around the globe.
  const tileLight=addOwned(new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide}));
  const tiles=new T.InstancedMesh(tile,tileLight,240);
  ball.add(tiles);
  for(let i=0;i<240;i++){
   const u=(i+.5)/240,y=1-2*u,a=i*2.39996323,d=Math.sqrt(1-y*y);
   const n=new V(Math.cos(a)*d,y,Math.sin(a)*d);
   dummy.position.copy(n).multiplyScalar(2.22);dummy.quaternion.setFromUnitVectors(new V(0,0,1),n);
   dummy.scale.set(.28,.28,1);dummy.updateMatrix();tiles.setMatrixAt(i,dummy.matrix);tiles.setColorAt(i,new T.Color(hues[i%hues.length]).convertSRGBToLinear())
  }tiles.instanceMatrix.needsUpdate=true;if(tiles.instanceColor)tiles.instanceColor.needsUpdate=true;
  halo(ball,0xff85e3,0,0,0,8);
  // Speakers and low luminous footlights around the dance floor.
  for(let i=0;i<6;i++){
   const a=i*Math.PI/3,station=group(g);station.position.set(Math.cos(a)*17,.25,Math.sin(a)*17);
   station.rotation.y=-a+Math.PI/2;
   mesh(station,new T.BoxGeometry(1.5,2.2,1.2),material('lit',0x26365f),0,1.1,0,true);
   for(const y of [.65,1.65]){
    const rim=mesh(station,new T.TorusGeometry(.41,.06,7,24),material('light',hues[i%5],.9),0,y,.63,true);
    const cone=mesh(station,sphere,material('lit',0x65408d),0,y,.56);cone.scale.set(.34,.34,.14)
   }
   circle(station,hues[i%5],1.05,.08,.85)
  }
  const crown=mesh(ball,ring,material('light',0xffa1e6,.86),0,0,0);crown.scale.setScalar(2.8);crown.rotation.x=.65;
  const bars=new T.InstancedMesh(new T.BoxGeometry(1,1,1),material('light',0xffffff,.85),48);
  addOwned(bars.geometry);g.add(bars);
  for(let i=0;i<48;i++)bars.setColorAt(i,new T.Color(hues[i%5]).convertSRGBToLinear());
  const pools=[];
  for(let i=0;i<6;i++){
   const pool=mesh(g,tile,material('light',hues[i%5],.8,'glow'),0,0,0);
   pool.rotation.x=-Math.PI/2;pool.scale.set(5,5,1);pools.push(pool)
  }
  const rigs=[];
  for(let i=0;i<6;i++){
   const rig=group(g);rig.position.y=15.7;rig.rotation.y=i*Math.PI/3;
   const beam=mesh(rig,cone,material('light',hues[i%5],.14),0,-8,0);
   beam.scale.set(3.8,16,3.8);beam.rotation.z=(i%2?1:-1)*.72;
   const spot=halo(rig,hues[i%5],Math.sin((i%2?1:-1)*.72)*7,2,0,3);
   rigs.push(rig)
  }
  const rings=[pulseRing(g,0x66edff,7,.28),pulseRing(g,0xff6acb,12,.32)];
  const pts=sparks(g,180,material('light',0xffbbec,.8));
  const lamp=light(g,0xff66c4,0,12,0,90,46);
  // Five grounded rhythm beacons can be activated in sequence.
  const beacons=[],gem=addOwned(new T.OctahedronGeometry(.62,0));
  for(let i=0;i<32&&beacons.length<5;i++){
   const a=i*Math.PI*2/5+(i>=5?i*.39:0),r=i<10?9:5.5,x=Math.cos(a)*r,z=Math.sin(a)*r;
   const y=ground(e.p.x+x,e.p.z+z);
   if(botPointBlocked(e.p.x+x,e.p.z+z,y)||beacons.some(b=>Math.hypot(b.x-x,b.z-z)<4))continue;
   const node=group(g);node.position.set(x,y-e.p.y+.28,z);
   const gemMesh=mesh(node,gem,material('lit',hues[beacons.length%5]),0,1.45,0);
   const hoop=circle(node,hues[beacons.length%5],1.05,.06,.8);
   const glowNode=halo(node,hues[beacons.length%5],0,1.45,0,3);
   beacons.push({node,gemMesh,hoop,glowNode,x,z,y,done:false})
  }
  Object.assign(e,{ball,rigs,rings,pts,lamp,bars,pools,beacons,score:0,beat:-1})
 }
 function tornado(g,e){
  decal(g,e.p,15);
  const funnel=group(g),geo=new T.CylinderGeometry(15,1.8,42,48,25,true);
  const attr=geo.attributes.position;
  for(let i=0;i<attr.count;i++){
   const x=attr.getX(i),y=attr.getY(i),z=attr.getZ(i),f=(y+21)/42;
   attr.setXYZ(i,x+Math.sin(f*8)*f*2,y,z+Math.cos(f*7)*f*2)
  }geo.computeVertexNormals();
  mesh(funnel,geo,material('light',0x9cdeff,.37,'cyclone_cloud'),0,21,0,true);
  for(let j=0;j<5;j++){
   const pts=[];
   for(let i=0;i<=100;i++){
    const f=i/100,a=f*Math.PI*8+j*Math.PI*2/5,r=1.8+13.2*Math.pow(f,.85);
    pts.push(new V(Math.cos(a)*r+Math.sin(f*8)*f*2,1+f*41,Math.sin(a)*r+Math.cos(f*7)*f*2))
   }
   const curve=new T.CatmullRomCurve3(pts);
   mesh(funnel,new T.TubeGeometry(curve,120,.12+j*.022,5,false),material('light',hues[j],.53),0,0,0,true)
  }
  const clouds=new T.InstancedMesh(sphere,material('lit',0x8ebfdc,1,'cyclone_cloud'),36);
  funnel.add(clouds);
  for(let i=0;i<36;i++){
   const a=i*2.4,r=5+(i%8)*1.65;
   dummy.position.set(Math.cos(a)*r,40+(i%5)*.65,Math.sin(a)*r);
   dummy.rotation.set(0,a,0);dummy.scale.set(4+(i%3),1.5+(i%3)*.5,4);dummy.updateMatrix();clouds.setMatrixAt(i,dummy.matrix)
  }
  clouds.instanceMatrix.needsUpdate=true;
  const gates=[8,15,22].map((y,i)=>circle(g,hues[i],3+i*.7,y,.7));
  Object.assign(e,{funnel,pts:sparks(g,300,material('light',0x9befff,.7)),rings:[pulseRing(g,0x67eaff,5,.28),pulseRing(g,0x8a9bff,10,.3)],gates,lastLift:-10,lifted:false})
 }
 function meteor(g,e){
  decal(g,e.p,17);
  const body=group(g);mesh(body,rock,material('lit',0xffbe75,1,'meteor_stone')).scale.set(2.7,3.1,2.4);
  halo(body,0xff792c,0,0,0,10);
  const flames=[];
  for(let i=0;i<28;i++){
   const m=halo(g,i%3?0xff6428:0xffdf8a,0,0,0,4,'fire_vapor');flames.push(m)
  }
  const smoke=halo(g,0xffcb64,0,0,0,14);
  const rings=[pulseRing(g,0xffb83e,1,.36),pulseRing(g,0xff723b,1,.38)];
  const lamp=light(g,0xff742e,0,4,0,160,65);
  const ejecta=group(g);ejecta.visible=false;
  for(let i=0;i<20;i++){
   const a=i*2.4,r=3+(i%5)*1.25,m=mesh(ejecta,rock,material('lit',0xb36845,1,'meteor_stone'),Math.cos(a)*r,.35,Math.sin(a)*r);
   m.scale.set(.35+(i%3)*.23,.22+(i%4)*.13,.45+(i%2)*.28);m.rotation.y=a
  }
  Object.assign(e,{body,flames,smoke,rings,lamp,ejecta,pts:sparks(g,240,material('light',0xffac55,.95))})
 }
 function beamLink(g,mat,a,b,r){
  const d=new V().subVectors(b,a),m=mesh(g,new T.CylinderGeometry(1,1,1,8),mat,0,0,0,true);
  m.position.copy(a).addScaledVector(d,.5);m.scale.set(r,d.length(),r);
  m.quaternion.setFromUnitVectors(new V(0,1,0),d.normalize());return m
 }
 function supply(g,e){
  decal(g,e.p,11);const fall=group(g),canopy=group(fall);canopy.position.y=9;
  const palette=[0xf15182,0xffca63,0x51dfe9,0xffe9b0];
  for(let j=0;j<12;j++){
   const geo=new T.SphereGeometry(5,5,12,j*Math.PI/6,Math.PI/6,0,Math.PI/2);
   mesh(canopy,geo,material('lit',palette[j%4]),0,0,0,true).scale.y=.6
  }
  circle(canopy,0xffdb88,5,0,.85);
  const cord=material('lit',0xeac98c);
  for(let j=0;j<8;j++){
   const a=j*Math.PI/4;
   beamLink(fall,cord,new V(Math.cos(a)*4.8,9,Math.sin(a)*4.8),new V(Math.cos(a)*1.15,2,Math.sin(a)*1.15),.045)
  }
  const body=group(fall);mesh(body,new T.BoxGeometry(2.8,2.1,2.8),material('lit',0x275884),0,1.15,0,true);
  for(const x of [-1,1])for(const z of [-1,1]){
   mesh(body,new T.BoxGeometry(.20,2.25,.20),material('lit',0xffbf54),x*1.34,1.15,z*1.34,true)
  }
  for(const y of [.25,2.12])mesh(body,new T.BoxGeometry(2.95,.16,2.95),material('lit',0xe6b451),0,y,0,true);
  mesh(body,new T.OctahedronGeometry(.62),material('lit',0x66fff1),0,1.2,1.5,true);
  const beacon=halo(g,0x62ecff,0,2,0,7);
  const column=mesh(g,cone,material('light',0x63deff,.16),0,13,0);column.scale.set(2,24,2);
  Object.assign(e,{fall,canopy,beacon,rings:[pulseRing(g,0xffdb72,4,.28)]})
 }
 function rift(g,e){
  decal(g,e.p,13);
  const gate=group(g);gate.position.y=6;
  const inner=mesh(gate,new T.TorusGeometry(4.6,.16,9,64),material('light',0x80f9ff,.9),0,0,0,true);
  const outer=mesh(gate,new T.TorusGeometry(5.35,.32,8,64),material('lit',0x8246d3,1,'prism_foil'),0,0,0,true);
  const portal=mesh(gate,new T.CircleGeometry(4.5,64),material('light',0xb68aff,.38,'event_sigil'),0,0,0,true);
  const shards=new T.InstancedMesh(new T.OctahedronGeometry(1),material('lit',0x86edff),52);
  gate.add(shards);addOwned(shards.geometry);
  const pts=sparks(g,160,material('light',0xb899ff,.8));
  halo(gate,0x995dff,0,0,-.6,15);
  Object.assign(e,{gate,inner,outer,portal,shards,pts,lastLift:-10})
 }
 function crab(g,e){
  const actor=group(g),body=group(actor);
  const shell=material('lit',0xf37255,1,'meteor_stone'),dark=material('lit',0x6a3344),gold=material('lit',0xffbb66);
  mesh(body,sphere,shell,0,3,0).scale.set(4.3,2.3,3.2);
  mesh(body,sphere,dark,0,2.3,0).scale.set(4.1,1.3,3.0);
  for(let j=0;j<7;j++){
   const a=j*Math.PI*2/7;
   const plate=mesh(body,rock,material('lit',j%2?0xf79b69:0xd96349),Math.sin(a)*2.35,4.45,Math.cos(a)*1.75);
   plate.scale.set(1.05,.65,1.15);plate.rotation.y=a
  }
  const legs=[];
  for(const side of [-1,1])for(let j=0;j<4;j++){
   const leg=group(actor);leg.position.set(side*2.5,2.5,-2.1+j*1.35);
   beamLink(leg,dark,new V(0,0,0),new V(side*2.6,-.05,(j-1.5)*.48),.32);
   beamLink(leg,shell,new V(side*2.6,-.05,(j-1.5)*.48),new V(side*3.5,-2.4,(j-1.5)*.7),.25);
   const tip=mesh(leg,pebble,gold,side*3.5,-2.35,(j-1.5)*.7);tip.scale.setScalar(.35);legs.push(leg)
  }
  const claws=[];
  for(const side of [-1,1]){
   beamLink(body,dark,new V(side*1.7,4.2,1.8),new V(side*1.8,5.6,2.3),.22);
   const eye=mesh(body,sphere,material('light',0x88fff3,.95),side*1.8,5.7,2.4);eye.scale.setScalar(.48);
   const claw=group(actor);claw.position.set(side*3.2,2.6,2.2);
   beamLink(claw,dark,new V(0,0,0),new V(side*1.9,.15,2.1),.44);
   const palm=mesh(claw,rock,shell,side*2,.25,2.3);palm.scale.set(1.3,1.15,1.5);
   for(const s of [-1,1]){
    const path=new T.CatmullRomCurve3([new V(side*2+s*.56,.35,2.8),new V(side*2+s*1.0,.45,3.8),new V(side*2+s*.22,.45,4.8)]);
    mesh(claw,new T.TubeGeometry(path,12,.34,7),gold,0,0,0,true)
   }claws.push(claw)
  }
  const lamp=light(actor,0xff7050,0,4,0,65,27);
  Object.assign(e,{actor,body,legs,claws,lamp,lastPush:-10})
 }
 function ice(g,e){
  decal(g,e.p,15);
  const pos=[],uv=[],idx=[],N=48,R=7;
  for(let j=0;j<=R;j++)for(let i=0;i<=N;i++){
   const a=i/N*Math.PI*2,r=(13+Math.sin(a*7)*.9)*j/R,x=Math.cos(a)*r,z=Math.sin(a)*r;
   pos.push(x,ground(e.p.x+x,e.p.z+z)-e.p.y+.24,z);uv.push(.5+x/28,.5+z/28);
   if(j<R&&i<N){const k=j*(N+1)+i;idx.push(k,k+1,k+N+1,k+1,k+N+2,k+N+1)}
  }
  const geo=new T.BufferGeometry();geo.setIndex(idx);geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.computeVertexNormals();
  mesh(g,geo,material('lit',0x8de3ff,.68,'cyclone_cloud'),0,0,0,true);
  const crystals=new T.InstancedMesh(rock,material('lit',0x9deaff),45);g.add(crystals);
  for(let i=0;i<45;i++){
   const a=i*2.39996,r=10+(i%5)*.82,x=Math.cos(a)*r,z=Math.sin(a)*r;
   dummy.position.set(x,ground(e.p.x+x,e.p.z+z)-e.p.y+.5,z);
   dummy.rotation.set(Math.sin(a)*.24,a,Math.cos(a)*.24);dummy.scale.set(.22+(i%3)*.13,.65+(i%5)*.45,.22+(i%3)*.13);
   dummy.updateMatrix();crystals.setMatrixAt(i,dummy.matrix)
  }crystals.instanceMatrix.needsUpdate=true;
  Object.assign(e,{pts:sparks(g,170,material('light',0xd9f9ff,.9))})
 }
 function ground(x,z){
  const y=Hs(x,z);return Number.isFinite(y)?y:0
 }
 function choose(){
  const p=pl.position;cam.getWorldDirection(V0);V0.y=0;V0.normalize();
  for(let i=0;i<80;i++){
   const ang=(i===0?0:rnd(-1.25,1.25)),dx=V0.x*Math.cos(ang)-V0.z*Math.sin(ang),dz=V0.x*Math.sin(ang)+V0.z*Math.cos(ang);
   const d=rnd(25,55),x=p.x+dx*d,z=p.z+dz*d,y=ground(x,z);
   if(y<1||Math.abs(y-H(x,z))>1.4||botPointBlocked(x,z,y)||Battle.outside(x,z,12))continue;
   if([ground(x+5,z),ground(x-5,z),ground(x,z+5),ground(x,z-5)].some(h=>Math.abs(h-y)>3))continue;
   return new V(x,y,z)
  }
  const x=p.x+V0.x*18,z=p.z+V0.z*18,y=ground(x,z);
  return y>0?new V(x,y,z):null
 }
 function stopVoice(){if(voice){voice.pause();voice.removeAttribute('src');voice.load();voice=null}voiceBusy=voiceBlocked=false}
 function audioTick(){
  if(!voice)return;
  if(window.mutedFX){stopVoice();return}
  if(document.hidden||paused||Battle.ended||Battle.watching){if(!voice.paused)voice.pause();return}
  if(voice.paused&&!voice.ended&&!voiceBusy&&!voiceBlocked){
   const a=voice;voiceBusy=true;
   a.play().catch(e=>{if(voice===a)voiceBlocked=true}).finally(()=>{if(voice===a)voiceBusy=false})
  }
 }
 document.addEventListener('visibilitychange',audioTick);
 for(const name of ['pointerdown','keydown'])document.addEventListener(name,e=>{
  if(e.isTrusted&&voiceBlocked){voiceBlocked=false;audioTick()}
 },true);
 function playVoice(kind){
  stopVoice();if(window.mutedFX)return;
  voice=new Audio('spectacle_assets/event_'+kind+'.wav');voice.volume=.32;voice.loop=!['meteor','supply'].includes(kind);audioTick()
 }
 function clear(){
  stopVoice();root.clear();for(const o of owned)o.dispose();owned.clear();current=null;windX=windZ=0;
  if(dancing){pl.rotation.z=0;dancing=false}if(ui)ui.hidden=true;if(toast)toast.hidden=true
 }
 function reset(){clear();serial=0;iceX=iceZ=0;clock=0;next=7;sequence=0;if(!root.parent)sc.add(root)}
 function callout(title,detail="СОБЫТИЕ НА ОСТРОВЕ"){
  if(!toast){toast=document.createElement('div');toast.id='spectacleToast';document.body.append(toast)}
  toast.innerHTML='<small>'+detail+'</small><strong>'+title+'</strong>';
  toast.hidden=false;toast.classList.remove('arrive');void toast.offsetWidth;toast.classList.add('arrive');toastUntil=clock+4
 }
 function say(kind){callout(names[kind])}
 function trigger(kind,p=null,force=false){
  if(!names[kind]||gameMode!=='competition'||(!force&&current))return false;
  p=p?.clone()||choose();if(!p)return false;
  clear();if(!root.parent)sc.add(root);
  const g=group(root);g.position.copy(p);
  const e={id:++serial,kind,p,g,age:0,duration:kind==='tornado'?32:kind==='disco'?28:kind==='crab'?30:23,hit:false};
  current=e;({disco,tornado,meteor,supply,rift,crab,ice})[kind](g,e);say(kind);playVoice(kind);
  if(!ui){ui=document.createElement('div');ui.id='spectacleStatus';document.body.append(ui)}
  ui.hidden=false;return true
 }
 function reward(p){
  for(let i=0;i<2;i++){
   const x=p.x+(i?3:-3),z=p.z+2,y=ground(x,z);
   if(botPointBlocked(x,z,y))continue;
   const c=sharedChest();c.g.position.set(x,y,z);c.open=false;c.t=0;c.rare=true;c.gold=true;c.inScene=false;
   chests.push(c);indexChest(c)
  }
 }
 function tick(dt){
  if(gameMode!=='competition'||paused||Battle.ended||Battle.watching)return;
  if(!current&&(riding||skyd||glide||Pilot.active||Travel.mount))return;
  clock+=dt;
  if(toast&&clock>toastUntil)toast.hidden=true;
  if(!current&&clock>=next){
   const order=['disco','tornado','meteor','supply','rift','crab','ice'];
   if(trigger(order[sequence%order.length])){sequence++;next=clock+32+Math.random()*5}
   else next=clock+2
  }
  const e=current;if(!e)return;
  e.age+=dt;const t=e.age,g=e.g,p=e.p;
  if(window.mutedFX&&voice)stopVoice();
  const distance=Math.hypot(pl.position.x-p.x,pl.position.z-p.z);
  if(voice)voice.volume=.32*Math.max(0,1-distance/180);
  if(ui)ui.textContent='◆  '+names[e.kind]+'  ·  '+Math.round(distance)+' м  ·  '+Math.ceil(e.duration-t)+' с'+
   (e.kind==='disco'?'  ·  Касайся ярких кристаллов '+e.score+'/'+e.beacons.length:e.kind==='tornado'?(e.lifted?'  ·  Подъём пройден':'  ·  Войди в воронку'):'');
  if(e.kind==='disco'){
   e.ball.rotation.y=t*.72;e.ball.rotation.z=Math.sin(t*.8)*.14;
   const nodes=e.beacons;
   let active=-1;
   for(let j=0;j<nodes.length;j++){const i=(Math.floor(t/3)+j)%nodes.length;if(!nodes[i].done){active=i;break}}
   nodes.forEach((b,i)=>{
    if(b.done){b.node.visible=false;return}
    const lit=i===active,pulse=.5+.5*Math.sin(t*6);
    b.gemMesh.rotation.y=t*2+i;b.gemMesh.position.y=1.35+.16*Math.sin(t*4+i);
    b.node.scale.setScalar(lit?1+.12*pulse:.72);
    b.glowNode.material.opacity=lit?.55+.35*pulse:.14;
    b.hoop.rotation.z=t*(lit?2:.2);
    const q=pl.position;
    if(lit&&!riding&&!Pilot.active&&!Travel.mount&&Math.abs(q.y-b.y)<2.2&&Math.hypot(q.x-p.x-b.x,q.z-p.z-b.z)<1.8){
     b.done=true;b.node.visible=false;e.score++;SoundSlots.once('coin',.55);
     burst(p.x+b.x,b.y+1,p.z+b.z,hues[i%5],16);
     if(e.score===nodes.length){Survival.grant(50);reward(p);callout('Щит +50 и редкие сундуки','РИТМ СОБРАН')}
    }
   });
   e.rigs.forEach((r,i)=>{r.rotation.y=i*1.047+t*(i%2?.31:-.26);r.rotation.x=Math.sin(t*1.6+i)*.12});
   e.rings.forEach((r,i)=>{const s=1+Math.sin(t*4.8+i*2)*.07;r.scale.setScalar((i?12:7)*s)});
   for(let i=0;i<48;i++){
    const a=i*Math.PI*2/48,h=.3+Math.abs(Math.sin(t*4.8+i*.43))*(.55+1.6*Math.abs(Math.sin(t*1.6+i*.19)));
    dummy.position.set(Math.cos(a)*15,h/2+.22,Math.sin(a)*15);dummy.rotation.set(0,-a,0);
    dummy.scale.set(.38,h,.38);dummy.updateMatrix();e.bars.setMatrixAt(i,dummy.matrix)
   }e.bars.instanceMatrix.needsUpdate=true;
   e.pools.forEach((m,i)=>{const a=i*Math.PI/3+t*.8,r=7+Math.sin(t*1.4+i)*4;
    const x=Math.cos(a)*r,z=Math.sin(a)*r;
    m.position.set(x,ground(p.x+x,p.z+z)-p.y+.32,z);m.rotation.z=t;
   });
   e.lamp.color.setHSL((t*.13)%1,.85,.58);e.lamp.intensity=75+35*Math.sin(t*4.8);
   instance(e.pts,(o,s,i)=>{const a=s[0]*Math.PI*2+t*(.2+s[1]*.3),r=2+s[2]*16;
    o.position.set(Math.cos(a)*r,1+((s[3]*12+t*(1+s[1]*2))%12),Math.sin(a)*r);
    o.scale.setScalar(.04+s[1]*.085);o.rotation.y=a});
  }else if(e.kind==='tornado'){
   const x=Math.sin(t*.22)*8,z=Math.sin(t*.17)*6;
   e.funnel.position.set(x,0,z);e.funnel.rotation.y=t*1.8;
   const center=V1.set(p.x+x,p.y,p.z+z);
   e.rings.forEach((r,i)=>r.scale.setScalar((i?10:5)*(1+.1*Math.sin(t*3+i))));
   instance(e.pts,(o,s)=>{const f=(s[0]+t*(.09+s[1]*.08))%1,a=s[2]*Math.PI*2+f*22+t*2,r=1.5+f*14+s[3]*2;
    o.position.set(x+Math.cos(a)*r,1+f*41,z+Math.sin(a)*r);o.scale.set(.10+s[3]*.22,.22+s[3]*.5,.1+s[3]*.22);o.rotation.z=a});
   e.gates.forEach((r,i)=>{r.position.x=x;r.position.z=z;r.scale.setScalar((3+i*.7)*(1+.06*Math.sin(t*4-i)))});
   const q=pl.position,dx=center.x-q.x,dz=center.z-q.z,d=Math.hypot(dx,dz);
   if(!e.lifted&&t-e.lastLift<3.5&&d<13&&q.y>p.y+7){
    e.lifted=true;Survival.grant(25);reward(p);SoundSlots.once('coin',.6);callout('Щит +25 и редкие сундуки','ПОДЪЁМ ПРОЙДЕН')
   }
   for(const b of competitors)if(b.alive&&b.active&&b.state!=='dropping'){
    const q=b.g.position,dx=center.x-q.x,dz=center.z-q.z,d=Math.hypot(dx,dz);
    if(d<13&&d>.5){const x=q.x+dx/d*dt*3,z=q.z+dz/d*dt*3;
     if(!botPointBlocked(x,z,ground(x,z))){q.x=x;q.z=z}
     if(d<5){b.airborne=true;b.jumpVy=Math.max(b.jumpVy||0,7)}
    }
   }
  }else if(e.kind==='ice'){
   instance(e.pts,(o,s)=>{const a=s[0]*Math.PI*2+t*.2,r=2+s[1]*15;
    o.position.set(Math.cos(a)*r,((s[2]*10+t*(.5+s[3]))%10)+.4,Math.sin(a)*r);
    o.scale.setScalar(.035+s[3]*.06);o.rotation.y=a});
  }else if(e.kind==='supply'){
   const f=smooth(t/8);e.fall.position.set(Math.sin(t*1.4)*(1-f)*2,65*(1-f),Math.cos(t*1.1)*(1-f)*2);
   e.fall.rotation.y=t*.15;e.canopy.visible=f<1;e.beacon.visible=f>=1;
   e.rings[0].scale.setScalar(4+Math.sin(t*3)*.35);
   if(f>=1&&!e.hit){e.hit=true;reward(p);say('supply')}
  }else if(e.kind==='rift'){
   e.gate.rotation.y=Math.sin(t*.6)*.35;e.inner.rotation.z=t*.7;e.outer.rotation.z=-t*.45;e.portal.rotation.z=t*.4;
   for(let i=0;i<52;i++){
    const a=i*2.39996+t*(.5+(i%3)*.1),r=5.6+(i%5)*.22;
    dummy.position.set(Math.cos(a)*r,Math.sin(a)*r,Math.sin(a*2+t)*.7);
    dummy.rotation.set(a,t,a*.5);dummy.scale.set(.11,.38,.11);dummy.updateMatrix();e.shards.setMatrixAt(i,dummy.matrix)
   }e.shards.instanceMatrix.needsUpdate=true;
   instance(e.pts,(o,s)=>{const a=s[0]*Math.PI*2+t*1.7,f=(s[1]+t*.3)%1,r=3+f*5;
    o.position.set(Math.cos(a)*r,1+f*12,Math.sin(a)*r);o.scale.setScalar(.04+s[2]*.09)});
   if(distance<4&&t-e.lastLift>4&&!riding&&!Pilot.active&&!Travel.mount){
    vy=Math.max(vy,22);skyd=1;e.lastLift=t
   }
  }else if(e.kind==='crab'){
   const a=t*.22,x=Math.sin(a)*10,z=Math.cos(a)*8;
   e.actor.position.set(x,ground(p.x+x,p.z+z)-p.y,z);e.actor.rotation.y=a+Math.PI/2;
   e.body.position.y=Math.sin(t*3.8)*.16;
   e.legs.forEach((leg,i)=>{leg.rotation.z=Math.sin(t*5+i*Math.PI*.7)*.16});
   e.claws.forEach((c,i)=>{c.rotation.x=Math.sin(t*2.8+i)*.22});
   const q=pl.position,dx=q.x-(p.x+x),dz=q.z-(p.z+z),d=Math.hypot(dx,dz);
   if(d<5&&d>.1&&t-e.lastPush>1){hvx+=dx/d*7;hvz+=dz/d*7;vy=Math.max(vy,4);e.lastPush=t}
  }else if(e.kind==='meteor'){
   const f=clamp(t/5),u=1-smooth(f),x=65*u,y=88*u+3,z=-28*u;
   if(!e.hit){
    e.body.position.set(x,y,z);e.body.rotation.set(t*1.8,t*1.1,0);
    e.flames.forEach((m,i)=>{const k=(i+1)/28;
     m.position.set(x+k*18*u+Math.sin(i*2.4+t*4)*k*2,y+k*24*u,z-k*8*u+Math.cos(i*2.4+t*3)*k*2);
     const s=(2+5*k)*Math.max(.05,u);m.scale.set(s,s,1);m.visible=f<1});
    e.lamp.position.set(x,y,z);
    if(f>=1){
     e.hit=true;e.hitAt=t;e.body.visible=false;e.ejecta.visible=true;e.smoke.position.set(0,4,0);
     const impact=new V(p.x,p.y+1.2,p.z);
     if(GameSpace.blastNear(impact,pl.position,13)){
      hurt(22,false,impact);vy=Math.max(vy,5);skyd=0
     }
     reward(p);say('meteor')
    }
   }
   if(e.hit){
    const s=t-e.hitAt;
    e.rings.forEach((r,i)=>{const rad=Math.max(.1,(s-i*.23)*13);r.visible=s>i*.23&&s<2.3;r.scale.setScalar(rad)});
    e.smoke.visible=s<5;const k=Math.max(.1,1-s/5);e.smoke.scale.set(18*(2-k),18*(2-k),1);
    e.lamp.intensity=160*Math.max(0,1-s/5);
    instance(e.pts,(o,r,i)=>{const q=Math.min(s,2.7),a=r[0]*Math.PI*2,rad=q*(3+r[1]*8);
     o.position.set(Math.cos(a)*rad,1+Math.max(0,(6+r[2]*9)*q-4.9*q*q),Math.sin(a)*rad);
     o.scale.setScalar(s<2.7?.05+r[3]*.18:.001);o.rotation.set(a,t*4,0)});
   }else{e.smoke.visible=false;e.rings.forEach(r=>r.visible=false)}
  }
  if(e.age>=e.duration)clear()
 }
 function slide(dt,dx,dz){
  const e=current,q=pl.position;
  const on=e?.kind==='ice'&&Math.hypot(q.x-e.p.x,q.z-e.p.z)<13;
  const n=Math.hypot(dx,dz)||1,drag=Math.exp(-dt*(on?.95:5));
  iceX=(iceX+(on?dx/n*4*dt:0))*drag;iceZ=(iceZ+(on?dz/n*4*dt:0))*drag;
  let wx=0,wz=0;
  if(e?.kind==='tornado'&&q.y<e.p.y+38){
   const x=e.p.x+Math.sin(e.age*.22)*8,z=e.p.z+Math.sin(e.age*.17)*6;
   const ax=x-q.x,az=z-q.z,d=Math.hypot(ax,az);
   if(d<24){
    const r=Math.max(.35,d),force=(1-d/24)*34,ux=ax/r,uz=az/r;
    wx=(ux*.68-uz*.9)*force;wz=(uz*.68+ux*.9)*force;
    if(d<6&&q.y<e.p.y+11&&e.age-e.lastLift>4){
     vy=Math.max(vy,17);skyd=0;e.lastLift=e.age;SoundSlots.once('launch_pad',.45)
    }
   }
   if(e.age-e.lastLift<1.15&&d<9&&q.y<e.p.y+25)vy=Math.min(28,vy+35*dt);
  }
  const wdrag=Math.exp(-dt*1.8);
  windX=(windX+wx*dt)*wdrag;windZ=(windZ+wz*dt)*wdrag;
  const speed=Math.hypot(windX,windZ);if(speed>17){windX*=17/speed;windZ*=17/speed}
  return {x:(iceX+windX)*dt,z:(iceZ+windZ)*dt}
 }
 function pose(){
  const e=current,ok=e?.kind==='disco'&&Math.hypot(pl.position.x-e.p.x,pl.position.z-e.p.z)<18&&!ads&&!build&&!glide&&!riding&&!Pilot.active&&!Travel.mount&&
   !(k.KeyW||k.KeyA||k.KeyS||k.KeyD||k.ArrowUp||k.ArrowDown||k.ArrowLeft||k.ArrowRight);
  if(ok){pl.rotation.z=Math.sin(e.age*5)*.11;dancing=true}
  else if(dancing){pl.rotation.z=0;dancing=false}
 }
 function map(ctx,tc,big){
  if(!current)return;const [x,y]=tc(current.p.x,current.p.z);
  ctx.save();ctx.fillStyle='#ff67c8';ctx.strokeStyle='#ffe28c';ctx.lineWidth=2;ctx.beginPath();ctx.arc(x,y,big?7:4,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.restore()
 }
 return {reset,clear,tick,pose,slide,audioTick,trigger,map,get target(){return current},get active(){return current?.kind||null}}
})();
