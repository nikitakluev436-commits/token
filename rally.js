const Rally=(()=>{
const T=THREE,cars=[],materials=new Map(),box=Vista.round(.105),orb=new T.SphereGeometry(.5,24,14),bar=new T.CylinderGeometry(.5,.5,1,16),rim=new T.TorusGeometry(.4,.1,10,36);
const navy=0x132039,brass=0xffb934,ivory=0xfff3d2,black=0x121221,red=0xff4244,cyan=0x21ebff;
function node(p,x=0,y=0,z=0){const o=new T.Group();p.add(o);o.position.set(x,y,z);return o}
function part(p,geo,c,x,y,z,w,h,d,r=0){
 if(!materials.has(c))materials.set(c,new T.MeshPhongMaterial({color:c,shininess:c===black?5:56,specular:c===black?0x111111:0x735e52,emissive:c===cyan?0x006789:0}));
 const o=new T.Mesh(geo,materials.get(c));p.add(o);o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.z=r;return o
}
function line(p,c,a,b,w){
 const A=new T.Vector3(...a),B=new T.Vector3(...b),D=B.clone().sub(A),o=part(p,bar,c,...A.lerp(B,.5).toArray(),w,D.length(),w);
 o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),D.normalize())
}
function bag(p,v,id){return Artisan.backpack(p,v,id)}
function wing(w,i,v,detail=false){Aero.style(w,i,v,detail)}
function buggy(color){
 const g=new T.Group(),body=node(g);
 // Body sections run from the diffuser to the nose.
 function shell(rows,paint){
 const pts=[],idx=[];
 rows.forEach(([z,w,y,h],i)=>{
 const corners=[[-w*.72,h],[-w,h-.095],[-w*.94,y],[-w*.66,y-.042],[w*.66,y-.042],[w*.94,y],[w,h-.095],[w*.72,h]];
 corners.forEach(([x,v],k)=>{pts.push(x,v,z);if(i){let a=i*8+k,b=i*8+(k+1)%8;idx.push(a-8,b-8,a,b-8,b,a)}})
 });
 for(let i=1;i<7;i++){let j=pts.length/3-8;idx.push(0,i,i+1,j,j+i+1,j+i)}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setIndex(idx);
 const f=geo.toNonIndexed();f.computeVertexNormals();paint.side=T.DoubleSide;body.add(new T.Mesh(f,paint))
 }
 const coat=new T.MeshPhongMaterial({color,shininess:85,specular:0xcccccc});
 shell([[-2.19,1.14,.39,.98],[-1.44,1.26,.31,1.13],[-.6,1.13,.26,1.01],[.61,1.1,.26,.94],[1.39,1.23,.28,.91],[2.21,1.04,.31,.61]],coat);
 shell([[-1.59,.89,.94,1.09],[-.62,.82,.97,1.55],[.14,.778,.918,1.55],[1.18,.92,.82,.982]],new T.MeshPhongMaterial({color:0x13324c,transparent:true,opacity:.69,specular:0xa5eeff,shininess:88,depthWrite:false}));
 part(body,box,color,0,1.554,-.22,1.32,.079,.84);
 part(body,box,black,0,.252,2,2.21,.094,.55);
 part(body,box,black,0,.49,2.201,1.93,.197,.06);
 part(body,box,black,0,.688,-2.185,2.11,.458,.075);
 part(body,box,navy,0,1.305,-2,2.43,.08,.325);
 for(let j=0;j<6;j++)part(body,box,black,0,1.12+j*.068,-1.54+j*.143,1.27,.041,.1);
 for(let s of [-1,1]){
 line(body,color,[s*.64,1.56,.186],[s*.93,.92,1.2],.069);
 line(body,color,[s*.64,1.56,-.62],[s*.99,1.04,-1.61],.115);
 for(let end of [-1,1]){
 const curve=new T.CatmullRomCurve3(Array.from({length:13},(_,i)=>{let a=i*Math.PI/12;return new T.Vector3(s*1.168,.458+.545*Math.sin(a),1.405*end+.556*Math.cos(a))}));
 part(body,new T.TubeGeometry(curve,28,.06,9),color,0,0,0,1,1,1);
 }
 part(body,box,navy,s*.41,1.16,-.37,.53,.57,.21);
 part(body,box,navy,s*.84,1.153,-2,.063,.31,.18);
 part(body,box,color,s*1.16,1.349,-2,.066,.174,.404);
 part(body,box,black,s*1.07,.324,0,.185,.15,2.2);
 part(body,box,navy,s*1.132,.645,-.513,.093,.474,.51,-s*.16).rotation.x=.37;
 part(body,box,color,s*1.05,1.11,.56,.226,.108,.26);
 part(body,box,red,s*.61,.807,-2.23,.81,.067,.046);
 part(body,bar,black,s*.719,.533,-2.28,.27,.296,.27).rotation.x=1.571;
 part(body,rim,cyan,s*.719,.533,-2.433,.215,.215,.215);
 line(body,black,[s*.39,.64,2.14],[s*1.021,.816,1.66],.164);
 for(let j=0;j<3;j++)line(body,cyan,[s*(.46+j*.172),.69+j*.047,2.13-j*.129],[s*(.57+j*.172),.705+j*.047,2.07-j*.129],.053);
 line(body,navy,[s*.2,.685,2],[s*.49,.976,1.13],.038);
 part(body,box,color,s*.74,.46,2.242,.065,.238,.08,s*.49)
 }
 for(let i=0;i<4;i++){const wheel=node(g,i%2?1.005:-1.005,.463,i<2?-1.405:1.384);
 part(wheel,bar,black,0,0,0,.953,.479,.953,Math.PI/2);
 for(let j=0;j<20;j++){let a=j*Math.PI/10;part(wheel,box,0x262738,0,.474*Math.sin(a),.474*Math.cos(a),.485,.132,.077).rotation.x=-a}
 part(wheel,bar,brass,0,0,0,.62,.504,.62,Math.PI/2);
 part(wheel,bar,navy,0,0,0,.471,.53,.471,Math.PI/2);
 part(wheel,bar,ivory,0,0,0,.198,.555,.198,Math.PI/2);
 wheel.scale.setScalar(.921);
 for(let j=0;j<7;j++){let a=j*6.283/7;part(wheel,box,ivory,0,.126*Math.sin(a),.126*Math.cos(a),.535,.034,.199).rotation.x=-a}
 window.mergeRally(wheel)}
 window.mergeRally(body);Artisan.vehicle(body,color);
 const jets=node(g);jets.name='Turbo';jets.visible=false;
 for(let s of [-1,1])for(let i=0;i<2;i++){const flame=new T.Mesh(new T.ConeGeometry(i?.078:.151,i?.89:1.5,24),new T.MeshBasicMaterial({color:i?0xffffff:cyan,transparent:true,opacity:i?.94:.61,blending:T.AdditiveBlending,depthWrite:false}));flame.rotation.x=-1.571;flame.position.set(s*.719,.533,i?-2.87:-3.18);jets.add(flame)}
 return g
}
let driver=null,driving=null,nearCar=null,speed=0,wind=0,echo=null,echoTime=0;
let vx=0,vz=0,carVy=0,airborne=false,carRoll=0,carPitch=0;
let boostOn=false,sliding=false,hitCooldown=0;let wheel=0,wet=0,waterClock=0;
const rippleMat=new T.MeshBasicMaterial({color:0xe9ffff,transparent:true,opacity:.61,depthWrite:false,side:T.DoubleSide});
const spray=new T.InstancedMesh(new T.OctahedronGeometry(1),rippleMat,96),sprayObj=new T.Object3D(),drops=[];
spray.count=0;spray.frustumCulled=false;sc.add(spray);
function splash(p,angle,dt){
 waterClock-=dt;
 if(wet>.03&&speed>1.3&&waterClock<=0){
  waterClock=.034;
  const f=Math.sin(angle),g=Math.cos(angle);
  for(const s of [-1,1])for(let i=0;i<3&&drops.length<96;i++){
   const k=s*(1+Math.random()*.4),l=(i?1.64:-1.55)*(vx*f+vz*g<0?-1:1);
   const v=s*(1.9+Math.random()*1.8);
   drops.push({x:p.x+g*k+f*l,y:.09,z:p.z-f*k+g*l,dx:g*v-vx*.22,dz:-f*v-vz*.22,dy:Math.min(4.5,1.9+speed*.11)*Math.random(),t:0})
  }
 }
 for(let i=drops.length-1;i>=0;i--){
  const q=drops[i];q.t+=dt;q.x+=q.dx*dt;q.z+=q.dz*dt;q.y+=q.dy*dt;q.dy-=13*dt;
  if(q.y<-.05||q.t>1){drops[i]=drops.at(-1);drops.pop()}
 }
 for(let i=0;i<drops.length;i++){
  const q=drops[i],r=.12*(1-q.t);
  sprayObj.position.set(q.x,q.y,q.z);sprayObj.rotation.set(0,angle,.4*Math.sin(i));sprayObj.scale.set(r,r*.68,r*1.95);
  sprayObj.updateMatrix();spray.setMatrixAt(i,sprayObj.matrix)
 }
 spray.visible=!!drops.length;spray.count=drops.length;if(spray.visible)spray.instanceMatrix.needsUpdate=true
}

