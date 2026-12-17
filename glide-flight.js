// Flight energy, steering and the speed-dependent wing trail.
const GlideFlight=(()=>{
 const T=THREE,clamp=T.MathUtils.clamp,fxCache=new WeakMap();let state=null;
 function begin(fx,fz,fall=-20,hx=0,hz=0){
  const speed=Math.hypot(hx,hz),x=speed>.5?hx/speed:fx,z=speed>.5?hz/speed:fz;
  state={speed:Math.min(46,speed),x,z,vertical:fall,bank:0,hold:0,spool:0,view:Math.atan2(fx,fz)};return state
 }
 function end(){state=null}
 function advance(dt,fx,fz,forward,strafe,pitch,boost){
  const s=state||begin(fx,fz),a=Math.atan2(s.x,s.z);
  // A/D turn continuously relative to the wing's heading. Mouse movement adds steering.
  const view=Math.atan2(fx,fz),viewDelta=Math.atan2(Math.sin(view-s.view),Math.cos(view-s.view));
  s.view=view;
  const turn=clamp(viewDelta,-dt*2.2,dt*2.2)-clamp(strafe,-1,1)*dt*1.65;
  s.x=Math.sin(a+turn);s.z=Math.cos(a+turn);
  // The wing catches the air first. Forward input builds horizontal speed.
  const drive=Math.max(0,forward),brake=Math.max(0,-forward);
  s.hold=drive>0?s.hold+dt:0;
  const ramp=clamp((s.hold-.12)/.52,0,1);
  s.spool+=(ramp*ramp*(3-2*ramp)-s.spool)*(1-Math.exp(-dt*8));
  const goal=drive>0?18+drive*(boost?25:16):s.speed;
  // Preserve incoming momentum as the wing catches the air.
  if(drive>0&&goal>s.speed)s.speed=Math.min(goal,s.speed+dt*14*s.spool);
  else if(drive>0&&goal<s.speed)s.speed=Math.max(goal,s.speed-dt*3);
  else if(!brake)s.speed*=Math.exp(-dt*.07);
  if(brake>0)s.speed*=Math.exp(-brake*dt*2);
  s.speed=clamp(s.speed,0,46);
  const glideSink=-(1.65+s.speed*.042)*(1-brake*.35);
  s.vertical+=(glideSink-s.vertical)*(1-Math.exp(-dt*3.2));
  s.vx=s.x*s.speed;s.vz=s.z*s.speed;
  const bank=clamp(-turn/Math.max(dt,.001)*.34,-.68,.68);
  s.bank+=(bank-s.bank)*(1-Math.exp(-dt*5));return s
 }
 function attach(gl){
  const root=new T.Group();root.name='glider-slipstream';root.visible=false;gl.add(root);
  const ribbons=[],spar=new T.MeshBasicMaterial({color:0x8befff,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide});
  for(const side of [-1,1])for(let j=0;j<4;j++){
   const x=side*(.54+j*.54),z=0;
   const geo=new T.BufferGeometry(),pos=new Float32Array([x-.018,.035,z,x+.018,.035,z,x-.006,.015,z-1,x+.006,.015,z-1]);
   geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setIndex([0,1,2,1,3,2]);
   const m=new T.Mesh(geo,spar.clone());root.add(m);ribbons.push(m)
  }
  const sparkMat=new T.MeshBasicMaterial({color:0x9ff9ff,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false});
  const motes=[],geo=new T.OctahedronGeometry(1,0);
  for(let j=0;j<32;j++){const m=new T.Mesh(geo,sparkMat);root.add(m);motes.push(m)}
  const rails=[],canvas=document.createElement('canvas');canvas.width=canvas.height=64;
  const ctx=canvas.getContext('2d'),gradient=ctx.createRadialGradient(32,32,0,32,32,32);
  gradient.addColorStop(0,'white');gradient.addColorStop(.32,'rgba(255,255,255,.4)');gradient.addColorStop(1,'rgba(255,255,255,0)');
  ctx.fillStyle=gradient;ctx.fillRect(0,0,64,64);const map=new T.CanvasTexture(canvas);
  for(const side of [-1,1]){
   const m=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
   root.add(m);rails.push(m)
  }
  fxCache.set(root,{ribbons,motes,rails,sparkMat});return root
 }
 function effect(gl,time,speed){
  const root=gl.getObjectByName('glider-slipstream');if(!root)return;
  const fx=fxCache.get(root);
  if(!fx)return;
  const f=clamp((speed-18)/32,0,1);root.visible=f>.025&&gt>.75;
  if(!root.visible)return;
  const v=Number(gl.children[0].userData.aeroKey.split('/')[1]);
  if(v!==fx.variant){
   fx.variant=v;
   const color=[0xff9c39,0x29fff2,0xdb4bff,0xffae15,0x60caff,0x68efff][v];
   const [x,y,z]=[[2.56,0,-1.08],[2.68,-.2,-.62],[2.78,.19,.1],[2.75,.22,0],[2.68,-.2,-.62],[2.56,0,-1.08]][v];
   fx.rails.forEach((m,i)=>m.position.set(i?x:-x,y,z));
   for(const m of [...fx.rails,...fx.ribbons,...fx.motes])m.material.color.setHex(color);
   fx.ribbons.forEach((m,i)=>m.position.set(0,y*(i%4)/3,-.32+(z+.32)*(i%4)/3))
  }
  for(const [i,m] of fx.ribbons.entries()){
   m.scale.z=.45+f*(4.2+(i%4)*.34);m.material.opacity=.48*f
  }
  for(const m of fx.rails){m.material.opacity=.2+.78*f;m.scale.setScalar(.32+f*.88)}
  fx.sparkMat.opacity=.8*f;
  fx.motes.forEach((m,i)=>{
   const q=(time*(.9+f*1.9)+i*.6180339)%1,side=i%2?1:-1;
   m.position.set(side*(.42+(i%8)*.275)+Math.sin(i*7+q*4)*q*.14,.06+Math.sin(i*3+q*7)*q*.19,-.45-q*(1+f*5));
   m.scale.set(.014*(1-q)*f,.014*(1-q)*f,(.035+f*.10)*(1-q)*f)
  })
 }
 return {begin,end,advance,attach,effect,get current(){return state}}
})();
