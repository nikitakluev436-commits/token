/* =====================================================================
   upgrade.js — «Остров сокровищ»: модуль визуального и игрового апгрейда.
   Загружается ПОСЛЕ основного скрипта index.html и подключается к нему через
   глобальные функции, которые тот уже объявляет (burst, shoot, mkGun, mkChest,
   updateKrakenWorld, celebrate ...). Базовые системы не удаляются — только
   расширяются или заменяются более качественными версиями с тем же API.
   Содержимое:
     1. Утилиты, адаптивное качество
     2. Рендер: тонмаппинг, свет, небо, окружение (env map), вода, прибой
     3. Ландшафт, деревья, камни, текстуры дерева/камня/черепицы
     4. VFX: пул частиц (2 draw call), осколки (InstancedMesh), кольца,
        декали, телеграфы опасности, вспышки света, молнии
     5. Оружие: модели, дульные вспышки, трассеры, попадания, взрывы
     6. Сундуки, легендарные сундуки, жетон, раскопки, подбор лута
     7. Кракен: новая модель (skinned-щупальца с присосками) и бой с боссом
     8. НЛО: модель, луч, похищения, бой, крушение, трофеи
     9. События «Кракен × НЛО»
    10. Камера, звук, интеграция в цикл
   ===================================================================== */
(function(){
'use strict';
if(typeof THREE==='undefined'||typeof sc==='undefined'||typeof pl==='undefined'){console.warn('[upgrade] base game not found');return}

/* ---------- 1. Утилиты ---------- */
const TAU=Math.PI*2,V3=THREE.Vector3;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,rnd=(a,b)=>a+Math.random()*(b-a);
const sstep=(a,b,t)=>{t=clamp((t-a)/(b-a),0,1);return t*t*(3-2*t)};
const eOut=t=>1-Math.pow(1-clamp(t,0,1),3),eIn=t=>Math.pow(clamp(t,0,1),3);
const eIO=t=>{t=clamp(t,0,1);return t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2};
const angD=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const damp=(a,b,r,dt)=>a+(b-a)*(1-Math.exp(-r*dt));
const dampAng=(a,b,r,dt)=>a+angD(a,b)*(1-Math.exp(-r*dt));
const d2=(ax,az,bx,bz)=>Math.hypot(ax-bx,az-bz);
const T0=new V3(),T1=new V3(),T2=new V3(),T3=new V3(),T4=new V3();
const KEYS=k;// карта нажатых клавиш базовой игры
let clock=0;
const hexRGB=h=>[(h>>16&255)/255,(h>>8&255)/255,(h&255)/255];
const linRGB=h=>hexRGB(h).map(v=>Math.pow(v,2.2));// sRGB-палитра → линейные цвета вершин
const nearPlayer=(x,z,r)=>Math.hypot(pl.position.x-x,pl.position.z-z)<r;
let msgCd=0;function sayRare(s,cd=4){if(msgCd>0)return;msgCd=cd;say(s)}

// Адаптивное качество: подстраивает pixel ratio и бюджет частиц под реальный FPS.
const Q={pr:Math.min(devicePixelRatio||1,1.6),max:Math.min(devicePixelRatio||1,1.6),acc:0,frames:0,budget:1,mobile:matchMedia&&matchMedia('(pointer:coarse)').matches};
if(Q.mobile){Q.max=Math.min(Q.max,1.2);Q.pr=Q.max;ren.setPixelRatio(Q.pr);rs();Q.budget=.7}
let qualityMode='high';
function setGameQuality(mode){
  qualityMode=['auto','low','high'].includes(mode)?mode:'auto';
  try{localStorage.setItem('token.graphics',qualityMode)}catch{}
  Q.acc=Q.frames=0;
  Q.pr=qualityMode==='low'?.7:qualityMode==='high'?Math.min(devicePixelRatio||1,2):Q.max;Q.budget=qualityMode==='low'?.4:Q.mobile&&qualityMode==='auto'?.7:1;
  ren.setPixelRatio(Q.pr);rs();return qualityMode
}
window.setGameQuality=setGameQuality;window.gameQuality=()=>qualityMode;
try{setGameQuality(localStorage.getItem('token.graphics')||'high')}catch{setGameQuality('auto')}
function adaptQuality(dt){
  if(paused||qualityMode!=='auto')return;Q.acc+=dt;Q.frames++;if(Q.acc<2.5)return;
  const ft=Q.acc/Q.frames;Q.acc=0;Q.frames=0;
  if(ft>.026&&Q.pr>.7){Q.pr=Math.max(.7,Q.pr-.15);ren.setPixelRatio(Q.pr);rs();Q.budget=Math.max(.4,Q.budget-.15)}
  else if(ft<.0145&&(Q.pr<Q.max||Q.budget<1)){Q.pr=Math.min(Q.max,Q.pr+.1);ren.setPixelRatio(Q.pr);rs();Q.budget=Math.min(1,Q.budget+.1)}
}

/* ---------- 2. Рендер, свет, небо, вода ---------- */
const SUN_DIR=new V3(30,60,20).normalize();
const SKY_TOP=new THREE.Color(0x2f7fe0),SKY_HOR=new THREE.Color(0xcdeeff),FOG_COL=new THREE.Color(0xc4e6f8);
ren.toneMapping=THREE.NoToneMapping;// стилизованная палитра: ACES гасил насыщенность
{
  const hemi=sc.children.find(o=>o.isHemisphereLight);
  if(hemi){hemi.color.set(0xe4f4ff);hemi.groundColor.set(0x6c8a4a);hemi.intensity=.66}
  dl.color.set(0xfff1d8);dl.intensity=.79;dl.shadow.bias=-.00035;if('normalBias' in dl.shadow)dl.shadow.normalBias=.035;
  const rim=new THREE.DirectionalLight(0xa8ccff,.22);rim.position.set(-40,22,-35);sc.add(rim);
  sc.fog=new THREE.Fog(FOG_COL,120,440);sc.background=FOG_COL.clone();
}
// Небо: градиент + солнце + дымка у горизонта (фрагментный шейдер вместо vertex colors).
sky.material=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,
  uniforms:{top:{value:SKY_TOP},hor:{value:SKY_HOR},sun:{value:SUN_DIR},flash:{value:0}},
  vertexShader:'varying vec3 vD;void main(){vD=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform vec3 top,hor,sun;uniform float flash;varying vec3 vD;void main(){float h=vD.y;vec3 c=mix(hor,top,pow(max(h,0.),.5));c=mix(c,hor*.92,smoothstep(0.,-.25,h));float s=max(dot(normalize(vD),sun),0.);c+=vec3(1.,.93,.75)*(pow(s,900.)*2.5+pow(s,40.)*.22+pow(s,6.)*.08);c+=vec3(.85,.9,1.)*flash;gl_FragColor=vec4(c,1.);}'});
// Окружение для PBR-материалов (металл, стекло, мокрая кожа отражают небо).
try{// equirect-градиент неба → PMREM (fromScene с ShaderMaterial в r128 давал чёрную карту)
  const c=document.createElement('canvas');c.width=256;c.height=128;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,128);g.addColorStop(0,'#3d86e0');g.addColorStop(.47,'#d4eeff');g.addColorStop(.53,'#a8b890');g.addColorStop(1,'#56663f');x.fillStyle=g;x.fillRect(0,0,256,128);
  const rg=x.createRadialGradient(40,30,0,40,30,26);rg.addColorStop(0,'rgba(255,250,225,1)');rg.addColorStop(1,'rgba(255,250,225,0)');x.fillStyle=rg;x.fillRect(0,0,256,128);
  const t=new THREE.CanvasTexture(c);t.mapping=THREE.EquirectangularReflectionMapping;t.encoding=THREE.sRGBEncoding;
  const pm=new THREE.PMREMGenerator(ren);sc.environment=pm.fromEquirectangular(t).texture;t.dispose();}catch(e){console.warn('[upgrade] env map skipped',e)}

function canvasTex(sz,draw,rep,srgb=true){const c=document.createElement('canvas');c.width=c.height=sz;draw(c.getContext('2d'),sz);const t=new THREE.CanvasTexture(c);if(rep){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep,rep)}if(srgb)t.encoding=THREE.sRGBEncoding;t.anisotropy=Math.min(8,ren.capabilities.getMaxAnisotropy());return t}
// Карта нормалей воды из суммы волн (тайлится бесшовно).
const WATER_N=(()=>{const S=256,c=document.createElement('canvas');c.width=c.height=S;const x=c.getContext('2d'),im=x.createImageData(S,S),hgt=new Float32Array(S*S);
  const W=[[3,1,.9],[1,4,.7],[5,-2,.45],[-3,5,.4],[7,3,.25],[2,-7,.22],[9,-5,.12],[-11,4,.1]];
  for(let j=0;j<S;j++)for(let i=0;i<S;i++){let h=0;for(const[a,b,amp]of W)h+=Math.sin((i*a+j*b)/S*TAU+a*1.7)*amp;hgt[j*S+i]=h}
  for(let j=0;j<S;j++)for(let i=0;i<S;i++){const l=hgt[j*S+(i+S-1)%S],r=hgt[j*S+(i+1)%S],u=hgt[((j+S-1)%S)*S+i],d=hgt[((j+1)%S)*S+i];let nx=(l-r)*1.4,ny=(u-d)*1.4,nz=1;const L=Math.hypot(nx,ny,nz);const q=(j*S+i)*4;im.data[q]=(nx/L*.5+.5)*255;im.data[q+1]=(ny/L*.5+.5)*255;im.data[q+2]=(nz/L*.5+.5)*255;im.data[q+3]=255}
  x.putImageData(im,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(70,70);return t})();
const WATER_N2=WATER_N.clone();WATER_N2.needsUpdate=true;WATER_N2.repeat.set(23,23);
w.material=new THREE.MeshStandardMaterial({color:0x0d7fa8,roughness:.12,metalness:.08,transparent:true,opacity:.69,normalMap:WATER_N,normalScale:new THREE.Vector2(.42,.42),envMapIntensity:1.1});
w.receiveShadow=true;w.castShadow=false;
// Глубоководный слой: тёмная подложка под прозрачной водой даёт переход «отмель → глубина».
{const deep=new THREE.Mesh(new THREE.RingGeometry(1.06,3.2,96,1),new THREE.MeshBasicMaterial({color:0x0a4a6e,transparent:true,opacity:.55,depthWrite:false}));deep.scale.set(540,360,1);deep.rotation.x=-Math.PI/2;deep.position.y=-.6;deep.renderOrder=-.5;sc.add(deep)}
// Прибой: анимированная полоса пены по линии берега (шейдер, 1 draw call). Старые спрайты-пятна скрыты.
const SURF=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:0}},
  vertexShader:'varying vec2 vP;void main(){vP=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform float t;varying vec2 vP;float h(float n){return fract(sin(n)*43758.5453);}void main(){float r=length(vP);float a=atan(vP.y,vP.x);float k=(r-1.)/.05;float n=sin(a*90.+t*.7)*.5+sin(a*233.-t*1.3)*.3+sin(a*37.+t*.4)*.2;float wv=fract(k*1.6-t*.32+n*.08);float band=smoothstep(.0,.08,wv)*(1.-smoothstep(.12,.42,wv));float edge=smoothstep(.0,.25,k)*(1.-smoothstep(.55,1.,k));float lap=smoothstep(.27,.33,k+.04*sin(a*60.+t*1.1))*(1.-smoothstep(.33,.48,k));float al=(band*.7+lap*.75)*edge;gl_FragColor=vec4(vec3(.95,.99,1.),al*.85);}'});
{const surf=new THREE.Mesh(new THREE.RingGeometry(1.0,1.05,720,3),SURF);surf.visible=false;surf.rotation.x=-Math.PI/2;surf.position.y=.07;surf.renderOrder=2;sc.add(surf);
  sc.children.forEach(o=>{if(o.isSprite&&window.FOAM2&&o.material===FOAM2)o.visible=false})}

/* ---------- 3. Ландшафт, растительность, текстуры ---------- */
{ // Перекраска рельефа: песок/мокрый песок/трава/лес/скалы по уклону/снег/базальт вулкана, плавные переходы.
  const pa=TG.attributes.position,nr=TG.attributes.normal,cl=TG.attributes.color,c=new THREE.Color(),c2=new THREE.Color();
  const districts=POI.slice(22,frontierStart).map(({x,z},i)=>[x,z,new THREE.Color([0xe3b15d,0x8058ab,0xedaf63,0x10817b,0x387791,0x88b211,0x407496,0x167e95,0xbd5826,0x368cc3,0xdb9848,0x9ca355,0xb65175,0x83a542][i])]);
  const SAND=new THREE.Color(0xf2d696),WET=new THREE.Color(0xc9ad70),UND=new THREE.Color(0x7fb9a6),G1=new THREE.Color(0x5cb03f),G2=new THREE.Color(0x82c64c),G3=new THREE.Color(0x4c973c),FOR=new THREE.Color(0x4a8a3a),ROCK=new THREE.Color(0x8b8780),ROCK2=new THREE.Color(0x6f6a63),SNOW=new THREE.Color(0xf4f7fb),BAS=new THREE.Color(0x4a3f3b);
  for(let i=0;i<pa.count;i++){const x=pa.getX(i),z=pa.getZ(i),h=pa.getY(i),ny=nr.getY(i),e=coast(x,z);
    const n1=Math.sin(x*.11+Math.sin(z*.07)*2)*Math.cos(z*.09+Math.sin(x*.05)*2),n2=Math.sin(x*.47+z*.31)*Math.sin(z*.53-x*.21);
    c.copy(G1).lerp(G2,clamp(.5+n1*.5,0,1)).lerp(G3,clamp(n2*.6,0,.5));
    c.lerp(FOR,sstep(6,10,h)*.7);
    c.lerp(c2.setHex(0xda7943),sstep(190,285,x)*sstep(15,105,z));c.lerp(c2.setHex(0x179a82),sstep(-170,-305,x)*.72);
    for(const [a,b,col] of districts){
      const d=(x-a)**2+(z-b)**2;
      if(d<3200)c.lerp(col,.84*(1-sstep(18,52,Math.sqrt(d)+n1*6)))}
    c.lerp(SAND,1-sstep(.13,.175,e+n2*.006));
    c.lerp(WET,1-sstep(1.0,1.7,h));
    c.lerp(UND,1-sstep(-.4,.6,h));
    c2.copy(ROCK).lerp(ROCK2,clamp(.5+n2*.5,0,1));
    c.lerp(c2,sstep(.91,.63,ny)*sstep(1.5,3,h));
    c.lerp(SNOW,sstep(41,54,h+n1*1.5)*sstep(.55,.8,ny));
    const dv=Math.hypot(x+210,z-125);if(dv<55)c.lerp(BAS,(1-sstep(25,55,dv))*.8);
    c.multiplyScalar(.94+Math.random()*.08);cl.setXYZ(i,c.r,c.g,c.b)}
  cl.needsUpdate=true;
  // Trails installs one world-space terrain material after both grids are loaded.
}

// Текстуры: доски с волокнами, каменная кладка, черепица.
const PLANK=canvasTex(256,(x,S)=>{x.fillStyle='#8a5a2b';x.fillRect(0,0,S,S);for(let p=0;p<8;p++){const px=p*32,tone=Math.random()*24-12;x.fillStyle=`rgb(${138+tone},${90+tone*.7},${43+tone*.4})`;x.fillRect(px+1,0,30,S);x.strokeStyle='rgba(60,30,10,.28)';x.lineWidth=1;for(let g=0;g<6;g++){x.beginPath();const gx=px+4+g*4.5+Math.random()*2;x.moveTo(gx,0);for(let y=0;y<=S;y+=16)x.lineTo(gx+Math.sin(y*.05+g+p)*1.6,y);x.stroke()}if(Math.random()<.6){const ky=Math.random()*S;x.fillStyle='rgba(70,35,12,.5)';x.beginPath();x.ellipse(px+16,ky,3,6,0,0,TAU);x.fill()}x.fillStyle='rgba(30,14,4,.75)';x.fillRect(px,0,1.5,S);x.fillStyle='rgba(40,40,40,.8)';x.fillRect(px+5,6,2,2);x.fillRect(px+25,6,2,2);x.fillRect(px+5,S-8,2,2);x.fillRect(px+25,S-8,2,2)}for(let i=0;i<1400;i++){x.fillStyle=`rgba(${Math.random()<.5?'0,0,0':'255,230,200'},${Math.random()*.07})`;x.fillRect(Math.random()*S,Math.random()*S,2,2)}});
const STONEX=canvasTex(256,(x,S)=>{x.fillStyle='#6f7177';x.fillRect(0,0,S,S);const rows=6,rh=S/rows;for(let r=0;r<rows;r++){const off=(r%2)*30;for(let cx=-60;cx<S;cx+=58+Math.random()*10){const tone=Math.random()*30-15,bw=52+Math.random()*8;x.fillStyle=`rgb(${143+tone},${145+tone},${152+tone})`;x.beginPath();const X=cx+off+3,Y=r*rh+3;x.moveTo(X+4,Y);x.lineTo(X+bw-4,Y);x.quadraticCurveTo(X+bw,Y,X+bw,Y+4);x.lineTo(X+bw,Y+rh-8);x.quadraticCurveTo(X+bw,Y+rh-6,X+bw-4,Y+rh-6);x.lineTo(X+4,Y+rh-6);x.quadraticCurveTo(X,Y+rh-6,X,Y+rh-10);x.lineTo(X,Y+4);x.quadraticCurveTo(X,Y,X+4,Y);x.fill();x.fillStyle='rgba(255,255,255,.08)';x.fillRect(X+2,Y+1,bw-4,3)}}for(let i=0;i<2600;i++){x.fillStyle=`rgba(${Math.random()<.5?'0,0,0':'255,255,255'},${Math.random()*.09})`;x.fillRect(Math.random()*S,Math.random()*S,2,2)}x.fillStyle='rgba(60,110,50,.25)';for(let i=0;i<30;i++){x.beginPath();x.arc(Math.random()*S,Math.random()*S,2+Math.random()*6,0,TAU);x.fill()}});
const TILE=canvasTex(256,(x,S)=>{x.fillStyle='#7a2416';x.fillRect(0,0,S,S);for(let r=0;r<10;r++)for(let c=0;c<9;c++){const cx=c*30+(r%2)*15,cy=r*26;const tone=Math.random()*30-15;const g=x.createLinearGradient(0,cy,0,cy+26);g.addColorStop(0,`rgb(${205+tone},${78+tone*.5},${52})`);g.addColorStop(1,`rgb(${150+tone},${48},${32})`);x.fillStyle=g;x.beginPath();x.arc(cx,cy,15,0,Math.PI);x.lineTo(cx-15,cy);x.fill()}});
WOOD.map=PLANK;WOOD.needsUpdate=true;STONE.map=STONEX;STONE.needsUpdate=true;
ROOF.map=TILE;ROOF.color.set(0xffffff);ROOF.needsUpdate=true;
if(typeof BMAT!=='undefined'){BMAT.wood.map=PLANK;BMAT.stone.map=STONEX;BMAT.wood.needsUpdate=BMAT.stone.needsUpdate=true}

