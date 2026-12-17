// District exploration, vehicle sharing and advance evacuation.
const Crew=(()=>{
 const T=THREE,clamp=T.MathUtils.clamp;
 let budget=0;
 const telemetry={boarded:0,visits:0,retreats:0,built:0};
 function reset(){for(const k in telemetry)telemetry[k]=0;budget=4;BOT_NAV.ready=false}
 function ground(x,z,py){
  const h=H(x,z);
  return Math.max(-.66,Hs(x,z,py===undefined?Math.max(h+.4,HarborWorld.bridgeY(x,z)):py),HarborWorld.bridgeY(x,z))
 }
 function leaveCar(b){
  if(!b.car)return;const c=b.car,p=b.g.position;
  for(let j=0;j<10;j++){
   const a=c.rotation.y+Math.PI/2+j*2.4,x=c.position.x+Math.sin(a)*3.4,z=c.position.z+Math.cos(a)*3.4,h=ground(x,z);
   if(!botPointBlocked(x,z,h)){p.set(x,h,z);break}
  }
  c.userData.pilot=null;b.car=null;b.state='loot';b.rideDelay=competitionClock+16;botReleaseGoal(b)
 }
 function ride(b,dt,aim,urgent){
  const p=b.g.position;
  if(!b.car){
   if(competitionClock<(b.rideDelay||0)||b.airborne||(!urgent&&b.id%3===1))return false;
   if(!b.wantsCar||b.wantsCar.userData.pilot||b.wantsCar===Rally.driverCar){
    b.wantsCar=null;
    let best=urgent?26:13;
    for(const c of Rally.cars){
     if(c.userData.pilot||c===Rally.driverCar||Math.abs(p.y-c.position.y)>3.5)continue;
     const d=c.position.distanceTo(p);if(d<best&&botNavClear(p,c.position)){best=d;b.wantsCar=c}
    }
   }
   if(!b.wantsCar)return false;
   const q=b.wantsCar;
   if(q.position.distanceTo(p)>4.4){
    if(!b.goal||b.state!=='car'){botSetGoal(b,q.position.x,q.position.z,null,true);b.state='car';b.carWait=0}
    b.carWait+=dt;botMove(b,dt,6.5);
    if(b.carWait>5||b.goalFailed){b.wantsCar=null;b.rideDelay=competitionClock+9;botReleaseGoal(b);b.state='loot'}
    return true
   }
   b.wantsCar=null;b.car=q;q.userData.pilot=b.id;b.drivingTime=b.blockTime=b.kmh=0;telemetry.boarded++;botReleaseGoal(b);
   b.driveAim=aim||Battle.nextZone
  }
  const c=b.car,t=aim||b.driveAim,dx=t.x-c.position.x,dz=t.z-c.position.z;
  if(Math.hypot(dx,dz)<16||b.drivingTime>17||b.blockTime>1.1||b.recentDamage>.25){leaveCar(b);return false}
  b.drivingTime+=dt;b.state='driving';
  if(b.id%5===0&&b.kmh>8&&c.position.distanceToSquared(pl.position)<5&&competitionClock>(b.ramAt||0)){
   b.ramAt=competitionClock+3;hurt(12);b.blockTime=.4
  }
  const yaw=Math.atan2(dx,dz),d=Math.atan2(Math.sin(yaw-c.rotation.y),Math.cos(yaw-c.rotation.y));
  b.kmh=clamp(b.kmh+dt*7,0,Math.abs(d)>1?6:22);
  const n=Math.ceil(dt/.035);
  for(let i=0;i<n;i++){
   const a=c.rotation.y+clamp(d,-2.4*dt,2.4*dt)/n,xx=c.position.x+Math.sin(a)*dt*b.kmh/n,zz=c.position.z+Math.cos(a)*dt*b.kmh/n;
   const y=Rally.roadY(xx,zz,c.position.y);
   const drag=Math.abs(y-c.position.y)>.95?-1:Rally.passAndBreak(xx,zz,y,a,c,b.kmh*Math.sin(a),b.kmh*Math.cos(a));
   if(drag<0){
    b.blockTime+=dt;b.kmh=0;break
   }
   b.kmh*=drag*(y<0?Math.exp(-dt*.47/n):1);
   c.position.set(xx,y,zz);c.rotation.y=a;b.blockTime=0;
   for(let j=1;j<=4;j++)c.children[j].rotation.x+=b.kmh*dt/n*2
  }
  p.copy(c.position);p.y+=.1;b.g.rotation.y=c.rotation.y;
  if(b.rig)for(const l of b.rig.limbs){l.leg.rotation.x=-1.6;l.shin.rotation.x=1.5}
  return true
 }
 function storm(b,dt,zone,next,remaining){
  const p=b.g.position,r=Math.hypot(p.x-zone.x,p.z-zone.z),d=Math.hypot(p.x-next.x,p.z-next.z);
  // Estimate time including detours. Continue inward beyond the edge, with individual stopping radii.
  const safe=next.r*(.23+.30*((b.id*37)%101)/101),run=Math.max(0,d-safe);
  const reserve=20+(b.id%11)*1.7+(b.archetype==='survivor'?16:0)+(100-b.hp)*.18;
  const danger=r>zone.r-Math.min(42,zone.r*.18);
  const equipped=b.hasBlaster&&competitionClock>Math.max(b.gatherUntil||0,(b.gearedAt||0)+1.35);
  const urgent=run>1&&(equipped||danger||run/(p.y<0?3.7:4.7)+reserve>remaining||b.evacuating);
  if(!danger&&remaining>run/4+24&&b.recentDamage>.2&&!b.car){
   b.evacuating=false;if(b.state==='storm'){botReleaseGoal(b);b.state='loot'}return false
  }
  b.evacuating=urgent;
  if(urgent){b.healing=false;b.interactBar.visible=false;b.cachedThreat=null;b.targetMemory=null}
  if(!urgent){
   if(b.state==='storm'){b.state='loot';b.stormAim=null;b.progressMark=null;botReleaseGoal(b)}
   return false
  }
  b.tour=null;
  if(d>95&&ride(b,dt,next,true))return true;
  if(b.car)leaveCar(b);
  if(b.state!=='storm'){telemetry.retreats++;botReleaseGoal(b);b.state='storm';b.stormAim=null}
  if(d<1)return false;
  if(b.circle!==next){b.circle=next;b.stormAim=null;b.progressMark=null}
  // Detect oscillation even when individual steps were successful.
  if(!b.progressMark||competitionClock>=b.progressMark.until){
   const last=b.progressMark;
   if(last&&last.d-d<3&&d>9){
    b.detourSide=-(b.detourSide||b.flankSide);
    b.detourUntil=competitionClock+2.8;b.stormAim=null;
    botReleaseGoal(b)
   }
   b.progressMark={d,until:competitionClock+4.2}
  }
  if(!b.stormAim||!b.goal||b.goalFailed||b.stuckTime>1.4||Math.hypot(p.x-b.stormAim.x,p.z-b.stormAim.z)<3||b.goalAge>9){
   const detour=competitionClock<b.detourUntil;
   const a=Math.atan2(next.x-p.x,next.z-p.z)+(detour?1.32*b.detourSide:0),l=Math.min(d,run+2,detour?12:68);
   for(const offset of [0,.32,-.32,.74,-.74,1.2,-1.2]){
    const x=p.x+Math.sin(a+offset)*l,z=p.z+Math.cos(a+offset)*l;
    if(botPointBlocked(x,z,ground(x,z)))continue;
    if(botSetGoal(b,x,z,null,true)){b.stormAim={x,z};break}if(b.goalFailed)break
   }
  }
  if(!b.goal||b.goalFailed){
   // Walk a short local detour even if this frame's long-route allowance ran out.
   const a=Math.atan2(next.x-p.x,next.z-p.z)+(competitionClock<b.detourUntil?1.32*b.detourSide:0);
   for(const f of [0,.5,-.5,1,-1,1.5,-1.5]){
    const x=p.x+Math.sin(a+f)*4,z=p.z+Math.cos(a+f)*4;
    if(!botNavClear(p,{x,z}))continue;
    b.goal={x,z};b.path=[b.goal];b.pathIndex=0;b.stuckTime=0;b.goalFailed=false;b.stormAim=b.goal;break
   }
  }
  botMove(b,dt,p.y<-.1?5.6:7.65);if(!b.airborne)botPlay(b,'Run_swordRight');return true
 }
 function interior(b,dt){
  const p=b.g.position;
  if(!b.tour){
   if(b.id%4===1||competitionClock<(b.findHouse||0)||b.recentDamage>.05)return false;
   b.findHouse=competitionClock+7+Math.random()*5;
   let best=41,house=null;
   for(const h of Districts.buildings){
    if(h===b.lastHouse||Math.abs(h.y-p.y)>2||Math.abs(h.x-p.x)>43)continue;
    const v=h.z+h.d/2+2,d=Math.hypot(h.x-p.x,v-p.z);
    if(d<best&&botNavClear(p,{x:h.x,z:v})){best=d;house=h}
   }
   if(!house)return false;
   const h=house,door=h.z+h.d/2,points=[[h.x,door+2],[h.x,door-.8],[h.x,h.z],[h.x-h.w*.23,h.z+1],[h.x,h.z],[h.x,door+2]];
   b.tour={h,points,i:0,age:0,delay:0};b.lastHouse=h;botReleaseGoal(b)
  }
  const q=b.tour;q.age+=dt;b.state='interior';
  if(q.age>16||b.recentDamage>.12){b.tour=null;botReleaseGoal(b);return false}
  const [x,z]=q.points[q.i],dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);
  if(d<.38){
   if(q.i===2||q.i===3){
    if(q.i===2&&!q.inside){q.inside=true;telemetry.visits++}
    const c=nearChests(p.x,p.z,6).find(c=>!c.open&&!c._openingBot&&Math.abs(c.g.position.y-p.y)<1.5&&Math.hypot(p.x-c.g.position.x,p.z-c.g.position.z)<4.5);
    if(c){q.delay+=dt;if(q.delay<1.1)return true;botOpenChest(b,c);q.delay=0}
   }
   if(++q.i===q.points.length){b.tour=null;b.state='loot';b.findHouse=competitionClock+6}return true
  }
  let step=Math.min(d,dt*(b.archetype==='scavenger'?5.8:4.9)),u=p.x+dx/d*step,v=p.z+dz/d*step;
  const h=ground(u,v,p.y);
  if(!wallStep(p,u,v)&&Math.abs(h-p.y)<.9&&!botPointBlocked(u,v,h)){p.set(u,h,v);b.g.rotation.y=Math.atan2(dx,dz)}
  else {b.tour=null;botReleaseGoal(b);return false}
  return true
 }
 return {ground,storm,interior,ride,leaveCar,telemetry,reset,frame(){budget=4},allow(){return budget-->0}}
})();
