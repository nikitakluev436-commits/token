const Pilot=(()=>{
const T=THREE,ships=new Set(),vel=new T.Vector3(),tmp=new T.Vector3(),up=new T.Vector3(0,1,0);
let craft=null,nearby=null,rise=0,fall=0,cruise=24,landing=null;
const panel=document.createElement('div');panel.id='pilot';panel.hidden=true;
panel.innerHTML='<span></span><button>▲</button><button>▼</button><button></button>';document.body.append(panel);
const [asc,desc,enter]=panel.querySelectorAll('button');
for(const [i,b] of [asc,desc].entries()){
 const set=v=>{if(i)fall=v;else rise=v};
 b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);set(1)};
 b.onlostpointercapture=b.onpointercancel=b.onpointerup=()=>set(0)
}
enter.onclick=action;
addEventListener('keydown',e=>{if(e.code==='KeyT'&&!e.repeat)action()});
function pad(x,z){
 for(let j=0;j<860;j++){
  const a=j*2.4,r=1.4*Math.sqrt(j),u=x+Math.cos(a)*r,v=z+Math.sin(a)*r,y=H(u,v);
  if(y<.7||!chestClear(u,v,y)||Hs(u,v)>y+.1||chests.some(o=>Math.hypot(o.g.position.x-u,o.g.position.z-v)<4))continue;
  let ok=true;
  for(let i=0;i<12;i++){let xx=u+4.4*Math.cos(i*.524),zz=v+4.4*Math.sin(i*.524),h=H(xx,zz);
   if(Math.abs(h-y)>1.55||!chestClear(xx,zz,h)||Hs(xx,zz)>h+.1){ok=false;break}}
  if(ok)return new T.Vector3(u,y+1.75,v)
 }
 return null
}
function park(u){
 const p=u.g.position;p.y=Math.max(0,p.y)+1.45;u.visitor.visible=false;
 u.beam.visible=u.core.visible=false;u.tilt.rotation.set(0,0,0);u.g.rotation.set(0,0,0);u.rimM.emissiveIntensity=1.4;
 u.engM.opacity=.72;u.glow.visible=true;u.parkY=p.y;u.col=[p.x,p.z,3.35];u.col.lo=p.y-1.6;u.col.hi=p.y+1.8;COL.push(u.col);ships.add(u);
 say('НЛО доступно! Ищи бирюзовый круг на карте')
}
function reset(){Rally.reset();ships.clear();craft=nearby=landing=null;rise=fall=0;panel.hidden=true}
function action(){if(Travel.mount||Battle.watching)return;if(Rally.active||(!craft&&!nearby))return Rally.action();
 if(paused||found||riding||zip||inCan||landing)return;
 if(craft){
  landing=pad(pl.position.x,pl.position.z);if(!landing)say('Нужна поляна. Подлети ближе к суше');return
 }
 if(!nearby||nearby.g.position.distanceTo(pl.position)>8)return;
 if(build)toggleBuild();closeGlide();selSlot(0);craft=nearby;cockpit(craft,true);nearby=null;cruise=24;vel.setScalar(0);
 const i=COL.indexOf(craft.col);if(i>=0)COL.splice(i,1);craft.col=null;
 pl.position.copy(craft.g.position);pl.visible=false;vy=hvx=hvz=0;swing=0;ads=false;snd('launch',.55)
}
function fly(dt,dx,dz){if(Rally.active)return Rally.drive(dt,dx,dz);
 if(paused)return;
 const p=pl.position,slow=1-Math.exp(-dt*5);
 if(landing){
  const d=Math.hypot(p.x-landing.x,p.z-landing.z);
  p.x+=(landing.x-p.x)*slow;p.z+=(landing.z-p.z)*slow;
  const goal=d>1?Math.max(p.y,12+Hs(p.x,p.z,p.y)):landing.y;
  p.y+=Math.max(-dt*35,Math.min(dt*35,(goal-p.y)*slow));
  if(d<.25&&Math.abs(p.y-landing.y)<.22){
   p.copy(landing);craft.g.position.copy(p);craft.parkY=p.y;craft.col=[p.x,p.z,3.35];craft.col.lo=p.y-1.6;craft.col.hi=p.y+1.8;COL.push(craft.col);
   p.x+=4.4;p.y=H(p.x,p.z);pl.visible=true;craft.tilt.rotation.set(0,0,0);
   cockpit(craft,false);craft=landing=null;vy=0;rise=fall=0;snd('land');return
  }
 }else{
  cruise=T.MathUtils.clamp(cruise+((k.Space||rise?1:0)-(k.ShiftLeft||k.ShiftRight||fall?1:0))*dt*29,7,86);
  const s=43/Math.max(1,Math.hypot(dx,dz));vel.lerp(tmp.set(dx*s,0,dz*s),slow);p.addScaledVector(vel,dt);
  p.x=T.MathUtils.clamp(p.x,-1185,1185);p.z=T.MathUtils.clamp(p.z,-795,795)
  for(const q of aerialSites)if(p.y>q.y-15&&p.y<q.y+23){const a=p.x-q.x,b=p.z-q.z,d=Math.hypot(a,b);if(d<15){p.x=q.x+15*(d?a/d:1);p.z=q.z+15*(d?b/d:0)}}
  let floor=0;
  for(let t of [0,.12,.27]){
   let x=p.x+vel.x*t,z=p.z+vel.z*t;floor=Math.max(floor,Hs(x,z,p.y),Hs(x+3,z,p.y),Hs(x-3,z,p.y),Hs(x,z+3,p.y),Hs(x,z-3,p.y));
   for(const q of POI)if(Math.abs(q.x-x)<q.r+4&&Math.abs(q.z-z)<q.r+4)floor=Math.max(floor,H(x,z)+Math.max(0,28-cruise))
  }
  p.y=Math.max(Hs(p.x,p.z,p.y)+4,p.y+(floor+cruise-p.y)*slow)
 }
 craft.g.position.copy(p);craft.tilt.rotation.set(vel.z*.005,0,-vel.x*.005)
}
function update(dt,n){Rally.tick(dt);if(Rally.active){panel.hidden=true;nearby=null;return}
 nearby=null;let d=8;
 for(const u of ships){
  const p=u.g.position;u.spin.rotation.y+=dt*(craft===u?2.8:.42);
  if(u===craft)continue;
  p.y=u.parkY+.17*Math.sin(n*.002);let l=p.distanceTo(pl.position);
  if(l<d){nearby=u;d=l}
 }
 panel.hidden=!!Travel.mount||paused||found||riding||inCan||zip||(!craft&&!nearby);
 if(panel.hidden)return;
 asc.hidden=desc.hidden=!craft||!!landing;
 enter.textContent=landing?'Посадка…':(touchUI?'':'T · ')+(craft?'Посадить':'Сесть в НЛО');
 panel.firstChild.textContent=craft&&!landing?(touchUI?'': 'WASD · Пробел ↑ Shift ↓   ')+Math.round(pl.position.y-H(pl.position.x,pl.position.z))+' м':''
}
function camera(){if(Rally.active)return Rally.camera();
 if(!craft)return;
 const p=pl.position,q=Math.max(.18,Math.min(1.22,pitch));
 cam.position.set(p.x+Math.sin(yaw)*14*Math.cos(q),p.y+4+Math.sin(q)*14,p.z+Math.cos(yaw)*14*Math.cos(q));
 cam.lookAt(p.x-2*Math.sin(yaw),p.y,p.z-2*Math.cos(yaw))
}
function map(ctx,tc,big){
 for(const u of ships){if(craft===u)continue;let [x,y]=tc(u.g.position.x,u.g.position.z);
 if(!big){let d=Math.max(1,Math.hypot(x-75,y-75)/61);x=75+(x-75)/d;y=75+(y-75)/d}
 ctx.fillStyle='#00ffef';ctx.strokeStyle='#072142';ctx.lineWidth=3;ctx.beginPath();ctx.arc(x,y,big?9:6,0,7);ctx.fill();ctx.stroke();
 if(big)islandLabel(ctx,'НЛО',x,y,'#64fff3',true)
 }}
return {get airborne(){return !!craft},get active(){return !!craft||Rally.active},park,reset,update,fly,camera,map}
})();