/* ---------- 4. VFX ---------- */
const SOFT=canvasTex(64,(x,S)=>{const g=x.createRadialGradient(S/2,S/2,0,S/2,S/2,S/2);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.25,'rgba(255,255,255,.75)');g.addColorStop(.6,'rgba(255,255,255,.18)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,S,S)},0,false);
const SMOKE=canvasTex(128,(x,S)=>{for(let i=0;i<26;i++){const r=14+Math.random()*24,a=Math.random()*TAU,d=Math.random()*S*.22,cx=S/2+Math.cos(a)*d,cy=S/2+Math.sin(a)*d,g=x.createRadialGradient(cx,cy,0,cx,cy,r);g.addColorStop(0,'rgba(255,255,255,.34)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,S,S)}const m=x.getImageData(0,0,S,S);for(let j=0;j<S;j++)for(let i=0;i<S;i++){const d=Math.hypot(i-S/2,j-S/2)/(S/2),q=(j*S+i)*4;m.data[q+3]*=clamp(1.15-d,0,1)}x.putImageData(m,0,0)},0,false);
const P_VS='attribute float size;attribute vec4 rgba;varying vec4 vC;uniform float scale;void main(){vC=rgba;vec4 mv=modelViewMatrix*vec4(position,1.0);gl_PointSize=min(size*scale/max(.2,-mv.z),600.);gl_Position=projectionMatrix*mv;}';
const P_FS='uniform sampler2D map;varying vec4 vC;void main(){vec4 t=texture2D(map,gl_PointCoord);float a=vC.a*t.a;if(a<.003)discard;gl_FragColor=vec4(vC.rgb*t.rgb,a);}';
const STR=20;
// Система частиц: структура массивов, удаление swap-с-последним, setDrawRange — без аллокаций в кадре.
function PSys(cap,blending,tex,order){
  const geo=new THREE.BufferGeometry(),pos=new Float32Array(cap*3),rgba=new Float32Array(cap*4),size=new Float32Array(cap),D=new Float32Array(cap*STR);
  const aP=new THREE.BufferAttribute(pos,3),aC=new THREE.BufferAttribute(rgba,4),aS=new THREE.BufferAttribute(size,1);
  [aP,aC,aS].forEach(a=>a.setUsage(THREE.DynamicDrawUsage));geo.setAttribute('position',aP);geo.setAttribute('rgba',aC);geo.setAttribute('size',aS);geo.setDrawRange(0,0);
  const mat=new THREE.ShaderMaterial({uniforms:{map:{value:tex},scale:{value:500}},vertexShader:P_VS,fragmentShader:P_FS,transparent:true,depthWrite:false,blending});
  const pts=new THREE.Points(geo,mat);pts.frustumCulled=false;pts.renderOrder=order;sc.add(pts);
  const S={cap,n:0,mat,
    emit(x,y,z,vx,vy,vz,life,s0,s1,c0,c1,a,grav,drag,fin){if(S.n>=Math.floor(cap*Q.budget))return;const o=S.n*STR,A=hexRGB(c0),B=hexRGB(c1);D[o]=x;D[o+1]=y;D[o+2]=z;D[o+3]=vx;D[o+4]=vy;D[o+5]=vz;D[o+6]=0;D[o+7]=life;D[o+8]=s0;D[o+9]=s1;D[o+10]=A[0];D[o+11]=A[1];D[o+12]=A[2];D[o+13]=B[0];D[o+14]=B[1];D[o+15]=B[2];D[o+16]=a;D[o+17]=grav;D[o+18]=drag;D[o+19]=fin;S.n++},
    update(dt){let n=S.n;for(let i=0;i<n;i++){let o=i*STR;D[o+6]+=dt;if(D[o+6]>=D[o+7]){n--;if(i<n){D.copyWithin(o,n*STR,n*STR+STR)}i--;continue}
        const dr=Math.max(0,1-D[o+18]*dt);D[o+3]*=dr;D[o+4]=D[o+4]*dr-D[o+17]*dt;D[o+5]*=dr;D[o]+=D[o+3]*dt;D[o+1]+=D[o+4]*dt;D[o+2]+=D[o+5]*dt;
        const t=D[o+6]/D[o+7],fi=D[o+19],f=t<fi?t/fi:Math.pow(1-(t-fi)/(1-fi),1.3),e=1-(1-t)*(1-t);
        pos[i*3]=D[o];pos[i*3+1]=D[o+1];pos[i*3+2]=D[o+2];size[i]=D[o+8]+(D[o+9]-D[o+8])*e;
        rgba[i*4]=D[o+10]+(D[o+13]-D[o+10])*t;rgba[i*4+1]=D[o+11]+(D[o+14]-D[o+11])*t;rgba[i*4+2]=D[o+12]+(D[o+15]-D[o+12])*t;rgba[i*4+3]=D[o+16]*f}
      S.n=n;geo.setDrawRange(0,n);aP.needsUpdate=aC.needsUpdate=aS.needsUpdate=true}};
  return S;
}
const PA=PSys(1800,THREE.AdditiveBlending,SOFT,6);// искры, огонь, энергия
const PS=PSys(1100,THREE.NormalBlending,SMOKE,5);// дым, пыль, брызги
const PW=PSys(700,THREE.NormalBlending,SOFT,5);// капли, конфетти, мелкая пыль
// Осколки/обломки: один InstancedMesh с цветом на экземпляр.
const DBR=(()=>{const cap=240,mesh=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),new THREE.MeshLambertMaterial({color:0xffffff}),cap);mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);mesh.setColorAt(0,new THREE.Color(1,1,1));mesh.count=0;mesh.frustumCulled=false;mesh.castShadow=false;sc.add(mesh);
  const it=[],O=new THREE.Object3D(),C=new THREE.Color();
  return{add(x,y,z,vx,vy,vz,s,col,life,flat){if(it.length>=Math.floor(cap*Q.budget))return;it.push({x,y,z,vx,vy,vz,rx:Math.random()*6,ry:Math.random()*6,rz:0,wx:rnd(-9,9),wy:rnd(-9,9),wz:rnd(-9,9),s,col,life,max:life,flat:flat?1:0,b:0})},
    update(dt){for(let i=it.length-1;i>=0;i--){const q=it[i];q.life-=dt;if(q.life<=0){it[i]=it[it.length-1];it.pop();continue}q.vy-=22*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;q.rx+=q.wx*dt;q.ry+=q.wy*dt;q.rz+=q.wz*dt;const g=Math.max(Hs(q.x,q.z,q.y+.5),q.x*q.x/102400+q.z*q.z/44100>1.04?-.2:-9);if(q.y<g+q.s*.3){q.y=g+q.s*.3;if(q.vy<-2&&q.b<3){q.vy*=-.32;q.b++}else q.vy=0;q.vx*=.55;q.vz*=.55;q.wx*=.5;q.wy*=.5;q.wz*=.5}}
      for(let i=0;i<it.length;i++){const q=it[i],sh=Math.min(1,q.life/(q.max*.3));O.position.set(q.x,q.y,q.z);O.rotation.set(q.rx,q.ry,q.rz);O.scale.set(q.s*sh,q.s*sh*(q.flat?.22:1),q.s*sh);O.updateMatrix();mesh.setMatrixAt(i,O.matrix);mesh.setColorAt(i,C.setHex(q.col))}
      mesh.count=it.length;mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true}}})();
// Кольца ударных волн (пул).
const RING_G=new THREE.RingGeometry(.84,1,64),RINGS=[],ZAX=new V3(0,0,1);
for(let i=0;i<20;i++){const m=new THREE.Mesh(RING_G,new THREE.MeshBasicMaterial({color:0xffffff,transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending}));m.visible=false;m.renderOrder=6;sc.add(m);RINGS.push({m,t:0,d:1,on:0})}
function ring(x,y,z,r0,r1,dur,col,op=.9,flat=true,add=true,dir=null){const R=RINGS.find(q=>!q.on)||RINGS[0];R.on=1;R.t=0;R.d=dur;R.r0=r0;R.r1=r1;R.op=op;const m=R.m;m.visible=true;m.position.set(x,y,z);m.material.color.setHex(col);m.material.blending=add?THREE.AdditiveBlending:THREE.NormalBlending;if(flat)m.rotation.set(-Math.PI/2,0,0);else if(dir){m.quaternion.setFromUnitVectors(ZAX,dir)}else m.quaternion.copy(cam.quaternion);m.scale.setScalar(r0);return R}
function updRings(dt){for(const R of RINGS){if(!R.on)continue;R.t+=dt;const f=R.t/R.d;if(f>=1){R.on=0;R.m.visible=false;continue}R.m.scale.setScalar(lerp(R.r0,R.r1,eOut(f)));R.m.material.opacity=R.op*(1-f)*(1-f)}}
// Декали (выжженная земля, трещины, мокрые пятна).
const SCORCH=canvasTex(128,(x,S)=>{const g=x.createRadialGradient(S/2,S/2,4,S/2,S/2,S/2);g.addColorStop(0,'rgba(10,8,6,.9)');g.addColorStop(.55,'rgba(25,18,12,.6)');g.addColorStop(1,'rgba(30,20,10,0)');x.fillStyle=g;x.fillRect(0,0,S,S);x.strokeStyle='rgba(5,4,3,.6)';x.lineWidth=2;for(let i=0;i<9;i++){let a=Math.random()*TAU,r=8,px=S/2,py=S/2;x.beginPath();x.moveTo(px,py);while(r<S*.48){r+=6+Math.random()*6;a+=(Math.random()-.5)*.7;x.lineTo(S/2+Math.cos(a)*r,S/2+Math.sin(a)*r)}x.stroke()}},0,false);
const DEC_G=new THREE.PlaneGeometry(1,1),DECALS=[];
for(let i=0;i<14;i++){const m=new THREE.Mesh(DEC_G,new THREE.MeshBasicMaterial({map:SCORCH,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,color:0xffffff}));m.rotation.x=-Math.PI/2;m.visible=false;m.renderOrder=1;sc.add(m);DECALS.push({m,t:0,d:1,on:0})}
let decI=0;function decal(x,z,r,dur=14,col=0xffffff){const q=DECALS[decI++%DECALS.length];q.on=1;q.t=0;q.d=dur;q.m.visible=true;q.m.material.color.setHex(col);q.m.position.set(x,Math.max(Hs(x,z),0)+.06,z);q.m.scale.set(r*2,r*2,1);q.m.rotation.z=Math.random()*TAU;q.m.material.opacity=1}
function updDecals(dt){for(const q of DECALS){if(!q.on)continue;q.t+=dt;if(q.t>=q.d){q.on=0;q.m.visible=false;continue}q.m.material.opacity=1-sstep(q.d*.6,q.d,q.t)}}
// Телеграфы опасности: заполняющийся круг с обводкой и бегущими штрихами. Виден сквозь препятствия.
const TELE_G=new THREE.PlaneGeometry(2,2),TELES=[];
for(let i=0;i<10;i++){const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,uniforms:{p:{value:0},c:{value:new THREE.Color(1,.2,.1)},t:{value:0},a:{value:1}},
  vertexShader:'varying vec2 vU;void main(){vU=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform float p,t,a;uniform vec3 c;varying vec2 vU;void main(){float d=length(vU);if(d>1.)discard;float ang=atan(vU.y,vU.x);float rim=smoothstep(.86,.93,d)*(1.-smoothstep(.97,1.,d));float dash=step(.5,fract(ang*3.82+t*.8));float fill=(1.-smoothstep(p-.03,p,d))*.32;float front=smoothstep(p-.07,p,d)*(1.-smoothstep(p,p+.02,d))*.8;float pulse=.75+.25*sin(t*14.);float al=(rim*(.55+.45*dash)*pulse+fill+front)*a;gl_FragColor=vec4(c*(1.2+front),al);}'});
  const m=new THREE.Mesh(TELE_G,mat);m.rotation.x=-Math.PI/2;m.visible=false;m.renderOrder=9;sc.add(m);TELES.push({m,mat,on:0})}
function tele(x,y,z,r,col=0xff3020){const q=TELES.find(q=>!q.on);if(!q)return{set(){},move(){},done(){}};q.on=1;q.m.visible=true;q.m.position.set(x,y+.12,z);q.m.scale.set(r,r,1);q.mat.uniforms.c.value.setHex(col);q.mat.uniforms.p.value=0;q.mat.uniforms.a.value=1;
  return{q,set(p,a=1){q.mat.uniforms.p.value=p;q.mat.uniforms.a.value=a},move(x2,y2,z2,r2){q.m.position.set(x2,y2+.12,z2);if(r2)q.m.scale.set(r2,r2,1)},done(){q.on=0;q.m.visible=false}}}
function updTeles(){for(const q of TELES)if(q.on)q.mat.uniforms.t.value=clock}
// Вспышки света: 2 постоянных PointLight (количество источников не меняется → нет перекомпиляции шейдеров).
const FL=[0,1].map(()=>{const l=new THREE.PointLight(0xffffff,0,30,2);sc.add(l);return{l,t:0,d:1,i:0}});
function flash(x,y,z,col,inten,dist,dur){const f=FL.reduce((a,b)=>a.l.intensity<=b.l.intensity?a:b);f.l.position.set(x,y,z);f.l.color.setHex(col);f.l.distance=dist;f.i=inten;f.t=0;f.d=dur;f.l.intensity=inten}
function updFlash(dt){for(const f of FL){if(f.l.intensity<=0)continue;f.t+=dt;f.l.intensity=f.i*Math.max(0,1-f.t/f.d)**2;if(f.t>=f.d)f.l.intensity=0}}
// Молния (редко: только при ярости кракена).
const BOLTS=[];const BOLT_M=new THREE.MeshBasicMaterial({color:0xdff4ff,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,fog:false});
function lightning(x,z){const pts=[];let px=x+rnd(-20,20),pz=z+rnd(-20,20);for(let i=0;i<=14;i++){const f=i/14;pts.push(new V3(lerp(px,x,f)+rnd(-3,3)*(1-f*.5),lerp(95,.2,f),lerp(pz,z,f)+rnd(-3,3)*(1-f*.5)))}const g=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts,false,'catmullrom',.1),48,.28,5,false),m=new THREE.Mesh(g,BOLT_M);sc.add(m);BOLTS.push({m,t:0});flash(x,30,z,0xcfe6ff,5,160,.35);sky.material.uniforms.flash.value=.55;splash(x,z,1.4);
  const d=Math.hypot(pl.position.x-x,pl.position.z-z);setTimeout(()=>sndThunder(Math.max(.15,1-d/260)),Math.min(1800,d*3))}
window.archLightning=lightning;function updBolts(dt){for(let i=BOLTS.length-1;i>=0;i--){const b=BOLTS[i];b.t+=dt;b.m.visible=b.t<.08||(b.t>.13&&b.t<.24);if(b.t>.3){sc.remove(b.m);b.m.geometry.dispose();BOLTS.splice(i,1)}}const u=sky.material.uniforms.flash;u.value=Math.max(0,u.value-dt*2.2)}

// Высокоуровневые эффекты
function sparks(x,y,z,n,col,spd=9,life=.5,size=.16,grav=14){n=Math.ceil(n);for(let i=0;i<n;i++){const a=Math.random()*TAU,u=Math.random()*2-1,s=spd*rnd(.4,1),r=Math.sqrt(1-u*u);PA.emit(x,y,z,Math.cos(a)*r*s,Math.abs(u)*s*.8+s*.25,Math.sin(a)*r*s,life*rnd(.6,1.2),size,size*.2,0xffffff,col,1,grav,1.2,.05)}}
function puff(x,y,z,n,col,size=1.2,spd=1.6,life=1.2,rise=.6){for(let i=0;i<n;i++){const a=Math.random()*TAU,s=spd*rnd(.3,1);PS.emit(x+rnd(-.3,.3),y+rnd(0,.3),z+rnd(-.3,.3),Math.cos(a)*s,rnd(.2,1)*rise,Math.sin(a)*s,life*rnd(.7,1.3),size*.5,size*rnd(1.2,1.8),col,col,.55,-.15,1.6,.12)}}
function splash(x,z,power=1,y=.15){const n=Math.ceil(22*power);for(let i=0;i<n;i++){const a=Math.random()*TAU,s=rnd(1,5)*power;PW.emit(x+Math.cos(a)*rnd(0,1.2)*power,y,z+Math.sin(a)*rnd(0,1.2)*power,Math.cos(a)*s,rnd(6,13)*Math.sqrt(power),Math.sin(a)*s,rnd(.8,1.4),.35*power,.12,0xffffff,0x9fe6ff,.95,20,.4,.05)}
  for(let i=0;i<Math.ceil(6*power);i++)PS.emit(x+rnd(-1,1)*power,y+rnd(0,1.5)*power,z+rnd(-1,1)*power,rnd(-1,1),rnd(1,3),rnd(-1,1),rnd(1,1.8),1.5*power,4*power,0xf4fbff,0xd8f2ff,.5,-.1,1.2,.1);
  ring(x,y+.05,z,.6*power,4.5*power,1.1,0xe8ffff,.75,true,false);ring(x,y+.06,z,.3*power,3*power,1.5,0x9fe6ff,.5,true,false)}
window.krakenSplash=(x,z,p=1)=>splash(x,z,p);
function dust(x,z,n,r,col=0xcbb48a){const y=Math.max(Hs(x,z),0)+.15;for(let i=0;i<n;i++){const a=Math.random()*TAU,s=rnd(1.5,4)*r*.4;PS.emit(x+Math.cos(a)*r*.3,y,z+Math.sin(a)*r*.3,Math.cos(a)*s,rnd(.3,1.4),Math.sin(a)*s,rnd(.9,1.6),r*.35,r*.9,col,col,.5,-.05,1.8,.1)}}
function debris(x,y,z,n,cols,spd=7,size=.22,flat=false){for(let i=0;i<n;i++){const a=Math.random()*TAU,s=spd*rnd(.4,1);DBR.add(x,y,z,Math.cos(a)*s,rnd(.5,1.2)*spd,Math.sin(a)*s,size*rnd(.6,1.4),cols[i%cols.length],rnd(1.2,2.2),flat)}}
function explosion(p,r=5,big=1){const x=p.x,y=p.y,z=p.z;const s=r/5*big;
  flash(x,y+1,z,0xffa040,3.2*big,r*6,.45);
  PA.emit(x,y,z,0,0,0,.18,r*1.2,r*2.6,0xffffff,0xffc060,1,0,0,.02);
  for(let i=0;i<18*s;i++){const a=Math.random()*TAU,u=rnd(-.2,1),v=rnd(2.5,7)*s;PA.emit(x,y,z,Math.cos(a)*v,u*v,Math.sin(a)*v,rnd(.45,.8),rnd(1,1.6)*s,rnd(2.4,3.6)*s,0xfff0b0,0xff4a10,.95,-1.5,3.2,.06)}
  for(let i=0;i<16*s;i++){const a=Math.random()*TAU,v=rnd(1,4)*s;PS.emit(x+rnd(-1,1),y+rnd(0,1),z+rnd(-1,1),Math.cos(a)*v,rnd(1.5,4),Math.sin(a)*v,rnd(1.6,2.8),rnd(1.2,2)*s,rnd(4,6.5)*s,0x5a5048,0x2c2a28,.62,-.5,1.3,.08)}
  sparks(x,y,z,26*s,0xffb040,18*Math.sqrt(s),.9,.2,14);
  debris(x,y+.3,z,Math.ceil(12*s),[0x3a3028,0x6b5a48,0x8a7a6a,0x2a2420],9*Math.sqrt(s),.28);
  ring(x,Math.max(Hs(x,z),0)+.15,z,.5,r*1.7,.5,0xffd8a0,.85,true,true);ring(x,y,z,.3,r*1.1,.3,0xffffff,.6,false,true);
  if(Hs(x,z)>.3&&y-Hs(x,z)<2.5)decal(x,z,r*.75);else if(Hs(x,z)<=.3)splash(x,z,s*1.2);
  const d=Math.hypot(pl.position.x-x,pl.position.z-z);shake=Math.max(shake,.8*big*Math.max(0,1-d/45))}

/* ---------- 5. Оружие ---------- */
const WMAT={};
function wmats(T){if(WMAT[T.t])return WMAT[T.t];const c=new THREE.Color(T.c);return WMAT[T.t]={
  acc:new THREE.MeshStandardMaterial({color:T.c,metalness:.35,roughness:.32,emissive:c.clone().multiplyScalar(.12)}),
  dark:new THREE.MeshStandardMaterial({color:0x2a2f38,metalness:.75,roughness:.38}),
  grip:new THREE.MeshStandardMaterial({color:0x1b1d22,metalness:.1,roughness:.85}),
  glow:new THREE.MeshBasicMaterial({color:T.c}),
  wood:new THREE.MeshStandardMaterial({color:0x6b3a1a,roughness:.6,metalness:.05,map:PLANK}),
  brass:new THREE.MeshStandardMaterial({color:0xc79a4a,metalness:.85,roughness:.3}),
  lens:new THREE.MeshStandardMaterial({color:0x1d6fff,metalness:.2,roughness:.05,emissive:0x0a2a66})}}
function rrShape(w,h,r){const s=new THREE.Shape(),x=-w/2,y=-h/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return s}
const RB={};function rbox(w,h,d,r){const key=[w,h,d,r].join('|');if(RB[key])return RB[key];r=Math.min(r,w/2-.001,h/2-.001,d/2-.001);const g=new THREE.ExtrudeGeometry(rrShape(w-2*r,h-2*r,r*.6),{depth:d-2*r,bevelEnabled:true,bevelThickness:r,bevelSize:r,bevelSegments:2,curveSegments:3});g.translate(0,0,-(d-2*r)/2);g.computeVertexNormals();return RB[key]=g}
function profileMesh(pts,depth,bev,mat,parent){const s=new THREE.Shape();pts.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));const g=new THREE.ExtrudeGeometry(s,{depth:depth-2*bev,bevelEnabled:true,bevelThickness:bev,bevelSize:bev,bevelSegments:2,curveSegments:4});g.translate(0,0,-(depth-2*bev)/2);g.computeVertexNormals();const m=new THREE.Mesh(g,mat);m.castShadow=true;parent.add(m);return m}
const RZ=o=>{o.rotation.z=Math.PI/2;return o};
function buildGun(T){const g=new THREE.Group(),W=wmats(T),A=(geo,m,x,y,z)=>add(geo,m,x,y,z,g);
  if(T.t==='blaster'){profileMesh([[-.25,.1],[.95,.16],[1.22,.1],[1.24,-.06],[.5,-.1],[.38,-.02],[-.25,-.06]],.24,.025,W.acc,g);A(rbox(.62,.1,.26,.03),W.dark,.42,.2,0);RZ(A(new THREE.CylinderGeometry(.065,.075,.62,14),W.dark,1.5,.04,0));for(let i=0;i<3;i++)RZ(A(new THREE.TorusGeometry(.085,.02,6,16),W.glow,1.3+i*.15,.04,0)).rotation.y=Math.PI/2;A(new THREE.BoxGeometry(.6,.025,.03),W.glow,.55,.13,.125);A(new THREE.BoxGeometry(.6,.025,.03),W.glow,.55,.13,-.125);A(rbox(.12,.08,.1,.02),W.dark,.15,.28,0);A(new THREE.SphereGeometry(.025,8,6),W.glow,.15,.33,0);RZ(A(new THREE.TorusGeometry(.075,.025,8,18),W.glow,1.82,.04,0)).rotation.y=Math.PI/2}
  else if(T.t==='shot'){A(rbox(.9,.24,.26,.04),W.dark,.45,.02,0);for(const z of [.07,-.07])RZ(A(new THREE.CylinderGeometry(.06,.065,1.1,14),W.dark,1.4,.08,z));RZ(A(new THREE.CylinderGeometry(.09,.09,.45,12),W.wood,1.1,-.07,0));for(let i=0;i<4;i++)RZ(A(new THREE.TorusGeometry(.092,.012,5,14),W.grip,.95+i*.1,-.07,0)).rotation.y=Math.PI/2;const drum=A(new THREE.CylinderGeometry(.17,.17,.16,16),W.acc,.55,.28,0);drum.rotation.x=Math.PI/2;for(let i=0;i<6;i++){const a=i/6*TAU;A(new THREE.SphereGeometry(.035,6,5),[W.glow,W.brass][i%2],.55+Math.cos(a)*.11,.28+Math.sin(a)*.11,.09)}profileMesh([[-.6,.1],[0,.1],[0,-.08],[-.55,-.22],[-.68,-.12]],.2,.02,W.wood,g)}
  else if(T.t==='snip'){profileMesh([[-.75,.08],[1.0,.1],[1.05,-.05],[.25,-.08],[-.25,-.1],[-.8,-.25],[-.85,-.05]],.2,.02,W.dark,g);A(new THREE.BoxGeometry(.9,.05,.21),W.acc,.2,.1,0);RZ(A(new THREE.CylinderGeometry(.04,.05,1.0,12),W.dark,1.45,.04,0));RZ(A(new THREE.CylinderGeometry(.06,.06,.14,12),W.dark,1.9,.04,0));const sc1=RZ(A(new THREE.CylinderGeometry(.075,.075,.62,16),W.dark,.45,.32,0));RZ(A(new THREE.CylinderGeometry(.1,.085,.12,16),W.dark,.8,.32,0));RZ(A(new THREE.CylinderGeometry(.09,.1,.1,16),W.dark,.1,.32,0));const ln=A(new THREE.CircleGeometry(.085,16),W.lens,.861,.32,0);ln.rotation.y=Math.PI/2;for(const x of [.3,.6])A(new THREE.BoxGeometry(.05,.12,.06),W.dark,x,.2,0);A(new THREE.BoxGeometry(.3,.05,.15),W.acc,-.55,.06,0)}
  else if(T.t==='rock'){RZ(A(new THREE.CylinderGeometry(.19,.19,1.5,20,1,true),W.acc,.75,.1,0));RZ(A(new THREE.CylinderGeometry(.24,.2,.22,20),W.dark,1.55,.1,0));RZ(A(new THREE.CylinderGeometry(.2,.26,.2,20),W.dark,-.05,.1,0));for(const x of [.35,.75,1.15])RZ(A(new THREE.TorusGeometry(.195,.025,6,20),W.dark,x,.1,0)).rotation.y=Math.PI/2;const tip=RZ(A(new THREE.ConeGeometry(.13,.3,14),W.brass,1.7,.1,0));tip.rotation.z=-Math.PI/2;A(new THREE.BoxGeometry(.1,.22,.05),W.dark,1.0,.36,.12);A(new THREE.BoxGeometry(.1,.16,.05),W.dark,.6,.33,.12);A(new THREE.SphereGeometry(.03,8,6),W.glow,1.0,.48,.12)}
  // Общие: рукоять, спуск, магазин (mg — анимируется при перезарядке), дульная вспышка (fl).
  const gr=profileMesh([[0,0],[.18,0],[.1,-.5],[-.1,-.5]],.18,.02,W.grip,g);gr.position.set(.18,-.05,0);
  A(new THREE.TorusGeometry(.08,.015,6,12,Math.PI),W.dark,.38,-.12,0).rotation.z=Math.PI;
  const mg=A(rbox(.15,.36,.16,.03),T.t==='snip'||T.t==='blaster'?W.acc:W.dark,.62,-.25,0);mg.name='mg';
  const fl=new THREE.Sprite(new THREE.SpriteMaterial({map:HALOM.map,color:T.c,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false}));fl.name='fl';fl.position.set(1.85,.04,0);fl.scale.set(.01,.01,1);g.add(fl);
  return g}
