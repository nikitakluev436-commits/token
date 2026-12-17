const Travel=(()=>{
 const T=THREE,V=T.Vector3,clamp=T.MathUtils.clamp,boats=[],routes=HarborWorld.routes;
 let carryTime=0,mount=null,local=new V(),nearby=null,time=0,velocity=new V(),climb=null,land=0,reach=0,slide=0,sx=0,sz=0,stamina=100,exhaust=0,swim=false,running=false,touchRun=false,cool=0;
 const button=document.createElement('button'),gauge=document.createElement('div'),touch=document.createElement('div');
 button.id='boardRide';gauge.id='energyBar';touch.id='strideKeys';touch.innerHTML='<button>Бег</button><button>Подкат</button>';
 gauge.innerHTML='<i></i><span></span>';button.hidden=gauge.hidden=touch.hidden=true;document.body.append(button,gauge,touch);
 button.onclick=()=>action();touch.children[0].onclick=()=>{touchRun=!touchRun;touch.children[0].classList.toggle('chosen',touchRun)};
 touch.children[1].onclick=()=>startSlide();
 function makeBoat(x,z){
  const root=new T.Group();sc.add(root);
  const a=HarborWorld.batch(0,0,0,root),{b,put}=a;
  // Sculpt the keel, chines, racing stripe, gunwale and teak deck along the hull.
  const stations=[[-3,1.21,.59],[-2.45,1.42,.64],[-.5,1.49,.69],[.9,1.42,.76],[1.86,1.16,.9],[2.66,.68,1.03],[3.24,.055,1.15]];
  const hull=new T.BufferGeometry(),pts=[],rgb=[];
  function quad(a,b,c,d,col){
   const tint=new T.Color(col);for(const v of [a,b,c,a,c,d]){pts.push(...v);rgb.push(tint.r,tint.g,tint.b)}
  }
  for(const s of [-1,1]){
   let prev;
   for(const [u,w,y] of stations){
    const row=[[0,-.49+Math.max(0,u-1)*.42,u],[s*w*.85,-.08,u],[s*w,y-.36,u],[s*w,y-.25,u],[s*w,y-.07,u],[s*w*.985,y,u],[s*w*.85,y,u],[0,y-.02,u]];
    if(prev)for(let j=0;j<7;j++)quad(prev[j],prev[j+1],row[j+1],row[j],[0x102746,0x0d5284,0x00e3dd,0xfcfaf1,0xff8833,0xffdf9f,0xb66b38][j]);
    if(prev)a.bar(0xffedc9,prev[5],row[5],.075);
    prev=row
   }
   const u=s*.68;
   b(0x0c2243,u,.54,-3.04,.81,1.07,.56);b(0xf34c31,u,.95,-3.06,.84,.33,.59);
   for(let j=0;j<4;j++)b(0x6d91aa,u,.35+j*.108,-3.34,.51,.041,.04);
   b(0x173554,s*1.23,.94,-.48,.26,.52,3.75);
   b(0xfff6dc,s*1.22,1.2,-.5,.25,.09,3.75);
   for(let j=0;j<3;j++)b(0xfff1ce,s*(.23+j*.32),.86,-1.97,.29,.32,.68);
   b(0x0d4963,u,1.22,-1.1,.87,1,.22,-.21);b(0xffe7b4,u,1.28,-.96,.69,.72,.2,-.21);
   b(0x51cedb,s*1.09,1.38,.65,.072,.54,1.1,.18);
   a.bar(0xfff4d9,[s*1.1,1.63,.12],[s*1.1,1.77,1.11],.065);
   a.bar(0xffb532,[s*1.07,1.08,1.6],[s*.21,1.24,3],.07);
   b(s>0?0x1fffa1:0xff3939,s*1.22,1.27,1.32,.19,.12,.26)
  }
  hull.setAttribute('position',new T.Float32BufferAttribute(pts,3));hull.setAttribute('color',new T.Float32BufferAttribute(rgb,3));hull.computeVertexNormals();
  root.add(new T.Mesh(hull,new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:65})));
  b(0x10314e,0,.27,-2.97,2.43,.79,.1);b(0x1a496b,0,1,1.19,2.28,.62,.56);
  b(0x48abc9,0,1.51,1.21,2.23,.59,.09,-.38);b(0xe3efef,0,1.79,1.1,2.34,.064,.08);
  b(0xff6622,0,1.01,2.26,.4,.06,1.53,-.17);
  put(new T.TorusGeometry(.3,.048,8,28),0xffcd69,0,1.18,.66,1,1,1,.4);
  for(let j=-1;j<=1;j++)b(0x57fbff,j*.29,1.19,.89,.2,.105,.04);
  a.done();
  boats.push({name:'Катер',type:'boat',g:root,x,z})
 }
 function buildBoats(){
  for(const [x,z] of [[770,200],[784,221],[813,199],[858,201],[892,207],[797,195]])makeBoat(x,z);
  for(const q of HarborWorld.bridges)for(const i of [q.n*.42,q.n*.64]){
   const x=q.x+q.dx*i-q.dz*9,z=q.z+q.dz*i+q.dx*9;
   if(H(x,z)<-.8)makeBoat(x,z)
  }
 }
 // Moving hulls are tested in their own local axes without rebuilding the island index.
 function contact(x,y,z,r,resolve=null,ignore=null){
  let touched=false;
  for(const list of [boats,routes])for(const q of list){
   if(q===ignore)continue;
   const g=q.g,p=g.position,train=q.type==='train',boat=q.type==='boat';
   const dx=x-p.x,dz=z-p.z;
   if(Math.abs(dx)>21+r||Math.abs(dz)>4+r)continue;
   const lo=train?6.26:p.y-(boat?.43:.15),hi=train?12.14:p.y+(boat?1.06:3.98);
   if(y>=hi-.09||y+1.78<=lo)continue;
   const sn=Math.sin(g.rotation.y),cs=Math.cos(g.rotation.y);
   let u=dx*cs-dz*sn,v=dx*sn+dz*cs;
   const w=(train?18.62:boat?1.51:2.17)+r,d=(train?2.62:boat?3.14:1.98)+r;
   if(Math.abs(u)>=w||Math.abs(v)>=d)continue;
   if(!resolve)return true;
   if(w-Math.abs(u)<d-Math.abs(v))u=u>=0?w:-w;else v=v>=0?d:-d;
   x=resolve.x=p.x+u*cs+v*sn;z=resolve.z=p.z-u*sn+v*cs;touched=true
  }
  return touched
 }
 function afloat(x,z,sn,cs){
  if(Math.abs(x)>1185||Math.abs(z)>794)return false;
  for(const d of [0,-1.96,2.1]){
   const u=x+sn*d,v=z+cs*d;
   if(H(u,v)>-.26||contact(u,0,v,1.12,null,mount))return false;
   for(const q of FrontierWorld.boxNear(u,v)){
    if(q[7]>=1.94||q[8]<-.19)continue;
    if(u>q[0]-1.13&&u<q[1]+1.13&&v>q[2]-1.13&&v<q[3]+1.13)return false
   }
   for(const q of FrontierWorld.circleNear(u,v))if(q.lo<1.78&&q.hi>0&&(q[0]-u)**2+(q[1]-v)**2<(q[2]+1.17)**2)return false
  }
  return true
 }
 function reset(){
  mount=nearby=climb=null;carryTime=time=land=slide=reach=cool=exhaust=0;stamina=100;touchRun=swim=running=false;velocity.setScalar(0);
  button.hidden=gauge.hidden=touch.hidden=true;touch.children[0].classList.remove('chosen');
  for(const q of boats){q.g.position.set(q.x,0,q.z);q.g.rotation.set(0,0,0)}
  for(const q of routes){q.at=0;q.direction=1;q.dwell=q.wait;q.progress=0;q.g.position.set(q.stops[0][0],q.type==='train'?0:q.stops[0][1],q.stops[0][2])}
 }
 function transit(dt,p){
  time+=dt;
  for(const q of routes){
   if(q.dwell>0)q.dwell=Math.max(0,q.dwell-dt);
   else{
    const a=q.stops[q.at],b=q.stops[q.at+q.direction];
    q.progress=Math.min(1,q.progress+dt*q.speed/Math.hypot(a[0]-b[0],a[1]-b[1]));
    const f=q.progress**2*(3-2*q.progress);
    q.g.position.set(a[0]+(b[0]-a[0])*f,q.type==='cable'?a[1]+(b[1]-a[1])*f:0,a[2]);
    if(q.progress>=1){
     q.at+=q.direction;if(!q.at||q.at===q.stops.length-1)q.direction*=-1;q.progress=0;q.dwell=q.wait
    }
   }
   q.g.visible=q===mount||q.g.position.distanceToSquared(p)<330**2
  }
  for(const q of boats){
   const g=q.g;g.visible=q===mount||g.position.distanceToSquared(p)<240**2;
   if(g.visible){g.position.y=.06*Math.sin(time*2+q.x);g.rotation.z=.026*Math.sin(time*1.7+q.z)}
  }
 }
 function arrival(q,stop){
  let i=q.at,dir=q.direction,eta=q.dwell;
  for(let k=0;k<2*q.stops.length;k++){
   const a=q.stops[i],b=q.stops[i+dir];
   eta+=Math.hypot(a[0]-b[0],a[1]-b[1])*(k?1:1-q.progress)/q.speed;
   i+=dir;if(i===stop)return Math.ceil(eta);
   eta+=q.wait;if(!i||i===q.stops.length-1)dir*=-1
  }
 }
 function check(){
  const p=pl.position;nearby=null;let waiting='';
  if(!mount&&!glide&&!skyd&&!riding&&!Pilot.active&&!climb&&!zip&&!inCan&&!Battle.ended&&!Battle.watching){
   for(const q of routes){
    for(let i=0;i<q.stops.length;i++){
     const s=q.stops[i];
     if(Math.abs(p.x-s[0])<(q.type==='train'?18:6)&&Math.abs(p.z-s[2])<(q.type==='train'?10:6)&&Math.abs(p.y-s[1])<3.6){
      if(i===q.at&&q.dwell>0)nearby=q;
      else waiting=q.name+' · прибытие через '+arrival(q,i)+' с'
     }
    }
   }
   for(const q of boats)if(q.g.position.distanceToSquared(p)<5.8**2){nearby=q;break}
  }
  button.hidden=!!(paused||!mount&&!nearby&&!waiting||Battle.ended||Battle.watching);
  button.disabled=!!(waiting&&!mount&&!nearby);
  if(button.disabled)button.textContent=waiting;
  else if(!button.hidden){
   const q=mount||nearby;
   button.textContent=(touchUI?'':'F  ·  ')+(mount?(q.type==='boat'?'Покинуть катер · '+Math.round(velocity.length()*3.6)+' км/ч':q.dwell>0?'Выйти · '+Math.ceil(q.dwell)+' с':'В пути · '+q.name):q.name+(q.dwell?' · '+Math.ceil(q.dwell)+' с':''))
  }
  touch.hidden=!touchUI||!!(paused||mount||glide||skyd||riding||Pilot.active||swim||Battle.ended||Battle.watching);
  gauge.hidden=!!(paused||riding||mount||Pilot.active||Battle.watching||Battle.ended||stamina>99&&!swim&&!slide);
  gauge.firstChild.style.width=stamina+'%';gauge.firstChild.style.background=exhaust>0?'#f88d62':'#62f2cd';
  gauge.lastChild.textContent=(swim?'Плывёшь':slide?'Подкат':climb?'Подъём':'Выносливость')+'  '+Math.round(stamina)
 }
 function action(){
  if(paused||Battle.ended||Battle.watching)return false;
  check();const p=pl.position;
  if(mount){
   const q=mount;
   if(q.type!=='boat'&&!q.dwell){say('Выход на следующей остановке');return true}
   if(q.type==='boat'){
    const g=q.g;let best=null;
    for(let i=0;i<28;i++){
     const a=g.rotation.y+Math.PI/2+i*2.4,r=i<12?3.6:4.7;
     const x=g.position.x+Math.sin(a)*r,z=g.position.z+Math.cos(a)*r,y=Hs(x,z,2.45);
     if(y>3.1||contact(x,Math.max(-.71,y),z,.34)||botPointBlocked(x,z,Math.max(-.71,y)))continue;
     if(!best||y>best.y)best={x,y,z}
    }
    if(!best){say("Подплыви к свободному берегу");return true}
    p.set(best.x,Math.max(-.71,best.y),best.z)
   }else{const [x,y,z]=q.stops[q.at];p.set(x,y,z+(q.type==='train'?6:4))}
   if(q.type==="boat"){q.g.rotation.x=0;SoundSlots.once('boat_exit')}velocity.setScalar(0);mount=null;vy=0;pl.visible=true;check();return true
  }
  if(!nearby)return button.disabled;
  if(build)toggleBuild();carryTime=0;mount=nearby;local.set(0,0,0);if(mount.type==='train')local.x=clamp(p.x-mount.g.position.x,-16,16);
  selSlot(0);hvx=hvz=vy=jb=slide=0;swim=false;closeGlide();if(mount.type==='boat')SoundSlots.once('boat_enter',.6,()=>snd('pickup'));else snd('pickup');Logbook.ride(mount.type);
  if(mount.type==='train'){pl.rotation.y=Math.PI/2;yaw=-Math.PI/2;pitch=.18;say('Иди по вагону · F на остановке — выйти')}
  if(mount.type==='boat'){yaw=mount.g.rotation.y+Math.PI;pitch=.31}
  carry(0,0,0);return true
 }
 function carry(dt,dx,dz){
  const p=pl.position,g=mount.g;
  if(mount.type==='train'){
   local.x=clamp(local.x+dx*dt*6,-17.6,17.6);local.z=clamp(local.z+dz*dt*5,-.96,.96);
   p.set(g.position.x+local.x,7.8,g.position.z+local.z);
   if(dx||dz)pl.rotation.y=Math.atan2(dx,dz)
  }else if(mount.type==='cable')p.copy(g.position).y+=.94;
  else{
   const mag=Math.hypot(dx,dz),goal=mag>.05?Math.atan2(dx,dz):g.rotation.y;
   const turn=Math.atan2(Math.sin(goal-g.rotation.y),Math.cos(goal-g.rotation.y));
   g.rotation.y+=clamp(turn,-3.1*dt,3.1*dt);
   const sn=Math.sin(g.rotation.y),cs=Math.cos(g.rotation.y),speed=(k.ShiftLeft||k.ShiftRight?76:58)*Math.min(1,mag)*Math.max(0,Math.cos(turn));
   velocity.lerp(new V(sn*speed,0,cs*speed),1-Math.exp(-dt*3.7));
   const pos=g.position,n=Math.max(1,Math.ceil(velocity.length()*dt/.42));
   for(let i=0;i<n;i++){
    const x=pos.x+velocity.x*dt/n,z=pos.z+velocity.z*dt/n;
    if(!afloat(x,z,sn,cs)){velocity.multiplyScalar(-.08);break}
    pos.x=x;pos.z=z
   }
   g.rotation.z=-clamp(turn,-1,1)*velocity.length()*.003;
   g.rotation.x=-velocity.length()*.0017;
   p.copy(pos);p.y+=.61;pl.rotation.y=g.rotation.y;
   if(speed>5&&Math.random()<.28)burst(pos.x-sn*2.6,.07,pos.z-cs*2.6,0xaeffff,2)
  }
 }
 function stopSlide(){slide=carryTime=0}
 function startSlide(){
  const p=pl.position;if(paused||Battle.ended||Battle.watching||mount||riding||glide||skyd||climb||Pilot.active||swim||zip||inCan||slide||cool>0||stamina<9||p.y-Hs(p.x,p.z,p.y)>.6)return;
  const speed=running?15:10;carryTime=0;slide=1.35;SoundSlots.once("slide");stamina-=9;sx=Math.sin(pl.rotation.y)*speed;sz=Math.cos(pl.rotation.y)*speed;cool=1.65
 }
 function tryClimb(){
  if(paused||riding||glide||skyd||mount||Pilot.active||zip||inCan||climb||swim||stamina<6||Battle.watching)return false;
  const p=pl.position,fx=-Math.sin(yaw),fz=-Math.cos(yaw);
  for(let i=1;i<=6;i++){
   const x=p.x+fx*.32*i,z=p.z+fz*.32*i;
   for(const q of FrontierWorld.boxNear(x,z)){
    if(x<q[0]-.15||x>q[1]+.15||z<q[2]-.15||z>q[3]+.15||q[8]-p.y<.62||q[8]-p.y>6.7||q[7]>p.y+2.1)continue;
    let y=q[8],u=x+fx*.68,v=z+fz*.68;
    if(y-p.y>2.3){
     const top=Hs(u,v,p.y+6.3);if(top>y-.4&&top<p.y+6.8)y=Math.max(y,top);
     else if(y-p.y>4&&top<y-.8)continue
    }
    if(FrontierWorld.boxNear(u,v).some(a=>a!==q&&u>a[0]-.3&&u<a[1]+.3&&v>a[2]-.3&&v<a[3]+.3&&a[8]>y+.25&&a[7]<y+1.8))continue;
    SoundSlots.once("mantle");carryTime=0;climb={a:p.clone(),b:new V(u,y+.06,v),t:0,d:.29+Math.min(1,(y-p.y)/5)*.56};
    pl.rotation.y=Math.atan2(fx,fz);stamina-=6;vy=hvx=hvz=jb=slide=0;return true
   }
  }
  return false
 }
 function pre(dt,dx,dz,L){
  const p=pl.position;transit(dt,p);if(Pilot.active||skyd||glide)slide=carryTime=0;land=Math.max(0,land-dt);reach=Math.max(0,reach-dt);cool=Math.max(0,cool-dt);
  exhaust=Math.max(0,exhaust-dt);
  if(mount){carry(dt,dx,dz);return true}
  if(climb){
   climb.t+=dt;const f=Math.min(1,climb.t/climb.d);
   p.lerpVectors(climb.a,climb.b,sm(.39,1,f));p.y=climb.a.y+(climb.b.y-climb.a.y)*sm(0,.74,f)+.21*Math.sin(Math.PI*f);
   if(f===1){climb=null;land=.21}return true
  }
  const wasSwimming=swim;  swim=!!(!riding&&!glide&&!skyd&&!Pilot.active&&!zip&&!inCan&&p.y<.12&&Hs(p.x,p.z,p.y)<-.5);
  if(swim&&!wasSwimming)SoundSlots.once('water_enter');
  running=!!((k.ShiftLeft||k.ShiftRight||touchRun)&&L>.12&&!slide&&!exhaust&&stamina>0&&!glide&&!skyd&&!riding&&!Pilot.active&&!ads);
  if(running){
   stamina=Math.max(0,stamina-18*dt);if(stamina<=0)exhaust=1.65
  }else stamina=Math.min(100,stamina+dt*(exhaust?8:15));
  if(swim)slide=0;
  return false
 }
 function move(p,dt,dx,dz,L){
  const n=Math.max(1,L);dx/=n;dz/=n;
  if(slide>0){
   slide=Math.max(0,slide-dt);
   const h=(x,z)=>Math.max(Hs(x,z,p.y),-.68);
   const ax=clamp((h(p.x-1,p.z)-h(p.x+1,p.z))*.5,-1,1),az=clamp((h(p.x,p.z-1)-h(p.x,p.z+1))*.5,-1,1);
   sx+=(ax*19+dx*4)*dt;sz+=(az*19+dz*4)*dt;
   const drag=Math.min(Math.exp(-dt*.54),24/Math.max(1,Math.hypot(sx,sz)));sx*=drag;sz*=drag;
   p.x+=sx*dt;p.z+=sz*dt;pl.rotation.y=Math.atan2(sx,sz);
   if(slide===0){carryTime=.34;sx*=.68;sz*=.68}return
  }
  if(carryTime>0){
   carryTime=Math.max(0,carryTime-dt);
   if(skyd||swim)carryTime=0;
   const blend=carryTime/.34;
   p.x+=sx*blend*dt;p.z+=sz*blend*dt;dx*=1-blend;dz*=1-blend
  }
  if(L>.1){
   const speed=skyd?16:swim?(running?9:6.45):ads?4:Rally.windy?17:running?13.5:8;
   p.x+=dx*speed*dt;p.z+=dz*speed*dt;pl.rotation.y=Math.atan2(dx,dz);walk+=dt*12
  }
 }
 function camera(){
  if(!mount)return;
  const p=pl.position,a=mount.type==='train',d=a?1.74:mount.type==='boat'?9+velocity.length()*.04:11;
  cam.position.set(p.x+Math.sin(yaw)*d,p.y+(a?1.68:3.8)+Math.sin(pitch)*d*.72,p.z+Math.cos(yaw)*d);
  if(a)cam.position.y=clamp(cam.position.y,p.y+.6,p.y+3.3);
  cam.lookAt(p.x-Math.sin(yaw)*1.33,p.y+1.18,p.z-Math.cos(yaw)*1.33)
 }
 function pose(actor,t){
  if(glide||skyd||riding||Pilot.active)return;
  const root=actor.root,body=actor.body;
  if(swim){
   root.rotation.x=1.04+.08*Math.sin(t*6);root.position.y=.43+.065*Math.sin(t*6);actor.head.rotation.x=-.71;
   for(const {leg,shin,arm,fore,k} of actor.limbs){
    leg.rotation.x=.42*k*Math.sin(t*8);shin.rotation.x=.37+.32*k*Math.cos(t*8);
    arm.rotation.set(t*4+(k<0?Math.PI:0),0,.47*k);fore.rotation.x=-.55
   }
  }else if(slide){
   root.position.y=-.37;body.rotation.x=-.34;
   for(const {leg,shin,arm,k} of actor.limbs){leg.rotation.x=k<0?-1.32:-2.2;shin.rotation.x=k<0?.28:1.98;arm.rotation.z=.92*k}
  }else if(climb){
   const f=climb.t/climb.d;body.rotation.x=.53*Math.sin(f*Math.PI);
   for(const {arm,fore,leg,shin,k} of actor.limbs){arm.rotation.x=-2.75+1.87*f;fore.rotation.x=-.66;leg.rotation.x=-.86+k*.75*Math.cos(f*9);shin.rotation.x=1.2}
  }else if(land){
   const u=Math.sin(Math.PI*clamp(land/.3,0,1));root.position.y=-.24*u;body.rotation.x+=.45*u;
   for(const l of actor.limbs){l.leg.rotation.x-=.77*u;l.shin.rotation.x+=1.12*u}
  }else if(reach||prog>.01){body.rotation.x=.32;for(const l of actor.limbs){l.arm.rotation.x=-1.37+.18*Math.sin(11*t+l.k);l.fore.rotation.x=-.6}}
  else if(running)body.rotation.x+=.24;
  if(pick&&!swing)pick.visible=sel===0&&!build&&!swim&&!mount&&!climb&&!slide&&!reach&&prog<.01
 }
 function map(c,tc,big){
  c.save();
  function line(a,b,width,color){c.beginPath();c.moveTo(...tc(...a));c.lineTo(...tc(...b));c.strokeStyle=color;c.lineWidth=width;c.stroke()}
  for(const q of HarborWorld.bridges.concat(Trails.spans))line([q.x,q.z],[q.x+q.dx*q.n,q.z+q.dz*q.n],big?3:6,'#f9cf8a');
  for(const q of routes){
   const a=q.stops[0],b=q.stops[q.stops.length-1];line([a[0],a[2]],[b[0],b[2]],3,'#152640');line([a[0],a[2]],[b[0],b[2]],1,'#ffdb93');
   for(const [x,y,z] of q.stops){const [u,v]=tc(x,z);c.fillStyle='#fff2b2';c.fillRect(u-3,v-3,6,6)}
   const [u,v]=tc(q.g.position.x,q.g.position.z);c.fillStyle='#ff6644';c.fillRect(u-5,v-4,10,8)
  }
  for(const q of boats){
   const [u,v]=tc(q.g.position.x,q.g.position.z);c.fillStyle='#c1ffff';c.beginPath();c.moveTo(u,v-4);c.lineTo(u+4,v+4);c.lineTo(u-4,v+4);c.fill()
  }
  c.restore()
 }
 return {build:buildBoats,contact,pre,move,camera,action,check,reset,pose,map,transit,tryClimb,startSlide,stopSlide,boats,hitGround(){land=.3},interact(){reach=.42},get boatSpeed(){return velocity.length()},get mount(){return mount},get swim(){return swim},get stamina(){return stamina},get slide(){return slide},get climbing(){return !!climb}}
})();