const button=document.createElement('button');button.id='rideCar';button.hidden=true;button.onclick=action;document.body.append(button);
const readout=document.createElement('div');readout.id='navR';readout.hidden=true;document.body.append(readout);
const bubble=new T.Mesh(new T.SphereGeometry(1.32,40,28),new T.MeshPhongMaterial({color:0x37cfff,transparent:true,opacity:.32,depthWrite:false,shininess:94,specular:0xffffff}));
bubble.visible=false;sc.add(bubble);
const templates=[];
function reset(){
 for(const f of falling)sc.remove(f.root);falling.length=0;
 drops.length=spray.count=waterClock=wet=0;spray.visible=false;
 bubble.visible=false;driver=null;driving=nearCar=echo=null;speed=wind=echoTime=vx=vz=carVy=carRoll=carPitch=0;airborne=false;button.hidden=readout.hidden=true;
 for(const c of cars)sc.remove(c);cars.length=0
}
function clear(x,z,y,skip){
 return (H(x,z)>-1.22||y>.4)&&chestClear(x,z,y)&&!chests.some(o=>Math.abs(o.g.position.y-y)<2&&Math.hypot(o.g.position.x-x,o.g.position.z-z)<2.18)&&!cars.some(c=>c!==skip&&Math.hypot(c.position.x-x,c.position.z-z)<3.84)
}
function start(){
 reset();
 if(!templates.length)for(let c of [red,0x00abbd,0xffa10b,0x9353e2])templates.push(buggy(c));
 for(let i=0;i<SEG.length&&cars.length<36;i++){
 const [a,b,c,d]=SEG[i*13%SEG.length];
 for(let t of [.48,.68,.32,.83,.18]){
 let x=a+(c-a)*t,z=b+(d-b)*t,y=H(x,z);
 if(y<.6||!clear(x,z,y)||cars.some(o=>Math.hypot(o.position.x-x,o.position.z-z)<38)||Math.abs(H(x+2,z)-H(x-2,z))+Math.abs(H(x,z+2)-H(x,z-2))>1.44)continue;
 const angle=Math.atan2(c-a,d-b);if(!footprint(x,z,y,angle,null))continue;
 const car=templates[cars.length%4].clone();car.name="Buggy";car.rotation.order='YXZ';car.rotation.y=Math.atan2(c-a,d-b);car.position.set(x,y,z);tilt(car);sc.add(car);cars.push(car);break
 }}
 // More parked cars on flat stretches of the road network.
 for(let i=0;i<SEG.length&&cars.length<36;i++){
  const [a,b,c,d]=SEG[i],angle=Math.atan2(c-a,d-b);
  for(const t of [.18,.38,.62,.82]){
   if(cars.length>=36)break;
   const x=a+(c-a)*t,z=b+(d-b)*t,y=roadY(x,z);
   if(y<1||!clear(x,z,y)||cars.some(o=>Math.hypot(o.position.x-x,o.position.z-z)<30)||!footprint(x,z,y,angle,null))continue;
   const car=templates[cars.length%4].clone();car.name='Buggy';car.rotation.order='YXZ';car.rotation.y=angle;car.position.set(x,y,z);tilt(car);sc.add(car);cars.push(car)
  }
 }
 // Additional parking along the outer loop, distributed between settlements.
 for(let j=0;j<Trails.routes.length&&cars.length<54;j++){
  const {pts,width}=Trails.routes[(j*83)%Trails.routes.length];if(width<8||pts.length<9)continue;
  const mid=pts.length>>1,[x,z]=pts[mid],u=pts[mid+1][0]-pts[mid-1][0],v=pts[mid+1][1]-pts[mid-1][1];
  if(Math.abs(x)<540&&Math.abs(z)<360||Regions.reserved(x,z))continue;
  const a=Math.atan2(u,v),X=x+3.4*Math.cos(a),Z=z-3.4*Math.sin(a),y=roadY(X,Z);
  if(y<1.6||!clear(X,Z,y)||!footprint(X,Z,y,a,null)||cars.some(q=>Math.hypot(X-q.position.x,Z-q.position.z)<65))continue;
  if(Math.abs(H(X+2,Z)-H(X-2,Z))+Math.abs(H(X,Z+2)-H(X,Z-2))>1.6)continue;
  const c=templates[cars.length%4].clone();c.name='Buggy';c.rotation.order='YXZ';c.position.set(X,y,Z);c.rotation.y=a;tilt(c);sc.add(c);cars.push(c)
 }
 for(const [i,x] of [778,788,798,808,818,828,838].entries()){
  const car=templates[i%4].clone();car.position.set(x,6.13,53);car.rotation.order='YXZ';car.name='Buggy';sc.add(car);cars.push(car)
 }
}
function roadY(x,z,previous){
 const ground=H(x,z),bridge=HarborWorld.bridgeY(x,z);
 if(bridge>0&&(previous===undefined||bridge-previous<1.3))return Math.max(bridge,ground);
 const deck=Hs(x,z,previous??(ground+.28));
 return Math.max(-.19,ground,deck<=(previous??ground)+.45?deck:ground)
}
function tilt(c){
 const a=c.rotation.y,{x,z}=c.position,f=Math.sin(a),g=Math.cos(a);
 c.rotation.x=Math.atan2(roadY(x-f,z-g,c.position.y)-roadY(x+f,z+g,c.position.y),2);
 c.rotation.z=Math.atan2(roadY(x+g,z-f,c.position.y)-roadY(x-g,z+f,c.position.y),2)
}
function action(){
 if(Travel.mount||Battle.watching||paused||found||riding||zip||inCan||playerRespawning||glide||skyd||Pilot.airborne)return;
 const p=pl.position;
 if(driving){
 for(let i=0;i<30;i++){
 const a=driving.rotation.y+Math.PI/2+i*2.4,r=2.6+i*.13,x=p.x+r*Math.sin(a),z=p.z+r*Math.cos(a),y=roadY(x,z);
 const swimming=y<0&&p.y<.5;
 if(Travel.contact(x,y,z,.36))continue;
 if((swimming?!chestClear(x,z,y):!clear(x,z,y,driving))||Math.abs(p.y-y)>1.8)continue;
 p.set(x,swimming?-.56:y,z);if(!swimming)safe.copy(p);wet=0;drops.length=spray.count=0;driving.children[5].visible=false;driving.remove(driver.root);pl.visible=true;driving=nearCar=null;speed=vy=jb=0;SoundSlots.once('car_exit',.55,()=>snd('pickup',.3));return}
 say('Подъедь к свободной площадке');return
 }
 if(!nearCar||nearCar.userData.pilot||p.distanceTo(nearCar.position)>5)return;
 if(build)toggleBuild();selSlot(0);ads=false;speed=hvx=hvz=vy=jb=swing=vx=vz=carVy=0;airborne=false;boostOn=sliding=false;hitCooldown=0;wheel=0;driving=nearCar;yaw=driving.rotation.y+Math.PI;driver=driver||Fleet.driver();driving.add(driver.root);driver.root.scale.setScalar(.441);driver.root.position.set(-.39,.675,-.094);for(const l of driver.limbs){l.leg.rotation.x=-1.4;l.shin.rotation.x=1.27;l.arm.rotation.x=-1.35;l.fore.rotation.x=-.54}p.copy(driving.position);pl.visible=false;SoundSlots.once('car_enter',.64,()=>snd('launch',.3))
}
// A swept, oriented footprint keeps the chassis out of scenery and players.
function footprint(x,z,y,angle,skip,impact=null){
 const f=Math.sin(angle),g=Math.cos(angle),w=1.19,l=2.13;
 for(const col of FrontierWorld.boxNear(x,z)){
  const [a,b,c,d,,,,lo,hi]=col;
  if(col.deck&&y>hi-1.02)continue;
  if(y+.22>=hi||y+1.32<=lo)continue;
  const xx=(a+b)*.5-x,zz=(c+d)*.5-z,hw=(b-a)*.5,hd=(d-c)*.5;
  if(Math.abs(xx)>hw+Math.abs(g)*w+Math.abs(f)*l||Math.abs(zz)>hd+Math.abs(f)*w+Math.abs(g)*l)continue;
  if(Math.abs(xx*g-zz*f)>w+hw*Math.abs(g)+hd*Math.abs(f))continue;
  if(Math.abs(xx*f+zz*g)>l+hw*Math.abs(f)+hd*Math.abs(g))continue;
  const wallSpeed=col[9]==='wood'?8:col[9]==='stone'?24:col[9]==='concrete'?32:Infinity;
  if(impact&&((col.post&&impact.speed>=4)||(col.builtWall&&impact.speed>=wallSpeed))){
   if(!impact.breaks.some(q=>q===col||(q.chunk&&q.chunk===col.chunk)))impact.breaks.push(col);
   continue
  }
  return false
 }
 if(Math.abs(x)>1189||Math.abs(z)>799)return false;
 if(y<12.5&&Travel.contact(x,y,z,1.6))return false;
 for(const col of FrontierWorld.circleNear(x,z)){
  if(col.inactive||y+.21>=col.hi||y+1.54<=col.lo)continue;
  const [a,b,r]=col,dx=a-x,dz=b-z,u=dx*g-dz*f,v=dx*f+dz*g;
  if(Math.hypot(Math.max(0,Math.abs(u)-w),Math.max(0,Math.abs(v)-l))>=r+.035)continue;
  const q=col.grove;
  if(!impact||!q||q.rock||impact.speed<(q.bush?.75:q.tree?4.7:2))return false;
  impact.hits.push(q)
 }
 return !cars.some(c=>c!==skip&&Math.abs(c.position.y-y)<1.6&&Math.hypot(c.position.x-x,c.position.z-z)<3.45)
}
const impact={speed:0,hits:[],breaks:[]},falling=[];
const debrisMats=new Map();
function debrisMaterial(mesh,i){const c=new T.Color();if(mesh.instanceColor)mesh.getColorAt(i,c);else c.setHex(0x28435a);const key=c.getHex();if(!debrisMats.has(key))debrisMats.set(key,new T.MeshLambertMaterial({color:c}));return debrisMats.get(key)}
function topple(q,dx,dz){
 const p=new T.Vector3((q[0]+q[1])/2,q[7],(q[2]+q[3])/2);
 const dir=new T.Vector3(dx,0,dz).normalize();
 if(q.post){
  const root=new T.Group();root.position.copy(p);
  const mat=new T.Matrix4();
  for(const [mesh,i] of q.chunk.parts){
   mesh.getMatrixAt(i,mat);const child=new T.Mesh(mesh.geometry,debrisMaterial(mesh,i));
   mat.decompose(child.position,child.quaternion,child.scale);child.position.sub(p);root.add(child)
  }
  sc.add(root);falling.push({root,axis:new T.Vector3(dir.z,0,-dir.x),age:0});
  SoundSlots.world('car_hit_post',p,.8,'wall_break');q.carImpact=true;try{Districts.damage(q,q[5],p,false)}finally{q.carImpact=false}for(const col of q.chunk.cols){const i=BOX.indexOf(col);if(i>=0)BOX.splice(i,1)}FrontierWorld.invalidate();BOT_NAV.ready=false
 }else{
  p.y+=1.9;detachBuilt(q);SoundSlots.world('car_hit_wall',p,.94,'wall_break');
  const shades=q[9]==='stone'?[0xbac5cf,0x687887]:q[9]==='concrete'?[0xd0d3d5,0x8b969e]:[0xe1ab63,0x97613b];
  for(let j=0;j<5;j++)burst(p.x+dir.z*(j-2)*.7,p.y+.35*(j%2),p.z-dir.x*(j-2)*.7,shades[j%2],9)
 }
}
function animatePosts(dt){
 for(let i=falling.length-1;i>=0;i--){
  const f=falling[i];f.age+=dt;
  const u=Math.min(1,f.age/.53);
  f.root.quaternion.setFromAxisAngle(f.axis,1.54*u*u);
  if(f.age>1.3)f.root.scale.setScalar(Math.max(0,1-(f.age-1.3)*2));
  if(f.age>=1.8){sc.remove(f.root);falling.splice(i,1)}
 }
}
function passAndBreak(x,z,y,angle,car,dx,dz){
 impact.breaks.length=impact.hits.length=0;impact.speed=Math.hypot(dx,dz);
 if(!footprint(x,z,y,angle,car,impact))return -1;
 let drag=1;
 for(const q of impact.breaks){topple(q,dx,dz);drag*=q.post?.93:q[9]==='stone'?.46:q[9]==='concrete'?.38:.73}
 for(const q of impact.hits)if(Grove.fell(q,dx,dz,true))drag*=q.bush?.977:q.tree?.82:.94;
 return drag
}
function drive(dt,dx,dz){
 if(paused||!driving)return;
 const c=driving,p=c.position;
 const gas=Number(!!(k.KeyW||k.ArrowUp))-Number(!!(k.KeyS||k.ArrowDown));
 const steer=Number(!!(k.KeyA||k.ArrowLeft))-Number(!!(k.KeyD||k.ArrowRight));
 const keyboard=!!(gas||steer),drift=!!k.Space,boost=!!(k.ShiftLeft||k.ShiftRight);
 const boosting=boost&&gas>0;
 if(boosting&&!boostOn)SoundSlots.once('car_boost',.43);
 boostOn=boosting;sliding=drift&&speed>7&&!airborne&&wet<.25;hitCooldown-=dt;
 const steps=Math.max(1,Math.ceil(dt/.012),Math.ceil(Math.hypot(vx,vz)*dt/.22)),h=dt/steps;
 for(let t=0;t<steps;t++){
  const oldX=p.x,oldZ=p.z,oldY=p.y,ground=roadY(oldX,oldZ,oldY),onGround=!airborne,oldVy=carVy;
  const a=c.rotation.y,along=vx*Math.sin(a)+vz*Math.cos(a),mag=Math.hypot(vx,vz);
  const throttle=keyboard?gas:T.MathUtils.clamp(dx*Math.sin(a)+dz*Math.cos(a),-1,1);
  const axis=keyboard?steer:T.MathUtils.clamp(dx*Math.cos(a)-dz*Math.sin(a),-1,1);
  wheel+=(axis-wheel)*(1-Math.exp(-h*(axis?19:26)));
  const rate=(2.9-1.55*sm(8,44,mag))*(drift?1.45:1)*sm(0,3,mag)*(along<0?-1:1);
  const angle=a+wheel*rate*h*(onGround?1:.16);
  const f=Math.sin(angle),g=Math.cos(angle),forward=vx*f+vz*g,side=vx*g-vz*f;
  const depth=ground<.02&&oldY<.3?Math.max(0,-H(oldX,oldZ)):0;
  const prevWet=wet;wet=sm(0,.84,depth);if(prevWet<.32&&wet>=.32&&mag>5)SoundSlots.once('car_splash',.6);
  const deep=sm(1.6,4.2,depth);
  const braking=forward*throttle<0,limit=throttle<0?18:boost?57:41;
  const acc=(braking?53:boost?32:throttle<0?17:21)*(1-.15*wet-.35*deep);
  const target=throttle*limit,delta=(throttle?acc:6+mag*.17)*h*(onGround?1:.09);
  let longitudinal=forward+T.MathUtils.clamp(target-forward,-delta,delta);
  longitudinal*=Math.exp(-h*(.38*wet+.55*deep+(drift&&onGround?1.45:0)));
  const lateral=side*Math.exp(-h*(onGround?(drift?2.2:11.8-3*wet):.12));
  vx=f*longitudinal+g*lateral;vz=g*longitudinal-f*lateral;
  const x=oldX+vx*h,z=oldZ+vz*h,floor=roadY(x,z,oldY),rise=floor-ground;
  let nextVy=carVy-22*h;
  // Follow small bumps on contact, retaining the slope's upward velocity at a crest.
  if(onGround&&rise>=-.12&&floor<=oldY+.64){
   p.y=floor;carVy=T.MathUtils.clamp(rise/h,-15,15);airborne=false
  }else{
   const ny=oldY+nextVy*h;
   if(ny<=floor&&nextVy<=0){p.y=floor;carVy=0;airborne=false}
   else{p.y=ny;carVy=nextVy;airborne=true}
  }
  const drag=floor>oldY+.67?-1:passAndBreak(x,z,p.y,angle,c,vx,vz);
  if(drag<0){Mayhem.carImpact(c,mag);if(mag>5&&hitCooldown<=0){SoundSlots.once('car_crash',.74);hitCooldown=.45}
   p.y=oldY;carVy=oldVy;airborne=!onGround;
   if(footprint(oldX,oldZ,oldY,angle,c))c.rotation.y=angle;
   // Stop at contact, keeping a small rebound so reverse can free the car.
   vx*=-.04;vz*=-.04;speed=Math.hypot(vx,vz);break
  }
  if(!onGround&&!airborne&&oldVy< -3)SoundSlots.once('car_land',.56);vx*=drag;vz*=drag;p.x=x;p.z=z;c.rotation.y=angle;
  const front=roadY(x+f*1.35,z+g*1.35,p.y),back=roadY(x-f*1.35,z-g*1.35,p.y);
  const pitch=airborne?T.MathUtils.clamp(-carVy*.025,-.31,.31):Math.atan2(back-front,2.7);
  const roll=airborne?-side*.003:T.MathUtils.clamp((roadY(x+g,z-f,p.y)-roadY(x-g,z+f,p.y))*.5-side*.009,-.42,.42);
  const blend=1-Math.exp(-h*12);carPitch+=(pitch-carPitch)*blend;carRoll+=(roll-carRoll)*blend;
  for(let j=1;j<5;j++)c.children[j].rotation.x+=longitudinal*h*2
 }
 speed=Math.hypot(vx,vz);
 if(speed>1){const diff=c.rotation.y+Math.PI-yaw;yaw+=Math.atan2(Math.sin(diff),Math.cos(diff))*(1-Math.exp(-dt*7))}
 splash(p,c.rotation.y,dt);c.rotation.x=carPitch+wet*.013*Math.sin(performance.now()*.006);c.rotation.z=carRoll;
 c.children[5].visible=!!((k.ShiftLeft||k.ShiftRight)&&speed>8);
 c.children[5].scale.z=.98+.08*Math.sin(performance.now()*.048);
 pl.position.copy(p)
}
function collide(p){
 if(driving)return;
 for(const c of cars){
  const q=c.position;if(p.y+1.65<q.y+.18||p.y>q.y+1.45||p.distanceToSquared(q)>15)continue;
  const a=c.rotation.y,cs=Math.cos(a),sn=Math.sin(a),dx=p.x-q.x,dz=p.z-q.z;
  let u=dx*cs-dz*sn,v=dx*sn+dz*cs;
  const w=1.23+.34,l=2.19+.34;
  if(Math.abs(u)>=w||Math.abs(v)>=l)continue;
  if(w-Math.abs(u)<l-Math.abs(v))u=(u<0?-1:1)*w;else v=(v<0?-1:1)*l;
  p.x=q.x+u*cs+v*sn;p.z=q.z-u*sn+v*cs
 }
}
function canInteract(){return !!driving||!!nearCar&&pl.position.distanceTo(nearCar.position)<5}
function camera(){
 const p=pl.position;let a=Math.max(.14,Math.min(.88,pitch)),d=(8+sm(12,55,speed)*2.5)*Math.cos(a);
 for(let j=1;j<=9;j++){
 const x=p.x+Math.sin(yaw)*d*j/9,z=p.z+Math.cos(yaw)*d*j/9,y=p.y+1.55+(1.65+8*Math.sin(a))*j/9;
 if(y<H(x,z)+.2||FrontierWorld.boxNear(x,z).some(([l,r,b,t,,,,u,v])=>x>l&&x<r&&z>b&&z<t&&y>u&&y<v))break;
 cam.position.set(x,y,z)
 }
 cam.lookAt(p.x,p.y+1.33,p.z)
}
function wingBurst(){bubble.visible=true;bubble.position.copy(pl.position);bubble.position.y+=1;snd('launch')}
function consume(t){
 if(t==='bubble'){
 if(riding||glide||skyd||playerRespawning||pl.position.y-Hs(pl.position.x,pl.position.z,pl.position.y)>.6){say('Используй пузырь с земли');return}
 const {x,y,z}=pl.position;
 if(PLAT.some(([a,b,c,d,h])=>x>a-1&&x<b+1&&z>c-1&&z<d+1&&h>y+1&&h<y+29)){say('Нужно открытое небо');return}
 vy=32;skyd=1;diveAge=99;wingBurst();say('Пузырь-взлёт! Дельтаплан откроется сам')
 }else if(t==='echo'){
 echo=chests.filter(o=>!o.open).sort((a,b)=>a.g.position.distanceToSquared(pl.position)-b.g.position.distanceToSquared(pl.position))[0];
 if(!echo){say('Нет закрытых сундуков');return}
 echoTime=45;say('Эхо • Сундук отмечен на карте')
 }else{wind=18;say('Попутный ветер • Быстрый бег на 18 с')}
 snd('pickup');burst(...pl.position.toArray(),cyan,15);INV[sel]=null;selSlot(0)
}
function tick(dt){
 if(!paused)animatePosts(dt);
 const p=pl.position;nearCar=null;
 if(paused||found){button.hidden=readout.hidden=true;return}
 if(bubble.visible){
 bubble.position.copy(p);bubble.position.y+=1;bubble.scale.setScalar(1+.035*Math.sin(vy));
 if(!skyd||vy<=0){bubble.visible=false;burst(p.x,p.y+1,p.z,cyan,36);if(skyd&&vy<=0)openGlide()}
 }
 wind=Math.max(0,wind-dt);echoTime-=dt;if(echoTime<=0||echo?.open)echo=null;
 let d=5;
 for(let c of cars){
 const r=p.distanceTo(c.position);c.visible=r<210;
 if(!c.userData.pilot&&r<d){d=r;nearCar=c}
 }
 button.hidden=!!(Travel.mount||Pilot.airborne||zip||inCan||riding||glide||skyd||playerRespawning||(!driving&&!nearCar));
 if(!button.hidden)button.textContent=driving?'F   Выйти  ·  '+Math.round(speed*3.6)+' км/ч':'F   В суперкар';
 const parts=[];
 if(driving&&wet>.35)parts.push('Вода  ·  '+Math.round(speed*3.6)+' км/ч');
 if(wind)parts.push('Ветер '+Math.ceil(wind)+' с');
 if(echo){let q=echo.g.position,a=Math.atan2(q.x-p.x,p.z-q.z)+yaw;parts.push(['↑','↗','→','↘','↓','↙','←','↖'][(Math.round(a*4/Math.PI)%8+8)%8]+' Сундук '+Math.round(q.distanceTo(p))+' м')}
 readout.hidden=!parts.length;if(parts.length)readout.textContent=parts.join('  ·  ')
}
function map(ctx,tc,big){
 ctx.save();ctx.lineWidth=2;ctx.strokeStyle='#122040';
 for(let c of cars){if(c===driving)continue;let [x,z]=tc(c.position.x,c.position.z);ctx.fillStyle='#ff8232';ctx.beginPath();ctx.rect(x-5,z-3,10,6);ctx.fill();ctx.stroke();}
 if(echo){const [x,z]=tc(echo.g.position.x,echo.g.position.z);ctx.strokeStyle='#06ffff';ctx.lineWidth=3;ctx.beginPath();ctx.arc(x,z,9,0,7);ctx.stroke()}
 ctx.restore()
}
function loot(p,t){
 if(t==='bubble'){part(p,orb,cyan,0,.163,0,.55,.55,.55);part(p,orb,ivory,-.078,.28,.21,.083,.083,.083);part(p,orb,0xb669ef,.239,.432,0,.18,.18,.18)}
 else if(t==='wind'){part(p,orb,cyan,0,.12,0,.5,.52,.5);part(p,bar,brass,0,.399,0,.251,.172,.25);part(p,rim,brass,0,.1,0,.531,.53,.52)}
 else{part(p,bar,navy,0,.144,0,.55,.16,.55);part(p,rim,brass,0,.23,0,.576,.576,.576).rotation.x=Math.PI/2;part(p,box,red,0,.25,0,.068,.05,.392).rotation.y=.52}
}
return {cars,get sliding(){return sliding},pass:footprint,passAndBreak,roadY,get wet(){return wet},get speed(){return speed},get driverCar(){return driving},start,action,drive,camera,reset,tick,map,consume,loot,bag,wing,collide,canInteract,get active(){return !!driving},get windy(){return wind>0}}
})();
