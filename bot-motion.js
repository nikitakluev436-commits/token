// Render each rival every frame while keeping route searches on a fixed budget.
const BotMotion=(()=>{
 const T=THREE,clamp=T.MathUtils.clamp, saved=new T.Vector3(),sample=new T.Vector3();
 let clock=0;
 function frame(dt){
  clock+=dt;
  for(const b of competitors)if(b.active&&b.alive){
   b._motionAge=(b._motionAge||0)+dt;
   const span=b._motionSpan||.05,from=b._motionFrom,p=b.g.position;
   const distance=from?Math.hypot(p.x-from.x,p.z-from.z):0;
   const speed=distance/span;
   const target=b.state==='dropping'||b.car?0:clamp(speed/5.5,0,1);
   b._walkBlend=(b._walkBlend||0)+(target-(b._walkBlend||0))*(1-Math.exp(-dt*12));
   b._stepPhase=(b._stepPhase||b.id*.63)+dt*(3+8*b._walkBlend)
  }
 }
 function snapshot(b,span){
  if(!b._motionFrom)b._motionFrom=new T.Vector3();
  b._motionFrom.copy(b.g.position);b._yawFrom=b.g.rotation.y;
  b._motionAge=0;b._motionSpan=Math.max(.01,span)
 }
 function fraction(b){
  if(!b._motionFrom||b._motionFrom.distanceToSquared(b.g.position)>64)return 1;
  return clamp((b._motionAge||0)/(b._motionSpan||.05),0,1)
 }
 function position(b,out=new T.Vector3()){
  const f=fraction(b);
  return f===1?out.copy(b.g.position):out.lerpVectors(b._motionFrom,b.g.position,f)
 }
 function render(draw){
  const restore=[];
  try{
   for(const b of competitors){
    if(!b.active||!b.alive||!b.g.visible)continue;
    const f=fraction(b),g=b.g,yaw=g.rotation.y;
    if(b.model?.visible&&b.rig){
     b.rig.pose(clock+b.id,b._walkBlend||0,-1,b.state==='dropping',b.hasBlaster);
     if(b.car)for(const l of b.rig.limbs){l.leg.rotation.x=-1.6;l.shin.rotation.x=1.5}
    }
    if(b.proxy?.visible&&b.proxyLimbs){
     const phase=b._stepPhase||0,amp=b._walkBlend||0;
     for(const l of b.proxyLimbs)l.pivot.rotation.x=l.sign*Math.sin(phase)*amp*l.amplitude
    }
    if(f>=1)continue;
    const original=g.position.clone(),angle=Math.atan2(Math.sin(yaw-b._yawFrom),Math.cos(yaw-b._yawFrom));
    restore.push([g,original,yaw]);
    g.position.lerpVectors(b._motionFrom,original,f);g.rotation.y=b._yawFrom+angle*f;g.updateMatrix()
   }
   return draw()
  }finally{
   for(const [g,p,yaw] of restore){g.position.copy(p);g.rotation.y=yaw;g.updateMatrix()}
  }
 }
 return {frame,snapshot,position,render,get time(){return clock}}
})();
