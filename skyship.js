// Local +Z points towards the figurehead.
let diveAge=99;
function skyGalleon(){
 const T=THREE,g=new T.Group(),prop=new T.Group(),pi=Math.PI,brass=0xf08b18,sun=0xffcd54,ink=0x101f3b,navy=0x103857,red=0xcd182b,cream=0xffe3a9,wood=0x78301c,cyan=0x31dded;
 const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(1,16,12),tube=new T.CylinderGeometry(1,1,1,8);
 const piece=(geo,c,x,y,z,w,h,d,parent=g)=>{let o=add(geo,M(c),x,y,z,parent);o.scale.set(w,h,d);o.castShadow=false;return o};
 const B=(...a)=>piece(cube,...a),S=(...a)=>piece(ball,...a);
 function spar(a,b,r,c){let p=new T.Vector3(...a),q=new T.Vector3(...b),v=q.clone().sub(p),m=piece(tube,c,...p.lerp(q,.5).toArray(),r,v.length(),r);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize())}
 function ring(x,y,z,w,h,r,c,side=false){const o=piece(new T.TorusGeometry(1,r,6,36),c,x,y,z,w,h,Math.min(w,h));if(side)o.rotation.y=pi/2;return o}
 // Stitched longitudinal silk gores
 const pos=[],cols=[],idx=[];
 for(let j=0;j<24;j++){
 const tint=new T.Color([red,red,cream,cream,navy,navy][j%6]);
 for(let i=0;i<=36;i++)for(let k=0;k<=4;k++){
 const a=(j+k/4)*pi/12,b=(i/36-.5)*pi,f=Math.cos(b)*(1+.022*Math.sin(k*pi/4));
 let n=pos.length/3;pos.push(5.3*f*Math.cos(a),10+4.7*f*Math.sin(a),11.8*Math.sin(b));cols.push(...tint.toArray());
 if(i&&k)idx.push(n-6,n-5,n,n-6,n,n-1)
 }}
 const shell=new T.BufferGeometry();shell.setAttribute('position',new T.Float32BufferAttribute(pos,3));shell.setAttribute('color',new T.Float32BufferAttribute(cols,3));shell.setIndex(idx);shell.computeVertexNormals();
 add(shell,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),0,0,0,g);
 for(const z of [-10.9,-7.4,-3.4,3.4,7.4,10.9]){
 let f=Math.sqrt(1-(z/11.8)**2);ring(0,10,z,5.4*f,4.8*f,.047,ink);ring(0,10,z,5.54*f,4.94*f,.028,sun)
 }
 for(let k of [-1,1]){
 S(brass,0,10,k*11.55,1.8,1.64,.89);S(cyan,0,10,k*12.28,.73,.74,.32);
 for(let z of [-7.4,-3.4,3.4,7.4]){
 let f=Math.sqrt(1-(z/11.8)**2);spar([k*5.4*f,9.9,z],[k*2.17,.8,z*.84],.062,ink);S(sun,k*5.4*f,9.9,z,.24,.24,.24)
 }
 // Skull medallion
 S(ink,k*5.25,10,0,.45,2.85,2.85);ring(k*5.58,10,0,2.61,2.61,.067,sun,true);
 for(let l of [-1,1])spar([k*5.73,8.64,l*1.63],[k*5.73,11.36,-l*1.63],.16,cream);
 S(cream,k*5.81,10.29,0,.24,1.27,1.43);B(cream,k*5.86,9.24,0,.39,.89,1.49);
 for(let l of [-1,1]){S(ink,k*6.04,10.28,l*.55,.1,.49,.41);B(ink,k*6.07,8.98,l*.22,.09,.37,.13)}
 S(ink,k*6.08,9.73,0,.07,.2,.16);
 // Winglets and fan cages
 B(red,k*5.4,9,-8.8,6,.3,3.1).rotation.set(.14,k*.48,k*.32);
 B(sun,k*7.74,9.86,-7.53,1.06,.38,3.22).rotation.set(.14,k*.48,k*.32);
 spar([k*1.6,0,-1],[k*4.5,1,-3.4],.37,brass);
 S(navy,k*4.5,1,-3,1,1,2.2);ring(k*4.5,1,-4.9,2.27,2.27,.072,brass);ring(k*4.5,1,-4.92,2.09,2.09,.025,cyan);
 let rotor=k===1?prop:new T.Group();rotor.position.set(k*4.5,1,-4.9);g.add(rotor);if(k<0)g.userData.second=rotor;
 for(let i=0;i<4;i++){let a=i*pi/2;B(cream,Math.sin(a),Math.cos(a),0,.39,1.86,.15,rotor).rotation.z=-a+.12}
 S(brass,k*4.5,1,-5.15,.55,.55,.55);S(cyan,k*4.5,1,-5.6,.26,.26,.22);
 }
 // Carvel hull, rising prow and gold rubbing strakes
 const stations=[[-8,.9,1.7],[-6.7,2.25,1.26],[-4,2.62,.74],[2,2.73,.65],[5,2.42,1.09],[7.4,1.41,1.9],[9,.08,3.06]];
 for(let i=1;i<stations.length;i++)for(let k of [-1,1]){
 const row=(s,t)=>[s[1]*k*(1-t*t*.96),s[2]-t*3.73,s[0]];
 for(let j=0;j<6;j++){
 let a=row(stations[i-1],j/6),b=row(stations[i],j/6),c=row(stations[i],(j+1)/6),d=row(stations[i-1],(j+1)/6);
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute([...a,...b,...c,...a,...c,...d],3));geo.computeVertexNormals();
 add(geo,new T.MeshLambertMaterial({color:[brass,navy,ink,wood,0x491b12,ink][j],side:T.DoubleSide}),0,0,0,g);
 if(j===0||j===3)spar(a,b,.116,sun);
 }}
 B(wood,0,.57,0,4.6,.35,12);
 B(navy,0,1.79,-.6,3.87,2.1,8.8);B(red,0,3,-.6,4.55,.42,9.26);
 B(sun,0,2.74,-.6,4.5,.15,9.25);
 for(let k of [-1,1])for(let j=-4;j<=3;j++){
 B(brass,k*1.96,1.91,j,.17,1.31,.84);B(cyan,k*2.06,1.91,j,.1,1.07,.64);
 S(brass,k*2.63,-.43,j,.12,.34,.34);S(ink,k*2.72,-.43,j,.1,.237,.237)
 }
 B(ink,0,1.8,-5.04,1.82,2.1,.13);B(brass,0,1.24,-6.9,2.7,.17,3.9);
 for(let j=0;j<3;j++)for(let k of [-1,1])B(cyan,.38*k,1.35,-6-j,.94,.06,.15).rotation.y=-k*.44;
 spar([0,1,6],[0,3.4,11.2],.18,brass);S(sun,0,3.18,9,.86,1.04,.95);
 for(let k of [-1,1])for(let j=0;j<3;j++)B(j===1?brass:sun,k*(1.03+j*.43),3.44+j*.2,8.65-j*.5,2.5,.32,.6).rotation.z=k*.61;
 B(red,0,12.81,-10.22,.35,5.8,3.25).rotation.x=.55;
 B(sun,0,15.14,-8.78,.46,.49,3.31).rotation.x=.55;
 // Bake all fixed panels into one coloured mesh. Propellers keep independent pivots.
 const xyz=[],normal=[],color=[];
 for(const o of [...g.children]){
  if(!o.isMesh||o.geometry===shell)continue;
  o.updateMatrix();const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();geo.applyMatrix4(o.matrix);
  const {position,normal:n}=geo.attributes,c=o.material.color;
  for(let i=0;i<position.count;i++){
   xyz.push(position.getX(i),position.getY(i),position.getZ(i));normal.push(n.getX(i),n.getY(i),n.getZ(i));color.push(c.r,c.g,c.b)
  }
  g.remove(o)
 }
 const hull=new T.BufferGeometry();
 for(const [name,arr] of [['position',xyz],['normal',normal],['color',color]])hull.setAttribute(name,new T.Float32BufferAttribute(arr,3));
 const fixed=add(hull,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}),0,0,0,g);fixed.castShadow=false;
 g.scale.setScalar(1.13);sc.add(g);return {g,prop}
}
const launchEye=new THREE.Vector3(),launchLook=new THREE.Vector3(),launchAim=new THREE.Vector3();
function frameFlight(dt){
 if(!BUS)return;
 if(riding){
 cam.position.set(pl.position.x+Math.sin(yaw)*33,pl.position.y+18+Math.sin(pitch)*18,pl.position.z+Math.cos(yaw)*33);
 cam.lookAt(launchAim.copy(BUS.p).addScaledVector(BUS.d,2).addScaledVector(UP,5));
 launchEye.copy(cam.position);launchLook.copy(launchAim)
 }else if(diveAge<1.2){
 if(!paused)diveAge+=dt;
 const t=sm(0,1.2,diveAge);
 cam.position.lerp(launchEye,1-t);launchAim.set(0,0,-1).applyQuaternion(cam.quaternion).multiplyScalar(7).add(cam.position);
 launchAim.lerp(pl.position,1-t).lerp(launchLook,1-sm(0,.43,diveAge));cam.lookAt(launchAim)
 }
}
// The wheel turns while the cabins stay upright.
const fairRide=new THREE.Group(),fairCars=[],airCoins=[],airGold=new THREE.MeshLambertMaterial({color:0xffbd19,emissive:0x873900});
function buildFair(x,y,z){
 const T=THREE,beam=new T.BoxGeometry(),tire=new T.TorusGeometry(13,.43,6,40);
 const set=(p,geo,c,x,y,z,w=1,h=1,d=1)=>{const a=add(geo,M(c),x,y,z,p);a.scale.set(w,h,d);a.castShadow=false;return a};
 fairRide.position.set(x,y+16,z-6);sc.add(fairRide);
 for(let k of [-1,1])set(fairRide,tire,0xff9430,0,0,k);
 for(let j=0;j<12;j++){
 let a=j*Math.PI/6,u=Math.cos(a),v=Math.sin(a);
 set(fairRide,beam,0x162955,u*6.5,v*6.5,0,13,.52,.54).rotation.z=a;
 let car=new T.Group();fairRide.add(car);car.position.set(u*13,v*13,1.9);fairCars.push(car);
 let c=[0xda1944,0x08a098,0x5f29c5,0xff9f14][j%4];
 set(car,beam,c,0,-1,0,3.5,1.6,3.3);set(car,beam,0xffeabf,0,.99,0,3.7,.35,3.6);
 set(car,beam,0x1a4265,0,.26,0,3.2,1,3)
 }
}
function highDive(dt,n){
 if(paused)return;
 if(fairRide.position.distanceToSquared(pl.position)<130000){
 fairRide.rotation.z+=dt*.18;for(const car of fairCars)car.rotation.z=-fairRide.rotation.z}
 const p=pl.position;
 for(const coin of airCoins){
 if(!coin.visible)continue;
 coin.rotation.y=n*.002;
 if(riding||found||Math.abs(p.y+1-coin.position.y)>2.4||Math.hypot(p.x-coin.position.x,p.z-coin.position.z)>3.6)continue;
 coin.visible=false;coins+=10;upd();say('Воздушный дублон  +10 монет');snd('coin');burst(p.x,p.y+1,p.z,0xffd232,15)
 }
}