const GUNT={};
window.mkGun=function(T){if(!GUNT[T.t])GUNT[T.t]=buildGun(T);const g=GUNT[T.t].clone();g.userData={fl:g.getObjectByName('fl'),mg:g.getObjectByName('mg')};g.rotation.y=Math.PI;g.scale.setScalar(.01);return g};
// Пули: общие геометрии/материалы (раньше — новый материал на каждый выстрел).
const BA={};
function bulletAssets(T){if(BA[T.t])return BA[T.t];const add_=new THREE.MeshBasicMaterial({color:T.c,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false});
  if(T.t==='rock'){const g=new THREE.Group(),W=wmats(T);const body=new THREE.Mesh(new THREE.CylinderGeometry(.07,.07,.6,10),W.dark);g.add(body);const nose=new THREE.Mesh(new THREE.ConeGeometry(.07,.2,10),W.acc);nose.position.y=.4;g.add(nose);for(let i=0;i<4;i++){const f=new THREE.Mesh(new THREE.BoxGeometry(.02,.16,.14),W.acc);f.position.set(Math.cos(i*Math.PI/2)*.07,-.25,Math.sin(i*Math.PI/2)*.07);f.rotation.y=-i*Math.PI/2;g.add(f)}const fl=new THREE.Mesh(new THREE.ConeGeometry(.06,.45,8),new THREE.MeshBasicMaterial({color:0xffc060,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false}));fl.position.y=-.5;fl.rotation.x=Math.PI;g.add(fl);return BA[T.t]={tpl:g}}
  const geo=T.t==='snip'?new THREE.CylinderGeometry(.03,.03,3.2,6):T.t==='shot'?new THREE.CylinderGeometry(.04,.04,.55,6):new THREE.CylinderGeometry(.045,.045,1.5,6);return BA[T.t]={geo,mat:add_}}
window.shoot=function(T){snd({blaster:'blaster',shot:'shotgun',snip:'sniper',rock:'rocket'}[T.t],.8);const P=pl.position,s0=new V3(P.x,P.y+1.4,P.z),cd=new V3();cam.getWorldDirection(cd);pl.rotation.y=Math.atan2(cd.x,cd.z);const tg=aimPoint();if(gun){gun.updateWorldMatrix(true,true);gun.userData.fl.getWorldPosition(s0)}
  const A=bulletAssets(T);
  for(let i=0;i<(T.pel||1);i++){const d=tg.clone().sub(s0).normalize();{const q=T.pel?.14*(ads?.6:1):T.t==='snip'?(ads||adsK>.75?0:.004):ads?.0008+Math.min(.003,bloom*.08):.019+bloom*.65;d.x+=(Math.random()-.5)*q;d.y+=(Math.random()-.5)*q;d.z+=(Math.random()-.5)*q;d.normalize()}
    let m;if(A.tpl){m=A.tpl.clone();m.position.copy(s0);sc.add(m)}else m=add(A.geo,A.mat,s0.x,s0.y,s0.z);m.quaternion.setFromUnitVectors(UP,d);BUL.push({m,v:d.multiplyScalar(T.sp),T,t:2})}
  if(gun)gun.userData.fl.scale.set(2,2,1);shake=T.boom?.3:T.t==='snip'?.055:.08;pitch=Math.max(-1.49,pitch-(T.t=='snip'?.013:T.boom?.03:.008));bloom=Math.min(.08,bloom+(T.pel?.03:.012));
  upgMuzzle(s0,cd,T,1);
  if(gameMode==='competition'&&typeof botHearGunshot==='function')botHearGunshot(P.x,P.z,T)};
const BSA={};
window.botShotAssets=function(T){const key=T.t||'x';if(BSA[key])return BSA[key];const len=T.boom?.9:.62,r=T.boom?.075:.035;return BSA[key]={core:new THREE.SphereGeometry(T.boom?.17:.075,10,8),coreM:new THREE.MeshBasicMaterial({color:T.c}),trail:new THREE.CylinderGeometry(r*.55,r,len,8),trailM:new THREE.MeshBasicMaterial({color:T.c,transparent:true,opacity:.82,blending:THREE.AdditiveBlending,depthWrite:false}),len}};
// Дульные вспышки — у каждого класса своя.
window.upgMuzzle=function(o,dir,T,s=1){const x=o.x,y=o.y,z=o.z,dx=dir.x,dy=dir.y,dz=dir.z;
  if(T.t==='blaster'){PA.emit(x,y,z,dx*2,dy*2,dz*2,.07,.9*s,.4*s,0xffffff,T.c,1,0,0,.01);for(let i=0;i<5;i++)PA.emit(x,y,z,dx*rnd(6,14)+rnd(-1.5,1.5),dy*rnd(6,14)+rnd(-1.5,1.5),dz*rnd(6,14)+rnd(-1.5,1.5),.16,.14*s,.02,0xffffff,T.c,1,3,2,.05);if(s>=1)flash(x,y,z,T.c,.9,7,.07)}
  else if(T.t==='shot'){PA.emit(x,y,z,dx*3,dy*3,dz*3,.09,1.5*s,.6*s,0xffffff,0xffd0f0,1,0,0,.01);const C=[0xff5ad0,0xffe066,0x5ad0ff,0x7dff6a,0xffffff];for(let i=0;i<14*s;i++){const v=rnd(9,18);PW.emit(x,y,z,dx*v+rnd(-3,3),dy*v+rnd(-2,3),dz*v+rnd(-3,3),rnd(.4,.8),.14,.1,C[i%5],C[(i+2)%5],1,9,2.5,.02)}puff(x,y,z,3,0xdedede,.5,1.2,.6,.3);if(s>=1)flash(x,y,z,0xff9ad8,1.4,9,.09)}
  else if(T.t==='snip'){for(let i=0;i<5;i++)PA.emit(x+dx*i*.35,y+dy*i*.35,z+dz*i*.35,dx*4,dy*4,dz*4,.09,(1.4-i*.22)*s,.2,0xffffff,0xffe066,1,0,0,.01);ring(x+dx*.4,y+dy*.4,z+dz*.4,.15,1.4*s,.22,0xffe8a0,.8,false,true,T0.set(dx,dy,dz));puff(x,y,z,4,0xd8d8d8,.6,1,.9,.3);if(s>=1)flash(x,y,z,0xffe0a0,1.8,12,.1)}
  else if(T.t==='rock'){PA.emit(x,y,z,dx*2,dy*2,dz*2,.12,1.6*s,.6*s,0xffffff,0xff8a2a,1,0,0,.01);for(let i=0;i<10*s;i++){const v=rnd(3,8);PS.emit(x-dx*1.6,y-dy*1.6,z-dz*1.6,-dx*v+rnd(-1.5,1.5),-dy*v+rnd(0,1.5),-dz*v+rnd(-1.5,1.5),rnd(.8,1.4),.5,2,0xcfc8c0,0x7a7470,.6,-.3,2.5,.05)}sparks(x,y,z,6*s,0xffa040,7,.4,.14);if(s>=1)flash(x,y,z,0xff9040,2,12,.15)}};
// Попадания — свой эффект для каждой поверхности и класса оружия.
window.upgImpact=function(p,T,surf,s=1){const x=p.x,y=p.y,z=p.z,big=T.t==='snip'?1.8:T.t==='shot'?.55:1;
  if(T.t==='blaster'){PA.emit(x,y,z,0,0,0,.1,.9*big,.2,0xffffff,T.c,1,0,0,.01);ring(x,y,z,.1,.8*big,.18,T.c,.8,false,true)}
  sparks(x,y,z,(surf==='flesh'?6:9)*big*s,surf==='flesh'?0xffd24a:T.c,8*big,.4,.13);
  if(surf==='ground'){dust(x,z,Math.ceil(3*big),1.1*big);debris(x,y,z,Math.ceil(2*big),[0x8a6a3a,0x6b5a40],4,.1)}
  else if(surf==='wall'){puff(x,y,z,Math.ceil(2*big),0xbfb5a8,.7*big,1,.8,.4);debris(x,y,z,Math.ceil(3*big),[0x8a5a2b,0x9a9a9a],5,.12)}
  if(T.t==='snip'){ring(x,y,z,.2,2.2,.3,0xffe8a0,.7,false,true);if(surf!=='flesh')decal(x,z,.6,8)}};
window.upgExplosion=function(p,r,dmg,src){explosion(p,r,1);areaDamage(p,r,dmg,src)};
// Переопределения старых простых эффектов: теперь — пул частиц/осколков без аллокаций.
window.burst=function(x,y,z,c,n){const k2=Math.min(n,30);debris(x,y,z,Math.ceil(k2*.55),[c,c,new THREE.Color(c).multiplyScalar(.7).getHex()],6,.16);sparks(x,y,z,Math.ceil(k2*.35),c,6,.45,.13,10)};
window.spark=function(x,y,z,n){for(let i=0;i<n;i++){const a=Math.random()*TAU,u=Math.random(),s=rnd(3,9);PA.emit(x,y,z,Math.cos(a)*s*.7,u*s+2,Math.sin(a)*s*.7,rnd(.8,1.5),rnd(.2,.4),.04,0xffffff,[0xffd24a,0xffffff,0xff6a1a][i%3],1,9,1.2,.05)}};

/* ---------- 6. Сундуки, жетон, сокровища ---------- */
const CH={};
(function(){const W=1.3,D=.85;
  CH.wood=new THREE.MeshStandardMaterial({color:0x1261a0,map:PLANK,roughness:.72,metalness:.02});
  CH.iron=new THREE.MeshStandardMaterial({color:0xfe8722,metalness:.38,roughness:.42});
  CH.dark=new THREE.MeshStandardMaterial({color:0x140c06,roughness:.9});
  CH.gold=new THREE.MeshStandardMaterial({color:0xffbd32,metalness:.51,roughness:.22,emissive:0x3a2600});
  CH.inner=new THREE.MeshBasicMaterial({color:0xffd970});
  CH.body=rbox(W,.7,D,.05);CH.band=new THREE.BoxGeometry(.1,.74,D+.04);CH.corner=new THREE.BoxGeometry(.13,.74,.13);CH.trim=new THREE.BoxGeometry(W+.05,.08,D+.05);
  CH.lid=new THREE.CylinderGeometry(D/2,D/2,W,24,1,false,0,Math.PI);CH.lidBand=new THREE.TorusGeometry(D/2+.018,.04,6,22,Math.PI);CH.lidEdge=new THREE.BoxGeometry(W+.04,.05,.06);
  CH.plate=rbox(.28,.32,.05,.02);CH.key=new THREE.CylinderGeometry(.03,.03,.06,8);CH.innerG=new THREE.BoxGeometry(W-.14,.04,D-.14);CH.coin=new THREE.CylinderGeometry(.09,.09,.025,10);CH.gem=new THREE.OctahedronGeometry(.1);CH.rivet=new THREE.SphereGeometry(.025,6,4);
})();
// Bake each fixed material once. The lid stays independent for opening.
function batchParts(group){
 const batches=new Map();
 for(const mesh of [...group.children]){
   if(!mesh.isMesh)continue;
   if(!batches.has(mesh.material))batches.set(mesh.material,[]);
   batches.get(mesh.material).push(mesh);
 }
 for(const [mat,parts] of batches){
   if(parts.length<2)continue;
   const arrays={position:[],normal:[],uv:[]};
   for(const piece of parts){
     piece.updateMatrix();
     const geom=piece.geometry.index?piece.geometry.toNonIndexed():piece.geometry.clone();
     geom.applyMatrix4(piece.matrix);
     for(const k in arrays){
       const attr=geom.getAttribute(k);
       if(attr)for(const value of attr.array)arrays[k].push(value);
       else arrays[k].push(...Array(geom.getAttribute('position').count*(k==='uv'?2:3)).fill(0));
     }
     group.remove(piece);
   }
   const geo=new THREE.BufferGeometry();
   for(const k in arrays)geo.setAttribute(k,new THREE.Float32BufferAttribute(arrays[k],k==='uv'?2:3));
   add(geo,mat,0,0,0,group);
 }
}
window.mergeRally=batchParts;let chestTemplate;
const chestRay=new THREE.CylinderGeometry(.085,.29,25,12,1,true),softRay=BEAMM.clone();softRay.opacity=.26;
window.mkChest=function(){
 if(chestTemplate){
   const g=chestTemplate.clone();
   return {g,lid:g.getObjectByName('cap'),glow:g.getObjectByName('ray')};
 }
 const T=THREE,g=new T.Group(),lid=new T.Group(),gold=0xffae21,edge=0xffdd67,ink=0x361820,wood=0x944017,pink=0xcc27cc,ivory=0xfff3d3;
 const cube=new T.BoxGeometry(),jewel=new T.IcosahedronGeometry(1),link=new T.TorusGeometry(.048,.014,4,8);
 function part(p,geo,c,x,y,z,w,h,d,a=0,b=0,f=0){
 const o=new T.Mesh(geo,CH.gold);o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(a,b,f);o.userData.tint=c;p.add(o)}
 const B=(p,c,...args)=>part(p,cube,c,...args),J=(p,c,...args)=>part(p,jewel,c,...args);
 B(g,ink,0,.35,0,1.48,.69,.93);
 for(let i=0;i<4;i++)B(g,i%2?wood:0xbd6126,0,.105+i*.167,0,1.49,.151,.956);
 for(let y of [.055,.665])B(g,gold,0,y,0,1.58,.106,1.02);
 B(g,ink,0,.718,0,1.33,.026,.8);
 for(let i=0;i<11;i++)J(g,i%2?edge:gold,.47*Math.cos(i*2.4),.74,.27*Math.sin(i*2.4),.17,.04,.15);
 lid.position.set(0,.72,-.49);
 for(let i=0;i<12;i++){
 let a=(i+.5)*Math.PI/12,u=Math.sin(a),v=Math.cos(a);
 B(lid,i%2?0xd07a28:0xaa501c,0,.46*u,.49+.46*v,1.49,.127,.065,-a);
 B(lid,i%2?0x703021:0x854229,0,.422*u,.49+.422*v,1.48,.116,.044,-a);
 for(let k of [-1,1])B(lid,gold,k*.62,.485*u,.49+.485*v,.324,.143,.116,-a)
 }
 B(lid,edge,0,.018,.977,1.58,.075,.08);
 for(let k of [-1,1]){
 const cap=new T.CircleGeometry(.475,12,0,Math.PI);
 part(lid,cap,wood,k*.745,0,.49,1,1,1,0,Math.PI/2);
 B(g,gold,k*.64,.36,0,.275,.65,1.015);
 for(let [p,y,z] of [[g,.191,.542],[lid,.302,.933]]){
 J(p,edge,k*.576,y,z,.182,.181,.095);J(p,ink,k*.576,y,z+.033,.145,.144,.086);J(p,pink,k*.576,y,z+.067,.124,.126,.085);J(p,0xffafff,k*.594,y+.044,z+.139,.039,.032,.017)}
 for(let j=0;j<8;j++){
 let t=j/7;part(g,link,j%2?gold:edge,k*(.16+.615*t),.515-.17*Math.sin(t*2.62),.59,1.57,1,1,j%2?.95:0,0,k*(-.6+t))}
 for(let j=0;j<4;j++)part(g,link,edge,k*.804,.436+j*.042,.44-j*.215,2.6,1,1,j%2?.83:0,1.57,.17);
 J(g,ivory,k*.14,.685,.593,.119,.102,.061);
 J(lid,ivory,k*.234,.39,.83,.1,.106,.066)
 }
 J(lid,ivory,0,.203,.99,.31,.241,.095);
 for(let k of [-1,1]){
 J(lid,ink,k*.128,.205,1.076,.099,.108,.028);J(lid,0xf12537,k*.128,.205,1.092,.074,.086,.039);J(lid,0xffae97,k*.128-.016,.236,1.126,.026,.022,.009)
 }
 J(lid,ink,0,.105,1.081,.039,.054,.025);
 for(let i=-2;i<=2;i++){B(lid,ivory,i*.066,.016,1.054,.057,.11,.069);B(g,ivory,i*.066,.602,.571,.055,.11,.067)}
 function bake(p){
 const positions=[],normals=[],colors=[];
 for(const o of p.children){const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();o.updateMatrix();geo.applyMatrix4(o.matrix);
 const c=new T.Color(o.userData.tint).convertSRGBToLinear().multiplyScalar(.72);positions.push(...geo.attributes.position.array);normals.push(...geo.attributes.normal.array);for(let i=0;i<geo.attributes.position.count;i++)colors.push(c.r,c.g,c.b)}
 p.clear();const geo=new T.BufferGeometry();for(let [n,v] of [['position',positions],['normal',normals],['color',colors]])geo.setAttribute(n,new T.Float32BufferAttribute(v,3));
 add(geo,new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:38,specular:0x151012}),0,0,0,p)}
 bake(lid);bake(g);g.add(lid);Artisan.chest(g,lid);
  const glow=new THREE.Group(),hs=new THREE.Sprite(HALOM);hs.scale.set(3.2,3.2,1);hs.position.y=.9;glow.add(hs);add(chestRay,softRay,0,12.5,0,glow);g.add(glow);
  lid.name='cap';glow.name='ray';
  chestTemplate=g.clone();
  return{g,lid,glow}};
