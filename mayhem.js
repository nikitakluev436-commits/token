// Island events and arcade activities.
const Mayhem=(()=>{
 const T=THREE,V=T.Vector3, group=new T.Group(), items=[],bosses=[],fx=[],rides=[];
 const colors=[0x61eaff,0xffc956,0xc979ff,0xff725e],types=['impulse','grapple','balloons','chicken','ice','vortex','ghost','jet','disco','rift'];
 const labels={impulse:'Импульс',grapple:'Крюк',balloons:'Шары',chicken:'Костюм',ice:'Лёд',vortex:'Вихрь',ghost:'Призрак',jet:'Ранец',disco:'Диско',rift:'Разлом'};
 const damaged=new Map();
 let finalAt=0,flight=0,flightKind="",line=null,queue=[],hot=[],bag=[],clock=0,next=18,event=null,ride=null,boost=0,slide=0,phase=0,ui,notice,weather=0,streak=0,lastKills=0,lastKillTime=0;
 const mats=new Map();
 function mesh(parent,geo,c,x,y,z,opacity=1){
  const key=c+'|'+opacity;if(!mats.has(key))mats.set(key,new T.MeshPhongMaterial({color:c,transparent:opacity<1,opacity,side:T.DoubleSide,depthWrite:opacity===1}));
  const m=new T.Mesh(geo,mats.get(key));m.position.set(x,y,z);parent.add(m);return m
 }
 const box=new T.BoxGeometry(1,1,1),ball=new T.IcosahedronGeometry(1,1),ring=new T.TorusGeometry(1,.075,8,36),cone=new T.ConeGeometry(1,1,9);
 function block(p,c,x,y,z,a,b,d){const m=mesh(p,box,c,x,y,z);m.scale.set(a,b,d);return m}
 function orb(p,c,x,y,z,a,b,d){const m=mesh(p,ball,c,x,y,z);m.scale.set(a,b,d);return m}
 function circle(p,c,r,y){const m=mesh(p,ring,c,0,y,0);m.rotation.x=Math.PI/2;m.scale.setScalar(r);return m}
 function puff(p,c,n=18){for(let i=0;i<n;i++){const m=mesh(group,ball,colors[i%4],p.x,p.y+1,p.z);m.scale.setScalar(.12+Math.random()*.22);fx.push({m,v:new V((Math.random()-.5)*9,2+Math.random()*8,(Math.random()-.5)*9),t:0,life:1})}}
 function land(x,z){return Math.max(Hs(x,z),-.5)}
 function spot(near=false){
  for(let i=0;i<100;i++){const p=pl.position,x=near?p.x+(Math.random()-.5)*140:(Math.random()-.5)*2200,z=near?p.z+(Math.random()-.5)*140:(Math.random()-.5)*1450,y=land(x,z);
   if(y>1&&!botPointBlocked(x,z,y)&&!Battle.outside(x,z,12))return new V(x,y,z)
  }return new V(0,land(0,0),0)
 }
 function sayBig(s){if(!notice){notice=document.createElement('div');notice.id='mayhemNotice';document.body.append(notice)}notice.textContent=s;notice.classList.remove('show');void notice.offsetWidth;notice.classList.add('show')}
 function setupUI(){
  if(ui)return;ui=document.createElement('div');ui.id='mayhemBar';document.body.append(ui);
 }
 function refresh(){
  setupUI();ui.innerHTML='';
  bag.forEach((t,i)=>{const b=document.createElement('button');b.textContent=(i+7)+' · '+labels[t];b.onclick=()=>use(i);ui.append(b)});
  const b=document.createElement('button');b.id='mayhemInteract';b.textContent=ride?'F · Сойти':'F · Взаимодействовать';b.hidden=!canInteract();b.onclick=interact;ui.append(b)
 }
 function addItem(t,p){
  const g=new T.Group();g.position.copy(p);group.add(g);
  const c=colors[types.indexOf(t)%4];
  if(t==='balloons'){for(let j=0;j<3;j++){const a=j*2.1;orb(g,c,Math.cos(a)*.34,1.2,Math.sin(a)*.34,.29,.4,.29)}}
  else if(t==='jet'){for(const s of [-1,1]){const m=mesh(g,new T.CylinderGeometry(.18,.22,.92,12),c,s*.28,.72,0);block(g,0x304564,0,.76,0,.45,.55,.25)}}
  else if(t==='grapple'){block(g,0x384967,0,.66,0,.26,.9,.26);const m=mesh(g,ring,c,0,1.12,0);m.scale.setScalar(.34)}
  else if(t==='chicken'){orb(g,0xffe4a4,0,.66,0,.48,.47,.46);orb(g,0xffe6a3,0,1.04,.2,.3,.3,.3);block(g,0xff883d,0,1.01,.47,.21,.15,.2)}
  else if(t==='rift'||t==='vortex'){mesh(g,new T.OctahedronGeometry(.56),c,0,.74,0)}
  else if(t==='disco'){orb(g,c,0,.76,0,.48,.48,.48);circle(g,0xffffff,.4,.77)}
  else orb(g,c,0,.65,0,.46,.46,.46);
  circle(g,0xffdf85,.6,.12);
  const m=mesh(g,ring,0x9cf5ff,0,.65,0);items.push({g,t,pick:false});
 }
 function addRide(kind,p){
  const g=new T.Group();group.add(g);g.position.copy(p);const c=kind==='Мотоцикл'?0xff654d:kind==='Квадроцикл'?0xffbf36:0x4ce4ff;
  block(g,c,0,.55,0,kind==='Квадроцикл'?1.6:.84,.34,2.5);block(g,0x253351,0,.84,-.32,.7,.22,1.12);
  if(kind==='Доска'){circle(g,0x63eaff,.7,.13)}
  else for(const z of [-.92,.92])for(const x of (kind==='Квадроцикл'?[-.72,.72]:[0])){
   const w=mesh(g,new T.CylinderGeometry(.43,.43,.28,12),0x273047,x,.4,z);w.rotation.z=Math.PI/2
  }
  block(g,0xf8dd91,0,1.12,.62,1.1,.12,.12);
  rides.push({g,kind,speed:0,yaw:0,owner:null,vy:0})
 }
 const bossNames=['Механический магнат','Капитан флота','Каменный страж','Ледяной великан','Песчаный червь'];
 function addBoss(p,i){
  const g=new T.Group();g.position.copy(p);group.add(g);const c=colors[i%4];
  orb(g,c,0,2,0,2.1,2.6,1.7);
  if(i===0){for(let j=0;j<8;j++){const a=j*Math.PI/4;block(g,0x78c7e2,Math.cos(a)*1.8,3,Math.sin(a)*1.8,.4,1,.4)}}
  if(i===1){block(g,0x512f64,0,4.15,0,3.6,.38,2.8);block(g,0xffdf83,0,4.55,0,1.3,.45,1.3)}
  if(i===2){for(let j=0;j<4;j++)block(g,0x927a61,(j-1.5)*.8,3.6,0,.65,.8,2.2)}
  if(i===3){for(let j=0;j<6;j++){const a=j*1.05;mesh(g,cone,0xadf5ff,Math.cos(a)*1.6,3.9,Math.sin(a)*1.6)}}
  if(i===4){for(let j=0;j<5;j++){orb(g,0xd19353,0,1.2,-1.5-j*.8,1.4-j*.18,1.3-j*.16,1.25-j*.13)}}
  for(const x of [-2.1,2.1]){orb(g,0x526a89,x,1.7,0,.85,1.65,.85);orb(g,0xffda73,x,3,0,.85,.7,.85)}
  mesh(g,cone,0xffdc77,0,4.7,0);circle(g,0xffdf85,2.5,.15);
  bosses.push({g,hp:100,name:bossNames[i],pulse:0});
 }
 function reset(){
  for(const g of group.children)if(g.userData.pad){const i=PADS.indexOf(g.userData.pad);if(i>=0)PADS.splice(i,1)}
  damaged.clear();group.clear();if(!group.parent)sc.add(group);
  items.length=bosses.length=fx.length=rides.length=bag.length=hot.length=0;
  finalAt=0;document.body.classList.remove("mayhemFinal");clock=0;next=18;event=null;flight=0;flightKind="";line=null;
  queue=['supply','tornado','gravity','meteor','ship','crab','ice','storm','gold'];
  for(let i=queue.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[queue[i],queue[j]]=[queue[j],queue[i]]}
  queue.splice(queue.indexOf('supply'),1);queue.unshift('supply');ride=null;boost=slide=phase=weather=streak=lastKills=lastKillTime=0;
  ui?.remove();ui=null;notice?.remove();notice=null;
  if(gameMode!=='competition')return;
  const sites=[[804,34],[810,163],[-488,-575],[480,-529],[836,452]];
  sites.forEach(([x,z],i)=>{const p=new V(x,land(x,z),z);addBoss(p,i)});
  for(const [x,z] of [[804,34],[810,163],[-488,-575],[836,452]]){
   const p=new V(x,land(x,z),z);hot.push(p);
   for(let j=0;j<3;j++)addItem(['impulse','grapple','jet'][j],new V(x+Math.cos(j*2.1)*12,land(x+Math.cos(j*2.1)*12,z+Math.sin(j*2.1)*12),z+Math.sin(j*2.1)*12))
  }
  for(let i=0;i<36;i++)addItem(types[i%types.length],spot());
  for(const p of hot){
   const g=new T.Group();g.position.copy(p);group.add(g);
   const ramp=block(g,0x5e83bd,0,.65,0,5,.42,7);ramp.rotation.x=-.25;
   for(let j=0;j<4;j++)block(g,0xffcf5b,0,.55+j*.23,-2.6+j*1.6,4.4,.08,.28);
   PADS.push([p.x,p.z,p.y+1.3,38]);g.userData.pad=PADS.at(-1)
  }
  for(let i=0;i<12;i++)addRide(['Мотоцикл','Квадроцикл','Доска'][i%3],spot());
  refresh()
 }
 function canInteract(){
  if(paused||Battle.ended||Battle.watching||gameMode!=='competition')return false;
  return !!ride||rides.some(r=>!r.owner&&r.g.position.distanceTo(pl.position)<5)||
   bosses.some(b=>b.hp>0&&b.g.position.distanceTo(pl.position)<6)||
   (event?.kind==='ship'&&event.g.position.distanceTo(pl.position)<14)
 }
 function interact(){
  if(paused||Battle.ended||Battle.watching)return;
  if(ride){pl.visible=true;ride.owner=null;ride=null;refresh();return}
  if(event?.kind==='ship'&&event.g.position.distanceTo(pl.position)<14){pl.position.copy(event.g.position);pl.position.y+=10;vy=0;skyd=0;reward(pl.position);sayBig('На борту!');return}
  let nearest=null,dist=5;
  for(const r of rides){const d=r.g.position.distanceTo(pl.position);if(!r.owner&&d<dist){nearest=r;dist=d}}
  if(nearest){ride=nearest;ride.owner='player';pl.visible=false;refresh();return}
  for(const b of bosses)if(b.hp>0&&b.g.position.distanceTo(pl.position)<6){bossHit(b);return}
  sayBig('Подойди к транспорту или боссу')
 }
 function reward(p){
  const c=sharedChest();c.g.position.copy(p);c.g.position.x+=2;c.open=false;c.t=0;c.rare=true;c.gold=true;c.inScene=false;
  chests.push(c);indexChest(c);
 }
 function bossHit(b){
  b.hp=Math.max(0,b.hp-20);puff(b.g.position,0xffd65d,10);
  sayBig(b.name+' · '+b.hp+'%');
  if(!b.hp){b.g.visible=false;reward(b.g.position);addItem('rift',b.g.position.clone());addItem('jet',b.g.position.clone().add(new V(2,0,0)));sayBig(b.name+' · награда!')}
 }
 function effect(t,p,bot=null){
  const v=bot?bot.g.position:pl.position;
  if(t==='impulse'||t==='chicken'||t==='balloons'||t==='jet'){
   if(bot){bot.airborne=true;bot.jumpVy=t==='jet'?19:13}
   else{vy=t==='jet'?24:15;skyd=0;hvx+=-Math.sin(yaw)*5;hvz+=-Math.cos(yaw)*5;
    if(t!=='impulse'){flight=t==='jet'?6:t==='balloons'?9:3;flightKind=t}
   }
  }
  if(t==='rift'){
   const dest=spot(true);v.copy(dest);v.y+=55;
   if(bot){bot.airborne=true;bot.jumpVy=0}else{vy=0;skyd=1}
  }
  if(t==='grapple'){
   const d=new V();cam.getWorldDirection(d);v.addScaledVector(d,8);v.y=Math.max(v.y,land(v.x,v.z)+1);
   if(!bot){
   vy=5;hvx=d.x*14;hvz=d.z*14;
   const geo=new T.BufferGeometry().setFromPoints([v.clone().add(new V(0,1.4,0)),v.clone().addScaledVector(d,15)]);
   if(line){group.remove(line);line.geometry.dispose();line.material.dispose()}
   line=new T.Line(geo,new T.LineBasicMaterial({color:0xffdf78}));group.add(line);flight=.6;flightKind='grapple'
  }
  }
  if(t==='ghost'){if(bot){bot.ghostTime=8}else{phase=8;pl.visible=false}}
  if(t==='ice'){for(const b of competitors)if(b.alive&&b.g.position.distanceTo(v)<15)b.iceTime=6;slide=6}
  if(!bot&&(t==='vortex'||t==='disco'))Spectacle.trigger(t==='vortex'?'tornado':'disco',v,true);
  puff(v,0x6beaff,12)
 }
 function use(i){
  if(paused||Battle.ended||Battle.watching||!bag[i])return;
  const t=bag.splice(i,1)[0];effect(t,pl.position.clone());refresh()
 }
 function makeEvent(kind,p=spot(true)){
  const mapped=({vortex:'tornado',gravity:'rift',gold:'supply'})[kind]||kind;
  if(['disco','tornado','meteor','supply','rift','crab','ice'].includes(mapped))return Spectacle.trigger(mapped,p,true);
  if(kind==='ship')return Tides2.trigger('ghost');
  if(kind==='storm')Tides2.trigger('storm');
  if(event){group.remove(event.g);event=null}
  const g=new T.Group();group.add(g);g.position.copy(p);event={kind,g,p:p.clone(),age:0,hit:0};
  if(kind==='tornado'||kind==='vortex'){
   for(let j=0;j<18;j++){const r=.8+j*.21;circle(g,j%2?0x77ddeb:0x7987d5,r,j*.55+.3)}
  }else if(kind==='supply'||kind==='gold'){
   block(g,0xffc741,0,1,0,2.2,2,2.2);block(g,0x804f26,0,2,0,2.3,.23,2.3);
   const canopy=mesh(g,new T.SphereGeometry(4,18,8,0,Math.PI*2,0,Math.PI/2),0xff785b,0,11,0);
   for(let j=0;j<8;j++){const a=j*Math.PI/4,dx=Math.cos(a),dz=Math.sin(a);
    const cord=block(g,0xffe5af,dx*2.5,6,dz*2.5,.045,10.7,.045);
    cord.quaternion.setFromUnitVectors(new V(0,1,0),new V(dx*3,9,dz*3).normalize())
   }circle(g,0xffe477,3,.2)
  }else if(kind==='ship'){
   block(g,0x94562d,0,8,0,5,2,12);block(g,0x9f6236,0,12,0,.3,9,.3);
   block(g,0xffdf92,0,14,0,5,4,.16)
  }else if(kind==='crab'){
   orb(g,0xf65c43,0,3,0,5,3,4);
   for(const s of [-1,1])for(let j=0;j<3;j++){const m=block(g,0xe84e32,s*(4+j*.8),1,j*2-2,3,.7,.7);m.rotation.z=s*.45}
  }else if(kind==='meteor'){
   orb(g,0xff743a,0,32,0,2.4,2.4,2.4);circle(g,0xffb94c,4,.2)
  }else if(kind==='ice'||kind==='gravity'||kind==='storm'||kind==='disco'){
   for(let j=0;j<14;j++){const a=j*2.4;orb(g,colors[j%4],Math.cos(a)*5,2+j*.4,Math.sin(a)*5,.28,.28,.28)}
  }
  sayBig(({tornado:'Торнадо на острове!',supply:'Поставка приближается!',gold:'Золотой сундук!',ship:'Летающий корабль!',crab:'Краб разрушает город!',meteor:'Метеорит!',ice:'Ледяной остров!',gravity:'Низкая гравитация!',storm:'Гроза!',vortex:'Вихрь!',disco:'Диско!'})[kind]||kind)
 }
 function tick(dt){
  if(gameMode!=='competition'||paused||Battle.ended||Battle.watching)return;
  clock+=dt;
  const action=ui?.querySelector('#mayhemInteract');
  if(action){action.hidden=!canInteract();action.textContent=ride?'F · Сойти':'F · Взаимодействовать'}
  for(const [c,d] of damaged){
   if(!c.parent){damaged.delete(c);continue}
   d.t-=dt;
   if(d.hp<50&&d.t<=0&&c.position.distanceToSquared(pl.position)<900){
    d.t=.35;const m=mesh(group,ball,0x536176,c.position.x,c.position.y+1.5,c.position.z);
    m.scale.setScalar(.28);fx.push({m,v:new V(0,1.7,0),t:0,life:.8})
   }
  }
  if(flight>0){
   flight=Math.max(0,flight-dt);
   if(flightKind==='jet'&&(k.Space||k.ShiftLeft))vy=Math.min(12,vy+35*dt);
   if(flightKind==='balloons')vy=Math.max(-2,vy);
   if(flightKind==='chicken')vy=Math.max(-13,vy);
   if(!flight&&line){group.remove(line);line.geometry.dispose();line.material.dispose();line=null}
  }
  phase=Math.max(0,phase-dt);slide=Math.max(0,slide-dt);
  if(!phase&&pl.visible===false&&!ride&&!ads&&!glide&&!Pilot.active&&!Travel.mount&&!riding)pl.visible=true;
  if(phase>0&&!ride&&!Pilot.active)pl.visible=false;
  for(const it of items){
   if(it.pick)continue;it.g.rotation.y+=dt;it.g.position.y+=Math.sin(clock*3+it.g.id)*dt*.45;
   if(it.g.position.distanceTo(pl.position)<1.65&&bag.length<4){bag.push(it.t);it.pick=true;it.g.visible=false;refresh()}
  }
  for(const b of bosses)if(b.hp>0){b.g.rotation.y+=dt*.15;b.pulse+=dt;
   if(b.pulse>7&&b.g.position.distanceTo(pl.position)<9){b.pulse=0;vy=7; pPulse(b.g.position)}
  }
  if(event){
   const e=event;e.age+=dt;const g=e.g,p=e.p;
   if(e.kind==='ship'&&e.age>=8){g.position.x=p.x+Math.sin((e.age-8)*.09)*16}

   if(e.kind==='tornado'||e.kind==='vortex'){
    g.rotation.y+=dt*2;g.position.x=p.x+Math.sin(e.age*.17)*12;
    for(const q of [pl.position,...competitors.filter(b=>b.alive&&b.active).map(b=>b.g.position)]){
     const d=Math.hypot(q.x-g.position.x,q.z-g.position.z);
     if(d<13&&d>.2){q.x+=(g.position.x-q.x)*dt*.7;q.z+=(g.position.z-q.z)*dt*.7;if(q===pl.position&&d<6)vy=Math.max(vy,12)}
    }
    for(const r of rides)if(r.g.position.distanceTo(g.position)<12&&r!==ride)r.g.position.y=land(r.g.position.x,r.g.position.z)+Math.abs(Math.sin(e.age*3))*4
   }
   if(e.kind==='supply'||e.kind==='ship'||e.kind==='meteor'){
    if(e.age<8)g.position.y=p.y+(8-e.age)*3;
    if(e.age>=8&&!e.hit){e.hit=1;puff(p,0xffcc55,28);reward(p);addItem('rift',p.clone());addItem('jet',p.clone().add(new V(2,0,0)))}
   }
   if(e.kind==='crab'){
    g.position.x=p.x+Math.sin(e.age*.27)*16;
    if(Math.floor(e.age/2)!==Math.floor((e.age-dt)/2)){
     pPulse(g.position);Scenery.area(g.position.x,g.position.z,6,55,g.position)
    }
   }
   if(e.kind==='gravity'){vy=Math.max(vy,-5)}
   if(e.kind==='disco'&&e.age<12){
    if(pl.position.distanceTo(g.position)<18)pl.rotation.y+=dt*5;
    for(const b of competitors)if(b.alive&&b.g.position.distanceTo(g.position)<18)b.g.rotation.y+=dt*5
   }
   if(e.kind==='ice'){slide=1;hvx*=Math.exp(dt*.22);hvz*=Math.exp(dt*.22)}
   if(e.kind==='storm'&&Math.random()<dt*.2){puff(pl.position,0xa6dbff,4);shake=Math.max(shake,.12)}
   if(e.kind==='ice'&&slide>0){hvx*=1.01;hvz*=1.01}
   if(e.age>35){group.remove(g);event=null}
  }
  for(const b of competitors)if(b.alive&&b.active&&b.state!=='dropping'){
   b.chaosTimer=(b.chaosTimer||0)-dt;b.iceTime=Math.max(0,(b.iceTime||0)-dt);
   if(b.chaosTimer<=0){
    b.chaosTimer=18+(b.id%13);
    if(!b.chaosItem)b.chaosItem=types[b.id%types.length];
    else if(b.recentDamage>0||b.id%3===0){effect(b.chaosItem,b.g.position.clone(),b);b.chaosItem=null}
   }
   if(b.iceTime>0){b.moveVX*=1.01;b.moveVZ*=1.01}
  }
  if(botKills>lastKills){streak=clock-lastKillTime<25?streak+botKills-lastKills:botKills-lastKills;lastKillTime=clock;lastKills=botKills;sayBig('Серия устранений ×'+streak)}
  const alive=competitors.filter(b=>b.alive).length+1;
  for(const n of [50,25,10,5])if(alive<=n&&!(weather&(1<<n%16))){weather|=1<<n%16;sayBig('Осталось '+MatchDisplay.count(alive-1)+' соперников')}
  for(let i=fx.length-1;i>=0;i--){const f=fx[i];f.t+=dt;f.m.position.addScaledVector(f.v,dt);f.v.y-=13*dt;f.m.scale.setScalar(.22*Math.max(0,1-f.t/f.life));if(f.t>=f.life){group.remove(f.m);fx.splice(i,1)}}
 }
 function bot(b,dt){
  if(!b.active||!b.alive||b.car)return false;
  if(b.chaosRide){
   const r=b.chaosRide,p=r.g.position,t=Battle.nextZone;
   if(b.recentDamage>.3||b.rideTime>18||Math.hypot(p.x-t.x,p.z-t.z)<12){
    r.owner=null;b.chaosRide=null;b.g.position.copy(p);b.g.position.y=land(p.x,p.z);b.goal=null;return false
   }
   const a=Math.atan2(t.x-p.x,t.z-p.z),d=Math.atan2(Math.sin(a-r.yaw),Math.cos(a-r.yaw));
   r.yaw+=Math.max(-dt*3,Math.min(dt*3,d));
   const x=p.x+Math.sin(r.yaw)*24*dt,z=p.z+Math.cos(r.yaw)*24*dt,y=land(x,z);
   if(botPointBlocked(x,z,y)||Math.abs(y-p.y)>1.7){r.owner=null;b.chaosRide=null;b.goal=null;return false}
   p.set(x,y,z);r.g.rotation.y=r.yaw;b.g.position.copy(p);b.g.rotation.y=r.yaw;b.rideTime+=dt;return true
  }
  if(b.hasBlaster&&b.id%7===0&&competitionClock>(b.rideAt||0)&&!b.recentDamage){
   b.rideAt=competitionClock+20;
   const r=rides.find(r=>!r.owner&&r.g.position.distanceToSquared(b.g.position)<16);
   if(r){r.owner=b.id;b.chaosRide=r;b.rideTime=0;botReleaseGoal(b);return true}
  }
  const p=b.g.position;
  for(const it of items){
   if(it.pick||it.g.position.distanceToSquared(p)>2.8)continue;
   if(b.chaosItem)break;
   b.chaosItem=it.t;it.pick=true;it.g.visible=false;break
  }
  if(b.chaosItem&&b.recentDamage>.1&&Math.random()<dt*.5){
   effect(b.chaosItem,p.clone(),b);b.chaosItem=null
  }
  if(!b.chaosItem&&!b.recentDamage&&competitionClock>(b.itemSeekAt||0)){
   b.itemSeekAt=competitionClock+5;
   const near=items.find(it=>!it.pick&&it.g.position.distanceToSquared(p)<225);
   if(near&&!b.goal)botSetGoal(b,near.g.position.x,near.g.position.z,null,true)
  }
  const targetEvent=Spectacle.target;
  if(targetEvent&&['supply','meteor'].includes(targetEvent.kind)&&targetEvent.age<22){
   const d=p.distanceTo(targetEvent.p);
   if(d<95&&d>5&&!(b.recentDamage>0)&&(!b.eventGoal||b.eventGoal!==targetEvent.id)){
    b.eventGoal=targetEvent.id;botSetGoal(b,targetEvent.p.x+Math.sin(b.id*2.4)*4,targetEvent.p.z+Math.cos(b.id*2.4)*4,null,true);
   }
   if(b.eventGoal===targetEvent.id&&b.goal&&!b.goalFailed&&d>5&&d<95&&!b.recentDamage){
    botMove(b,dt,6.4);if(!b.airborne)botPlay(b,'Run_swordRight');return true
   }
  }
  if(!b.hasBlaster&&competitionClock>25&&b.id%5===0&&!b.goal){
   const p0=hot[b.id%hot.length];if(p0&&p.distanceTo(p0)>28&&Math.random()<dt*.2)botSetGoal(b,p0.x,p0.z,null,true)
  }
  return false
 }
 function hit(){
  if(gameMode!=='competition')return false;
  const p=pl.position,dx=Math.sin(pl.rotation.y),dz=Math.cos(pl.rotation.y);
  const b=bosses.find(q=>q.hp>0&&q.g.position.distanceTo(p)<5.8&&
    (q.g.position.x-p.x)*dx+(q.g.position.z-p.z)*dz>-.3);
  if(!b)return false;bossHit(b);return true
 }
 function map(ctx,tc,big){
  ctx.save();ctx.fillStyle='#ffce58';ctx.strokeStyle='#5b2689';ctx.lineWidth=2;
  for(const p of hot){const [x,y]=tc(p.x,p.z);ctx.beginPath();ctx.arc(x,y,big?5:3,0,Math.PI*2);ctx.fill();ctx.stroke()}
  if(event){const [x,y]=tc(event.p.x,event.p.z);ctx.fillStyle='#ff55b5';ctx.beginPath();ctx.arc(x,y,big?7:4,0,Math.PI*2);ctx.fill();ctx.stroke()}
  ctx.restore()
 }
 function finalMoment(){
  if(!finalAt){finalAt=performance.now();document.body.classList.add('mayhemFinal');return false}
  if(performance.now()-finalAt<1200)return false;
  document.body.classList.remove('mayhemFinal');return true
 }
 function carImpact(c,speed){
  if(gameMode!=='competition'||speed<9)return;
  const hp=Math.max(0,(damaged.get(c)?.hp??100)-speed*.7);
  damaged.set(c,{hp,t:0});puff(c.position,0xffad54,6);
 }
 function pPulse(p){puff(p,0xff9955,8)}
 function moveRide(r,dt,dx,dz,fast){
  const p=r.g.position,gas=Math.min(1,Math.hypot(dx,dz));
  if(gas>.05){const target=Math.atan2(dx,dz),d=Math.atan2(Math.sin(target-r.yaw),Math.cos(target-r.yaw));r.yaw+=Math.max(-dt*4,Math.min(dt*4,d))}
  const max=(r.kind==='Доска'?32:r.kind==='Мотоцикл'?44:34)*(fast?1.45:1);
  r.speed+=((gas*max)-r.speed)*Math.min(1,dt*3);
  const steps=Math.max(1,Math.ceil(r.speed*dt/.35));
  for(let i=0;i<steps;i++){
   const x=p.x+Math.sin(r.yaw)*r.speed*dt/steps,z=p.z+Math.cos(r.yaw)*r.speed*dt/steps,y=land(x,z);
   if(botPointBlocked(x,z,y)||y-p.y>1.3){r.speed=0;break}
   p.x=x;p.z=z;
   if(PADS.some(([u,v,h])=>Math.hypot(x-u,z-v)<2.4&&Math.abs(p.y-h)<2.4)&&r.vy<=0)r.vy=18;
   if(r.vy||p.y>y+.1){p.y+=r.vy*dt/steps;r.vy-=22*dt/steps;if(p.y<=y){p.y=y;r.vy=0;puff(p,0xffdb81,5)}}
   else p.y=y
  }
  r.g.rotation.y=r.yaw;
  r.g.rotation.z=r.vy>0?Math.sin(clock*9)*.13:0
 }
 function drive(dt,dx,dz){
  if(!ride)return false;
  const r=ride;moveRide(r,dt,dx,dz,!!(k.ShiftLeft||k.ShiftRight));
  const p=r.g.position;pl.position.copy(p);pl.position.y+=1;return true
 }
 function camera(){if(!ride)return;const p=pl.position,a=ride.yaw;cam.position.set(p.x-Math.sin(a)*7,p.y+3.5,p.z-Math.cos(a)*7);cam.lookAt(p.x,p.y+.6,p.z)}
 document.addEventListener('keydown',e=>{
  if(e.repeat||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||!ui)return;
  
  const i=['Digit7','Digit8','Digit9','Digit0'].indexOf(e.code);if(i>=0)use(i)
 });
 return {reset,tick,bot,hit,map,carImpact,finalMoment,get slow(){return !!finalAt&&performance.now()-finalAt<1200},trigger:makeEvent,drive,camera,interact,canInteract,get riding(){return !!ride},get ghost(){return phase>0},get gravity(){return event?.kind==='gravity'}}
})();
