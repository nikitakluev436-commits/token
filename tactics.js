// Blue-noise sampling over dry walkable ground. Prefer loot without clustering at landmarks.
function planFleet(n){
 const pool=[];
 for(let i=-1180;i<1180;i+=38)for(let j=-790;j<790;j+=38){
  const x=i+Math.random()*38,z=j+Math.random()*38,h=H(x,z);
  if(h<1||h>102||botPointBlocked(x,z,h)||Math.abs(Crew.ground(x,z)-h)>1)continue;
  if([H(x+3,z),H(x-3,z),H(x,z+3),H(x,z-3)].some(k=>Math.abs(k-h)>2))continue;
  const loot=nearChests(x,z,86).some(c=>Math.hypot(c.g.position.x-x,c.g.position.z-z)<86);
  const hot=[[804,34],[810,163],[-488,-575],[836,452]].some(([a,b])=>Math.hypot(x-a,z-b)<95);
  pool.push({x,z,y:h,weight:hot?3.5:loot?1.26:1,min:Infinity})
 }
 const result=[];
 let pick=pool[Math.floor(Math.random()*pool.length)];
 while(result.length<n&&pick){
  const {x,y,z}=pick;result.push({x,y,z});pick=null;
  let best=0;
  for(const q of pool){
   q.min=Math.min(q.min,(x-q.x)**2+(z-q.z)**2);
   if(q.min*q.weight>best){best=q.min*q.weight;pick=q}
  }
 }
 while(result.length<n)result.push(findBotLandingNear(0,0,result));
 const along=p=>(p.x-BUS.a.x)*BUS.d.x+(p.z-BUS.a.z)*BUS.d.z;
 return result.sort((a,b)=>along(a)-along(b))
}
// Seek a break in line of sight when hurt, or a lateral firing lane during a duel.
function changeAngle(b,t,dist){
 const p=b.g.position,defend=b.hp<b.retreatThreshold||b.reloading&&dist<16;
 if(b.state==='retreat'&&b.goal&&!b.goalFailed&&competitionClock<b.retreatUntil&&Math.hypot(p.x-b.goal.x,p.z-b.goal.z)>1)return true;
 if(competitionClock<(b.positionCheck||0)||dist>32||b.airborne)return false;
 b.positionCheck=competitionClock+1.6+Math.random()*1.7;
 if(!defend&&(!b.hasBlaster||dist<10||Math.random()>b.flankBias))return false;
 const zone=Battle.nextZone,eye=t.clone(),a=Math.atan2(t.x-p.x,t.z-p.z);
 eye.y+=1.25;let best=-Infinity,point;
 for(const side of [b.flankSide,-b.flankSide])for(const r of [5,10,15]){
  const angle=a+side*(defend?2.2:1.15),x=p.x+r*Math.sin(angle),z=p.z+r*Math.cos(angle),y=Crew.ground(x,z);
  if(y<0||botPointBlocked(x,z,y)||!botNavClear(p,{x,z}))continue;
  const hidden=!botLineClear(eye,new THREE.Vector3(x,y+1.2,z));
  if(!defend&&hidden)continue;
  const score=Number(hidden)*24+(y-p.y)*1.3+(defend?r*.5:-Math.abs(Math.hypot(x-t.x,z-t.z)-(b.archetype==='sniper'?22:13)))-Math.max(0,Math.hypot(x-zone.x,z-zone.z)-zone.r)*2;
  if(score>best){best=score;point={x,z}}
 }
 if(!point||!botSetGoal(b,point.x,point.z,null,true))return false;
 b.retreatUntil=competitionClock+2.45;return true
}