// Легендарный сундук: золотой ореол, вращающееся кольцо рун, пурпурно-золотой луч.
const LEG=[];const LEG_RING=new THREE.TorusGeometry(1.05,.035,6,40),LEG_M=new THREE.MeshBasicMaterial({color:0xffd24a,transparent:true,opacity:.85,blending:THREE.AdditiveBlending,depthWrite:false});
const LEG_BEAM=new THREE.MeshBasicMaterial({map:BEAMM.map,color:0xff9af0,transparent:true,opacity:.55,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
const LEG_HALO=new THREE.SpriteMaterial({map:HALOM.map,color:0xffb0ff,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false});
function decorateLegendary(o){if(o.legend)return;o.gold=true;o.legend=1;const r1=new THREE.Mesh(LEG_RING,LEG_M);r1.rotation.x=Math.PI/2;r1.position.y=.1;o.g.add(r1);const r2=new THREE.Mesh(LEG_RING,LEG_M);r2.scale.setScalar(.75);r2.rotation.x=Math.PI/2;r2.position.y=.9;o.g.add(r2);
  const hb=new THREE.Sprite(LEG_HALO);hb.scale.set(4.5,4.5,1);hb.position.y=1;o.glow.add(hb);add(new THREE.CylinderGeometry(.7,.7,22,14,1,true),LEG_BEAM,0,11,0,o.glow);o.lr=[r1,r2];LEG.push(o)}
function updLegend(dt){for(let i=LEG.length-1;i>=0;i--){const o=LEG[i];if(!o.g.parent){LEG.splice(i,1);continue}o.lr[0].rotation.z+=dt*.8;o.lr[1].rotation.z-=dt*1.3;o.lr[1].position.y=.9+Math.sin(clock*2)*.15;const vis=!o.open;o.lr[0].visible=o.lr[1].visible=vis;if(vis&&nearPlayer(o.g.position.x,o.g.position.z,60)&&Math.random()<.35){const p=o.g.position,a=Math.random()*TAU;PA.emit(p.x+Math.cos(a)*1.1,p.y+.2,p.z+Math.sin(a)*1.1,0,rnd(1,2.5),0,1.2,.18,.05,0xffffff,0xffb0ff,1,-.5,.5,.2)}}}
function chestOpenFX(p,kind){const x=p.x,y=p.y+.8,z=p.z;flash(x,y+.5,z,kind==='gem'?0x40fff0:0xffd060,1.6,10,.35);sparks(x,y,z,14,kind==='gem'?0x40fff0:0xffd24a,6,.7,.16,8);puff(x,y-.4,z,4,0xd8c8a8,.8,1.2,1,.4);ring(x,y-.75,z,.4,2.4,.5,0xffe8a0,.7);
  if(kind==='gem'){for(let i=0;i<10;i++){const a=i/10*TAU;PA.emit(x,y+.4,z,Math.cos(a)*2,3,Math.sin(a)*2,1,.3,.05,0xffffff,0x40fff0,1,4,1,.1)}}
  else debris(x,y+.2,z,kind==='coin'?10:5,[0xffc83a,0xffe066,0xd9a020],4,.16,true)}
window.chestOpenFX=chestOpenFX;
const _openChest=openChest;
window.openChest=function(o){const c0=coins,f0=found;_openChest(o);const p=o.g.position;
  if(!f0&&found)return;// жетон — своя кинематографичная сцена в celebrate()
  chestOpenFX(p,coins-c0===25?'gem':'coin');sndChime(coins-c0===25?1.5:1);
  if(o.kraken){coins+=40;upd();['rock','a_rockets','a_heavy','med'].forEach((t,i)=>{const a=i/4*TAU;spawnLoot(t,p.x+Math.cos(a)*2,p.z+Math.sin(a)*2,p.x,p.z)});say('🐙 Сокровища кракена! +40 🪙 и трофеи')}};
if(typeof botOpenChest==='function'){const _boc=botOpenChest;window.botOpenChest=function(b,c){_boc(b,c);if(c&&c.g&&nearPlayer(c.g.position.x,c.g.position.z,90))chestOpenFX(c.g.position,'coin')}}
const _digBur=digBur;window.digBur=function(b){_digBur(b);dust(b.x,b.z,5,1.4,0xe8c777);if(b.up){ring(b.x,b.y+.1,b.z,.4,3,.6,0xffe066,.8);sndChime(1.2)}};
const _pickLoot=pickLoot;window.pickLoot=function(l){const p=l.g.position.clone(),T=IT[l.t];_pickLoot(l);if(!LOOT.includes(l)){const c=new THREE.Color(RC[T.r]).getHex();ring(p.x,p.y+.1,p.z,.3,1.6,.35,c,.8);for(let i=0;i<8;i++){const a=i/8*TAU;PA.emit(p.x,p.y+.6,p.z,Math.cos(a)*2,rnd(1,3),Math.sin(a)*2,.5,.2,.03,0xffffff,c,1,2,2,.05)}}};
/* ---------- Звук: синтез новых эффектов (без внешних файлов) ---------- */
function A_(){if(window.mutedFX)return null;return(typeof AC!=='undefined'&&AC&&AC.state==='running')?AC:null}
function sndChime(k=1){const c=A_();if(!c)return;const n=c.currentTime;[784,988,1175,1568].slice(0,k>1.4?4:3).forEach((f,i)=>tone(c,'triangle',f*k*.8,f*k*.8*1.01,.35,.09,n+i*.06))}
function sndTokenReveal(){const c=A_();if(!c)return;const n=c.currentTime;tone(c,'sine',90,40,1.4,.35,n);tone(c,'noise',0,0,1.2,.18,n);[523,659,784,1046,1318,1568,2093].forEach((f,i)=>tone(c,'triangle',f,f*1.005,.9,.08,n+3.1+i*.07));tone(c,'sine',130,65,1.6,.25,n+3.1)}
function sndThunder(v){const c=A_();if(!c)return;const n=c.currentTime;tone(c,'noise',0,0,2.2,.5*v,n);tone(c,'sine',60,30,1.8,.3*v,n)}
function sndRoar(v=1){const c=A_();if(!c)return;const n=c.currentTime;tone(c,'sawtooth',110,48,1.5,.2*v,n);tone(c,'sawtooth',83,40,1.6,.16*v,n+.03);tone(c,'noise',0,0,1.3,.14*v,n)}
function sndSlam(v=1){const c=A_();if(!c)return;const n=c.currentTime;tone(c,'sine',95,32,.6,.45*v,n);tone(c,'noise',0,0,.7,.35*v,n)}
function sndZap(v=1){const c=A_();if(!c)return;const n=c.currentTime;tone(c,'square',1400,180,.22,.07*v,n);tone(c,'sine',900,300,.18,.08*v,n)}
function sndWhoosh(v=1){const c=A_();if(!c)return;tone(c,'noise',0,0,.5,.18*v,c.currentTime)}
function sndFall(v=1){const c=A_();if(!c)return;tone(c,'sawtooth',700,70,2.2,.09*v,c.currentTime)}
function sndSplash(v=1){const c=A_();if(!c)return;const n=c.currentTime;tone(c,'noise',0,0,.9,.3*v,n);tone(c,'sine',220,80,.3,.12*v,n)}
const vol=(x,z,r=140)=>clamp(1-Math.hypot(pl.position.x-x,pl.position.z-z)/Math.min(82,r),0,1)**3;
// Непрерывный гул (НЛО): осциллятор → фильтр → громкость; высота тона следует за скоростью.
function mkHum(){const c=A_();if(!c)return null;try{const o1=c.createOscillator(),o2=c.createOscillator(),f=c.createBiquadFilter(),g=c.createGain();o1.type='sawtooth';o2.type='sine';o1.frequency.value=70;o2.frequency.value=105;f.type='lowpass';f.frequency.value=520;g.gain.value=0;o1.connect(f);o2.connect(f);f.connect(g);g.connect(c.destination);o1.start();o2.start();
  const bo=c.createOscillator(),bg=c.createGain();bo.type='triangle';bo.frequency.value=160;bg.gain.value=0;bo.connect(bg);bg.connect(c.destination);bo.start();return{c,o1,o2,g,bo,bg}}catch(e){return null}}
function humSet(h,gain,freq,beamGain,beamFreq){if(!h)return;const n=h.c.currentTime;h.g.gain.setTargetAtTime(gain,n,.1);h.o1.frequency.setTargetAtTime(freq,n,.2);h.o2.frequency.setTargetAtTime(freq*1.5+3,n,.2);h.bg.gain.setTargetAtTime(beamGain,n,.08);h.bo.frequency.setTargetAtTime(beamFreq,n,.1)}
function humStop(h){if(!h)return;try{const n=h.c.currentTime;h.g.gain.setTargetAtTime(0,n,.05);h.bg.gain.setTargetAtTime(0,n,.05);setTimeout(()=>{try{h.o1.stop();h.o2.stop();h.bo.stop()}catch(e){}},400)}catch(e){}}

/* ---------- UI: полоса здоровья босса, вспышка экрана, подсказки ---------- */
{const st=document.createElement('style');st.textContent='#upgBoss{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 56px);transform:translateX(-50%);width:min(520px,72vw);pointer-events:none;text-align:center;color:#fff;font:800 17px "Baloo 2",sans-serif;text-shadow:0 2px 3px #000;transition:opacity .4s}#upgBoss.off{opacity:0}#upgBoss .bb{position:relative;height:14px;margin-top:3px;background:rgba(10,15,25,.7);border:2px solid #ffd9a0;border-radius:8px;overflow:hidden}#upgBoss .bb i{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(#ff8a5a,#c0281a);transition:width .25s}#upgBoss .bb b{position:absolute;left:0;top:0;bottom:0;background:rgba(255,240,200,.65);transition:width 1s .3s}#upgBoss .bs{font-size:14px;color:#9ff;min-height:18px}#upgFlash{position:fixed;inset:0;pointer-events:none;background:#d8fff4;opacity:0;transition:opacity .5s}#upgTip{position:fixed;left:50%;top:38%;transform:translateX(-50%);color:#fff;font:800 clamp(18px,3.4vw,28px) "Baloo 2",sans-serif;text-shadow:0 2px 4px #000,0 0 14px #ff5040;pointer-events:none;white-space:nowrap;opacity:0;transition:opacity .2s}';document.head.appendChild(st);
 const b=document.createElement('div');b.id='upgBoss';b.className='off';b.innerHTML='<div class="bn"></div><div class="bb"><b></b><i></i></div><div class="bs"></div>';document.body.appendChild(b);
 const f=document.createElement('div');f.id='upgFlash';document.body.appendChild(f);const t=document.createElement('div');t.id='upgTip';document.body.appendChild(t)}
const UI={boss:$('upgBoss'),flash:$('upgFlash'),tip:$('upgTip'),bossK:null,tipT:0};
function bossBar(kr){const b=UI.boss;if(!kr){if(!b.classList.contains('off'))b.classList.add('off');UI.bossK=null;return}b.classList.remove('off');if(UI.bossK!==kr){UI.bossK=kr;b.querySelector('.bn').textContent='🐙 '+kr.name}const f=Math.max(0,kr.hp/kr.maxHp)*100+'%';b.querySelector('i').style.width=f;b.querySelector('b').style.width=f;b.querySelector('.bs').textContent=kr.state==='stunned'?'⚡ ОГЛУШЁН — БЕЙ ПО ГЛАЗАМ!':kr.hp<kr.maxHp*.45?'🔥 В ЯРОСТИ':''}
function screenFlash(op=.85){UI.flash.style.transition='none';UI.flash.style.opacity=op;requestAnimationFrame(()=>{UI.flash.style.transition='opacity .7s';UI.flash.style.opacity=0})}
function tip(s,t=.25){UI.tip.textContent=s;UI.tip.style.opacity=1;UI.tipT=t}

/* ---------- 7. КРАКЕН ---------- */
const KR_PAL=[{d:0x1f5560,v:0xd9b39a,s:0x0f3038,su:0xf1d2c0,eye:0xffc33b,name:'Кракен Южных глубин'},{d:0x4b3270,v:0xd6aec6,s:0x2a1840,su:0xf4d8e6,eye:0x7dffb0,name:'Кракен Сумеречного рифа'},{d:0x7a3424,v:0xe6b08e,s:0x40160c,su:0xf6dcc6,eye:0xffe14a,name:'Кракен Огненной бухты'}];
// Щупальце: одна сплошная кожа на скелете из костей, присоски «вылеплены» в геометрии и окрашены.
function tentacleGeo(len,r0,segs,pal){const RS=18,HS=Math.round(len*4.2),pos=[],col=[],si=[],sw=[],idx=[],segL=len/segs;
  const D=linRGB(pal.d),V=linRGB(pal.v),S=linRGB(pal.s),SU=linRGB(pal.su),rad=y=>Math.max(.045,r0*(1-.93*Math.pow(y/len,.85)));
  const suck=[];for(let y=.35,row=0;y<len*.96;row++){const r=rad(y),sp=Math.max(.16,r*.95);suck.push({y,r:r*.36,a:Math.PI/2+(row%2?.38:-.38)});y+=sp*.62}
  for(let i=0;i<=HS;i++){const y=i/HS*len,r=rad(y);
    for(let j=0;j<=RS;j++){const a=j/RS*TAU,ca=Math.cos(a),sa=Math.sin(a);let rr=r,cr,cg,cb;
      const vent=sstep(.3,.9,sa);cr=lerp(D[0],V[0],vent);cg=lerp(D[1],V[1],vent);cb=lerp(D[2],V[2],vent);
      const sp=Math.sin(y*3.1+a*2.3)*Math.sin(y*1.7-a*3.7);if(sp>.55&&vent<.4){cr=S[0];cg=S[1];cb=S[2]}
      for(const q of suck){if(Math.abs(q.y-y)>q.r*1.4)continue;const da=Math.abs(angD(a,q.a))*r,dd=Math.hypot(da,q.y-y);if(dd<q.r){const t=dd/q.r;rr+=r*.2*(1-t*t);const cup=t<.5;cr=cup?SU[0]*.7:SU[0];cg=cup?SU[1]*.62:SU[1];cb=cup?SU[2]*.62:SU[2];if(cup)rr-=r*.07*(1-t/.5);break}}
      rr*=1+.03*Math.sin(y*9+a*5);
      pos.push(ca*rr,y,sa*rr);col.push(cr,cg,cb);const b=Math.min(segs-1,Math.floor(y/segL)),f=y/segL-b;si.push(b,b+1,0,0);sw.push(1-f,f,0,0)}}
  for(let i=0;i<HS;i++)for(let j=0;j<RS;j++){const a=i*(RS+1)+j,b=a+RS+1,c=b+1,d=a+1;idx.push(a,b,d,b,c,d)}
  const g=new THREE.BufferGeometry();g.setIndex(idx);g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setAttribute('skinIndex',new THREE.Uint16BufferAttribute(si,4));g.setAttribute('skinWeight',new THREE.Float32BufferAttribute(sw,4));g.computeVertexNormals();return g}
function mantleGeo(pal){const prof=[[.02,-.35],[1.55,-.3],[2.3,.35],[2.6,1.35],[2.62,2.45],[2.38,3.55],[1.9,4.55],[1.2,5.3],[.5,5.75],[.02,5.9]].map(([r,y])=>new THREE.Vector2(r,y));
  const g=new THREE.LatheGeometry(prof,44),p=g.attributes.position,c=[],D=linRGB(pal.d),V=linRGB(pal.v),S=linRGB(pal.s);
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),r=Math.hypot(x,z);if(r>.05){const a=Math.atan2(z,x),n=.1*Math.sin(a*5+y*1.7)+.07*Math.sin(a*11-y*2.9)+.05*Math.sin(y*6.3+a*3),vein=.04*Math.max(0,Math.sin(a*14+Math.sin(y*2)*2));const s=1+n+vein;p.setXYZ(i,x*s,y,z*s)}
    const t=sstep(.4,4.2,y),front=sstep(.2,1,z/Math.max(r,.01))*(1-t);let cr=lerp(V[0],D[0],Math.max(t,1-front*.9)),cg=lerp(V[1],D[1],Math.max(t,1-front*.9)),cb=lerp(V[2],D[2],Math.max(t,1-front*.9));
    if(Math.sin(x*2.7+y*1.9)*Math.sin(z*2.3-y*1.3)>.6&&t>.3){cr=S[0];cg=S[1];cb=S[2]}c.push(cr,cg,cb)}
  g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.computeVertexNormals();return g}
function skirtGeo(pal){const prof=[[1.7,1.1],[2.3,.6],[2.9,.15],[3.4,-.15]].map(([r,y])=>new THREE.Vector2(r,y));const g=new THREE.LatheGeometry(prof,48),p=g.attributes.position,c=[],D=linRGB(pal.d),V=linRGB(pal.v);
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.atan2(z,x),edge=sstep(.3,-.15,y);p.setY(i,y+edge*.45*Math.abs(Math.sin(a*4)));const t=sstep(-.15,1.1,y);c.push(lerp(V[0],D[0],t),lerp(V[1],D[1],t),lerp(V[2],D[2],t))}
  g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.computeVertexNormals();return g}
const KR_FOAM=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:0}},vertexShader:'varying vec2 vU;void main(){vU=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform float t;varying vec2 vU;void main(){float d=length(vU);if(d>1.)discard;float a=atan(vU.y,vU.x);float w=sin(d*26.-t*3.+sin(a*7.+t)*1.5)*.5+.5;float n=sin(a*31.+d*9.-t*2.)*.5+.5;float al=smoothstep(.25,.4,d)*(1.-smoothstep(.75,1.,d))*(w*.55+n*.25);gl_FragColor=vec4(.92,.98,1.,al*.75);}'});
const KR_SEGS=12,KR_EYE_G=new THREE.SphereGeometry(.5,20,14),KR_PUPIL_G=new THREE.BoxGeometry(.5,.1,.12),KR_LID_G=new THREE.SphereGeometry(.56,18,10,0,TAU,0,Math.PI*.55),KR_BROW_G=new THREE.TorusGeometry(.62,.17,8,16,Math.PI);
const KR_SHIP_M={hull:new THREE.MeshStandardMaterial({color:0x58331e,roughness:.72,map:PLANK}),trim:new THREE.MeshStandardMaterial({color:0xb7833e,metalness:.6,roughness:.38}),sail:new THREE.MeshStandardMaterial({color:0xe9dfc7,roughness:.9,side:THREE.DoubleSide}),red:new THREE.MeshStandardMaterial({color:0x9c3028,side:THREE.DoubleSide,roughness:.9})};
const KR_SKULL=canvasTex(128,(x,S)=>{x.fillStyle='#14100c';x.fillRect(0,0,S,S);x.fillStyle='#efe4c8';x.font='bold 84px serif';x.textAlign='center';x.textBaseline='middle';x.fillText('☠',64,68)});
function makeKraken(index,x,z){
  const pal=KR_PAL[index%KR_PAL.length],root=new THREE.Group(),faceYaw=Math.atan2(-x,-z);root.position.set(x,-1.7,z);root.rotation.y=faceYaw;root.scale.setScalar(1.25);sc.add(root);
  const body=new THREE.Group();root.add(body);
  const skin=new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.38,metalness:0,clearcoat:.7,clearcoatRoughness:.2,envMapIntensity:.55});
  const tskin=skin.clone();tskin.skinning=true;
  const mantle=new THREE.Mesh(mantleGeo(pal),skin);mantle.position.set(0,1.25,-.7);mantle.rotation.x=-.5;mantle.castShadow=true;body.add(mantle);
  const skirt=new THREE.Mesh(skirtGeo(pal),skin.clone());skirt.material.side=THREE.DoubleSide;skirt.position.y=.05;body.add(skirt);
  const head=new THREE.Group();head.position.set(0,1.9,1.15);body.add(head);
  const eyeM=new THREE.MeshStandardMaterial({color:pal.eye,emissive:pal.eye,emissiveIntensity:.9,roughness:.15,metalness:.1});
  const lidM=new THREE.MeshPhysicalMaterial({color:new THREE.Color(pal.d).convertSRGBToLinear(),roughness:.35,clearcoat:.8,clearcoatRoughness:.25});
  const eyes=[];
  for(const s of [-1,1]){const eg=new THREE.Group();eg.position.set(s*1.42,.45,.62);eg.rotation.y=s*.55;head.add(eg);
    const eye=new THREE.Mesh(KR_EYE_G,eyeM);eye.scale.set(1,1,.8);eg.add(eye);
    const pup=new THREE.Mesh(KR_PUPIL_G,KPUPIL);pup.position.z=.42;eg.add(pup);
    const lid=new THREE.Mesh(KR_LID_G,lidM);lid.rotation.x=-1.9;eg.add(lid);
    const brow=new THREE.Mesh(KR_BROW_G,lidM);brow.position.set(0,.18,.05);brow.rotation.set(0,0,s*.25);brow.scale.set(1,.9,.6);eg.add(brow);
    eyes.push({eg,pup,lid,side:s})}
  // Сифон и «рот» (из него — водяные снаряды).
  const sip=new THREE.Mesh(new THREE.CylinderGeometry(.28,.45,1.1,12,1,true),lidM);sip.position.set(1.9,1.3,.2);sip.rotation.z=-1.1;body.add(sip);
  const mouthGlow=new THREE.Sprite(new THREE.SpriteMaterial({map:HALOM.map,color:0x7ff0ff,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,opacity:0}));mouthGlow.position.set(0,.6,2.3);mouthGlow.scale.set(2,2,1);body.add(mouthGlow);
  const geoBig=tentacleGeo(20,1.0,KR_SEGS,pal),geoSmall=tentacleGeo(15,.78,KR_SEGS,pal);
  const tents=[];const N=8;
  for(let i=0;i<N;i++){const big=i===0||i===1||i===7,len=big?20:15,a=(i/N)*TAU+(i%2?.12:-.08);
    const base=new THREE.Group();base.rotation.order='YXZ';base.position.set(Math.sin(a)*1.95,.45,Math.cos(a)*1.85);body.add(base);
    const bones=[];let prev=null;for(let b=0;b<=KR_SEGS;b++){const bn=new THREE.Bone();bn.position.y=b?len/KR_SEGS:0;if(prev)prev.add(bn);bones.push(bn);prev=bn}
    const mesh=new THREE.SkinnedMesh(big?geoBig:geoSmall,tskin);mesh.add(bones[0]);mesh.bind(new THREE.Skeleton(bones));mesh.frustumCulled=false;mesh.castShadow=true;base.add(mesh);
    const idleTilt=rnd(.55,1.35),idleCurl=rnd(-.13,.02);
    tents.push({i,base,bones,len,segL:len/KR_SEGS,big,yaw0:a,tilt0:idleTilt,curl0:idleCurl,ph:rnd(0,TAU),fq:rnd(.75,1.25),
      yaw:a,tilt:idleTilt,stretch:1,curl:new Float32Array(KR_SEGS+1),sway:new Float32Array(KR_SEGS+1),lift:0,
      hp:big?180:140,maxHp:big?180:140,disabled:0,flinch:0,act:null,hs:Array.from({length:6},()=>({p:new V3(),r:1})),tip:new V3()})}
  // Корабль (как в базовой игре, с текстурой досок).
  const ship=new THREE.Group(),SM=KR_SHIP_M;
  const hullG=rbox(5.4,1.4,10.5,.3);kMesh(hullG,SM.hull,ship,0,0,0);const bow=kMesh(new THREE.ConeGeometry(2.65,3.5,4),SM.hull,ship,0,0,6.25);bow.rotation.x=Math.PI/2;bow.rotation.y=Math.PI/4;bow.scale.set(1,1,.5);
  kMesh(new THREE.BoxGeometry(5.7,.28,10.7),SM.trim,ship,0,.75,0);for(const s of [-1,1])for(let j=-2;j<=2;j++)kMesh(new THREE.BoxGeometry(.18,.8,.18),SM.trim,ship,s*2.55,1.05,j*1.65);
  kMesh(new THREE.CylinderGeometry(.12,.16,10,8),SM.hull,ship,0,5.4,-.8);const sail=kMesh(new THREE.PlaneGeometry(4.8,5.4,8,4),SM.sail,ship,0,6.8,-.8);sail.rotation.y=Math.PI/2;{const p=sail.geometry.attributes.position;for(let q=0;q<p.count;q++)p.setZ(q,Math.sin((p.getY(q)/5.4+.5)*Math.PI)*.45);sail.geometry.computeVertexNormals()}
  const sail2=kMesh(new THREE.PlaneGeometry(3.2,3.7),SM.red,ship,0,9.9,-.8);sail2.rotation.y=Math.PI/2;const flag=kMesh(new THREE.PlaneGeometry(1.2,1.2),new THREE.MeshBasicMaterial({map:KR_SKULL,side:THREE.DoubleSide}),ship,0,10.9,-.65);flag.rotation.y=Math.PI/2;
  const sx=x+Math.cos(faceYaw+Math.PI/2)*9,sz=z-Math.sin(faceYaw+Math.PI/2)*9;ship.position.set(sx,.85,sz);ship.rotation.y=faceYaw+Math.PI/2;sc.add(ship);
  const foam=new THREE.Mesh(new THREE.PlaneGeometry(20,20),KR_FOAM);foam.rotation.x=-Math.PI/2;foam.position.set(x,.09,z);sc.add(foam);
  // Точка берега: шагаем от кракена к центру острова до суши.
  let shx=x,shz=z;for(let s=0;s<80;s++){const L=Math.hypot(shx,shz)||1;shx-=shx/L*2;shz-=shz/L*2;if(H(shx,shz)>1.6)break}{const L=Math.hypot(shx,shz)||1;shx-=shx/L*4;shz-=shz/L*4}
  return{index,name:pal.name,pal,root,body,mantle,head,eyes,eyeM,mouthGlow,tents,ship,foam,shipHome:ship.position.clone(),shipHomeRot:ship.rotation.y,shore:{x:shx,z:shz},home:new V3(x,-1.7,z),
    hp:1300,maxHp:1300,state:'idle',stT:0,engaged:false,farT:0,atkCd:3,intro:0,introDone:false,flinch:0,blink:rnd(2,5),near:false,
    eventT:0,returnT:0,nextEvent:12+Math.random()*14,hitCd:0,botHitCd:0,shipHit:0,shipStart:null,returnStart:null,respawnT:0,roarCd:0,lightT:rnd(4,8),
    headC:new V3(),eyeW:[new V3(),new V3()],mouthW:new V3()}}
