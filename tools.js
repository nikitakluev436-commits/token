// Original compact mining-tool silhouettes. Shared meshes are reused by the preview and avatar.
const PICKS=[
 ['Стальная',0,'+1 монета за каждый сундук.',0xacb4cc,0x91472a,0xffdfad],
 ['Ледокол',60,'Обыск сундука занимает на 30% меньше времени.',0x41e5ff,0x2960bd,0xccfbff],
 ['Магма',120,'За один удар откапывает сундук в песке.',0x483448,0x3c2b3c,0xff7000],
 ['Регалия',250,'Шанс случайно найти жетон выше на 35%.',0xffba18,0x633bbc,0xff2337],
 ['Бамбук',95,'+16 дерева за каждый сундук.',0x88d02b,0x4d9426,0xffee82],
 ['Ископаемая',180,'+4 монеты за каждый сундук.',0xffedbc,0xe9c285,0x8b4f29],
 ['Часовщик',160,'+12 металла за каждый сундук.',0xcb7529,0x74381e,0xffbc54],
 ['Маяк',120,'+25 монет за каждую печать на острове.',0xfff8ec,0x18346e,0xe93423],
 ['Девятый вал',230,'Радиус поиска сундуков на мини-карте больше на 36 м.',0x168bea,0x19518e,0xa5ecff],
 ['Коралл',245,'+16 монет за каждый третий сундук в матче.',0xfe566c,0xef516c,0xffd792],
 ['Полумесяц',240,'+70 опыта пропуска за каждую печать.',0x8348da,0x452493,0xffd26a],
 ['Иней',150,'+20 камня за каждый сундук.',0xd3eeff,0x6680ca,0xffffff],
 ['Ара',320,'+18 опыта пропуска за каждый сундук.',0xf03b26,0xa14c20,0xffd426],
 ['Обсидиан',275,'+40 монет за каждый золотой сундук.',0x2e2946,0x221f37,0xff1f36],
 ['Нефрит',390,'Можно открывать сундуки на 1,6 м дальше.',0x1cc695,0x16856e,0xffbd28],
 ['Гелиос',500,'Двойной шанс жетона в золотых сундуках.',0xfeb217,0x13afaf,0x18baba]
].map(([n,pr,ds,c,h,a],i)=>({n,pr,ds,c,h,a,d:[20,35,90,70][i]||20,sw:i===1?.33:.55}));
const OWN=PICKS.map((_,i)=>+(i===0));
const toolCache=[];
function toolIcon(i){return `<i class="axe" style="background-position:${i%4*100/3}% ${Math.floor(i/4)*100/3}%"></i>`}
function toolShape(i,detail=false){
 const key=i+(detail?16:0);
 if(toolCache[key])return toolCache[key].clone();
 const t=PICKS[i],T=THREE,p=new T.Group(),palette=new Map(),gold=0xffbf27;
 function put(g,c,x,y,z,angle=0){
  if(!palette.has(c))palette.set(c,new T.MeshStandardMaterial({color:c,metalness:.18,roughness:.55}));
  const m=new T.Mesh(g,palette.get(c));m.position.set(x,y,z);m.rotation.z=angle;p.add(m);return m
 }
 function jewel(c,x,y,z,a,b,d,r=0){return put(new T.OctahedronGeometry(1),c,x,y,z,r).scale.set(a,b,d)}
 function ring(c,x,y,z,r,w=.035){return put(new T.TorusGeometry(r,w,detail?10:5,detail?48:20),c,x,y,z)}
 function band(x,c,s=.1){put(new T.CylinderGeometry(s,s,.095,9),c,x,0,0,Math.PI/2)}
 put(new T.CylinderGeometry(.065,.084,1.94,detail?32:9),t.h,.49,0,0,Math.PI/2);
 for(const x of [-.43,-.28,.98,1.12])band(x,i===3||i>=10?gold:t.a);
 if(i===3){for(let j=-1;j<2;j++)jewel(gold,1.54,j*.12,0,j===0?.25:.16,.06,.08,j*.32)}
 if(i)jewel(t.c,-.51,0,0,.17,.135,.12);
 function blade(side,pts,c,z=0,depth=.105){
  const path=new T.Shape();pts.forEach(([u,v],k)=>path[k?'lineTo':'moveTo'](u,side*v));path.closePath();
  put(new T.ExtrudeGeometry(path,{depth,bevelEnabled:true,bevelSize:.014,bevelThickness:.014,bevelSegments:detail?4:1}),c,1.3,0,z-depth/2)
 }
 for(const s of [-1,1]){
  const curve=[[.16,0],[.16,.35],[.09,.61],[-.05,.83],[-.31,1],[-.16,.65],[-.1,.3],[-.1,0]];
  const jag=[[.13,0],[.22,.28],[.1,.41],[.11,.63],[-.07,.84],[-.33,1.02],[-.2,.51],[-.11,.54],[-.13,0]];
  if(i===9){
   for(let k=0;k<4;k++){const x=1.34-k*.065,y=s*(.22*k+.15);jewel(t.c,x,y,0,.12,.34,.09,s*.33);jewel(t.c,x+.12,y,0,.24,.08,.08,s*.5)}
   continue;
  }
  blade(s,[1,2,13,14].includes(i)?jag:curve,t.c);
  if([2,13,15].includes(i))blade(s,[[.04,.18],[.12,.39],[-.19,.88],[-.09,.5],[-.1,.4]],t.a,0,.139);
  if(i===1||i===5)for(let j=0;j<3;j++)jewel(t.c,1.18-j*.05,s*(.28+j*.18),0,.2,.084,.077,s*.38);
  if(i===4){for(let j=0;j<2;j++)jewel(0x69b920,.3+j*.54,s*.14,0,.24,.08,.03,s*.75)}
  if(i===7)blade(s,[[.19,.26],[.1,.59],[-.17,.66],[-.11,.27]],t.a,0,.13);
  if(i===8)for(let j=0;j<2;j++)ring(t.a,1.5-j*.14,s*(.3+j*.34),0,.16-j*.035,.055);
  if(i===12)for(let j=0;j<4;j++)jewel([0xffc000,0x29ab3d,0x158ce4,0x045fbe][j],1.22-j*.095,s*(.26+j*.18),.065,.32,.112,.045,-s*.66);
  if(i===14)for(let j=0;j<3;j++)jewel(t.h,1.45-j*.065,s*(.24+j*.18),.067,.1,.15,.05,s*.2)
 }
 put(detail?Vista.round(.15).scale(.36,.31,.23):new T.BoxGeometry(.36,.31,.23),i===0?0x535771:t.c,1.32,0,0);
 if([6,11,15].includes(i)){
  for(let j=0;j<12;j++){const a=j*Math.PI/6;put(new T.BoxGeometry(.15,.069,.12),i===11?t.a:t.c,1.32+.28*Math.cos(a),.28*Math.sin(a),0,a)}
  ring(t.c,1.32,0,0,.22,.068)
 }
 for(const s of [-1,1]){
  if(i===10)put(new T.TorusGeometry(.16,.07,6,18,4.7),gold,1.34,0,s*.14).rotation.z=.8;
  else if(i===5||i===12||i===14){
   put(new T.SphereGeometry(.185,10,7),t.c,1.41,0,s*.1);
   jewel(i===12?gold:t.c,1.35,.21,s*.13,.11,.24,.1);
   put(new T.SphereGeometry(.047,7,5),0x141321,1.44,.045,s*.273)
  }else jewel(i===0?t.c:t.a,1.32,0,s*.12,.162,.16,.085)
 }
 if(detail){
 const metal=i===0?0x99bedc:gold;
 for(let s of [-1,1]){
 put(new T.IcosahedronGeometry(.092,1),t.c,1.32,0,s*.151);
 for(let j=0;j<8;j++)put(new T.SphereGeometry(.017,10,8),metal,1.32+.115*Math.cos(j*.785),.115*Math.sin(j*.785),s*.139);
 }
 for(let x of [-.39,.72,1.07])put(new T.CylinderGeometry(.098,.098,.04,28),metal,x,0,0,Math.PI/2);
 for(let j=0;j<10;j++)put(new T.TorusGeometry(.085,.014,8,28),j%3===0?metal:t.h,-.18+j*.095,0,0,1.56).rotation.y=1.57;
 for(const side of [-1,1]){
  ring(metal,1.32,0,side*.124,.145,.016);
  if(![6,8,9,11,12,15].includes(i)){
   let ctrl=[[1.35,.185],[1.381,.36],[1.34,.55],[1.26,.73],[1.08,.92]];
   const c=new T.CatmullRomCurve3(ctrl.map(([x,y])=>new T.Vector3(x,y*side,.069)));
   put(new T.TubeGeometry(c,28,.009,6),metal,0,0,0);
   for(let j=0;j<3;j++)put(new T.SphereGeometry(.018,12,8),metal,1.255,.22*side+j*.078*side,.064)
  }
 }
 for(const m of palette.values()){m.roughness=.33;m.metalness=.24}
 }
 toolCache[key]=p;return p.clone()
}
function mkPick(i){const p=toolShape(window.Fleet?.toolIndex(i)??i);p.rotation.y=Math.PI;p.scale.setScalar(.01);return p}
let preview3D,shopFrame=0;
function inspectTool(i){
 const t=PICKS[i],b=$('buyPick');
 document.querySelectorAll('[data-pick]').forEach(el=>el.classList.toggle('inspected',+el.dataset.pick===i));
 $('pickName').textContent=t.n;$('perk').textContent=t.ds;
 b.textContent=pi===i?'В руках':OWN[i]?'Взять':coins<t.pr?'Нужно ещё '+(t.pr-coins)+' мон.':'Купить за '+t.pr;
 b.disabled=pi===i||(!OWN[i]&&coins<t.pr);
 b.onclick=()=>{
  if(!OWN[i]){if(coins<t.pr)return;coins-=t.pr;OWN[i]=1;snd('coin')}
  setPick(i,1);upd();updInv();refreshPirateLobby();renderShop()
 };
 cancelAnimationFrame(shopFrame);
 const box=$('model3d');
 try{
  if(!preview3D){
   const T=THREE,r=new T.WebGLRenderer({alpha:true,antialias:true}),s=new T.Scene(),c=new T.OrthographicCamera(-1.65,1.65,1.65,-1.65,.1,10),l=new T.DirectionalLight(0xffedd6,.7);
   r.setSize(360,360,false);r.outputEncoding=T.sRGBEncoding;c.position.z=5;l.position.set(2,3,6);
   s.add(l,new T.HemisphereLight(0xffffff,0xb6d4ff,.76));preview3D={s,r,c}
  }
  const {s,r,c}=preview3D;let size=0;const resize=()=>{const d=Math.min(720,Math.ceil(box.clientWidth*Math.min(2,devicePixelRatio)));if(d&&d!==size){size=d;r.setSize(d,d,false)}};
  box.replaceChildren(r.domElement);
  if(preview3D.group)s.remove(preview3D.group);
  const group=preview3D.group=new THREE.Group(),shape=toolShape(i,true);shape.position.x=-.58;group.add(shape);s.add(group);group.rotation.z=.91;
  let last=-100,angle=0,drag=null;
  box.onpointerdown=e=>{drag=e.clientX;box.setPointerCapture(e.pointerId)};
  box.onpointermove=e=>{if(drag!=null){angle+=(e.clientX-drag)*.024;drag=e.clientX}};
  box.onpointercancel=box.onpointerup=()=>drag=null;
  const motion=!matchMedia('(prefers-reduced-motion:reduce)').matches;
  function frame(time){
   if($('shop').classList.contains('hide'))return;
   if(!document.hidden){resize();group.rotation.x=angle+(motion&&drag==null?.38*Math.sin(time*.0016):0);r.render(s,c);last=time}
   shopFrame=requestAnimationFrame(frame)
  }
  shopFrame=requestAnimationFrame(frame)
 }catch{box.innerHTML=toolIcon(i)}
}
function renderShop(){
 $('sht').innerHTML='Мастерская <small>'+OWN.filter(Boolean).length+' / 16</small><span>'+coins+' мон.</span>';
 $('shl').innerHTML=`<section id="catalog">${PICKS.map((p,i)=>`<button data-pick="${i}">${toolIcon(i)}<span>${p.n}</span><small>${i===pi?'В руках':OWN[i]?'В коллекции':p.pr+' мон.'}</small></button>`).join('')}</section><aside><div id="model3d"></div><div><small>3D　·　Потяни, чтобы повернуть</small><h2 id="pickName"></h2><div id="perk"></div><button id="buyPick"></button></div></aside>`;
 document.querySelectorAll('[data-pick]').forEach(b=>b.onclick=()=>inspectTool(+b.dataset.pick));
 inspectTool(pi);const el=document.querySelector('[data-pick="'+pi+'"]');
 requestAnimationFrame(()=>el.scrollIntoView({block:'nearest'}))
}
