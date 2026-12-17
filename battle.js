// Match rules, the storm and non-damaging shield supplies.
const Battle=(()=>{
 const waits=[42,35,29,24,19,15,12,9],dur=[65,57,49,42,35,29,23,18],radii=[850,540,330,185,90,32,8,0];
 let phase=0,clock=0,timer=0,shrinking=false,ended=false,damageClock=0,wall=null,hud=null,result=null;
 let center={x:0,z:0},from={x:0,z:0,r:1250},to={x:0,z:0,r:1250},radius=1250,targets=[];
 let watching=false,target=null,bar,transition=null,resultTimer=0;
 function ui(){
  if(hud)return;
  hud=document.createElement('div');hud.id='stormHud';document.body.append(hud);
  result=document.createElement('div');result.id='matchResult';result.className='hide';
  result.innerHTML='<div class="result-rays"></div><div class="result-confetti" aria-hidden="true"></div><div class="result-panel"><div class="result-kicker"></div><div class="result-badge"></div><h1></h1><div class="result-stats"></div><div class="result-extra"></div><div class="result-actions"><button class="result-watch">Наблюдать</button><button class="result-replay">Новый матч</button><button class="result-port">В порт</button></div></div>';
  const confetti=result.querySelector('.result-confetti');
  for(let i=0;i<60;i++){
   const p=document.createElement('i');
   p.style.cssText='--x:'+((i*37.7)%100)+'%;--delay:'+((i*0.073)%2.3)+'s;--duration:'+(2.8+(i%7)*.25)+'s;--drift:'+((i%2?1:-1)*(30+i%6*18))+'px;--color:'+['#ffdc66','#fff3aa','#62e7ef','#f88bd3'][i%4];
   confetti.append(p)
  }
  document.body.append(result);
  transition=document.createElement('div');transition.id='eliminationScene';transition.className='hide';
  transition.setAttribute('aria-live','polite');
  transition.innerHTML='<div class="elim-vignette"></div><div class="elim-flare"></div><div class="elim-ring"></div><div class="elim-orb"><i></i><i></i><i></i><i></i></div><div class="elim-caption"><small>МАТЧ ОКОНЧЕН</small><strong>ВЫБЫВАНИЕ</strong><span></span></div>';
  document.body.append(transition);
  bar=document.createElement('div');bar.id='watchBar';bar.hidden=true;
  bar.innerHTML='<button aria-label="Предыдущий">◀</button><span></span><button aria-label="Следующий">▶</button><button>Итоги</button>';document.body.append(bar);
  bar.children[0].onclick=()=>follow(-1);bar.children[2].onclick=()=>follow(1);bar.children[3].onclick=()=>stopWatch(false);
  result.querySelector('.result-watch').onclick=()=>{
   if(watching||!ended)return;
   watching=true;paused=ended=riding=false;pl.visible=false;bar.hidden=hud.hidden=false;wall.visible=true;hide();
   document.body.classList.add('observing');AtlasMenu.close();
   for(const b of competitors){b.cachedThreat=null;if(b.targetMemory?.kind==='player')b.targetMemory=null;b.think=0}
   cam.fov=60;cam.updateProjectionMatrix();
   follow(1)
  };
  result.querySelector('.result-replay').onclick=()=>{queueRace(gameMode,()=>start(gameMode))};
  result.querySelector('.result-port').onclick=()=>Finale.port();
 }
 function clearWatch(){
  watching=false;target=null;bar.hidden=true;document.body.classList.remove('observing')
 }
 function stopWatch(final){
  if(final){
   const last=competitors.find(b=>b.alive);
   result.querySelector('.result-kicker').textContent=last?'ПОБЕДИЛ '+BOT_LABELS[last.id-1]:'ШТОРМ ЗАВЕРШИЛ МАТЧ';
   result.querySelector('.result-watch').hidden=true
  }
  clearWatch();ended=paused=true;hud.hidden=true;wall.visible=false;Finale.summary(result)
 }
 function follow(dir){
  const active=competitors.filter(b=>b.alive&&b.active);
  if(!active.length){const b=competitors.find(b=>b.alive);if(!b)return stopWatch(true);beginBotDrop(b);active.push(b)}
  const i=active.indexOf(target);target=active[i<0?0:(i+dir+active.length)%active.length]
 }
 function spectateFrame(dt,n){
  if(!target?.alive)follow(1);if(!watching)return;
  step(dt);if(!watching)return;
  if(BUS?.on){
   BUS.t+=dt*38;BUS.p.copy(BUS.a).addScaledVector(BUS.d,BUS.t);BUS.p.y=240;
   BUS.g.position.copy(BUS.p);BUS.prop.rotation.z+=dt*9;
   if(BUS.t>BUS.len+120)BUS.on=false;BUS.g.visible=BUS.on&&BUS.p.distanceToSquared(target.g.position)<50000
  }
  updateCompetitors(dt);updateBotShots(dt);
  if(!target.alive)follow(1);if(!watching)return;
  for(const f of FOES)f.g.visible=!f.dead&&f.g.position.distanceToSquared(target.g.position)<28900;
  const p=BotMotion.position(target),a=target.g.rotation.y,d=target.car?11:6;
  const x=p.x-Math.sin(a)*d,z=p.z-Math.cos(a)*d;
  cam.position.set(x,Math.max(H(x,z)+.5,p.y+3.4),z);const eye=p.clone();eye.y+=1.2;cam.lookAt(eye);Districts.cameraAvoid(cam,eye);
  bar.children[1].textContent=BOT_LABELS[target.id-1]+' · '+Math.ceil(target.hp)+' ♥ · Соперники '+MatchDisplay.count(competitors.filter(b=>b.alive).length);
  Travel.transit(dt,p);for(const c of Rally.cars)c.visible=c.position.distanceToSquared(p)<44100;
  for(const [m,b] of sectors)m.visible=b.distanceToPoint(p)<(window.gameQuality?.()==="high"?2250:430);
  Districts.tick(cam);FrontierWorld.tick(cam,dt);Meadow.tick(cam.position);HarborWorld.tick(cam.position);streamChests(cam,dt);
  for(const l of LOOT){l.g.visible=l.g.position.distanceToSquared(p)<14400;l.k=Math.min(1,l.k+dt*2.2);l.g.position.set(l.x,l.y,l.z)}
  dl.position.set(p.x+30,p.y+60,p.z+20);dl.target.position.copy(p);
  sky.position.copy(cam.position);WorldAudio.update();BotMotion.render(()=>ren.render(sc,cam))
 }
 function plan(){
  let x=0,z=0,r=1250;targets=[];
  for(const next of radii){
   let u=x,v=z;
   for(let i=0;i<120;i++){
    const a=Math.random()*Math.PI*2,d=Math.sqrt(Math.random())*(r-next)*.75,xx=x+Math.cos(a)*d,zz=z+Math.sin(a)*d;
    if(H(xx,zz)>2&&Math.abs(xx)<1150&&Math.abs(zz)<760){u=xx;v=zz;break}
   }
   targets.push({x:u,z:v,r:next});x=u;z=v;r=next
  }
 }
 function makeWall(){
  if(wall)return;
  const T=THREE,cv=document.createElement('canvas');cv.width=128;cv.height=256;const c=cv.getContext('2d');
  const grad=c.createLinearGradient(0,0,0,256);
  grad.addColorStop(0,'rgba(79,63,255,0)');grad.addColorStop(.22,'rgba(110,82,255,.28)');
  grad.addColorStop(.72,'rgba(70,65,255,.34)');grad.addColorStop(.98,'rgba(130,151,255,.78)');grad.addColorStop(1,'rgba(185,211,255,.12)');
  c.fillStyle=grad;c.fillRect(0,0,128,256);c.strokeStyle='rgba(162,185,255,.19)';c.lineWidth=2;
  for(let x=-256;x<256;x+=22){c.beginPath();c.moveTo(x,0);c.lineTo(x+256,256);c.stroke()}
  const tex=new T.CanvasTexture(cv);tex.wrapS=T.RepeatWrapping;
  const m=new T.MeshBasicMaterial({map:tex,transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,fog:false});
  wall=new T.Mesh(new T.CylinderGeometry(1,1,1,128,1,true),m);wall.renderOrder=3;sc.add(wall)
 }
 function reset(){
  ui();clearWatch();ended=false;phase=0;clock=timer=damageClock=0;shrinking=false;radius=1250;center={x:0,z:0};
  from={x:0,z:0,r:1250};to={...from};plan();hide();Survival.reset();makeWall();
  wall.visible=gameMode==='competition';hud.hidden=gameMode!=='competition';paintWall()
 }
 function paintWall(){
  if(!wall)return;wall.position.set(center.x,72,center.z);wall.scale.set(Math.max(.01,radius),220,Math.max(.01,radius));
  wall.material.map.repeat.x=Math.max(8,radius/13)
 }
 function hide(){Finale.clear();clearTimeout(resultTimer);document.body.classList.remove('elimination-active');if(transition)transition.classList.add('hide');if(result)result.classList.add('hide')}
 function leave(){Spectacle.clear();window.MatchMusic?.reset();SoundSlots.stop();WorldAudio.clear();if(bar)clearWatch();AtlasMenu.close();Travel.reset();hide();if(hud)hud.hidden=true;if(wall)wall.visible=false;ended=true}
 function outside(x,z,margin=0){return Math.hypot(x-center.x,z-center.z)>radius-margin}
 function step(dt){
  if(ended||paused)return;Survival.step(dt);Tides2.step(dt,watching?target.g.position:pl.position);if(!watching)Logbook.tick(dt);
  if(gameMode!=='competition')return;
  clock+=dt;timer+=dt;
  if(phase<radii.length){
   if(!shrinking&&timer>=waits[phase]){
    timer=0;shrinking=true;from={...center,r:radius};to=targets[phase]
   }else if(shrinking){
    const t=Math.min(1,timer/dur[phase]);center.x=from.x+(to.x-from.x)*t;center.z=from.z+(to.z-from.z)*t;radius=from.r+(to.r-from.r)*t;
    if(t>=1){phase++;timer=0;shrinking=false}
   }
  }
  paintWall();if(wall)wall.material.map.offset.x=clock*.015;
  const left=phase<radii.length?Math.max(0,(shrinking?dur[phase]:waits[phase])-timer):0;
  const mm=Math.floor(Math.ceil(left)/60),ss=String(Math.ceil(left)%60).padStart(2,'0'),danger=watching?outside(target.g.position.x,target.g.position.z):outside(pl.position.x,pl.position.z);
  hud.textContent='◉ '+(danger?'ВНЕ ЗОНЫ':shrinking?'Зона сужается':'Зона')+' · '+mm+':'+ss;
  hud.classList.toggle('danger',danger);
  damageClock+=dt;
  if(damageClock>=1){
   damageClock-=1;const d=Math.round(2+phase*1.7);
   if(danger&&!riding&&!watching)hurt(d,true);
   for(const b of competitors)if(b.alive&&b.active&&b.state!=='dropping'&&outside(b.g.position.x,b.g.position.z))hitBot(b,d,'storm')
  }
  if(watching){if(competitors.filter(b=>b.alive).length<=1)stopWatch(true);return}
  if(!ended&&competitors.length&&competitors.every(b=>!b.alive)&&Mayhem.finalMoment())finish(true)
 }
 function driveBot(b,dt){
  return gameMode==='competition'&&Crew.storm(b,dt,{...center,r:radius},targets[phase]||{...center,r:radius},phase<radii.length?Math.max(0,(shrinking?0:waits[phase])+dur[phase]-timer):0)
 }
 function map(ctx,tc){
  if(gameMode!=='competition'||ended)return;
  const next=targets[phase];
  if(next){
   const [a,b]=tc(next.x,next.z),[c]=tc(next.x+next.r,next.z),[,d]=tc(next.x,next.z+next.r);
   ctx.save();ctx.strokeStyle='#fffee2';ctx.lineWidth=2;ctx.setLineDash([6,5]);ctx.beginPath();
   ctx.ellipse(a,b,Math.abs(c-a),Math.abs(d-b),0,0,Math.PI*2);ctx.stroke();
   if(Math.hypot(pl.position.x-next.x,pl.position.z-next.z)>next.r){
    ctx.beginPath();ctx.moveTo(...tc(pl.position.x,pl.position.z));ctx.lineTo(a,b);ctx.stroke()
   }
   ctx.restore()
  }
  const [x,y]=tc(center.x,center.z),[u]=tc(center.x+radius,center.z),[,v]=tc(center.x,center.z+radius);
  ctx.save();ctx.strokeStyle='#b3a2ff';ctx.lineWidth=2.5;ctx.beginPath();ctx.ellipse(x,y,Math.abs(u-x),Math.abs(v-y),0,0,Math.PI*2);ctx.stroke();ctx.restore()
 }
 function finish(won){
  if(ended||watching)return;Spectacle.clear();AtlasMenu.close();ended=true;paused=true;window.MatchMusic?.reset();try{document.exitPointerLock?.()}catch{}
  ui();const alive=competitors.filter(b=>b.alive).length,place=won?1:MatchDisplay.place(alive+1);
  const awards=Logbook.complete(place);
  result.querySelector('.result-extra').textContent=Math.floor(Logbook.seconds/60)+' мин '+Math.floor(Logbook.seconds%60)+' с'+(awards?' · Новые награды — '+awards:'');
  result.querySelector('.result-watch').hidden=won||alive<2||gameMode!=='competition';
  result.classList.toggle('victory',won);
  result.dataset.place=gameMode==='competition'&&place<=3?String(place):'other';
  result.querySelector('.result-kicker').textContent=won?'КОРОЛЕВСКАЯ ПОБЕДА':gameMode==='competition'&&place<=3?'ПОПАДАНИЕ В ТОП-3':'МАТЧ ЗАВЕРШЁН';
  result.querySelector('.result-badge').textContent=gameMode==='competition'&&place<=3?String(place):'◆';
  result.querySelector('h1').textContent=gameMode==='competition'?'#'+place+' место': 'Выбывание';
  result.querySelector('.result-stats').innerHTML='<span>Устранено <b>'+botKills+'</b></span><span>Сундуки <b>'+opened+'</b></span><span>Монеты <b>'+Logbook.earned+'</b></span>';
  hud.hidden=true;if(wall)wall.visible=false;
  transition.querySelector('span').textContent=gameMode==='competition'?'МЕСТО  #'+place:'';
  if(gameMode==='competition'&&place<=3){Finale.rank(place,result);return}
  SoundSlots.once('eliminated');transition.classList.remove('hide');document.body.classList.add('elimination-active');
  const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  resultTimer=setTimeout(()=>{transition.classList.add('hide');document.body.classList.remove('elimination-active');Finale.summary(result)},reduced?350:2100)
 }
 return {spectateFrame,get watching(){return watching},get nextZone(){return targets[phase]||{...center,r:radius}},reset,step,driveBot,map,finish,hide,leave,outside,get ended(){return ended},get zone(){return {...center,r:radius,phase}}}
})();