function kMesh(g,m,parent,x=0,y=0,z=0){const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o}
const KR_DEFAULT=[[60,356],[-532,-12],[534,8]];
let krFirst=true;
window.spawnKrakenWorld=function(){
  if(!krakenWorldReady){krakenWorldReady=true;KR_DEFAULT.forEach((v,i)=>KRAKENS.push(makeKraken(i,v[0],v[1])))}
  resetThreats();
  if(krFirst){krFirst=false;say('🐙 В водах острова замечены гигантские кракены!')}};
function resetThreats(){
  for(const kr of KRAKENS){kr.hp=kr.maxHp;kr.state='idle';kr.stT=0;kr.engaged=false;kr.atkCd=3;kr.introDone=false;kr.intro=0;kr.root.position.copy(kr.home);kr.root.visible=true;kr.eventT=0;kr.returnT=0;kr.nextEvent=12+Math.random()*14;kr.ship.position.copy(kr.shipHome);kr.ship.rotation.set(0,kr.shipHomeRot,0);
    for(const t of kr.tents){t.hp=t.maxHp;t.disabled=0;t.act&&t.act.tele&&t.act.tele.done();t.act=null;t.flinch=0}}
  GRAB.on=0;PROJ.forEach(p=>{sc.remove(p.m);p.tele&&p.tele.done()});PROJ.length=0;VORT.forEach(v=>{sc.remove(v.m)});VORT.length=0;
  Pilot.reset();UFOS.slice().forEach(u=>removeUFO(u));ufoTimers=[17,85];interT=80;UBOLTS.forEach(b=>sc.remove(b.m));UBOLTS.length=0;bossBar(null)}
// Позы щупалец: всё — через плавное сглаживание параметров (yaw, наклон, растяжение, изгиб по костям).
function tentAim(kr,t,target){// target — мировая точка → yaw/наклон/растяжение в локальных координатах тела
  kr.body.worldToLocal(T0.copy(target));T0.sub(t.base.position);const hz=Math.hypot(T0.x,T0.z);return{yaw:Math.atan2(T0.x,T0.z),tilt:Math.atan2(hz,T0.y),dist:T0.length()}}
function poseTent(kr,t,dt,time){
  const A=t.act,dis=t.disabled>0;let yawT=t.yaw0+Math.sin(time*.23*t.fq+t.ph)*.18,tiltT=t.tilt0+Math.sin(time*.5*t.fq+t.ph*1.3)*.16,strT=1,rate=2.2,curlBase=t.curl0,waveA=1,liftT=0,wrap=0;
  if(kr.state==='stunned'){tiltT=1.5;curlBase=.06;waveA=.35}
  if(kr.state==='dying'){waveA=2.4;tiltT=t.tilt0+Math.sin(time*6+t.ph)*.5;curlBase=-.1}
  if(dis){tiltT=1.7;liftT=-6;curlBase=.15;waveA=.2;rate=3}
  if(A&&!dis){const a=tentAim(kr,t,A.target);const at=A.t;
    if(A.type==='slam'){const wu=A.wu;if(at<wu){yawT=a.yaw;tiltT=a.tilt-1.0;curlBase=-.13;rate=4;strT=.92;waveA=.25}else if(at<wu+.2){yawT=a.yaw;tiltT=a.tilt;curlBase=.0;strT=clamp(a.dist/t.len,.6,1.5);rate=22;waveA=0}else if(at<wu+1.35){yawT=a.yaw;tiltT=a.tilt+.02;curlBase=0;strT=clamp(a.dist/t.len,.6,1.5);rate=10;waveA=.08}else rate=3}
    else if(A.type==='grab'||A.type==='reach'){yawT=a.yaw;tiltT=a.tilt-(A.t<A.wu?.45*(1-A.t/A.wu):0);curlBase=.02;strT=clamp(a.dist/t.len,.6,1.5);rate=A.t<A.wu?5:9;waveA=.2;wrap=A.hold?.55:0}
    else if(A.type==='hold'){yawT=a.yaw;tiltT=a.tilt;curlBase=.03;strT=clamp(a.dist/t.len,.6,1.55);rate=6;waveA=.25;wrap=.6}
    else if(A.type==='retract'){rate=2.5}}
  t.yaw=dampAng(t.yaw,yawT,rate,dt);t.tilt=damp(t.tilt,tiltT,rate,dt);t.stretch=damp(t.stretch,strT,rate,dt);t.lift=damp(t.lift,liftT,2,dt);
  t.base.rotation.set(t.tilt,t.yaw,0);t.base.position.y=.45+t.lift;
  const fl=t.flinch;t.flinch=Math.max(0,fl-dt*2.5);
  for(let b=1;b<=KR_SEGS;b++){const u=b/KR_SEGS,wv=Math.sin(time*1.6*t.fq+t.ph-b*.55),wv2=Math.cos(time*1.15*t.fq+t.ph*1.7-b*.42);
    const c=curlBase*(.6+u)+wv*(.05+u*.13)*waveA+fl*Math.sin(time*30+b)*.12+(b>=KR_SEGS-3?wrap:0);
    t.curl[b]=damp(t.curl[b],c,rate*1.4,dt);t.sway[b]=damp(t.sway[b],wv2*(.03+u*.09)*waveA,rate,dt);
    const bn=t.bones[b];bn.rotation.x=t.curl[b];bn.rotation.z=t.sway[b];bn.position.y=t.segL*t.stretch}}
function updTentHit(t){for(let i=0;i<6;i++){const bi=2+i*2>KR_SEGS?KR_SEGS:2+i*2;t.bones[bi].getWorldPosition(t.hs[i].p);t.hs[i].r=(t.big?1.0:.78)*(1-.85*bi/KR_SEGS)*1.25*1.3+.45}t.bones[KR_SEGS].getWorldPosition(t.tip)}
function freeTent(kr,pref){let best=null,bd=1e9;for(const t of kr.tents){if(t.act||t.disabled>0)continue;const d=pref?Math.abs(angD(t.yaw0,pref)):Math.random();if(d<bd){bd=d;best=t}}return best}
function localYawTo(kr,p){kr.body.worldToLocal(T0.copy(p));return Math.atan2(T0.x,T0.z)}
const GRAB={on:0,kr:null,t:null,tm:0,mash:0,dmg:0};
const PROJ=[],VORT=[];
const KR_ORB_G=new THREE.SphereGeometry(.7,16,12),KR_ORB_M=new THREE.MeshStandardMaterial({color:0x7fe6ff,roughness:.05,metalness:.1,transparent:true,opacity:.8,emissive:0x0a5a7a});
const VORT_M=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{t:{value:0},a:{value:0}},vertexShader:'varying vec2 vU;void main(){vU=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'uniform float t,a;varying vec2 vU;void main(){float d=length(vU);if(d>1.)discard;float an=atan(vU.y,vU.x);float sp=sin(an*4.+d*18.-t*6.)*.5+.5;float c=smoothstep(.05,.2,d)*(1.-smoothstep(.8,1.,d));vec3 col=mix(vec3(.02,.2,.3),vec3(.85,.97,1.),sp*sp*(1.-d*.5));gl_FragColor=vec4(col,c*a*(.35+.55*sp*sp));}'});
function krCanTarget(){return !Pilot.active&&!paused&&!riding&&!playerRespawning&&!inCan&&celebT<=0&&!found&&!zip}
function engageDist(kr){return Math.hypot(pl.position.x-kr.home.x,pl.position.z-kr.home.z)}
function startAttack(kr){const P=pl.position,d=engageDist(kr),enr=kr.hp<kr.maxHp*.45,opts=[];
  if(d<31)opts.push('slam','slam','slam');if(d<27&&!GRAB.on&&P.y-Hs(P.x,P.z)<3)opts.push('grab');if(d>10&&!kr.spit)opts.push('spit','spit');if(!VORT.length&&d<40&&Math.random()<.5)opts.push('vortex');if(!opts.length)return;
  const type=opts[Math.floor(Math.random()*opts.length)];const sp=enr?.82:1;
  if(type==='slam'){const t=freeTent(kr,localYawTo(kr,P));if(!t)return;const tx=P.x+hvx*.25,tz=P.z+hvz*.25,L=Math.hypot(tx-kr.home.x,tz-kr.home.z),lim=29;const k2=L>lim?lim/L:1,X=new V3(kr.home.x+(tx-kr.home.x)*k2,0,kr.home.z+(tz-kr.home.z)*k2);X.y=Math.max(Hs(X.x,X.z),0);
    t.act={type:'slam',t:0,wu:1.25*sp,target:X,tele:tele(X.x,X.y,X.z,3.4,0xff3020),hit:0};sndWhoosh(vol(X.x,X.z)*.6);if(!enr)sayRare('🐙 Щупальце над тобой — уходи из красного круга!',6)}
  else if(type==='grab'){const t=freeTent(kr,localYawTo(kr,P));if(!t)return;t.act={type:'grab',t:0,wu:1.05*sp,target:P.clone(),tele:tele(P.x,Math.max(Hs(P.x,P.z),0),P.z,2.6,0xffc030)};sayRare('🐙 Кракен тянется к тебе! Отойди!',5)}
  else if(type==='spit'){const lead=Math.min(1,d/30);const X=new V3(P.x+hvx*.5*lead,0,P.z+hvz*.5*lead);X.y=Math.max(Hs(X.x,X.z),0);kr.spit={t:0,ch:.85*sp,X,tele:tele(X.x,X.y,X.z,3.2,0x30c8ff)}}
  else if(type==='vortex'){const dx=P.x-kr.home.x,dz=P.z-kr.home.z,L=Math.hypot(dx,dz)||1;const cx=kr.home.x+dx/L*7,cz=kr.home.z+dz/L*7;const m=new THREE.Mesh(new THREE.PlaneGeometry(22,22),VORT_M);m.rotation.x=-Math.PI/2;m.position.set(cx,.11,cz);m.renderOrder=3;sc.add(m);VORT.push({m,x:cx,z:cz,t:0,d:6.5,kr});sndRoar(vol(cx,cz)*.8);say('🌀 Водоворот! Беги прочь от воды!')}
  kr.atkCd=(enr?1.8:2.7)+Math.random()*1.3}
function slamImpact(kr,t,X){const P=pl.position,water=H(X.x,X.z)<.4;
  if(water)splash(X.x,X.z,1.8);else{dust(X.x,X.z,14,3.2,0xc8b080);debris(X.x,X.y+.4,X.z,14,[0x7a6a50,0x5a4a3a,0x9a8a6a],8,.3);decal(X.x,X.z,3,12,0x9a8a7a);ring(X.x,X.y+.2,X.z,.8,7,.6,0xfff0d0,.8,true,false)}
  ring(X.x,X.y+.25,X.z,.5,5.5,.45,0xffffff,.6);flash(X.x,X.y+2,X.z,0xfff0d0,1.2,18,.2);
  sndSlam(vol(X.x,X.z,160));if(water)sndSplash(vol(X.x,X.z,160));
  const dP=Math.hypot(P.x-X.x,P.z-X.z);shake=Math.max(shake,1.1*Math.max(0,1-dP/40));
  if(dP<3.4&&P.y-Math.max(Hs(P.x,P.z),0)<2.6&&krCanTarget()&&GameSpace.blastNear(new THREE.Vector3(X.x,Math.max(Hs(X.x,X.z),0)+1.2,X.z),P,4.5)){const L=dP||1;hvx+=(P.x-X.x)/L*11;hvz+=(P.z-X.z)/L*11;vy=Math.max(vy,7.5);hurt(22);say('🐙 Удар щупальца!')}
  for(const b of competitors)if(b.alive&&b.active&&b.state!=='dropping'&&Math.hypot(b.g.position.x-X.x,b.g.position.z-X.z)<3.6)hitBot(b,30,null);
  Scenery.area(X.x,X.z,4.2,90);}
function krDamage(kr,dmg,part,src,at){if(!kr||kr.state==='dying'||kr.state==='dead'||kr.state==='rising')return false;
  const mult=(kr.state==='stunned'?1.5:1)*(part==='eye'?1.8:1)*(part&&part.act&&part.act.type==='slam'&&part.act.t>part.act.wu?1.4:1);const dm=Math.max(1,Math.round(dmg*mult));kr.hp-=dm;
  if(src==='player'){dmgNum(dm);hitMark(part==='eye'?'#ffe14a':'#ff9a6a');if(!kr.engaged){kr.engaged=true;kr.farT=0}}
  if(at){sparks(at.x,at.y,at.z,6,part==='eye'?0xffe14a:0x7fe6ff,6,.4,.14);PW.emit(at.x,at.y,at.z,rnd(-2,2),3,rnd(-2,2),.6,.3,.1,0x7fe6ff,0xffffff,.9,12,.5,.05)}
  kr.flinch=Math.min(1,kr.flinch+dm/120);
  if(part&&part.bones){part.hp-=dm;part.flinch=1;if(GRAB.on&&GRAB.t===part)GRAB.dmg+=dm;
    if(part.hp<=0&&part.disabled<=0){part.disabled=14;part.hp=part.maxHp;if(part.act&&part.act.tele)part.act.tele.done();part.act=null;if(GRAB.on&&GRAB.t===part)releaseGrab(false);kr.state='stunned';kr.stT=0;sndRoar(vol(kr.home.x,kr.home.z,200));splash(part.tip.x,part.tip.z,1.4);say('💥 Щупальце повреждено — кракен оглушён!')}}
  if(part==='eye'&&dm>=80&&kr.state!=='stunned'){kr.state='stunned';kr.stT=0;sndRoar(vol(kr.home.x,kr.home.z,200)*.8)}
  if(kr.hp<=0)killKraken(kr,src);return true}
function killKraken(kr,src){kr.hp=0;kr.state='dying';kr.stT=0;for(const t of kr.tents){if(t.act&&t.act.tele)t.act.tele.done();t.act=null}if(kr.spit&&kr.spit.tele)kr.spit.tele.done();kr.spit=null;if(GRAB.on&&GRAB.kr===kr)releaseGrab(false);sndRoar(1.2);
  if(nearPlayer(kr.home.x,kr.home.z,250))say(src==='player'?'🏆 КРАКЕН ПОВЕРЖЕН!':'🐙 Кракен повержен в битве с НЛО!')}
function krakenReward(kr){const x=kr.shore.x,z=kr.shore.z,y=Hs(x,z);const c=mkChest();c.g.position.set(x,y,z);c.g.rotation.y=Math.atan2(kr.home.x-x,kr.home.z-z);sc.add(c.g);const o={...c,open:false,t:0,kraken:1};chests.push(o);indexChest(o);o.inScene=true;loadedChests.add(o);decorateLegendary(o);
  splash(x+rnd(-2,2),z+rnd(-2,2),1.5);flash(x,y+3,z,0xffd060,3,30,1);ring(x,y+.2,z,.6,8,1.2,0xffd24a,1);spark(x,y+1,z,30);sndChime(2);
  for(let i=0;i<3;i++){const a=i/3*TAU+.5;spawnLoot(['a_rockets','a_heavy','med'][i],x+Math.cos(a)*3,z+Math.sin(a)*3,x,z)}
  if(nearPlayer(x,z,300))say('🐙 На берегу всплыл сундук кракена!')}
function releaseGrab(thrown){if(!GRAB.on)return;const t=GRAB.t,kr=GRAB.kr;GRAB.on=0;if(t){if(t.act&&t.act.tele)t.act.tele.done();t.act={type:'retract',t:0,target:t.tip.clone()}}
  const P=pl.position;if(thrown){const L=Math.hypot(P.x,P.z)||1;hvx=-P.x/L*15;hvz=-P.z/L*15;vy=13;hurt(16);say('🐙 Кракен швырнул тебя на берег!');sndWhoosh(1)}else{vy=4;hvx=hvz=0;say('💪 Ты вырвался из хватки!');sparks(P.x,P.y+1,P.z,10,0x7fe6ff,6)}}
