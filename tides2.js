const Tides2=(()=>{
 const T=THREE,V=T.Vector3,C=T.Color,toast=document.createElement('div');toast.id='atlasToast';toast.hidden=true;document.body.append(toast);
 const ghost=HarborWorld.ship(true),island=new T.Group(),eruption=new T.Group(),meteor=new T.Group();
 sc.add(ghost,island,eruption,meteor);const roots=[ghost,island,eruption,meteor];roots.forEach(g=>g.visible=false);
 const names={island:'Затерянный остров',ghost:'Корабль-призрак',meteor:'Звёздный клад',volcano:'Извержение',storm:'Гроза',fog:'Туман'};
 let queue=[],clock=0,next=0,weather='',ends=0,hideAt=0,light=0,active=[],surfaces=[],islandSite=null;
 const stone=new T.DodecahedronGeometry(1),fireMaterial=new T.MeshBasicMaterial({color:0xff7f29});
 function build(){
  const a=HarborWorld.batch(0,0,0,island);
  a.put(new T.CylinderGeometry(.44,.53,1,36),0xebc579,0,-1.24,0,57,6,57);
  a.put(new T.CylinderGeometry(.5,.5,1,36),0x66b956,0,1.79,0,44,.11,44);

  for(let s of [-1,1])a.b(0x477477,s*5,6,0,2,9,2);
  a.b(0xffcd65,0,10,0,14,2,3);a.put(new T.OctahedronGeometry(1),0x4bfff8,0,13,0,2,3,2);
  a.done();
  const torch=new T.MeshBasicMaterial({color:0xffcf54,transparent:true,opacity:.25,depthWrite:false,blending:T.AdditiveBlending});
  const streak=new T.Mesh(new T.CylinderGeometry(.24,1.5,23,12),torch);streak.rotation.z=-.77;streak.position.set(8,8,0);meteor.add(streak);
  const m=new T.Mesh(stone,fireMaterial);m.scale.setScalar(2.8);meteor.add(m);
  eruption.position.set(-210,VOLC,125);
  for(let i=0;i<52;i++){const m=new T.Mesh(stone,i%2?fireMaterial:torch);m.scale.setScalar(.38+i%6*.18);eruption.add(m)}
  const ghostMat=new T.MeshBasicMaterial({color:0x79ffff,transparent:true,opacity:.44,depthWrite:false,side:T.DoubleSide});
  ghost.traverse(m=>{if(m.isMesh)m.material=ghostMat})
 }
 const rainGeo=new T.BufferGeometry(),rainPts=new Float32Array(6*280);
 const rain=new T.LineSegments(rainGeo,new T.LineBasicMaterial({color:0xbedcfa,transparent:true,opacity:.66,depthWrite:false}));
 rainGeo.setAttribute('position',new T.BufferAttribute(rainPts,3));rain.frustumCulled=false;rain.visible=false;sc.add(rain);
 const palette=[['#3185de','#cdeeff',.79],['#6553ab','#ffac79',.58],['#142d64','#788fba',.32],['#5759a7','#ffb782',.58],['#3185de','#cdeeff',.79]].map(([a,b,c])=>[new C(a),new C(b),c]);
 const dark=new C(0x365275),cloud=new C(0xacc6d8);
 const pillars=[];
 function reset(){
  for(const col of pillars){const i=BOX.indexOf(col);if(i>=0)BOX.splice(i,1)}
  pillars.length=0;
  for(const f of surfaces){const i=PLAT.indexOf(f);if(i>=0)removeFloor(i)}
  surfaces=[];active=[];islandSite=null;clock=light=ends=hideAt=0;next=18+Math.random()*9;weather='';toast.hidden=true;rain.visible=false;
  for(const g of roots)g.visible=false;
  // Keep the early events reachable before the final circles.
  queue=['island','ghost'].sort(()=>Math.random()-.5).concat(['meteor','storm','volcano','fog'].sort(()=>Math.random()-.5));
  skyState(0,pl.position)
 }
 const rareRing=new T.TorusGeometry(1.03,.056,6,32),rareLight=new T.MeshBasicMaterial({color:0x8f6fff});
 function treasure(x,y,z){
  const c=sharedChest();c.g.position.set(x,y,z);const o={...c,open:false,t:0,rare:true,gold:true,inScene:false};
  const halo=new T.Mesh(rareRing,rareLight);
  halo.rotation.x=Math.PI/2;halo.position.y=.25;c.glow.add(halo);chests.push(o);indexChest(o);return o
 }
 function ocean(){
  const pick=[[162,-363],[-180,361],[322,324],[-329,-335],[535,-135],[-530,-72],[0,366],[308,-331],[-85,-352],[-516,153]];
  const safe=Battle.zone;
  const candidates=pick.filter(([x,z])=>[0,1,2,3,4,5,6,7].every(i=>H(x+26*Math.cos(i*.785),z+26*Math.sin(i*.785))<-.86)&&H(x,z)<-1);
  const choose=candidates.length?candidates:pick;
  return choose.map(([x,z])=>[x,z,Math.hypot(x-safe.x,z-safe.z)+Math.random()*190+(islandSite&&Math.hypot(x-islandSite[0],z-islandSite[1])<110?1000:0)]).sort((a,b)=>a[2]-b[2])[0]
 }
 function trigger(id){
  let x=0,z=0,desc='';
  if(id==='ghost'||id==='island'){
   [x,z]=ocean();
   if(id==='island'&&islandSite)return;
   if(id==='ghost'&&active.some(a=>a.id==='ghost'))return;
   if(id==='island'){islandSite=[x,z];island.position.set(x,-11,z);island.visible=true;desc='Остров поднимается из воды'}
   else{ghost.position.set(x,0,z);ghost.visible=true;desc='Ищи светящиеся паруса в проливе'}
  }else if(id==='volcano'){x=-210;z=125;eruption.visible=true;desc='Над Кальдерой поднялась лава'}
  else if(id==='meteor'){
   const v=gameMode==='competition'?Battle.zone:pl.position;
   x=v.x;z=v.z;
   if(H(x,z)<1.4){
    const alt=POI.filter(p=>H(p.x,p.z)>1.4).sort((a,b)=>(a.x-x)**2+(a.z-z)**2-(b.x-x)**2-(b.z-z)**2)[0];
    if(alt){x=alt.x;z=alt.z}
   }
   for(let i=0;i<120;i++){
    const r=15+Math.random()*Math.min(105,(v.r||140)*.75),u=v.x+r*Math.sin(i*2.4),w=v.z+r*Math.cos(i*2.4),y=H(u,w);
    if(y>1.4&&Math.abs(y-Hs(u,w))<.3&&chestClear(u,w,y)){x=u;z=w;break}
   }
   meteor.visible=true;desc='Редкий сундук в месте падения'
  }else{weather=id;ends=clock+34;desc=id==='fog'?'Видимость временно снижена':'Над островами сгущаются тучи'}
  active.push({id,x,z,start:clock,ready:false});toast.innerHTML='<b>'+names[id]+'</b>'+desc;hideAt=clock+5;toast.hidden=false
 }
 function skyState(dt,p){
  const u=sky.material.uniforms,f=clock%340/340*4,i=Math.floor(f),t=sm(0,1,f-i),a=palette[i],b=palette[i+1];
  const fog=weather==='fog',storm=weather==='storm';
  u.top.value.copy(a[0]).lerp(b[0],t);u.hor.value.copy(a[1]).lerp(b[1],t);
  if(storm||fog){u.top.value.lerp(dark,storm?.92:.46);u.hor.value.lerp(cloud,storm?.55:.85)}
  sc.fog.color.copy(u.hor.value);sc.fog.near=fog?80:storm?200:500;sc.fog.far=fog?430:storm?700:window.gameQuality?.()==="high"?3500:1600;
  dl.intensity=(a[2]+(b[2]-a[2])*t)*(storm?.54:1);
  rain.visible=storm;
  if(storm){
   if(clock>=light){light=clock+3+Math.random()*6;window.archLightning?.(p.x+Math.sin(clock)*70,p.z+Math.cos(clock)*70)}
   rain.position.copy(p);const arr=rainPts;
   for(let j=0;j<280;j++){
    const k=6*j,y=25-((j*7.71+clock*27)%28),x=(j*12.313)%40-20+y*.16,z=(j*34.71)%40-20;
    arr[k]=x;arr[k+1]=y;arr[k+2]=z;arr[k+3]=x+.14;arr[k+4]=y+.92;arr[k+5]=z
   }
   rainGeo.attributes.position.needsUpdate=true
  }
 }
 function step(dt,p){
  clock+=dt;if(clock>=hideAt)toast.hidden=true;
  if(weather&&clock>ends)weather='';
  if(clock>next){
   if(!queue.length)queue=['storm','fog','meteor','volcano'].sort(()=>Math.random()-.5);
   trigger(queue.shift());next=clock+36+Math.random()*12
  }
  skyState(dt,p);
  for(const q of active){
   const {id,x,z}=q,t=clock-q.start;
   if(id==='meteor'&&!q.ready){
    const k=1-sm(0,3.6,t),y=Hs(x,z);
    meteor.position.set(x+124*k,y+134*k,z);meteor.rotation.y=.3;meteor.children[1].rotation.x=t*4;
    if(t>=3.6){q.ready=true;meteor.visible=false;burst(x,y+1,z,0xffb941,35);q.chest=treasure(x,y,z)}
   }else if(id==='island'&&!q.ready){
    island.position.y=-11+11*sm(0,3.8,t);
    if(t>=3.8){
     q.ready=true;
     Grove.eventIsland(x,z);
     for(const s of [-1,1])pillars.push(HarborWorld.solid(x+5*s,6,z,2,9,2));
     pillars.push(HarborWorld.solid(x,10,z,14,2,3));
     for(let i=-24;i<=24;i++){
      const r=Math.sqrt(24.8**2-i*i);surfaces.push(HarborWorld.top(x,1.86,z+i,r*2,1.01))
     }
     // A beach ledge lets swimmers step onto the island from any direction.
     for(let j=0;j<4;j++)for(let i=-26-j;i<=26+j;i++){
      const r=Math.sqrt((26.65+j)**2-i*i);surfaces.push(HarborWorld.top(x,1.26-j*.6,z+i,2*r,1.02))
     }
     for(const d of [-8,0,8])treasure(x+d,1.86,z+4)
    }
   }else if(id==='ghost'){
    ghost.position.set(x+Math.sin(t*.063)*13,.75+.4*Math.sin(t),z+Math.cos(t*.063)*10);
    ghost.rotation.y=t*.063;ghost.rotation.z=.045*Math.sin(t*.7);
    if(t>68){ghost.visible=false;q.done=true}
   }else if(id==='volcano'){
    for(const [i,m] of eruption.children.entries()){
     const f=(t*(.3+.017*(i%7))+i*.23)%1,a=i*2.4;
     m.position.set(Math.sin(a)*f*(30+i%9),1+Math.sin(f*Math.PI)*(34+i%11*3),Math.cos(a)*f*(30+i%9))
    }
    if(t>30){eruption.visible=false;q.done=true}
   }else if(id==='storm'||id==='fog'||q.chest?.open)q.done=true
  }
  active=active.filter(q=>!q.done)
 }
 function map(ctx,tc,big){
  for(const q of active){
   const [x,y]=tc(q.x,q.z);ctx.beginPath();ctx.arc(x,y,big?8:6,0,Math.PI*2);ctx.fillStyle='#551666';ctx.fill();ctx.strokeStyle='#ffcf53';ctx.lineWidth=2;ctx.stroke();
   if(big)islandLabel(ctx,names[q.id],x,y,'#ffda66')
  }
 }
 return {build,reset,step,trigger,map,get active(){return active},get weather(){return weather},get clock(){return clock}}
})();