const Survival=(()=>{
 let shield=0,fx=[],hud=null;
 const T=THREE;
 function release(g){
  sc.remove(g);const geos=new Set(),mats=new Set();
  g.traverse(o=>{if(o.geometry)geos.add(o.geometry);if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material])mats.add(m)});
  for(const g of geos)g.dispose();for(const m of mats)m.dispose()
 }
 function reset(){shield=0;for(const f of fx)release(f.g);fx=[];updateHud()}
 function updateHud(){
  if(!hud){hud=document.createElement('div');hud.id='shieldHud';document.body.append(hud)}
  hud.hidden=shield<=0;hud.textContent='◈ Щит '+Math.round(shield)
 }
 function absorb(d){const used=Math.min(shield,d);shield-=used;updateHud();return d-used}
 function grant(n){shield=Math.min(100,shield+n);updateHud()}
 function model(g,t){
  const mat=new T.MeshStandardMaterial({color:0x40d9f2,emissive:0x07394a,roughness:.28,metalness:.16}),gold=new T.MeshStandardMaterial({color:0xffcc63,roughness:.3,metalness:.3});
  const add=(geo,m,x,y,z)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);g.add(o);return o};
  if(t==='shield'){
   const vial=add(new T.SphereGeometry(.36,16,12),mat,0,0,0);vial.scale.y=1.28;
   add(new T.CylinderGeometry(.15,.19,.27,12),mat,0,.38,0);add(new T.CylinderGeometry(.18,.18,.12,12),gold,0,.54,0)
  }else{
   add(new T.IcosahedronGeometry(.38,1),mat,0,0,0);
   const ring=add(new T.TorusGeometry(.39,.055,6,20),gold,0,0,0);ring.rotation.x=Math.PI/2;
   add(new T.OctahedronGeometry(.13),gold,0,.41,0)
  }
 }
 function consume(t){
  if(t==='shield'){
   if(shield>=100){say('Щит полный');return}
   SoundSlots.once("shield_drink");grant(50);const p=pl.position;burst(p.x,p.y+1,p.z,0x49deff,16);say('Щит +50')
  }else{
   const g=new T.Group();model(g,'ward');const p=pl.position.clone();p.y+=1.3;g.position.copy(p);sc.add(g);
   const dir=new T.Vector3();cam.getWorldDirection(dir);const end=p.clone().addScaledVector(dir,4.2);
   end.y=Math.max(Hs(end.x,end.z,pl.position.y+1)+.2,end.y-1.4);
   SoundSlots.once('shield_throw');fx.push({g,start:p,end,t:0,kind:'flight'});say('Сфера щита')
  }
  INV[sel]=null;selSlot(0)
 }
 function dome(p){
  const g=new T.Group();g.position.copy(p);
  const mat=new T.MeshBasicMaterial({color:0x55dfff,wireframe:true,transparent:true,opacity:.4,depthWrite:false});
  g.add(new T.Mesh(new T.SphereGeometry(4,20,12,0,Math.PI*2,0,Math.PI/2),mat));sc.add(g);
  SoundSlots.world('shield_dome',p,.76);fx.push({g,t:0,kind:'dome',mat});
  if(pl.position.distanceTo(p)<5)grant(35);
  for(const b of competitors)if(b.alive&&b.g.position.distanceTo(p)<5)b.shield=Math.min(100,(b.shield||0)+35)
 }
 function step(dt){
  for(let i=fx.length-1;i>=0;i--){
   const f=fx[i];f.t+=dt;
   if(f.kind==='flight'){
    const a=Math.min(1,f.t/.55);f.g.position.lerpVectors(f.start,f.end,a);f.g.position.y+=Math.sin(a*Math.PI)*1.3;f.g.rotation.z+=dt*9;
    if(a>=1){release(f.g);fx.splice(i,1);dome(f.end)}
   }else{
    f.mat.opacity=.38*Math.min(1,(9-f.t)/2);
    if(f.t>=9){release(f.g);fx.splice(i,1)}
   }
  }
 }
 return {reset,model,consume,step,absorb,grant,get shield(){return shield}}
})();