window.guardShip=(b,time)=>{
 if(b.airborne||b.recentDamage>0||b.interacting||b.id%3===0)return false;
 for(const kr of KRAKENS){
  if(!(kr.eventT>0||kr.engaged)||kr.hp<=0||!kr.root.visible)continue;
  const p=b.g.position,d=Math.hypot(kr.home.x-p.x,kr.home.z-p.z);
  if(d>39)continue;
  if(time>(b.nextGuard||0)){
   b.nextGuard=time+1.3+.13*(b.id%4);b.g.rotation.y=Math.atan2(kr.home.x-p.x,kr.home.z-p.z);
   krDamage(kr,24,'head','crew',kr.headC.clone());burst(p.x,p.y+1.2,p.z,0x55ffff,4)
  }
  return true
 }
 return false
};
function updKraken(kr,dt,time,P){
  const dist=engageDist(kr);kr.near=dist<170;
  // Состояния жизни
  if(kr.state==='dead'){kr.respawnT-=dt;if(kr.respawnT<=0){kr.state='rising';kr.stT=0;kr.hp=kr.maxHp;kr.root.visible=true;for(const t of kr.tents){t.hp=t.maxHp;t.disabled=0}}else return}
  kr.stT+=dt;
  if(kr.state==='rising'){const f=eOut(kr.stT/4);kr.root.position.y=lerp(-16,kr.home.y,f);if(Math.random()<.4)splash(kr.home.x+rnd(-5,5),kr.home.z+rnd(-5,5),.8);if(kr.stT>4){kr.state='idle';kr.introDone=false;if(nearPlayer(kr.home.x,kr.home.z,250))say('🐙 Кракен вернулся из глубин!')}}
  if(kr.state==='dying'){const f=kr.stT/5;kr.root.position.y=kr.home.y-eIn(f)*15;kr.body.rotation.z=Math.sin(time*7)*.12*(1-f);if(Math.random()<.6)splash(kr.home.x+rnd(-7,7),kr.home.z+rnd(-7,7),rnd(.6,1.6));if(Math.random()<.08)sndSplash(vol(kr.home.x,kr.home.z,200)*.6);shake=Math.max(shake,.25*vol(kr.home.x,kr.home.z,120));
    if(kr.stT>5){kr.state='dead';kr.respawnT=150;kr.root.visible=false;kr.engaged=false;krakenReward(kr)}}
  if(kr.state==='stunned'&&kr.stT>4.2){kr.state='idle'}
  // Вовлечение в бой с игроком
  const canT=krCanTarget()&&P.y<32;
  if(kr.state!=='dying'&&kr.state!=='dead'&&kr.state!=='rising'){
    if(dist<58&&canT){if(!kr.engaged){kr.engaged=true;kr.atkCd=2.2}kr.farT=0}else if(kr.engaged){kr.farT+=dt;if(kr.farT>5||!canT&&kr.farT>1.5){kr.engaged=false;kr.hp=Math.min(kr.maxHp,kr.hp+kr.maxHp*.15)}}
    if(kr.engaged&&!kr.introDone){kr.introDone=true;CAMFX.focus=kr;CAMFX.t=0;sndRoar(1);ring(kr.home.x,.2,kr.home.z,2,26,1.6,0xffffff,.6,true,false);say('🐙 '+kr.name+' пробудился!')}
    if(kr.engaged&&kr.state==='idle'&&!GRAB.on){kr.atkCd-=dt;if(kr.atkCd<=0)startAttack(kr)}
    if(!kr.engaged&&kr.hp<kr.maxHp&&kr.state==='idle')kr.hp=Math.min(kr.maxHp,kr.hp+dt*20)}
  // Тело: дыхание, наклон, подъём при атаке, вздрагивание от урона
  if(kr.state!=='dying'&&kr.state!=='rising'&&kr.state!=='dead'){const st=kr.state==='stunned';
    kr.body.position.y=damp(kr.body.position.y,Math.sin(time*1.3+kr.index)*.28+(st?-1.4:0)+(kr.spit?.9:0),3,dt);
    kr.body.rotation.x=damp(kr.body.rotation.x,(st?.35:0)+(kr.spit&&kr.spit.t<kr.spit.ch?-.3:0)+kr.flinch*.15,4,dt);
    kr.body.rotation.z=Math.sin(time*.55+kr.index)*.04+kr.flinch*Math.sin(time*25)*.05}
  kr.flinch=Math.max(0,kr.flinch-dt*1.8);
  const mScale=1+Math.sin(time*1.3+kr.index)*.025;kr.mantle.scale.set(mScale,1/mScale,mScale);
  // Глаза: следят за игроком, моргают, тускнеют при оглушении
  kr.blink-=dt;const bl=kr.blink<.15?1:0;if(kr.blink<0)kr.blink=rnd(2.5,6);
  for(const e of kr.eyes){e.eg.getWorldPosition(T1);T2.copy(P).sub(T1);const ly=Math.atan2(T2.x,T2.z)-kr.root.rotation.y;e.pup.position.x=clamp(Math.sin(ly-e.side*.55)*.12,-.13,.13);e.lid.rotation.x=damp(e.lid.rotation.x,kr.state==='stunned'?-1.0:bl?-.1:-1.9,14,dt)}
  kr.eyeM.emissiveIntensity=kr.state==='stunned'?.15+.1*Math.sin(time*9):kr.hp<kr.maxHp*.45?1.4+.4*Math.sin(time*6):.9;
  // Щупальца
  for(const t of kr.tents){if(t.disabled>0){t.disabled-=dt;if(t.disabled<=0)t.hp=t.maxHp}
    const A=t.act;if(A){A.t+=dt;
      if(A.type==='slam'){if(A.tele)A.tele.set(Math.min(1,A.t/A.wu));if(!A.hit&&A.t>=A.wu+.14){A.hit=1;if(A.tele)A.tele.done();A.tele=null;slamImpact(kr,t,A.target)}if(A.t>A.wu+2.4){t.act={type:'retract',t:0,target:A.target}}}
      else if(A.type==='grab'){if(A.t<A.wu*.6&&canT){A.target.lerp(T0.set(P.x,Math.max(Hs(P.x,P.z),0)+.8,P.z),Math.min(1,dt*4))}if(A.tele){A.tele.move(A.target.x,Math.max(Hs(A.target.x,A.target.z),0),A.target.z);A.tele.set(Math.min(1,A.t/A.wu))}
        if(A.t>=A.wu+.15&&!A.res){A.res=1;if(A.tele)A.tele.done();A.tele=null;const dP=Math.hypot(P.x-A.target.x,P.z-A.target.z);
          if(dP<2.6&&canT&&!GRAB.on&&playerRespawnInvuln<=0&&GameSpace.clear(new THREE.Vector3(A.target.x,Math.max(Hs(A.target.x,A.target.z),0)+1.2,A.target.z),new THREE.Vector3(P.x,P.y+1.1,P.z))){GRAB.on=1;GRAB.kr=kr;GRAB.t=t;GRAB.tm=0;GRAB.mash=0;GRAB.dmg=0;t.act={type:'hold',t:0,target:A.target.clone()};closeGlide();sndRoar(.7);say('🐙 Кракен схватил тебя! Жми ПРОБЕЛ или стреляй в щупальце!')}
          else{dust(A.target.x,A.target.z,6,2);if(H(A.target.x,A.target.z)<.4)splash(A.target.x,A.target.z,.8);t.act={type:'retract',t:0,target:A.target}}}}
      else if(A.type==='hold'){const lift=Math.min(1,A.t/1.2);const sx=kr.shore.x,sz=kr.shore.z;A.target.set(lerp(A.target.x,(sx+kr.home.x)/2,dt*.8),lerp(A.target.y,Math.max(Hs(sx,sz),0)+6+lift*2,dt*2),lerp(A.target.z,(sz+kr.home.z)/2,dt*.8))}
      else if(A.type==='retract'){if(A.t>1.4)t.act=null}
      else if(A.type==='reach'){if(A.follow)A.target.copy(A.follow.g.position);if(A.t>A.max)t.act={type:'retract',t:0,target:A.target}}}
    poseTent(kr,t,dt,time);
    updTentHit(t)}
  {kr.mantle.getWorldPosition(kr.headC);kr.headC.y+=3.2*1.25;kr.eyes.forEach((e,i)=>e.eg.getWorldPosition(kr.eyeW[i]));kr.mouthGlow.getWorldPosition(kr.mouthW)}
  // Плевок водой
  if(kr.spit){const s=kr.spit;s.t+=dt;kr.mouthGlow.material.opacity=Math.min(1,s.t/s.ch);kr.mouthGlow.scale.setScalar(1.5+s.t*2);if(s.tele)s.tele.set(Math.min(1,s.t/(s.ch+1.2)));
    if(s.t>=s.ch&&!s.fired){s.fired=1;const S=kr.mouthW.clone(),ft=1.2,g=18;const v=new V3((s.X.x-S.x)/ft,(s.X.y-S.y+.5*g*ft*ft)/ft,(s.X.z-S.z)/ft);const m=new THREE.Mesh(KR_ORB_G,KR_ORB_M);m.position.copy(S);sc.add(m);PROJ.push({m,v,g,t:0,ft,X:s.X,tele:s.tele});s.tele=null;sndWhoosh(vol(S.x,S.z));kr.mouthGlow.material.opacity=0}
    if(s.t>s.ch+.4){kr.spit=null;kr.mouthGlow.material.opacity=0}}
  kr.foam.material.uniforms&&(KR_FOAM.uniforms.t.value=time);kr.foam.visible=kr.root.visible;
  // Ярость: молнии над морем
  if(kr.engaged&&kr.hp<kr.maxHp*.45&&kr.state!=='dying'){kr.lightT-=dt;if(kr.lightT<=0){kr.lightT=rnd(5,10);lightning(kr.home.x+rnd(-25,25),kr.home.z+rnd(-25,25))}}
  // Фоновое событие: кракен хватает корабль и выбрасывает его на берег (из базовой игры; теперь — щупальцем и с телеграфом)
  shipEvent(kr,dt,time,P)}
function shipEvent(kr,dt,t,P){kr.nextEvent-=dt;kr.hitCd=Math.max(0,kr.hitCd-dt);kr.botHitCd=Math.max(0,kr.botHitCd-dt);
  if(kr.nextEvent<=0&&kr.eventT<=0&&kr.returnT<=0&&!kr.engaged&&kr.state==='idle'){kr.eventT=.001;kr.shipHit=0;kr.shipStart=kr.ship.position.clone();const tt=freeTent(kr,localYawTo(kr,kr.ship.position));if(tt)tt.act={type:'reach',t:0,wu:1,target:kr.ship.position.clone(),follow:{g:kr.ship},max:6.4};kr.warn=tele(kr.home.x,.05,kr.home.z,15,0xff5030);splash(kr.shipStart.x,kr.shipStart.z,1.5);snd('explosion',.45*vol(kr.home.x,kr.home.z,220));if(nearPlayer(kr.home.x,kr.home.z,220))say('🐙 КРАКЕН АТАКУЕТ ПИРАТСКИЙ КОРАБЛЬ!');kr.nextEvent=25+Math.random()*24}
  const active=kr.eventT>0;if(active){kr.eventT+=dt;if(kr.warn){kr.warn.set(Math.min(1,kr.eventT/1.1),kr.eventT<5.5?1:0);if(kr.eventT>5.5){kr.warn.done();kr.warn=null}}}
  kr.ship.rotation.z=Math.sin(t*.7+kr.index)*.025+(active?Math.sin(kr.eventT*2.1)*.23:0);kr.ship.rotation.x=Math.sin(t*.53+kr.index)*.018+(active?Math.sin(kr.eventT*1.8)*.12:0);
  if(!active&&kr.returnT<=0)kr.ship.position.y=.85+Math.sin(t*1.2+kr.index)*.12;
  if(active&&kr.eventT<=2.1)kr.ship.position.y=.85+Math.max(0,Math.sin(kr.eventT*2.1))*1.5;
  if(active&&kr.eventT>2.1){const u=Math.min(1,(kr.eventT-2.1)/2.25);const gy=Math.max(Hs(kr.shore.x,kr.shore.z),0);kr.ship.position.x=kr.shipStart.x+(kr.shore.x-kr.shipStart.x)*u;kr.ship.position.z=kr.shipStart.z+(kr.shore.z-kr.shipStart.z)*u;kr.ship.position.y=lerp(.85,gy+.9,u)+Math.sin(u*Math.PI)*5;kr.ship.rotation.z+=Math.sin(u*Math.PI)*.42}
  if(active&&kr.eventT>1.1&&kr.eventT<5.5){
    if(!kr.shipHit&&kr.eventT>4.35){kr.shipHit=1;const q=kr.shore;dust(q.x,q.z,16,4,0xd8c090);debris(q.x,Math.max(Hs(q.x,q.z),0)+1,q.z,16,[0x58331e,0x8a5a2b,0xe9dfc7],9,.35);ring(q.x,Math.max(Hs(q.x,q.z),0)+.2,q.z,1,9,.7,0xfff0d0,.8,true,false);sndSlam(vol(q.x,q.z,200));shake=Math.max(shake,.9*vol(q.x,q.z,60));
      for(let j=0;j<3;j++){const xx=q.x+(Math.random()-.5)*5,zz=q.z+(Math.random()-.5)*5;spawnLoot(j===0?'echo':j===1?'a_light':'med',xx,zz,xx,zz)}
      Scenery.area(q.x,q.z,5.5,55);}
    const d=Math.hypot(P.x-kr.home.x,P.z-kr.home.z);if(kr.eventT>1.1&&d<15*1.0&&kr.hitCd<=0&&krCanTarget()&&GameSpace.blastNear(new THREE.Vector3(kr.home.x,Math.max(Hs(kr.home.x,kr.home.z),0)+1.2,kr.home.z),P,16.5)){kr.hitCd=5;const dx=P.x-kr.home.x,dz=P.z-kr.home.z,l=Math.hypot(dx,dz)||1;hvx+=dx/l*13;hvz+=dz/l*13;vy=Math.max(vy,9);hurt(12);splash(P.x,P.z,.8);say('🐙 ЩУПАЛЬЦЕ КРАКЕНА ОТБРОСИЛО ТЕБЯ!')}
    if(kr.botHitCd<=0){let hit=0;for(const b of competitors){if(!b.alive||!b.active)continue;if(Math.hypot(b.g.position.x-kr.home.x,b.g.position.z-kr.home.z)<15){hitBot(b,16,null);b.g.position.y+=.8;hit=1}}if(hit)kr.botHitCd=3.5}}
  if(active&&kr.eventT>7.2){kr.eventT=0;kr.returnT=.001;kr.returnStart=kr.ship.position.clone();if(kr.warn){kr.warn.done();kr.warn=null}}
  if(!active&&kr.returnT>0){kr.returnT+=dt;const u=Math.min(1,kr.returnT/6);kr.ship.position.x=kr.returnStart.x+(kr.shipHome.x-kr.returnStart.x)*u;kr.ship.position.z=kr.returnStart.z+(kr.shipHome.z-kr.returnStart.z)*u;kr.ship.position.y=lerp(kr.returnStart.y,.85,u)+Math.sin(u*Math.PI)*2.8;kr.ship.rotation.z=(1-u)*.18*Math.sin(t*2+kr.index);if(u>=1){kr.returnT=0;kr.ship.position.copy(kr.shipHome);kr.ship.rotation.set(0,kr.shipHomeRot,0);splash(kr.shipHome.x,kr.shipHome.z,1.2)}}}
function updKrakenShared(dt,time){const P=pl.position;
  // Хватка: игрок висит на кончике щупальца
  if(GRAB.on&&!krCanTarget())releaseGrab(false);
  if(GRAB.on){const t=GRAB.t;GRAB.tm+=dt;closeGlide();P.copy(t.tip);P.y-=1.1;vy=0;hvx=hvz=0;tip('ЖМИ ПРОБЕЛ! '+GRAB.mash+'/6');if(Math.random()<.3)PW.emit(P.x,P.y+1,P.z,rnd(-1,1),-2,rnd(-1,1),.6,.3,.1,0x9fe6ff,0xffffff,.9,10,.3,.05);
    if(GRAB.mash>=6||GRAB.dmg>=60)releaseGrab(false);else if(GRAB.tm>2.8)releaseGrab(true)}
  // Водяные снаряды
  for(let i=PROJ.length-1;i>=0;i--){const q=PROJ[i];q.t+=dt;q.v.y-=q.g*dt;q.m.position.addScaledVector(q.v,dt);q.m.rotation.x+=dt*5;const p=q.m.position;PW.emit(p.x,p.y,p.z,rnd(-1,1),rnd(-1,1),rnd(-1,1),.5,.5,.1,0xbff4ff,0xffffff,.8,4,.5,.05);
    if(q.tele)q.tele.set(Math.min(1,.4+q.t/q.ft*.6));
    if(q.t>=q.ft||p.y<Math.max(Hs(p.x,p.z),0)){const X=q.X;splash(X.x,X.z,1.3,X.y+.1);sndSplash(vol(X.x,X.z));const dP=Math.hypot(P.x-X.x,P.z-X.z);if(dP<3.2&&krCanTarget()&&!GRAB.on&&GameSpace.blastNear(new THREE.Vector3(X.x,Math.max(Hs(X.x,X.z),0)+1.2,X.z),P,4.5)){const L=dP||1;hvx+=(P.x-X.x)/L*9;hvz+=(P.z-X.z)/L*9;vy=Math.max(vy,5);hurt(14)}
      for(const b of competitors)if(b.alive&&b.active&&Math.hypot(b.g.position.x-X.x,b.g.position.z-X.z)<3.2)hitBot(b,14,null);
      sc.remove(q.m);if(q.tele)q.tele.done();PROJ.splice(i,1)}}
  // Водовороты: затягивают к воде, но от них можно убежать
  for(let i=VORT.length-1;i>=0;i--){const v=VORT[i];v.t+=dt;const a=Math.min(1,v.t/.8)*Math.min(1,(v.d-v.t)/.8);VORT_M.uniforms.t.value=time;VORT_M.uniforms.a.value=a;v.m.rotation.z+=dt*1.8;
    if(Math.random()<.5){const an=Math.random()*TAU,r=rnd(3,10);PW.emit(v.x+Math.cos(an)*r,.3,v.z+Math.sin(an)*r,-Math.sin(an)*4-Math.cos(an)*1.5,.5,Math.cos(an)*4-Math.sin(an)*1.5,.9,.4,.15,0xffffff,0x9fe6ff,.8,1,.2,.1)}
    const dx=v.x-P.x,dz=v.z-P.z,d=Math.hypot(dx,dz);if(d<24&&krCanTarget()&&!GRAB.on&&P.y-Math.max(Hs(P.x,P.z),0)<1){const s=(3.6*(1-d/24)+1.2)*a;P.x+=dx/d*s*dt+(-dz/d)*s*.5*dt;P.z+=dz/d*s*dt+(dx/d)*s*.5*dt;if(d<12)tip('🌀 Тебя затягивает! Беги!',.1)}
    if(v.t>=v.d){sc.remove(v.m);VORT.splice(i,1)}}
  // HUD босса: ближайший вовлечённый кракен
  let bk=null,bd=1e9;for(const kr of KRAKENS){if(!kr.engaged||kr.state==='dead')continue;const d=engageDist(kr);if(d<bd){bd=d;bk=kr}}bossBar(bk)}
const _hit=hit;
window.hit=function(){if(meleeThreats())return true;return _hit()};
function meleeThreats(){const P=pl.position,fx=Math.sin(pl.rotation.y),fz=Math.cos(pl.rotation.y),dmg=Math.round(PICKS[pi].d*1.5);
  for(let d=.3;d<=3.2;d+=.35){T1.set(P.x+fx*d,P.y+1,P.z+fz*d);const h=probe(T1,.4);if(h){applyHit(h,dmg,T1,'player');snd('enemy_hit');return true}}return false}
// Проверка точки на попадание в кракена/НЛО (сферы по костям, голова, глаза, эллипсоид корпуса НЛО).
function probe(p,pad=0){for(const kr of KRAKENS){if(!kr.near||kr.state==='dead'||kr.state==='dying'||kr.state==='rising'||!kr.root.visible)continue;
    for(const e of kr.eyeW)if(p.distanceToSquared(e)<(.85+pad)**2)return{kr,part:'eye'};
    if(p.distanceToSquared(kr.headC)<(3.3+pad)**2)return{kr,part:'head'};
    for(const t of kr.tents){if(t.disabled>0)continue;for(const s of t.hs)if(p.distanceToSquared(s.p)<(s.r+pad)**2)return{kr,part:t}}}
  for(const u of UFOS){if(u.state==='wreck'||u.state==='gone')continue;const c=u.g.position,dx=(p.x-c.x)/(3.6+pad),dy=(p.y-c.y)/(1.3+pad),dz=(p.z-c.z)/(3.6+pad);if(dx*dx+dy*dy+dz*dz<1)return{ufo:u}}return null}
function applyHit(h,dmg,at,src){if(h.ufo)ufoDamage(h.ufo,dmg,src,at);else krDamage(h.kr,dmg,h.part,src,at)}
function areaDamage(p,r,dmg,src){for(const kr of KRAKENS){if(!kr.near)continue;let best=null,bd=1e9;
    if(kr.headC.distanceTo(p)<r+3.3){best='head';bd=0}for(const t of kr.tents){if(t.disabled>0)continue;for(const s of t.hs){const d=s.p.distanceTo(p)-s.r;if(d<r&&d<bd){bd=d;best=t}}}
    if(best)krDamage(kr,Math.round(dmg*(best==='head'?1:.85)),best,src==='player'?'player':src,p)}
  for(const u of UFOS){if(u.state==='wreck'||u.state==='gone')continue;const d=u.g.position.distanceTo(p);if(d<r+3)ufoDamage(u,Math.round(dmg*(1-Math.max(0,d-3)/(r+1)*.5)),src==='player'?'player':src,p)}}
// Пули игрока против кракена и НЛО (проверка отрезка за кадр; сам взрыв/искры доделывает базовый цикл).
function bulletPass(dt){for(const b of BUL){if(b._done)continue;const p=b.m.position,steps=Math.max(1,Math.ceil(b.v.length()*dt/.5));
    for(let s=1;s<=steps;s++){T2.copy(p).addScaledVector(b.v,dt*s/steps);const h=probe(T2);if(h){p.copy(T2);b._done=1;if(!b.T.boom)applyHit(h,b.T.dmg,T2,'player');b.v.multiplyScalar(1e-4);b.t=0;break}}
    // Трассеры
    if(!b._done){if(b.T.t==='rock'){PA.emit(p.x,p.y,p.z,rnd(-.5,.5),rnd(-.5,.5),rnd(-.5,.5),.18,.7,.2,0xfff0b0,0xff6a10,1,0,2,.05);PS.emit(p.x,p.y,p.z,rnd(-.5,.5),rnd(.2,1),rnd(-.5,.5),1.4,.4,1.8,0xbdb6ae,0x6a6460,.5,-.3,1,.05)}
      else if(b.T.t==='snip'){PA.emit(p.x,p.y,p.z,0,0,0,.35,.22,.02,0xffffff,0xffe066,.8,0,0,.02)}
      else if(b.T.t==='blaster')PA.emit(p.x,p.y,p.z,0,0,0,.12,.3,.05,0xffffff,b.T.c,.9,0,0,.02)}}
  for(const q of BOT_SHOTS){const p=q.m.position;if(q.T&&q.T.boom)PA.emit(p.x,p.y,p.z,0,0,0,.15,.5,.1,0xfff0b0,0xff6a10,.9,0,0,.05);else if(Math.random()<.5)PA.emit(p.x,p.y,p.z,0,0,0,.1,.22,.03,0xffffff,q.T?q.T.c:0xffffff,.8,0,0,.02)}}

/* ---------- 8. НЛО ---------- */
const UFOS=[],UBOLTS=[];let ufoTimers=[17,85],interT=80;
const UM={};
(function(){UM.hull=new THREE.MeshStandardMaterial({color:0xb8c4d2,metalness:.9,roughness:.26,map:canvasTex(256,(x,S)=>{x.fillStyle='#d8dee6';x.fillRect(0,0,S,S);x.strokeStyle='rgba(40,50,60,.55)';x.lineWidth=2;for(let i=0;i<16;i++){x.beginPath();x.moveTo(i*S/16,0);x.lineTo(i*S/16,S);x.stroke()}for(let j=0;j<4;j++){x.beginPath();x.moveTo(0,j*S/4+10);x.lineTo(S,j*S/4+10);x.stroke()}x.fillStyle='rgba(30,40,50,.6)';for(let i=0;i<64;i++)x.fillRect((i%16)*S/16+4,Math.floor(i/16)*S/4+18,2,2);for(let i=0;i<400;i++){x.fillStyle=`rgba(0,0,0,${Math.random()*.06})`;x.fillRect(Math.random()*S,Math.random()*S,3,3)}})});
  UM.dark=new THREE.MeshStandardMaterial({color:0x2a3442,metalness:.8,roughness:.4});
  UM.glass=new THREE.MeshStandardMaterial({color:0x2aabed,metalness:.3,roughness:.04,transparent:true,opacity:.26,emissive:0x0a4a5a,envMapIntensity:1.6});
  UM.alien=new THREE.MeshStandardMaterial({color:0x7dff8a,emissive:0x1a7a2a,roughness:.5});UM.eye=new THREE.MeshBasicMaterial({color:0x050505});
  UM.gHull=new THREE.LatheGeometry([[.01,.62],[1.05,.58],[1.25,.5],[2.0,.36],[2.9,.15],[3.4,.0],[3.42,-.07],[3.25,-.18],[2.6,-.36],[1.7,-.52],[1.1,-.58],[.01,-.6]].map(([r,y])=>new THREE.Vector2(r,y)),56);
  UM.gDome=new THREE.SphereGeometry(1.15,56,28,0,TAU,0,Math.PI/2);UM.gRim=new THREE.TorusGeometry(3.38,.085,8,72);UM.gBand=new THREE.TorusGeometry(2.05,.05,6,48);UM.gEng=new THREE.TorusGeometry(1.45,.16,10,40);UM.gEmit=new THREE.CylinderGeometry(.55,.35,.5,20);UM.gLens=new THREE.SphereGeometry(.38,16,10,0,TAU,Math.PI/2,Math.PI/2);
  UM.gPanel=new THREE.BoxGeometry(.75,.05,.32);UM.gAnt=new THREE.CylinderGeometry(.025,.035,.7,6);UM.gTip=new THREE.SphereGeometry(.07,8,6);UM.gStrut=new THREE.BoxGeometry(.12,.08,.55);
  UM.gHead=new THREE.SphereGeometry(.3,14,10);UM.gEyeA=new THREE.SphereGeometry(.09,8,6);
  UM.gBeam=new THREE.CylinderGeometry(1.0,3.3,1,40,1,true);UM.gBeam.translate(0,-.5,0);UM.gCore=new THREE.CylinderGeometry(.35,1.1,1,24,1,true);UM.gCore.translate(0,-.5,0);
  UM.gBar=new THREE.PlaneGeometry(3,.18);
  UM.chase=canvasTex(128,(x,S)=>{x.fillStyle='#000';x.fillRect(0,0,S,S);for(let i=0;i<8;i++){const g=x.createLinearGradient(i*16,0,i*16+16,0);g.addColorStop(0,'#000');g.addColorStop(.5,'#fff');g.addColorStop(1,'#000');x.fillStyle=g;x.fillRect(i*16,0,16,S)}},0,false);UM.chase.wrapS=THREE.RepeatWrapping;UM.chase.repeat.set(6,1);
  UM.boltM=new THREE.SpriteMaterial({map:SOFT,color:0x7dff8a,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false});
})();
function beamMat(col){return new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,uniforms:{t:{value:0},a:{value:0},c:{value:new THREE.Color(col)}},
  vertexShader:'varying vec2 vU;varying vec3 vN,vV;void main(){vU=uv;vec4 wp=modelMatrix*vec4(position,1.);vN=normalize(mat3(modelMatrix)*normal);vV=normalize(cameraPosition-wp.xyz);gl_Position=projectionMatrix*viewMatrix*wp;}',
  fragmentShader:'uniform float t,a;uniform vec3 c;varying vec2 vU;varying vec3 vN,vV;void main(){float f=abs(dot(vN,vV));float edge=pow(1.-f,2.);float rings=smoothstep(.55,1.,sin(vU.y*38.+t*9.))*.6;float swirl=.5+.5*sin(vU.x*6.283*5.+vU.y*14.-t*4.);float body=.05+.2*f*swirl;float fade=smoothstep(0.,.08,vU.y)*(.55+.45*vU.y);gl_FragColor=vec4(c*(1.+rings),a*(body+edge*.42+rings*.22)*fade);}'})}
