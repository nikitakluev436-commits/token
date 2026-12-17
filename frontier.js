// Procedural outer mainland. All coordinates use the same metres as the original island.
const FrontierTerrain=(()=>{
 const bounds={x:1200,z:810},step=3,nx=800,nz=540;
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),smooth=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
 const lobes=[
  [0,0,525,345],[-815,-95,330,375],[820,55,335,355],
  [-280,-535,365,225],[350,-535,365,215],[-300,532,370,222],[360,535,395,225],
  [-970,215,180,145],[1000,-190,170,155],[-590,-500,145,165],[640,495,170,155]
 ];
 const bays=[[-1030,-260,95,.48],[-710,210,82,.46],[-490,-610,98,.42],[170,-690,92,.42],
  [950,220,115,.45],[1060,-65,87,.41],[-470,675,105,.42],[450,705,85,.39],[715,-475,90,.35]];
 function coast(x,z){
  let e=-10;
  for(const [a,b,w,d] of lobes)e=Math.max(e,1-Math.hypot((x-a)/w,(z-b)/d));
  e+=.15*Math.sin(x*.019+z*.008)*Math.cos(z*.023-x*.006)+.065*Math.sin(x*.052-z*.038)+.028*Math.cos(z*.093+x*.061);
  for(const [a,b,r,k] of bays)e-=k*Math.exp(-((x-a)**2+(z-b)**2)/(r*r));
  return e
 }
 function raw(x,z){
  const e=coast(x,z);if(e<-.16)return -6;
  let h=8+4*Math.sin(x*.024+z*.017)+3*Math.cos(z*.047-x*.012)+2*Math.sin(x*.077)*Math.cos(z*.059);
  h+=19*Math.max(0,Math.sin(x*.013-z*.006)*Math.cos(z*.017+x*.004))**2;
  h+=22*Math.max(0,Math.cos(x*.009+z*.011)*Math.sin(z*.012-x*.005))**3;
  const river=Math.abs(Math.sin(x*.009+z*.013)+.32*Math.sin(z*.031));
  h*=.24+.76*smooth(.025,.20,river);
  return -6+smooth(-.10,.075,e)*7.6+smooth(.035,.30,e)*Math.max(0,h-1.6)
 }
 const names=['Янтарные террасы','Ветряной мыс','Коралловый рынок','Серебряный перевал','Лунная гавань','Медный сад','Сосновые высоты','Рубиновая долина','Солнечный причал','Туманные сады','Жемчужный берег','Звёздная станция','Лазурный уступ','Мшистый лагерь','Кедровый двор','Облачный маяк','Бирюзовый риф','Каменный сад','Бризовая площадь','Песчаная дуга','Рассветный порт','Северный дозор','Медовая ферма','Ветреная слобода','Парусная пристань','Кристальный склон','Осенний квартал','Яшмовый мыс','Долина часов','Синяя крепость','Золотой хутор','Вишнёвая бухта','Камышовый мост','Полярный сад','Кленовая улица','Верхний причал','Небесный луг','Речной бастион','Морской рынок','Ягодный склон','Вулканический двор','Тихая отмель','Ледяная застава','Вершина ветров','Розовый сад','Старый фарватер'];
 const candidates=[];
 for(let j=-7;j<=7;j++)for(let i=-11;i<=11;i++){
  const seed=Math.sin(i*127.1+j*311.7)*43758.5453,f=seed-Math.floor(seed);
  const x=i*101+(f-.5)*24,z=j*98+(Math.sin(seed)*.5)*20;
  if(Math.abs(x)<585&&Math.abs(z)<405)continue;
  if(coast(x,z)<.28||raw(x,z)<3||Math.abs(x)>1120||Math.abs(z)>740)continue;
  candidates.push({x,z,order:f})
 }
 candidates.sort((a,b)=>a.order-b.order);
 const sites=candidates.slice(0,names.length).map((p,i)=>[names[i],Math.round(p.x),Math.round(p.z),41]);
 const levels=sites.map(s=>Math.max(3,raw(s[1],s[2])));
 let grid;
 function init(core){
  if(grid)return;grid=new Float32Array((nx+1)*(nz+1));
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
   const x=i*step-bounds.x,z=j*step-bounds.z,k=j*(nx+1)+i;
   const cx=clamp(x,-540,540),cz=clamp(z,-360,360),dist=Math.hypot(x-cx,z-cz);
   if(dist===0){grid[k]=core(x,z);continue}
   let h=raw(x,z);
   for(let s=0;s<sites.length;s++){
    const [,a,b]=sites[s],d=Math.hypot(x-a,z-b);
    if(d<57)h+=(levels[s]-h)*(1-smooth(38,57,d))
   }
   h=Regions.shape(x,z,h);
   if(dist<48)h=core(cx,cz)+(h-core(cx,cz))*smooth(0,48,dist);
   grid[k]=h
  }
 }
 function sample(x,z){
  if(!grid||Math.abs(x)>bounds.x||Math.abs(z)>bounds.z)return -6;
  let a=(x+bounds.x)/step,b=(z+bounds.z)/step,i=Math.min(nx-1,Math.floor(a)),j=Math.min(nz-1,Math.floor(b)),u=a-i,v=b-j,k=j*(nx+1)+i,g=grid;
  return u+v<=1?g[k]*(1-u-v)+g[k+1]*u+g[k+nx+1]*v:g[k+nx+2]*(u+v-1)+g[k+1]*(1-v)+g[k+nx+1]*(1-u)
 }
 function grade(core){
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
   const k=i+(nx+1)*j,x=i*step-bounds.x,z=j*step-bounds.z;
   grid[k]=Math.abs(x)<=540&&Math.abs(z)<=360?core(x,z):Trails.grade(x,z,grid[k])
  }
  Trails.finishGrid(grid,nx,nz,step);
  // The rail bed and every city street share the terrain mesh and its collision samples.
  for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
   const x=i*step-bounds.x,z=j*step-bounds.z;
   if(x<600||x>1005||z< -159||z>154)continue;
   const shoulder=Math.max(621-x,x-985,-137-z,z-118);
   let delta=shoulder;
   for(const u of [650,750,853,952])delta=Math.min(delta,Math.max(Math.abs(x-u)-10,z-137,-137-z));
   const k=i+j*(nx+1);
   grid[k]+=(6-grid[k])*(1-smooth(0,16,delta))
  }
  for(let j=0;j<=NZ;j++){
   const k=(j+150)*(nx+1)+220;
   terrainGrid.set(grid.subarray(k,k+NX+1),j*(NX+1))
  }
 }
 return {bounds,sites,levels,coast,init,sample,grade}
})();
const FrontierWorld=(()=>{
 let terrain=[],decor=[],mills=[],built=false;
 const roadDist=Trails.distance;
 function build(){
  if(built)return;built=true;const T=THREE,mat=TM.material,c=new T.Color();
  const xs=[-1200,-1080,-960,-840,-720,-600,-540,-480,-360,-240,-120,0,120,240,360,480,540,600,720,840,960,1080,1200];
  const zs=[-810,-690,-570,-450,-360,-330,-210,-90,30,150,270,360,390,510,630,750,810];
  for(let a=0;a<xs.length-1;a++)for(let b=0;b<zs.length-1;b++){
   const x0=xs[a],x1=xs[a+1],z0=zs[b],z1=zs[b+1];
   if(x0>=-540&&x1<=540&&z0>=-360&&z1<=360)continue;
   const geo=new T.PlaneGeometry(x1-x0,z1-z0,(x1-x0)/3,(z1-z0)/3);geo.rotateX(-Math.PI/2);
   const pos=geo.attributes.position,normal=geo.attributes.normal,colors=[];let dry=false;
   for(let k=0;k<pos.count;k++){
    const x=pos.getX(k)+(x0+x1)/2,z=pos.getZ(k)+(z0+z1)/2,h=H(x,z);pos.setY(k,h);
    if(h>-.6)dry=true;
    const dx=H(x-3,z)-H(x+3,z),dz=H(x,z-3)-H(x,z+3),inv=1/Math.hypot(dx,6,dz);
    normal.setXYZ(k,dx*inv,6*inv,dz*inv);
    c.set(Regions.color(x,z,h));
    const wave=Math.sin(x*.066+Math.cos(z*.1))*Math.cos(z*.047+x*.008);
    const tint=.92+.076*wave+.046*Math.sin(x*.37+z*.22);
    c.multiplyScalar(tint);colors.push(c.r*(1+.07*wave),c.g,c.b*(1-.09*wave))
   }
   if(!dry){geo.dispose();continue}geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
   const mesh=new T.Mesh(geo,mat);mesh.position.set((x0+x1)/2,0,(z0+z1)/2);mesh.receiveShadow=true;sc.add(mesh);
   terrain.push([mesh,(x0+x1)/2,(z0+z1)/2])
  }
  const box=new T.BoxGeometry(),cyl=new T.CylinderGeometry(.5,.5,1,10),cone=new T.ConeGeometry(.5,1,8),gem=new T.OctahedronGeometry(.5);
  const material=new T.MeshLambertMaterial({color:0xffffff}),o=new T.Object3D();
  for(let s=0;s<FrontierTerrain.sites.length;s++){
   const [,x,z]=FrontierTerrain.sites[s],root=new T.Group(),bins=new Map();sc.add(root);decor.push([root,x,z]);
   function part(g,col,u,y,v,w,h,d,rx=0,ry=0,rz=0){
    o.position.set(u,y,v);o.scale.set(w,h,d);o.rotation.set(rx,ry,rz);o.updateMatrix();
    if(!bins.has(g))bins.set(g,[]);bins.get(g).push([o.matrix.clone(),new T.Color(col)])
   }
   const wood=0x95613e,gold=0xf4bc51,stone=0x6f7880,teal=0x2ea9ad;
   const candidate=[[32,0],[-32,0],[32,-23],[-32,-23],[32,20],[-32,20],[0,-32]].find(([u,v])=>roadDist(x+u,z+v)>7&&H(x+u,z+v)>1&&Math.abs(H(x+u,z+v)-H(x,z))<1.6);
   if(!candidate)continue;
   const px=x+candidate[0],pz=z+candidate[1],py=H(px,pz);
   const type=s%4;if(Regions.reserved(px,pz))continue;
   part(cyl,stone,px,py+.04,pz,9,.6,9);
   for(let j=-4;j<=4;j++){const r=Math.sqrt(4.5**2-j*j);PLAT.push([px-r,px+r,pz+j-.5,pz+j+.5,py+.34])}
   if(type===0||type===3){
    part(cyl,0xcda76b,px,py+4.2,pz,3.8,8,3.8);
    part(cyl,gold,px,py+7.5,pz,4.5,.4,4.5);
    part(cone,0x345875,px,py+9,pz,5,2.7,5);
    const mill=new T.Group();mill.position.set(px,py+7.1,pz+2.1);sc.add(mill);mills.push([mill,x,z]);
    for(let j=0;j<4;j++){
     const a=j*Math.PI/2,blade=new T.Mesh(box,new T.MeshLambertMaterial({color:0xe4c995}));
     blade.position.set(-Math.sin(a)*2.2,Math.cos(a)*2.2,0);blade.rotation.z=a;blade.scale.set(.6,4.3,.13);mill.add(blade)
    }
   }else if(type===1){
    part(cyl,0xe4b76f,px,py+5,pz,3.5,10,3.5);
    part(cyl,teal,px,py+10,pz,5,.65,5);part(cyl,0xffdc89,px,py+11.2,pz,2.5,2.2,2.5);
    part(cone,0x367783,px,py+13,pz,4,2.5,4);
   }else{
    for(const k of [-1,1])part(box,stone,px+k*2.5,py+3,pz,1.3,6,1.8);
    part(box,gold,px,py+6,pz,6.7,1.1,2);part(gem,teal,px,py+8,pz,2,3,2);
   }
   if(type===2){
    for(const k of [-1,1])BOX.push([px+k*2.5-.65,px+k*2.5+.65,pz-.9,pz+.9,null,0,0,py,py+6,"stone"]);
    BOX.push([px-3.35,px+3.35,pz-1,pz+1,null,0,0,py+5.45,py+6.55,"stone"]);
    PLAT.push([px-3.35,px+3.35,pz-1,pz+1,py+6.55])
   }else{
    const col=[px,pz,2.16];col.lo=py-.6;col.hi=py+(type===1?14:10);COL.push(col)
   }
   STRUCTURE_CHEST_SPOTS.push([px-5.5,pz,H(px-5.5,pz)]);
   for(const [g,list] of bins){
    const m=new T.InstancedMesh(g,material,list.length);list.forEach(([mx,col],i)=>{m.setMatrixAt(i,mx);m.setColorAt(i,col)});m.receiveShadow=true;root.add(m)
   }
  }
 }
 function tick(camera,dt=0){
  WorldStream.tick(camera.position);Grove.tick(camera,dt);
  for(const [m,x,z] of terrain)m.visible=Math.hypot(camera.position.x-x,camera.position.z-z)<(window.gameQuality?.()==="high"?1800:1150);
  for(const [m,x,z] of decor)m.visible=Math.hypot(camera.position.x-x,camera.position.z-z)<(window.gameQuality?.()==="high"?1500:riding?780:300);
  for(const [m,x,z] of mills){m.visible=Math.hypot(camera.position.x-x,camera.position.z-z)<(window.gameQuality?.()==="high"?1500:riding?780:300);if(m.visible)m.rotation.z+=dt*.65}
 }
 let boxCount=-1,colCount=-1,boxMap=new Map(),colMap=new Map();
 function index(list,kind,map=new Map()){
  for(const q of list){
   if(q.inactive)continue;
   const r=kind==='box'?3:q[2]+3,a=kind==='box'?q[0]-r:q[0]-r,b=kind==='box'?q[1]+r:q[0]+r,
    c=kind==='box'?q[2]-r:q[1]-r,d=kind==='box'?q[3]+r:q[1]+r;
   for(let x=Math.floor(a/20);x<=Math.floor(b/20);x++)for(let z=Math.floor(c/20);z<=Math.floor(d/20);z++){
    const key=x+','+z;if(!map.has(key))map.set(key,[]);map.get(key).push(q)
   }
  }return map
 }
 function lookup(map,x,z){return map.get(Math.floor(x/20)+','+Math.floor(z/20))||[]}
 let lastBox;
 function boxNear(x,z){
  if(boxCount!==BOX.length){
   if(boxCount>0&&BOX.length>boxCount&&BOX[boxCount-1]===lastBox)index(BOX.slice(boxCount),'box',boxMap);
   else boxMap=index(BOX,'box');
   boxCount=BOX.length;lastBox=BOX[boxCount-1]
  }
  return lookup(boxMap,x,z)
 }
 function circleNear(x,z){if(colCount!==COL.length){colMap=index(COL,'circle');colCount=COL.length}return lookup(colMap,x,z)}
 function along(o,d,len,circle){
  const near=circle?circleNear:boxNear,found=new Set(),n=Math.max(1,Math.ceil(len/4));
  for(let i=0;i<=n;i++)for(const q of near(o.x+d.x*len*i/n,o.z+d.z*len*i/n))found.add(q);
  return found
 }
 function retire(q){
  q.inactive=true;
  const r=q[2]+3;
  for(let x=Math.floor((q[0]-r)/20);x<=Math.floor((q[0]+r)/20);x++)
   for(let z=Math.floor((q[1]-r)/20);z<=Math.floor((q[1]+r)/20);z++){
    const bucket=colMap.get(x+','+z);if(!bucket)continue;
    const i=bucket.indexOf(q);if(i>=0)bucket.splice(i,1)
   }
 }
 function invalidate(){boxCount=colCount=-1}
 return {build,tick,roadDist,boxNear,circleNear,along,invalidate,retire,terrain}
})();
