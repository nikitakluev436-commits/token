(()=>{'use strict';
const T=THREE,$=id=>document.getElementById(id);
const cats=['Капитан','Рюкзак','Спутник','Дельтаплан','Обёртка','След','Стройка','Эмоция','Сундуки','Кирка'];
const titles=['Алый юнга','Призрачный капитан','Лорд глубин','Золотой призрак','Сундук юнги','Панцирь','Кракен','Солнечный компас','Полундра','Капля','Чернильце','Рыжик','Алый парус','Скат','Ночные крылья','Феникс','Магма','Лёд','Галактика','Золотой прилив','Искры','Морская пена','Звездопад','Дублоны','Красное дерево','Ледяной форт','Аметист','Янтарь','Салют','Танец моряка','Хохот','Триумф','Вспышка','Брызги','Конфетти','Золотой дождь','Клешня','Ледяной осколок','Лезвие луны','Скипетр'];
const levels=[0,20,16,28,4,24,36,32,12,1,5,17,21,29,8,25,33,37,13,2,6,18,22,30,10,26,34,14,38,3,9,7,11,27,31,35,15,19,23,39];
const tokenItems=[['Золото капитана',9,3,1],['Пески времени',4,3,2],['Лазурь',3,1,3],['Дух лагуны',2,2,5],['Корсар бездны',0,1,10],['Владыка моря',0,3,20]];
const list=titles.map((name,id)=>({name,id,cat:id>>2,v:id%4,l:levels.indexOf(id)+1}));
for(const [name,cat,v,w] of tokenItems)list.push({name,cat,v,w,id:list.length});
const trophies=list.slice(40);
for(const [name,cat] of [['Герб призрака',1],['Солнечный шлейф',5],['Сияние короны',8]])list.push({name,id:list.length,l:30,cat,v:3});
const slots=Array(10).fill(-1);
try{const old=JSON.parse(localStorage.getItem('fleet.v1'));slots.forEach((_,i)=>{if(list[old?.[i]]?.cat===i)slots[i]=old[i]})}catch{}
const owned=o=>o&&(o.w?islandStats.wins>=o.w:hasGear(o.l));
const current=c=>owned(list[slots[c]])?list[slots[c]]:null;
const variant=c=>current(c)?.v??-1;
const captainArt={0:'scarlet',1:'phantom',2:'depths',3:'gold',44:'abyss',45:'sovereign'};
const portraitFile=name=>`<img class="skinPortrait" src="assets/captains/${name}.webp" alt="" decoding="async">`;
const icon=o=>{
 if(!o)return portraitFile('captain');
 if(o.id===42)return '<img class="skinPortrait" src="assets/azure-glider.webp" alt="Лазурь" decoding="async">';
 if(o.cat===0&&captainArt[o.id])return portraitFile(captainArt[o.id]);
 if(o.id>=46)return portArt([11,0,14][o.id-46]);
 const j=o.cat*4+o.v;
 if(j>=36)return toolIcon([9,1,10,15][o.v]);
 if(j>=32)return portArt([14,12,13,0][o.v]);
 return `<i class="tile ${j<16?'pirates':'styles'}" style="background-position:${j%4*100/3}% ${Math.floor(j%16/4)*100/3}%"></i>`
};
const gold=0xffb527,dark=0x14142e,white=0xfff4d8,colors=[0xf03623,0x1aebee,0xa351ff,0xffb211],deep=[0x731631,0x08507a,0x432179,0x77320e];
const geo={},mats={};
function group(p,x=0,y=0,z=0){const a=new T.Group();a.position.set(x,y,z);p?.add(a);return a}
function part(p,k,c,x,y,z,w,h,d,r=0){
 const g=geo[k]??=(k==='s'?new T.SphereGeometry(.5,14,10):k==='b'?new T.BoxGeometry():k==='d'?new T.OctahedronGeometry(.5):k==='c'?new T.CylinderGeometry(.5,.43,1,12):k==='t'?new T.TorusGeometry(.42,.075,6,20):new T.ConeGeometry(.5,1,9));
 const m=new T.Mesh(g,c.isMaterial?c:(mats[c]??=new T.MeshStandardMaterial({color:c,roughness:.65})));
 m.scale.set(w,h,d);m.position.set(x,y,z);m.rotation.z=r;p.add(m);return m
}
function pal(v){return v<0?[0x1e758e,0x0e2543,0xf89d69]:[colors[v],deep[v],[0xc57549,0x50cfd9,0xae60be,0x392445][v]]}
function animal(p,v,special){
 const a=group(p),c=[0xe82e31,0x53b958,0x9242de,0xff9435][v];
 part(a,'s',special?0x3cf6e8:c,0,0,0,.42,.41,.38);
 for(const k of [-1,1]){
  part(a,'s',white,.09*k,.04,.16,.13,.14,.08);part(a,'s',dark,.09*k,.045,.201,.065,.087,.035);
  if(v===3)part(a,'q',c,k*.14,.18,0,.15,.2,.14,-k*.32);
  if(v===0)part(a,'d',0x2786ff,k*.19,-.07,0,.15,.33,.21,k*.45);
  if(v===1)part(a,'s',c,k*.21,-.09,0,.19,.09,.13)
 }
 if(v===1)part(a,'s',0x047561,0,-.04,-.11,.5,.37,.34);
 if(v===2)for(let j=-2;j<=2;j++)part(a,'s',special?0x39ced4:c,j*.078,-.16,.01,.095,.26,.13,j*.31);
 part(a,'d',v===0?gold:dark,0,-.035,.2,.09,v===0?.16:.06,.1);
 if(v===0)part(a,'c',dark,0,.16,0,.38,.09,.35);
 return a
}
// The same sculpted rig is used in the wardrobe, on the island and in vehicles.
function captain(outfit){return sculpt(outfit,{game:true})}
const outfit=()=>slots.map((_,i)=>current(i)),item=l=>list[levels[l-1]],tools=[9,1,10,15];
const paints={};
function paint(o){
 if(!o)return null;
 if(paints[o.id])return paints[o.id];
 const c=document.createElement('canvas');c.width=c.height=128;
 const x=c.getContext('2d'),v=o.v;
 x.fillStyle='#'+deep[v].toString(16).padStart(6,'0');x.fillRect(0,0,128,128);
 x.fillStyle='#'+colors[v].toString(16).padStart(6,'0');
 for(let j=0;j<4;j++)for(let i=-1;i<5;i++){
 const a=i*32+(j%2)*16,y=j*32;
 if(o.cat===6)x.fillRect(a,y,30,30);
 else{x.beginPath();x.moveTo(a,y);x.lineTo(a+30,y+3);x.lineTo(a+15,y+30);x.fill()}
 x.fillStyle=o.w?'#54ffff':'#fff9';x.fillRect(a+2,y+2,22,2);x.fillStyle='#'+colors[v].toString(16).padStart(6,'0')
 }
 return paints[o.id]=new T.MeshStandardMaterial({map:new T.CanvasTexture(c),roughness:.52})
}
function wrap(g,o){if(o&&!g.userData.wrapped){g.traverse(m=>{if(m.isMesh)m.material=paint(o)});g.userData.wrapped=true}}
function sail(w,o,i,copy=false,detail=false){
 const variant=o?.id===42?4:o?.v??(islandStats.wins>=3?4:5);
 Aero.style(w,i,variant,detail);w.rotation.set(0,0,0)
}
let actor,hand,until=0,last=0,gate=false,cool=0,trail=[];
function begin(){
 if(actor){pl.remove(actor.root);actor.dispose()}
 actor=captain(outfit());actor.root.scale.setScalar(.86);pl.add(actor.root);
 hand=group(actor.limbs[0].fore,0,-.255,0);palm=hand;hand.scale.setScalar(37);hand.rotation.y=-Math.PI/2;
 setPick(pi);[WL,WR].forEach((w,i)=>sail(w,current(3),i,false,true));
 $('dance').hidden=variant(7)<0;
 trail.forEach(p=>sc.remove(p));trail=[];until=0;
 if(current(5))for(let i=0;i<12;i++)trail.push(part(sc,['d','s','d','c'][variant(5)],i%3?colors[variant(5)]:current(5).id===47?0x22ffff:white,0,0,0,.1,.1,.1));
 if(islandStats.wins>=7){
 if(!gate){
 gate=true;PLAT.push([-10,10,-380,-360,3]);part(sc,'b',0x935641,0,0,-370,20,5.7,20);part(sc,'b',0xb87c4a,0,2.9,-370,20,.2,20);
 for(let i=0;i<14;i++){
 const a=i*2.4,x=12*Math.cos(a),z=-370+12*Math.sin(a);
 part(sc,'d',i%2?0x4a4565:0x795261,x,0,z,5,5+i%5,5,a)
 }
 for(const x of [-6,6]){
 part(sc,'c',0x602d20,x,5,-363,.48,4,.48);
 for(let i=0;i<5;i++){const a=i*1.257;part(sc,'s',i%2?0x117a4b:0x23ad58,x+Math.cos(a),7,-363+Math.sin(a),3,.45,1).rotation.y=-a}
 }
 for(const x of [-8,8])for(const z of [-378,-362]){part(sc,'c',dark,x,5,z,1,4,1);part(sc,'d',gold,x,7,z,2,2,2)}
 for(const [x,z] of [[0,0],[0,-370]])part(sc,'t',0x39ffec,x,Hs(x,z)+1.6,z,4,4,3)
 }
 for(const x of [-5,5]){const c=mkChest();c.g.position.set(x,3,-375);const item={...c,open:false,t:0,inScene:false};chests.push(item);indexChest(item)}
 }
}
function tick(movement=0){
 if(!actor)return;
 if(KN)KN.scene.visible=false;fb.visible=false;
 const t=performance.now()/1000,P=pl.position;
 actor.pose(t,paused?0:Math.min(1,movement),t<until?variant(7):-1,glide||skyd,!!gun&&gun.visible,Math.abs(vy)>1);
 actor.root.rotation.x=0;actor.root.rotation.z=0;actor.root.position.y=0;
 if(skyd&&!glide){
  let a=diveAge,spread=sm(.34,.9,a),fold=fallPoseBlend||0;
  actor.root.rotation.x=sm(.08,.83,a)*Math.PI*2+spread*(1.14+.05*Math.sin(t*4))*(1-fold);
  actor.root.rotation.z=.11*Math.sin(t*3)*spread;
  actor.root.position.y=.78*(1-Math.cos(actor.root.rotation.x));
  actor.head.rotation.x=-.38*spread;
  for(const {leg,shin,arm,fore,k} of actor.limbs){
   arm.rotation.set((-.84+spread*.56)*(1-fold)-2.5*fold,0,k*(.44+1.28*spread+.09*Math.sin(t*5))*(1-fold));
   fore.rotation.x=(-1.05+.83*spread)*(1-fold)-.14*fold;
   leg.rotation.set((-1.1+spread*(1.03+k*.19))*(1-fold)+(-.46-.29*k)*fold,0,k*.29*spread*(1-fold));
   shin.rotation.x=(1.48-spread*(.9+.12*Math.cos(t*6+k)))*(1-fold)+(.66-.19*k)*fold
  }
 }else if(glide){
  actor.root.rotation.x=-.10*Math.sin(Math.PI*gt);
  actor.root.rotation.z=(GlideFlight.current?.bank||0)*.34;
  for(const {leg,shin,k} of actor.limbs){leg.rotation.x+=.18+.11*Math.sin(t*3+k);shin.rotation.x+=.12}
  if(gt>.20)actor.grip(GL,Math.min(1,(gt-.20)/.48))
 }
 if(swing>0)actor.limbs[0].arm.rotation.x=-.4-2*Math.sin(Math.PI*Math.min(1,swing/(PICKS[pi].sw||.55)));
 Travel.pose(actor,t);Logbook.aura(actor,t);
 if(pick&&pick.parent!==hand){hand.add(pick);pick.rotation.set(0,0,1)}
 if(gun){if(gun.parent!==hand)hand.add(gun);wrap(gun,current(4));if(gun.visible){hand.getWorldQuaternion(QA);gun.quaternion.copy(QA.invert()).multiply(pl.quaternion).multiply(GQ)}}
 trail.forEach((m,i)=>{m.visible=!!(glide||skyd)&&!riding;if(m.visible){const f=(t*1.4+i/12)%1;m.position.set(P.x+(i%2?1:-1)*(.4+f),P.y+1+f*3,P.z);m.scale.setScalar(.18*(1-f));m.rotation.x=t*5+i}});
 if(gate&&!paused&&!riding&&t>cool&&Math.abs(P.x)<1.45&&Math.abs(P.y-Hs(P.x,P.z))<2){
 const home=Math.abs(P.z)<1.3;if(home||Math.abs(P.z+370)<1.3){const z=home?-367:3;P.set(0,Hs(0,z),z);cool=t+2;say(home?'Риф короля · войди в кольцо для возврата':'Храм')}
 }
}
const overlay=document.createElement('div');overlay.id='ward';overlay.hidden=true;document.body.append(overlay);
function saveSlots(){try{localStorage.setItem('fleet.v1',JSON.stringify(slots))}catch{}}
function royal(){if(!hasGear(30))return;for(const i of [3,46,47,48])slots[list[i].cat]=i;saveSlots();view=null}
function equip(o){if(!owned(o))return;slots[o.cat]=current(o.cat)===o?-1:o.id;saveSlots();view=null;window.refreshBay?.()}
let rig,view,stage,cam2,model,trial,yaw2=0,drag=null;
const previews={};
function preview(o){
 trial=o;const a=outfit();if(o)a[o.cat]=o;if(o?.id===3)for(const i of [46,47,48])a[list[i].cat]=list[i];
 if(!stage){
 const r=new T.WebGLRenderer({alpha:true,antialias:true}),s=new T.Scene(),c=new T.OrthographicCamera(-1.65,1.65,1.65,-1.65,.1,10),l=new T.DirectionalLight(0xffedd6,.85);
 r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;r.outputEncoding=T.sRGBEncoding;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=.96;c.position.z=5;l.position.set(2,3,6);s.add(l,new T.HemisphereLight(0xffffff,0xb6d4ff,.83));preview3D={s,r,c};
 stage=new T.Scene();stage.add(l.clone(),new T.HemisphereLight(0xfffaff,0xb1cfff,.63));stage.children[0].intensity=.95;stage.children[1].intensity=.58;const rim=new T.DirectionalLight(0xffd591,.88);rim.position.set(-3,4,-4);stage.add(rim);
 const fill=new T.DirectionalLight(0xa7eaff,.36);fill.position.set(-3,1,4);stage.add(fill);
 const key=stage.children[0];key.castShadow=true;key.shadow.mapSize.set(2048,2048);
 Object.assign(key.shadow.camera,{left:-2,right:2,top:2,bottom:-2,near:.5,far:18});
 key.shadow.camera.updateProjectionMatrix();key.shadow.bias=-.00015;key.shadow.normalBias=.012;
 // Soft studio panels create readable reflections on gold and polished surfaces.
 const envCanvas=document.createElement('canvas');envCanvas.width=512;envCanvas.height=256;
 const ctx=envCanvas.getContext('2d'),bg=ctx.createLinearGradient(0,0,0,256);
 bg.addColorStop(0,'#acc9eb');bg.addColorStop(.48,'#71839a');bg.addColorStop(.54,'#344359');bg.addColorStop(1,'#182033');
 ctx.fillStyle=bg;ctx.fillRect(0,0,512,256);
 for(const [x,y,w,h,col] of [[78,28,70,105,'#fff0d1'],[300,42,38,85,'#d8f6ff'],[410,58,65,28,'#ffffff']]){
  ctx.shadowBlur=14;ctx.shadowColor=col;ctx.fillStyle=col;ctx.fillRect(x,y,w,h)
 }
 const env=new T.CanvasTexture(envCanvas);env.mapping=T.EquirectangularReflectionMapping;env.encoding=T.sRGBEncoding;
 const pmrem=new T.PMREMGenerator(r);stage.environment=pmrem.fromEquirectangular(env).texture;env.dispose();pmrem.dispose();cam2=c.clone()
 }
 rig?.dispose();if(model)stage.remove(model);model=group(stage);
 const k=o?.cat;rig=null;yaw2=k===1?Math.PI:k===2?-.85:k===3?-.11:-.43;
 if([3,4,6,9].includes(k)){
 if(!previews[o.id]){
 const g=group();
 if(k===3){
  const m=GL.clone(true);m.remove(m.getObjectByName("glider-slipstream"));m.visible=true;m.position.set(0,0,0);m.rotation.set(0,0,0);m.scale.setScalar(1);
  [0,1].forEach(i=>sail(m.children[i],o,i,true,true));m.rotation.y=Math.PI;g.add(m);g.rotation.x=o.v===0?.74:.94
 }
 if(k===4){const m=mkGun(IT.blaster);m.scale.setScalar(1);wrap(m,o);g.add(m);g.rotation.z=-.35}
 if(k===6)part(g,'b',paint(o),0,0,0,2,2,.25);
 if(k===9){g.add(toolShape(tools[o.v]));g.rotation.z=.95}
 const b=new T.Box3().setFromObject(g),s=(k===3?2.32:2.15)/Math.max(...b.getSize(new T.Vector3()).toArray());g.scale.setScalar(s);g.position.copy(b.getCenter(new T.Vector3())).multiplyScalar(-s);previews[o.id]=g
 }
 model.add(previews[o.id])
 }else{
 rig=sculpt(a);model.add(rig.root);rig.root.position.y=-.978;
 rig.root.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true}});
 if(k===5||k===8||o?.id===3)for(let i=0;i<14;i++)part(model,'d',i%2?colors[o.v]:o.id>=46?0x41ffee:white,0,0,0,.12,.18,.12)
 }
}
let quality=1,frames=0,slow=0,stamp=0,freeze=false,sw=0,sh=0,zoom=1,lastMove=0,homeYaw=0;function draw(ms){
 requestAnimationFrame(draw);if(!$('shop').classList.contains('hide'))return;
 const box=overlay.hidden?$('hero'):$('tryOn');if(document.hidden||!box||!box.offsetWidth||!box.offsetHeight||overlay.hidden&&(!$('start').offsetWidth||$('modes')?.open||$('lobbyInfo')?.offsetWidth||$('matchQueue')||$('seasonPanel')?.offsetWidth))return;
 if(view!==box||(!trial&&overlay.hidden&&view.dataset.tool!=pi)){view=box;box.dataset.tool=pi;preview(overlay.hidden?null:list[+box.dataset.id]);homeYaw=yaw2;zoom=1}
 const r=preview3D.r,cv=r.domElement;
 const elapsed=ms-stamp;
 if(cv.parentNode!==box||box.clientWidth!==sw||box.clientHeight!==sh){stamp=0;sw=box.clientWidth;sh=box.clientHeight}
 if(stamp&&elapsed<1500&&!(freeze&&drag===null&&ms-lastMove>2300)){slow=elapsed>100?Math.min(5,slow+1):Math.max(0,slow-1);
 if(++frames%24===0){if(elapsed>29)quality=Math.max(.65,quality-.12);else if(elapsed<19)quality=Math.min(1,quality+.06)}}
 freeze=slow>=4||matchMedia('(prefers-reduced-motion:reduce)').matches;
 if(freeze&&stamp&&drag===null&&ms-lastMove>2300&&trial?.cat!==7&&trial?.cat!==8&&trial?.cat!==5){
 if(zoom===1&&yaw2===homeYaw)return;zoom=1;yaw2=homeYaw
 }
 stamp=last=ms;
 if(cv.parentNode!==box){box.replaceChildren(cv);let startX,startY,distance=0;const pts=new Map();
 box.onpointerdown=e=>{pts.set(e.pointerId,e);startX=drag=e.clientX;startY=e.clientY;box.setPointerCapture(e.pointerId)};
 box.onpointermove=e=>{if(!pts.has(e.pointerId))return;pts.set(e.pointerId,e);lastMove=msNow();if(pts.size===2){const [u,v]=pts.values(),d=Math.hypot(u.clientX-v.clientX,u.clientY-v.clientY);if(distance)scale(d/distance);distance=d;startX=-999}else if(drag!==null){yaw2+=(e.clientX-drag)*.018;drag=e.clientX}};
 function msNow(){return performance.now()}
 function scale(k){lastMove=msNow();zoom=Math.max(.88,Math.min(1.7,zoom*k))}
 box.onwheel=e=>{e.preventDefault();scale(Math.exp(-e.deltaY*.001))};
 box.onpointerup=e=>{lastMove=msNow();if(Math.hypot(e.clientX-startX,e.clientY-startY)<8)rig?.react(msNow()/1000)};
 box.onlostpointercapture=e=>{pts.delete(e.pointerId);drag=null;distance=0}}
 if(drag===null&&ms-lastMove>3300){yaw2+=Math.atan2(Math.sin(homeYaw-yaw2),Math.cos(homeYaw-yaw2))*.105;zoom+=(1-zoom)*.11}
 const w=box.clientWidth,h=box.clientHeight,s=quality*Math.min(devicePixelRatio,2,1800/Math.max(w,h)),a=w/h,d=Math.max(1.26,(rig?.pet?1.02:rig ? .94 : 1.22)/a)/zoom;
 if(cv.width!==Math.floor(w*s)||cv.height!==Math.floor(h*s))r.setSize(Math.floor(w*s),Math.floor(h*s),false);
 Object.assign(cam2,{left:-d*a,right:d*a,top:d,bottom:-d});cam2.position.y=(zoom-1)*.74;cam2.updateProjectionMatrix();
 const t=ms/1000;model.rotation.y=yaw2+.19*Math.sin(t*1.4);rig?.pose(t,0,trial?.cat===7?trial.v:-1);if(rig&&overlay.hidden)window.Logbook?.aura(rig,t);
 if(rig)model.children.slice(1).forEach((m,i)=>{const f=(t+i/14)%1;m.position.set(Math.cos(i*4+t)*.78,2.2*(trial.cat===5?f:1-f)-1,Math.sin(i*4+t)*.78)});
 r.toneMappingExposure=trial?.cat===3?.56:.96;r.render(stage,cam2)
}
const use=['Облик героя в порту и на острове','Виден за спиной капитана','Следует за тобой в матче','Раскрывается при спуске','Меняет окраску снаряжения','Виден в свободном падении и полёте','Отделка стен, полов и лестниц','В матче нажми B или кнопку эмоции','Эффект при открытии сундука','Меняет вид кирки, сохраняя её способность'];
function wardrobe(o=current(0)||list[0],path=false){
 overlay.hidden=false;
 const ws=islandStats.wins,active=current(o.cat)===o;
 const entries=path?[...trophies,{w:7,name:'Риф короля',id:57},{w:15,name:'Закат в порту',id:58}].sort((a,b)=>a.w-b.w):list.filter(j=>j.cat===o.cat);
 const label=j=>j.w?'Жетоны · '+j.w:'Уровень '+j.l;
 overlay.innerHTML='<header><b>'+(path?'Путь капитана · '+ws+' жет.':'Гардероб · '+list.filter(owned).length+' / '+list.length)+'</b><button id="backDeck">Назад ×</button></header>'+
 (path?'': '<nav>'+cats.map((s,i)=>'<button data-c="'+i+'" class="'+(i===o.cat?'chosen':'')+'">'+s+'</button>').join('')+'</nav>')+
 '<section><div class="stock">'+entries.map(j=>'<button data-j="'+j.id+'" class="'+(j.id===o.id?'chosen':'')+'">'+(j.id>=57?portArt(j.id===57?5:10):icon(j))+'<b>'+j.name+'</b><small>'+(current(j.cat)?.id===j.id?'✓ Надето':owned(j)?'✓ Открыто':label(j))+'</small></button>').join('')+'</div><article>'+
 (o.id>=57?'<div class="sceneArt"></div>':'<div id="tryOn" data-id="'+o.id+'"></div>')+'<b>'+o.name+'</b><small>'+(o.id===57?'Бирюзовый портал в центре храма ведёт к двум сундукам':o.id===58?'Фон порта меняется автоматически':use[o.cat])+'</small>'+
 (o.w===1?'<small>Также открывает четыре кирки и порталы</small>':o.w===5?'<small>Вместе с кораблём «Флагман»</small>':'')+
 '<button id="wear" '+(!owned(o)||o.id>=57?'disabled':'')+'>'+(!owned(o)?label(o):o.id>=57?'Активно':active?'Снять':'Надеть')+'</button></article></section>';
 $('backDeck').onclick=()=>{overlay.hidden=true;view=null;window.seasonRefresh?.()};
 overlay.querySelectorAll('[data-c]').forEach(b=>b.onclick=()=>wardrobe(current(+b.dataset.c)||list[4*b.dataset.c]));
 overlay.querySelectorAll('[data-j]').forEach(b=>b.onclick=()=>{const y=overlay.querySelector('.stock').scrollTop;wardrobe(entries.find(j=>j.id==b.dataset.j),path);overlay.querySelector('.stock').scrollTop=y});
 $('wear').onclick=()=>{equip(o);wardrobe(o,path)};
 overlay.querySelector('nav .chosen')?.scrollIntoView({block:'nearest',inline:'nearest'})
}
function vault(done){
 document.exitPointerLock?.();const room=document.createElement('div');room.id='vault';document.body.append(room);
 room.innerHTML='<h1>Сокровищница открыта</h1><p>Забери все три сокровища</p><section>'+['50 монет','100 XP','50 монет'].map((n,i)=>'<button>'+portArt(i===1?11:0)+n+'</button>').join('')+'</section><button id="leaveVault">Забрать всё и выйти</button>';
 const prizes=[...room.querySelectorAll('section button')];
 prizes.forEach((b,i)=>b.onclick=()=>{if(b.disabled)return;b.disabled=true;i===1?seasonAward(100,'vault'):window.__addCoins(50);b.textContent='✓';if(prizes.every(p=>p.disabled))$('leaveVault').textContent='К итогам'});
 $('leaveVault').onclick=()=>{prizes.forEach(p=>p.click());room.remove();done();const n=[...trophies,{w:7,name:'Риф короля'},{w:15,name:'Закат в порту'}].sort((a,b)=>a.w-b.w).find(o=>!owned(o));$('wt').textContent='Найдено жетонов — '+islandStats.wins+' · Сундуки — '+opened+' · Кошелёк — '+coins+(n?' · '+n.name+' за '+n.w+' жет.':' · Все облики капитана открыты!')}
}
function rival(b){
 const i=b.id-1,a=Array(10).fill(null);a[0]=list[[0,1,2,3,44,45,2,1,0,3][i%10]];a[1]=list[4+i%4];
 b.tool=(i*7+2)%16;b.rig=captain(a);b.model=b.rig.root;b.model.scale.setScalar(.86);b.g.add(b.model);
 b.palm=group(b.rig.limbs[0].fore,0,-.255,0);b.palm.scale.setScalar(37);b.palm.rotation.y=-Math.PI/2;
 b.wingStyle=list[12+i%4];
 b.canopy.remove(b.canopy.getObjectByName("glider-slipstream"));rivalWings(b,false)
}
function rivalWings(b,detail){
 b.canopy.children.slice(0,2).forEach((w,j)=>sail(w,b.wingStyle,j,true,detail))
}
window.Fleet={rivalWings,driver:()=>captain([current(0)]),rival,trophy:i=>trophies[i],royal,begin,tick,wardrobe,item,icon,equip,current,cats,owned,vault,toolIndex:i=>current(9)?tools[variant(9)]:i,wall:kind=>current(6)?BuildFinish.get(kind,current(6)):null,fx:p=>{if(current(8))burst(p.x,p.y+.6,p.z,current(8).id===48?0x41ffee:colors[variant(8)],19)}};
document.body.insertAdjacentHTML('beforeend','<button hidden id="dance">B · Эмоция</button>');
function emote(){if(!paused&&current(7))until=performance.now()/1000+2.5}
$('dance').onclick=emote;addEventListener('keydown',e=>{if(e.code==='KeyB')emote();if(!overlay.hidden&&e.key==='Escape')$('backDeck').click()});
requestAnimationFrame(draw)
})();