function makeUFOModel(scale=1){const root=new THREE.Group(),tilt=new THREE.Group(),spin=new THREE.Group();root.add(tilt);tilt.add(spin);root.scale.setScalar(scale);
  const rimM=new THREE.MeshStandardMaterial({color:0x111111,emissive:0x40f0ff,emissiveMap:UM.chase,emissiveIntensity:1.6,roughness:.3,metalness:.5}),engM=new THREE.MeshBasicMaterial({color:0x40f0ff,transparent:true,opacity:.95,blending:THREE.AdditiveBlending,depthWrite:false});
  const m=(g,mat,x,y,z,p=spin)=>{const o=new THREE.Mesh(g,mat);o.position.set(x,y,z);o.castShadow=mat!==engM;p.add(o);return o};
  m(UM.gHull,UM.hull,0,0,0);m(UM.gRim,rimM,0,-.03,0).rotation.x=Math.PI/2;m(UM.gBand,UM.dark,0,.33,0).rotation.x=Math.PI/2;
  for(let i=0;i<12;i++){const a=i/12*TAU,p=m(UM.gPanel,UM.dark,Math.cos(a)*2.45,.27,Math.sin(a)*2.45);p.rotation.y=-a;p.rotation.z=-.2}
  for(let i=0;i<3;i++){const a=i/3*TAU+.5,s=m(UM.gStrut,UM.dark,Math.cos(a)*2.2,-.42,Math.sin(a)*2.2);s.rotation.y=-a}
  m(UM.gEng,engM,0,-.5,0).rotation.x=Math.PI/2;m(UM.gEmit,UM.dark,0,-.68,0);const lens=m(UM.gLens,engM,0,-.9,0);lens.rotation.x=Math.PI;
  const T=THREE,bronze=M(0xe1822a),enamel=M(0x292466),led=new T.MeshBasicMaterial({color:0x71fff5}),lilac=new T.MeshBasicMaterial({color:0xff59d9});
  for(const [r,y,w,c] of [[1.19,.6,.09,bronze],[1.33,.58,.034,led],[1.6,.49,.095,enamel],[2.22,.38,.05,bronze],[2.94,.2,.053,lilac],[3.31,.08,.047,bronze],[3.18,-.25,.054,led],[2.1,-.47,.14,enamel]]){
   m(new T.TorusGeometry(r,w,8,88),c,0,y,0).rotation.x=Math.PI/2}
  for(let i=0;i<24;i++){
   let a=i*TAU/24,x=Math.cos(a),z=Math.sin(a);
   const panel=m(new T.SphereGeometry(1,16,8),i%3?enamel:bronze,x*2.53,.29,z*2.53);
   panel.rotation.y=-a;panel.rotation.z=-.19;panel.scale.set(.47,.09,.285);
   const node=m(new T.SphereGeometry(1,12,8),i%3?led:lilac,x*2.55,.368,z*2.55);
   node.rotation.y=-a;node.scale.set(.152,.047,.073);
   if(i%4===0){
    const pod=m(new T.SphereGeometry(1,24,12),enamel,x*2.69,-.27,z*2.69);pod.scale.set(.57,.42,.57);
    m(new T.TorusGeometry(.39,.065,8,28),led,x*2.69,-.56,z*2.69).rotation.x=1.571
   }
  }
  batchParts(spin);
  const dome=m(UM.gDome,UM.glass,0,.55,0,tilt);const visitor=new THREE.Group();tilt.add(visitor);m(UM.gHead,UM.alien,0,.85,0,visitor).scale.set(1,1.25,1);for(const s of [-1,1]){const e=m(UM.gEyeA,UM.eye,s*.12,.92,.24,visitor);e.scale.set(1,.6,.5);e.rotation.z=s*.5}
  m(UM.gAnt,UM.dark,0,1.95,0,tilt);const atip=m(UM.gTip,engM,0,2.33,0,tilt);
  const glow=new THREE.Sprite(new THREE.SpriteMaterial({map:SOFT,color:0x40f0ff,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,opacity:.8}));glow.position.y=-1;glow.scale.set(5,2.6,1);tilt.add(glow);
  const bm=beamMat(0x62eaff),beam=new THREE.Mesh(UM.gBeam,bm);beam.position.y=-.9;beam.visible=false;tilt.add(beam);const core=new THREE.Mesh(UM.gCore,bm);core.position.y=-.9;core.visible=false;tilt.add(core);
  return{root,visitor,tilt,spin,rimM,engM,beam,core,bm,glow,atip,dome}}
function spawnUFO(){const a=Math.random()*TAU,x=Math.cos(a)*400,z=Math.sin(a)*270;const M_=makeUFOModel(1);M_.root.position.set(x,48,z);sc.add(M_.root);
  const bar=new THREE.Mesh(UM.gBar,new THREE.MeshBasicMaterial({color:0x7dff8a,depthTest:false,transparent:true}));bar.renderOrder=10;bar.visible=false;sc.add(bar);
  const u={...M_,g:M_.root,bar,hp:280,maxHp:280,state:'arrive',t:0,vel:new V3(),wp:null,alt:30,beamA:0,beamOn:0,capture:0,victim:null,disrupt:0,cool:0,fireCd:3,charge:0,recent:0,recentT:0,smoke:0,hum:mkHum(),wreckT:0,kr:null,shots:0,spinV:1,bankX:0,bankZ:0,dmgFlash:0,tele:null,seen:0};
  pickWaypoint(u,true);UFOS.push(u);if(nearPlayer(x,z,520)&&!paused)sayRare('🛸 Над островом появилось НЛО!',3);return u}
function removeUFO(u){sc.remove(u.g);sc.remove(u.bar);humStop(u.hum);u.hum=null;if(u.tele){u.tele.done();u.tele=null}if(u.col){const i=COL.indexOf(u.col);if(i>=0)COL.splice(i,1)}u.bm.dispose();u.rimM.dispose();u.engM.dispose();u.bar.material.dispose();const i=UFOS.indexOf(u);if(i>=0)UFOS.splice(i,1);if(u.victimBot)u.victimBot._ufoHeld=0}
function pickWaypoint(u,first){const cand=POI.filter(p=>!p.nf);const p=cand[Math.floor(Math.random()*cand.length)];u.wp=new V3(p.x+rnd(-20,20),0,p.z+rnd(-20,20))}
function steer(u,tx,ty,tz,spd,acc,dt){T3.set(tx-u.g.position.x,ty-u.g.position.y,tz-u.g.position.z);const L=T3.length();if(L>.01)T3.multiplyScalar(Math.min(spd,L*1.2)/L);u.vel.x=damp(u.vel.x,T3.x,acc,dt);u.vel.y=damp(u.vel.y,T3.y,acc,dt);u.vel.z=damp(u.vel.z,T3.z,acc,dt);return L}
function ufoCanTargetPlayer(u){const P=pl.position;return krCanTarget()&&!GRAB.on&&P.y-Math.max(Hs(P.x,P.z),0)<12&&!glide&&GameSpace.clear(u.g.position,new THREE.Vector3(P.x,P.y+1.1,P.z))}
function ufoBotTarget(u){if(gameMode!=='competition')return null;let best=null,bd=80;for(const b of competitors){if(!b.alive||!b.active||b.state==='dropping'||b._ufoHeld)continue;const d=d2(b.g.position.x,b.g.position.z,u.g.position.x,u.g.position.z);if(d<bd&&GameSpace.clear(u.g.position,new THREE.Vector3(b.g.position.x,b.g.position.y+1.1,b.g.position.z))){bd=d;best=b}}return best}
function ufoFire(u,target,dmgScale=1,krTarget=null){const S=u.g.position.clone();S.y-=.9;if(!GameSpace.clear(S,target))return;const v=T0.copy(target).sub(S).normalize().multiplyScalar(26).clone();const m=new THREE.Sprite(UM.boltM);m.scale.set(1.1,1.1,1);m.position.copy(S);sc.add(m);UBOLTS.push({m,v,t:0,dmg:9*dmgScale,kr:krTarget});sndZap(vol(S.x,S.z,140));PA.emit(S.x,S.y,S.z,0,0,0,.12,1.4,.3,0xffffff,0x7dff8a,1,0,0,.01)}
function ufoDamage(u,dmg,src,at){if(u.state==='crash'||u.state==='wreck'||u.state==='gone')return;dmg=Math.round(dmg);u.hp-=dmg;u.recent+=dmg;u.recentT=1.3;u.dmgFlash=1;if(at){sparks(at.x,at.y,at.z,8,0x9ff0ff,8,.5,.15);if(Math.random()<.5)debris(at.x,at.y,at.z,2,[0xb8c4d2,0x2a3442],5,.12)}
  if(src==='player'){dmgNum(dmg);hitMark('#7dff8a');if(u.state==='patrol'||u.state==='arrive'){u.state='pursue';u.t=0}}
  if((u.state==='charge'||u.state==='beam')&&u.recent>=70){u.state='cooldown';u.t=0;u.disrupt=4.5;endBeam(u);flash(u.g.position.x,u.g.position.y,u.g.position.z,0x9ff0ff,2,20,.3);sparks(u.g.position.x,u.g.position.y-.5,u.g.position.z,24,0x9ff0ff,10,.6,.18);if(src==='player')say('⚡ Ты сбил тягу НЛО — луч отключён!')}
  if(u.hp<=0)crashUFO(u,null)}
function endBeam(u){u.beamOn=0;if(u.tele){u.tele.done();u.tele=null}if(u.victim==='player'){u.victim=null}if(u.victimBot){u.victimBot._ufoHeld=0;u.victimBot._ufoY=undefined;u.victimBot=null}u.victim=null;u.capture=0}
function crashUFO(u,vel){endBeam(u);u.state='crash';u.t=0;u.hp=0;u.bar.visible=false;
  const p=u.g.position,v=vel||u.vel.clone();if(v.length()<4)v.set(rnd(-1,1),0,rnd(-1,1)).normalize().multiplyScalar(8);
  let tx=p.x+v.x*2.2,tz=p.z+v.z*2.2;u.crashSea=H(tx,tz)<.5;u.crashFrom=p.clone();u.crashTo=new V3(tx,u.crashSea?-.5:Math.max(Hs(tx,tz),0),tz);u.crashDur=clamp(p.distanceTo(u.crashTo)/22,1.4,3.2);
  sndFall(vol(p.x,p.z,200));explosion(p.clone(),3,.6);if(nearPlayer(p.x,p.z,250))say('💥 НЛО подбито и падает!')}
function ufoImpact(u){const p=u.g.position,P=pl.position;
  if(u.crashSea){splash(p.x,p.z,2.2);sndSplash(vol(p.x,p.z,200))}
  else {
  explosion(T0.copy(p),6,1.3);WorldAudio.play('explosion',p,.8);
  const d=Math.hypot(P.x-p.x,P.z-p.z);if(d<6&&krCanTarget()&&GameSpace.blastNear(new THREE.Vector3(p.x,p.y+1.2,p.z),P,6))hurt(Math.round(25*(1-d/6))+5,false,p);
  for(const b of competitors)if(b.alive&&b.active&&Math.hypot(b.g.position.x-p.x,b.g.position.z-p.z)<6)hitBot(b,25,null);
  Scenery.area(p.x,p.z,6,120);
  decal(p.x,p.z,5,30)}
  u.state='wreck';u.bar.visible=false;Pilot.park(u);salvage(p.x+2,p.z+2);humStop(u.hum);u.hum=null}
function salvage(x,z){const items=[['snip','rock'][Math.floor(Math.random()*2)],'a_heavy','a_rockets','med'];items.forEach((t,i)=>{const a=i/items.length*TAU+.4;spawnLoot(t,x+Math.cos(a)*3.2,z+Math.sin(a)*3.2,x,z)});if(nearPlayer(x,z,300))say('🛸 Обломки НЛО: трофейное оружие и патроны!')}
function abductPlayer(u){endBeam(u);screenFlash(.95);sndZap(1);const hp0=hp;hurt(20);
  if(!playerRespawning&&hp>0){const s=choosePlayerRespawn();pl.position.set(s.x,s.y+55,s.z);vy=-2;hvx=hvz=0;closeGlide();skyd=1;safe.set(s.x,s.y+1,s.z);say('🛸 Тебя похитили! НЛО выбросило тебя над островом — раскрой дельтаплан!')}
  u.state='cooldown';u.t=0;u.cool=25}
function abductBot(u,b){endBeam(u);sparks(b.g.position.x,b.g.position.y+1,b.g.position.z,16,0x7dff8a,6);hitBot(b,22,null);
  if(b.alive){const L=findBotLandingNear(b.g.position.x,b.g.position.z);b.g.position.y=Math.max(b.g.position.y,60);b.state='dropping';b.dropTarget.set(L.x,L.y,L.z);b.dropElapsed=(115-b.g.position.y)/14;b.canopy.visible=true;b.goal=null;b.goalRef=null;botPlay(b,'Jump')}
  u.state='cooldown';u.t=0;u.cool=18}
function updUFO(u,dt,time){const P=pl.position,p=u.g.position;u.t+=dt;u.recentT-=dt;if(u.recentT<=0)u.recent=0;u.disrupt=Math.max(0,u.disrupt-dt);u.cool=Math.max(0,u.cool-dt);u.dmgFlash=Math.max(0,u.dmgFlash-dt*3);
  const gnd=Math.max(Hs(p.x,p.z),0),patrolAlt=Math.max(gnd+24,30);let spinRate=1.1,beamTarget=0;
  if(u.state==='wreck')return;
  if(u.state==='gone'){if(u.t>.1){removeUFO(u)}return}
  if(u.state==='crash'){const f=Math.min(1,u.t/u.crashDur);p.lerpVectors(u.crashFrom,u.crashTo,f);p.y=lerp(u.crashFrom.y,u.crashTo.y,eIn(f))+Math.sin(f*Math.PI)*3;u.spin.rotation.y+=dt*(8+f*14);u.tilt.rotation.z=f*TAU+Math.sin(f*13)*.48;u.tilt.rotation.x=Math.sin(f*11)*.47;
    p.x+=Math.sin(f*TAU)*Math.sin(f*Math.PI)*5;p.z+=Math.cos(f*TAU)*Math.sin(f*Math.PI)*5;
    for(let s of [-1,1]){let a=f*18+s*1.57;PA.emit(p.x+Math.cos(a)*3,p.y,p.z+Math.sin(a)*3,0,2,0,.85,1.1,.1,0x8bffff,0xff29c1,1,0,1,.12)}
    if(f>.39&&!u.flare){u.flare=true;explosion(p.clone(),2.2,.35)}
    PA.emit(p.x,p.y,p.z,rnd(-1,1),rnd(0,1),rnd(-1,1),.5,1.4,.4,0xfff0a0,0xff4a10,1,0,1,.05);PS.emit(p.x,p.y,p.z,rnd(-.5,.5),rnd(.5,1.5),rnd(-.5,.5),2.4,1,4,0x4a4440,0x252322,.6,-.3,.6,.05);if(Math.random()<.3)sparks(p.x,p.y,p.z,3,0x9ff0ff,6,.4,.12);u.rimM.emissiveIntensity=Math.random()<.5?.2:1.4;
    if(f>=1)ufoImpact(u);if(u.hum)humSet(u.hum,.05*vol(p.x,p.z,120),40,0,100);return}
  if(u.state==='grabbed'){const t=u.holder;if(t){p.copy(t.tip);p.y+=.8}u.spin.rotation.y+=dt*6;u.tilt.rotation.z=Math.sin(time*11)*.25;u.tilt.rotation.x=Math.cos(time*9)*.2;if(Math.random()<.4)sparks(p.x,p.y,p.z,2,0x9ff0ff,5,.4,.12);u.rimM.emissiveIntensity=Math.random()<.3?.1:1.6;
    if(u.t>1.8){const kr=u.kr,ov=T0.set(p.x-kr.home.x,0,p.z-kr.home.z).normalize();const toIsland=Math.random()<.5;const v=new V3(toIsland?-ov.x:ov.x,.4,toIsland?-ov.z:ov.z).multiplyScalar(24);if(t&&t.act)t.act={type:'retract',t:0,target:t.tip.clone()};u.holder=null;sndWhoosh(vol(p.x,p.z,200));sndRoar(vol(p.x,p.z,200)*.8);
      u.hp-=150;if(u.hp<=0)crashUFO(u,v);else{u.vel.copy(v);u.state='flee';u.t=0;u.disrupt=8;if(nearPlayer(p.x,p.z,240))say('🐙 Кракен отшвырнул НЛО!')}}
    if(u.hum)humSet(u.hum,.05*vol(p.x,p.z,120),110,0,100);return}
  // Активные состояния
  const canP=ufoCanTargetPlayer(u),dP=d2(P.x,P.z,p.x,p.z);
  if((u.state==='patrol'||u.state==='arrive')&&u.cool<=0&&u.disrupt<=0){if(canP&&dP<75){u.state='pursue';u.t=0;if(!u.seen){u.seen=1;say('🛸 НЛО заметило тебя! Не стой под лучом!')}}else{const bt=ufoBotTarget(u);if(bt){u.state='pursueBot';u.t=0;u.victimBot=null;u.botT=bt}}}
  if(u.state==='arrive'||u.state==='patrol'||u.state==='flee'||u.state==='cooldown'){
    if(u.state==='flee'||u.state==='cooldown'){if(u.t>(u.state==='flee'?6:7)){u.state='patrol';u.t=0}}
    if(!u.wp||d2(u.wp.x,u.wp.z,p.x,p.z)<10)pickWaypoint(u);steer(u,u.wp.x,patrolAlt+(u.state==='cooldown'?6:0),u.wp.z,u.state==='flee'?20:11,1.2,dt);if(u.state==='arrive'&&u.t>6)u.state='patrol'}
  else if(u.state==='pursue'){if(!canP||dP>110){u.state='patrol';u.t=0}else{const tx=P.x+hvx*.4,tz=P.z+hvz*.4,ty=Math.max(Hs(tx,tz),0)+13;steer(u,tx,ty,tz,17,1.6,dt);
      u.fireCd-=dt;if(dP>12&&dP<55&&u.fireCd<.5)u.charge=1-u.fireCd/.5;if(u.fireCd<=0){u.fireCd=rnd(3.2,4.4);u.charge=0;ufoFire(u,T1.set(P.x+hvx*.35,P.y+1,P.z+hvz*.35))}
      if(dP<3.2&&Math.abs(p.y-ty)<2.5&&u.cool<=0&&u.disrupt<=0){u.state='charge';u.t=0;u.victim='player'}}}
  else if(u.state==='pursueBot'){const b=u.botT;if(!b||!b.alive||!b.active||b.state==='dropping'||u.t>25||(canP&&dP<60)){u.state='patrol';u.t=0}else{const bp=b.g.position;steer(u,bp.x,Math.max(Hs(bp.x,bp.z),0)+13,bp.z,16,1.6,dt);if(d2(bp.x,bp.z,p.x,p.z)<3){u.state='charge';u.t=0;u.victim='bot';u.victimBot=b}}}
  else if(u.state==='charge'||u.state==='beam'){
    const tgt=u.victim==='bot'&&u.victimBot?u.victimBot.g.position:P,tgy=Math.max(Hs(p.x,p.z),0);
    steer(u,tgt.x,tgy+13,tgt.z,u.state==='beam'?3.2:5,1.5,dt);
    if(!u.tele)u.tele=tele(p.x,tgy,p.z,3.3,0x62eaff);u.tele.move(p.x,tgy,p.z);
    if(u.state==='charge'){u.tele.set(Math.min(1,u.t/1.3),1);beamTarget=.25+.2*Math.sin(time*30);spinRate=4;if(u.t>1.3){u.state='beam';u.t=0;u.beamOn=1;sndZap(vol(p.x,p.z)*.8)}}
    else{beamTarget=1;spinRate=3;u.tele.set(1,.8);
      const inR=d2(tgt.x,tgt.z,p.x,p.z)<3.3&&tgt.y<p.y-2;
      if(u.victim==='player'){if(!canP)endBeamTo(u);else if(inR){u.capture+=dt;const P2=pl.position;if(vy<1.2)vy=1.2;if(P2.y-Math.max(Hs(P2.x,P2.z),0)<.5)P2.y+=.5;P2.y+=2.6*dt;P2.x+=(p.x-P2.x)*Math.min(1,dt*.5);P2.z+=(p.z-P2.z)*Math.min(1,dt*.5);hvx=hvz=0;if(glide)closeGlide();tip('🛸 ЛУЧ НЛО! Беги из круга или стреляй!',.15);if(u.capture>=3.4)abductPlayer(u)}else u.capture=Math.max(0,u.capture-dt*1.5)}
      else if(u.victimBot){const b=u.victimBot;if(!b.alive){endBeamTo(u)}else if(inR||b._ufoHeld){b._ufoHeld=1;u.capture+=dt;b._ufoY=(b._ufoY||b.g.position.y)+2.6*dt;b._ufoX=p.x;b._ufoZ=p.z;if(u.capture>=3.4)abductBot(u,b)}}
      if(Math.random()<.8){const a=Math.random()*TAU,r=rnd(0,2.8);PA.emit(p.x+Math.cos(a)*r,tgy+.3,p.z+Math.sin(a)*r,0,rnd(3,6),0,1.6,.22,.05,0xffffff,0x62eaff,.9,-1,0,.15)}
      if(u.t>5.5)endBeamTo(u)}}
  else if(u.state==='toKraken'){const kr=u.kr;if(!kr||kr.state==='dead'||kr.state==='dying'){u.state='patrol';u.t=0}else{const ov=T0.set(kr.home.x,0,kr.home.z).normalize();const tx=kr.home.x+ov.x*7,tz=kr.home.z+ov.z*7;const L=steer(u,tx,15,tz,20,1.4,dt);if(L<4||u.t>30){u.state='scan';u.t=0;if(nearPlayer(p.x,p.z,260))say('🛸🐙 НЛО сканирует кракена...')}}}
  else if(u.state==='scan'){const kr=u.kr;steer(u,p.x,15,p.z,2,2,dt);beamTarget=.55;u.bm.uniforms.c.value.setHex(0x7dff8a);spinRate=2;if(u.t>1.5&&!u.roared){u.roared=1;sndRoar(vol(p.x,p.z,220))}
    if(u.t>3){u.bm.uniforms.c.value.setHex(0x62eaff);u.state='duel';u.t=0;u.shots=0;const t=freeTent(kr,localYawTo(kr,p));if(t){t.act={type:'reach',t:0,wu:1.2,target:p.clone(),follow:{g:u.g},max:3.2};u.duelT=t}else u.duelT=null}}
  else if(u.state==='duel'){const kr=u.kr;steer(u,p.x+Math.sin(time)*2,15+Math.sin(time*2),p.z+Math.cos(time)*2,4,2,dt);u.fireCd-=dt;if(u.fireCd<=0&&u.shots<3&&kr){u.fireCd=.55;u.shots++;ufoFire(u,kr.headC,1,kr)}
    const t=u.duelT;if(u.t>1.6&&!u.resolved){u.resolved=1;if(t&&!t.disabled&&Math.random()<.55){u.state='grabbed';u.t=0;u.holder=t;t.act={type:'hold',t:0,target:p.clone()};sndRoar(vol(p.x,p.z,220));if(nearPlayer(p.x,p.z,240))say('🐙 Кракен схватил НЛО щупальцем!')}
      else{u.state='tug';u.t=0;if(t)t.act={type:'reach',t:0,wu:.2,target:p.clone(),follow:{g:u.g},max:2.6};if(nearPlayer(p.x,p.z,240))say('🛸 НЛО тянет щупальце лучом!')}}
    if(u.t>4){u.state='flee';u.t=0}}
  else if(u.state==='tug'){const kr=u.kr,t=u.duelT;steer(u,p.x,19,p.z,3,2,dt);beamTarget=1;spinRate=4;if(t&&kr&&Math.random()<.6)PA.emit(t.tip.x+rnd(-1,1),t.tip.y,t.tip.z+rnd(-1,1),0,rnd(3,5),0,.8,.3,.05,0xffffff,0x62eaff,.9,0,0,.1);
    if(u.t>2.4){if(kr&&t)krDamage(kr,80,t,'ufo',t.tip.clone());ufoDamage(u,45,'kraken',p.clone());if(u.state!=='crash'){u.state='flee';u.t=0;u.disrupt=6}}}
  if(u.state!=='scan'&&u.state!=='tug'&&u.state!=='charge'&&u.state!=='beam'&&u.beamOn){endBeam(u)}
  // Движение, крен, вращение, свечение
  p.addScaledVector(u.vel,dt);p.y=Math.max(p.y,Math.max(Hs(p.x,p.z),0)+7)+Math.sin(time*1.6+u.g.id)*.012;
  u.bankX=damp(u.bankX,clamp(u.vel.z*.025,-.35,.35),3,dt);u.bankZ=damp(u.bankZ,clamp(-u.vel.x*.025,-.35,.35),3,dt);if(u.state!=='grabbed'){u.tilt.rotation.x=u.bankX+(u.disrupt>0?Math.sin(time*13)*.12:0);u.tilt.rotation.z=u.bankZ+(u.disrupt>0?Math.cos(time*11)*.12:0)}
  u.spinV=damp(u.spinV,spinRate,2,dt);u.spin.rotation.y+=u.spinV*dt;UM.chase.offset.x-=dt*.4;
  u.beamA=damp(u.beamA,beamTarget,6,dt);u.beam.visible=u.core.visible=u.beamA>.02;u.bm.uniforms.a.value=u.beamA;u.bm.uniforms.t.value=time;
  if(u.beam.visible){let bl=13;if(u.state==='tug'&&u.duelT)bl=Math.max(4,p.y-u.duelT.tip.y);else bl=Math.max(3,p.y-.9-Math.max(Hs(p.x,p.z),0));u.beam.scale.set(1,bl,1);u.core.scale.set(1,bl,1)}
  const lowHp=u.hp<u.maxHp*.5;u.rimM.emissiveIntensity=(u.disrupt>0||lowHp)&&Math.random()<.25?.15:1.6+u.dmgFlash*2;u.engM.opacity=.95*(u.disrupt>0?.4+.4*Math.random():1);u.glow.material.opacity=.6+.3*Math.sin(time*7)+u.charge*.6;
  if(lowHp&&Math.random()<.5)PS.emit(p.x+rnd(-1,1),p.y,p.z+rnd(-1,1),-u.vel.x*.2,rnd(.5,1.2),-u.vel.z*.2,2,.8,3,0x4a4440,0x2a2826,.55,-.2,.5,.05);
  // Полоса здоровья НЛО
  u.bar.visible=u.hp<u.maxHp&&dP<90;if(u.bar.visible){u.bar.position.set(p.x,p.y+3.2,p.z);u.bar.quaternion.copy(cam.quaternion);u.bar.scale.x=Math.max(.01,u.hp/u.maxHp)}
  if(u.hum)humSet(u.hum,paused?0:.055*Math.pow(vol(p.x,p.z,130),2),60+u.vel.length()*3.2,u.beamOn&&!paused?.05*vol(p.x,p.z,90):0,150+u.capture*90)}
function endBeamTo(u){endBeam(u);u.state='cooldown';u.t=0;u.cool=12}
function updUFOs(dt,time){
  if(!paused&&!found){for(let i=0;i<ufoTimers.length;i++){if(ufoTimers[i]>0){ufoTimers[i]-=dt;if(ufoTimers[i]<=0&&UFOS.filter(u=>u.state!=='wreck'&&u.state!=='gone').length<2){spawnUFO()}}}}
  for(let i=UFOS.length-1;i>=0;i--){const u=UFOS[i];if(paused&&u.state!=='wreck'){if(u.hum)humSet(u.hum,0,60,0,100);continue}const was=u.state;updUFO(u,dt,time);if(was!=='gone'&&!UFOS.includes(u)){ufoTimers.push(rnd(80,120))}}
  for(let i=ufoTimers.length-1;i>=0;i--)if(ufoTimers[i]<=0&&ufoTimers.length>2)ufoTimers.splice(i,1);
  // Плазменные заряды НЛО: медленные, заметные, от них можно увернуться
  const P=pl.position;for(let i=UBOLTS.length-1;i>=0;i--){const b=UBOLTS[i],p=b.m.position,previous=p.clone();b.t+=dt;p.addScaledVector(b.v,dt);PA.emit(p.x,p.y,p.z,0,0,0,.25,.6,.1,0xd0ffd0,0x40ff60,.8,0,0,.05);let hit=!GameSpace.clear(previous,p);
    if(!hit&&b.kr){if(p.distanceTo(b.kr.headC)<3.4){krDamage(b.kr,30,'head','ufo',p);hit=true}}
    else if(!hit&&Math.hypot(P.x-p.x,P.z-p.z)<1.1&&p.y>P.y&&p.y<P.y+2.2&&krCanTarget()){hurt(b.dmg,false,previous);hit=true}
    if(!hit)for(const bt of competitors)if(bt.alive&&bt.active&&Math.hypot(bt.g.position.x-p.x,bt.g.position.z-p.z)<1&&p.y>bt.g.position.y&&p.y<bt.g.position.y+2.3){hitBot(bt,b.dmg,null);hit=true;break}
    if(!hit&&p.y<Math.max(Hs(p.x,p.z),0)){hit=true;if(krCanTarget()&&GameSpace.blastNear(new THREE.Vector3(p.x,p.y+1.1,p.z),P,2.5))hurt(5,false,p)}
    if(hit||b.t>4){sparks(p.x,p.y,p.z,10,0x7dff8a,6,.45,.15);ring(p.x,p.y,p.z,.2,1.6,.25,0x7dff8a,.8,false,true);if(p.y<Math.max(Hs(p.x,p.z),0)+.5)decal(p.x,p.z,.7,6,0x80ff80);sc.remove(b.m);UBOLTS.splice(i,1)}}
  // Событие «Кракен × НЛО»
  if(!paused&&!found){interT-=dt;if(interT<=0){interT=rnd(70,115);const u=UFOS.find(u=>u.state==='patrol');if(u){let best=null,bd=1e9;for(const kr of KRAKENS){if(kr.state!=='idle'||kr.engaged)continue;const d=u.g.position.distanceTo(kr.home);if(d<bd){bd=d;best=kr}}if(best&&bd<420){u.state='toKraken';u.t=0;u.kr=best;u.roared=0;u.resolved=0}}}}}
// Удержание соперников лучом: применяется ПОСЛЕ ИИ соперников, чтобы ИИ не «приземлял» их обратно.
const _updComp=updateCompetitors;
window.updateCompetitors=function(dt){_updComp(dt);for(const b of competitors){if(!b._ufoHeld)continue;if(!b.alive){b._ufoHeld=0;continue}b.g.position.set(b._ufoX!==undefined?lerp(b.g.position.x,b._ufoX,.1):b.g.position.x,b._ufoY||b.g.position.y,b._ufoZ!==undefined?lerp(b.g.position.z,b._ufoZ,.1):b.g.position.z);b.shotCd=Math.max(b.shotCd,.5);if(!UFOS.some(u=>u.victimBot===b)){b._ufoHeld=0;b._ufoY=undefined}}};
// Похищение выбывшего соперника: та же модель НЛО, общие ресурсы, корректная очистка.
window.startBotAbduction=function(b){if(!b||b.abduction||!b.g)return;const M_=makeUFOModel(.75);const p=b.g.position;M_.root.position.set(p.x,p.y+17,p.z);sc.add(M_.root);M_.beam.visible=M_.core.visible=true;b.abduction={saucer:M_.root,beam:M_.beam,M:M_,t:0,startY:p.y,baseScale:b.g.scale.clone()};b.bar.visible=false;b.label.visible=false;b.interactBar.visible=false;b.g.visible=true;WorldAudio.play('launch_pad',p,.32);spark(p.x,p.y+1,p.z,18);ring(p.x,p.y+.2,p.z,.5,4,.8,0x7dff8a,.9)};
window.updateBotAbductions=function(dt){for(let i=BOT_ABDUCTIONS.length-1;i>=0;i--){const q=BOT_ABDUCTIONS[i],b=q.b,a=b.abduction;if(!a){sc.remove(q.saucer);BOT_ABDUCTIONS.splice(i,1);continue}a.t+=dt;const p=b.g.position,s=a.saucer,M_=a.M;
    const descend=eOut(Math.min(1,a.t/1.25));s.position.set(p.x,a.startY+17-9*descend,p.z);if(M_){M_.spin.rotation.y+=dt*3;M_.bm.uniforms.t.value=clock;M_.bm.uniforms.a.value=Math.min(1,a.t*1.5)*(a.t>3?Math.max(0,1-(a.t-3)*3):1);const bl=Math.max(2,s.position.y-a.startY-.6);M_.beam.scale.set(1,bl/.75,1);M_.core.scale.set(1,bl/.75,1)}
    const lift=Math.max(0,(a.t-1.05)/2.1);p.y=a.startY+Math.min(13,eIn(Math.min(1,lift))*13);const fade=Math.max(0,1-Math.max(0,a.t-2.1)/1.25);b.g.scale.copy(a.baseScale).multiplyScalar(Math.max(.025,fade));if(Math.random()<.6)PA.emit(p.x+rnd(-1,1),p.y+rnd(0,2),p.z+rnd(-1,1),0,rnd(2,4),0,.8,.25,.05,0xffffff,0x62eaff,.9,0,0,.1);
    if(a.t>3.35){b.g.visible=false;sc.remove(s);if(M_){M_.bm.dispose();M_.rimM.dispose();M_.engM.dispose()}b.abduction=null;BOT_ABDUCTIONS.splice(i,1);sparks(s.position.x,s.position.y,s.position.z,12,0x7dff8a,7)}}};

/* ---------- Обратная связь: урон, выбывания, приземления ---------- */
const _hurt=hurt;window.hurt=function(d,storm=false,source=null){const h0=hp;_hurt(d,storm);if(hp<h0||playerRespawning){if(!storm&&source)GameSpace.bearing(source);shake=Math.max(shake,.18+Math.min(.5,d*.012));const P=pl.position;sparks(P.x,P.y+1.2,P.z,4,0xff4040,4,.35,.13)}};
const _hitBot=hitBot;window.hitBot=function(b,d,src){const was=b&&b.alive;_hitBot(b,d,src);if(was&&b&&!b.alive){const p=b.g.position;ring(p.x,Math.max(Hs(p.x,p.z),0)+.2,p.z,.5,4,.7,0xffd24a,.9);sparks(p.x,p.y+1.2,p.z,18,b.colorHex?parseInt(b.colorHex.slice(1),16):0xffd24a,8,.7,.18);flash(p.x,p.y+2,p.z,0xffe0a0,1.5,12,.3)}};
const _hitFoe=hitFoe;window.hitFoe=function(f,d){const was=!f.dead;_hitFoe(f,d);if(was&&f.dead){const p=f.g.position;ring(p.x,Math.max(Hs(p.x,p.z),0)+.2,p.z,.4,3,.6,0xff6040,.8);puff(p.x,p.y+.5,p.z,6,0x6a5a50,1,1.5,1.2,.5)}};
let lastVy=0,lastRL=null,stepT=0;
function feedback(dt){const P=pl.position,g=Math.max(Hs(P.x,P.z,P.y),0),onG=P.y-g<.08;
  if(lastVy<-9&&vy===0&&onG&&!riding){const s=clamp(-lastVy/25,.3,1.4);dust(P.x,P.z,Math.ceil(5*s),1.3*s);ring(P.x,g+.12,P.z,.3,1.8*s,.4,0xffffff,.35,true,false)}
  lastVy=vy;
  if(onG&&!paused&&(KEYS.ShiftLeft||KEYS.ShiftRight)&&Math.abs(walk-(feedback.w||0))>0){stepT-=dt;if(stepT<=0&&(KEYS.KeyW||KEYS.KeyA||KEYS.KeyS||KEYS.KeyD)){stepT=.28;dust(P.x,P.z,1,.7,g<2?0xe8d6a0:0xb8a880)}}feedback.w=walk;
  if(lastRL&&!RL&&gun){gun.userData.fl.getWorldPosition(T1);ring(T1.x,T1.y,T1.z,.1,.6,.25,0xffffff,.6,false,true);sndChime(.6)}lastRL=RL;
  if(glide&&!paused&&Math.random()<.6){const a=pl.rotation.y;for(const s of [-1,1])PW.emit(P.x+Math.cos(a)*2.3*s,P.y+2.6,P.z-Math.sin(a)*2.3*s,0,0,0,.45,.12,.02,0xffffff,0xffffff,.7,0,0,.1)}}

/* ---------- Окружающая среда: вулкан, водопад, ветер ---------- */
window.upgAmbient=function(P,dt){
  if(Math.hypot(P.x+210,P.z-125)<170){if(Math.random()<.6)PA.emit(-210+rnd(-3,3),VOLC+2,125+rnd(-3,3),rnd(-4,4),rnd(12,24),rnd(-4,4),2.4,.5,.15,0xfff0a0,0xff3a00,1,14,.2,.05);if(Math.random()<.5)PS.emit(-210+rnd(-4,4),VOLC+3,125+rnd(-4,4),rnd(-.6,.6)+1.2,rnd(3,5),rnd(-.6,.6),rnd(6,9),4,16,0x6a625c,0x3a3634,.5,-.15,.15,.12)}
  if(Math.hypot(P.x+95,P.z+49)<90){if(Math.random()<.7)PW.emit(-97+Math.random()*4,.4,-48.6,rnd(-1.5,1.5),rnd(2,4),rnd(.5,2),1,.6,1.4,0xffffff,0xd8f4ff,.6,3,.8,.1);if(Math.random()<.25)PS.emit(-95+rnd(-3,3),1,-47.5,rnd(-.5,.5),rnd(.5,1),rnd(.5,1),3,2,5,0xf4fbff,0xe8f6ff,.35,-.1,.3,.15)}
  if(!paused&&Math.random()<.35){const a=Math.random()*TAU,r=rnd(6,22),x=P.x+Math.cos(a)*r,z=P.z+Math.sin(a)*r,g=Math.max(Hs(x,z),0);PW.emit(x,g+rnd(.5,4),z,2.2+rnd(-.5,.5),rnd(-.1,.3),1.1+rnd(-.5,.5),rnd(2,4),.08,.06,g<2?0xfff4d0:0xeaffd0,0xffffff,.5,-.05,0,.3)}};

/* ---------- 10. Камера ---------- */
const CAMFX={focus:null,t:0};
window.upgCamera=function(dt,n){if(window.__cam){cam.position.copy(__cam.p);cam.lookAt(__cam.l);return}// QA-камера из консоли
  if(riding||celebT>0)return;const P=pl.position;
  if(CAMFX.focus){CAMFX.t+=dt;const f=CAMFX.t/2.2,w=Math.sin(clamp(f,0,1)*Math.PI);if(f>=1){CAMFX.focus=null}else{const kr=CAMFX.focus;const fx=-Math.sin(yaw),fz=-Math.cos(yaw),rx=Math.cos(yaw),rz=-Math.sin(yaw);T1.set(P.x+rx*.9+fx*2,P.y+1.4,P.z+rz*.9+fz*2);T2.copy(kr.headC.lengthSq()?kr.headC:kr.home);T2.y=Math.max(T2.y,4);T1.lerp(T2,eIO(w)*.6);cam.lookAt(T1)}}
  for(const u of UFOS){if(u.victim==='player'&&u.capture>0){const w=Math.min(1,u.capture/3.4)*.35;cam.getWorldDirection(T1);T1.multiplyScalar(10).add(cam.position);T1.lerp(u.g.position,w);cam.lookAt(T1)}}
  if(GRAB.on){cam.getWorldDirection(T1);T1.multiplyScalar(10).add(cam.position);T1.lerp(GRAB.kr.headC,.25);cam.lookAt(T1)}};

/* ---------- Ввод: «вырваться» из хватки ---------- */
addEventListener('keydown',e=>{if(e.code==='Space'&&!e.repeat&&GRAB.on){GRAB.mash++;sparks(pl.position.x,pl.position.y+1,pl.position.z,4,0x7fe6ff,4,.3,.12)}});
{const bj=$('bj');if(bj)bj.addEventListener('pointerdown',()=>{if(GRAB.on)GRAB.mash++})}

/* ---------- Главный апдейт: подключён через updateKrakenWorld (вызывается базовым циклом каждый кадр) ---------- */
window.updateKrakenWorld=function(dt){clock+=dt;msgCd=Math.max(0,msgCd-dt);
  if(UI.tipT>0){UI.tipT-=dt;if(UI.tipT<=0)UI.tip.style.opacity=0}
  adaptQuality(dt);
  const sh=ren.getPixelRatio()*innerHeight/(2*Math.tan(cam.fov*Math.PI/360));PA.mat.uniforms.scale.value=PS.mat.uniforms.scale.value=PW.mat.uniforms.scale.value=sh;
  SURF.uniforms.t.value=clock;WATER_N.offset.x+=dt*.006;WATER_N.offset.y+=dt*.004;
  const menu=!$('start').classList.contains('hide');
  if(krakenWorldReady&&!menu){
    const time=clock,P=pl.position;
    if(!paused){bulletPass(dt);for(const kr of KRAKENS)updKraken(kr,dt,time,P);updKrakenShared(dt,time);feedback(dt)}
    else{for(const kr of KRAKENS)if(kr.root.visible)for(const t of kr.tents)poseTent(kr,t,dt*.3,time)}
    updUFOs(dt,time)}
  PA.update(dt);PS.update(dt);PW.update(dt);DBR.update(dt);updRings(dt);updDecals(dt);updTeles();updFlash(dt);updBolts(dt);updLegend(dt);};

// Отладка/QA из консоли: __upg.spawnUFO(), __upg.state()
window.__upg={spawnUFO:()=>spawnUFO(),krakens:KRAKENS,ufos:UFOS,Q,engage:i=>{const kr=KRAKENS[i||0];if(!kr)return;pl.position.set(kr.shore.x,Hs(kr.shore.x,kr.shore.z)+1,kr.shore.z)},
  state:()=>({ufos:UFOS.map(u=>u.state+':'+u.hp),krakens:KRAKENS.map(k=>k.state+':'+k.hp+(k.engaged?'*':'')),particles:[PA.n,PS.n,PW.n],pr:Q.pr,budget:Q.budget,calls:ren.info.render.calls,tris:ren.info.render.triangles})};
console.info('[upgrade] loaded');
})();
