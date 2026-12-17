// Hand-authored architecture, terrain crossings and landmarks, instanced by neighbourhood.
const HarborWorld=(()=>{
 const T=THREE,V=T.Vector3,groups=[],bridges=[],routes=[],pi=Math.PI,box=new T.BoxGeometry(),tube=new T.CylinderGeometry(.5,.5,1,12),cone=new T.ConeGeometry(.5,1,9),rock=new T.DodecahedronGeometry(.5),leaf=new T.SphereGeometry(.5,9,6),gems=new T.OctahedronGeometry(.5),mat=new T.MeshLambertMaterial({color:0xffffff}),obj=new T.Object3D();
 const ink=0x233854,navy=0x1c3753,ivory=0xffedc4,gold=0xffbe4c,wood=0x97532f,teal=0x148e94,coral=0xdb4c4c,sea=0x3ed6d3,slate=0x56687c;
 const posts=new Map();let currentPost=null;
 function postAt(x,z){
  currentPost={parts:[],cols:[]};posts.set(x+','+z,currentPost);
 }
 function batch(x,z,range=290,parent=null){
  const g=new T.Group(),bins=new Map();if(!parent)groups.push({g,x,z,range});(parent||sc).add(g);
  function put(geo,c,u,y,v,w,h,d,ax=0,ay=0,az=0){
   obj.position.set(u,y,v);obj.scale.set(w,h,d);obj.rotation.set(ax,ay,az);obj.updateMatrix();
   if(!bins.has(geo))bins.set(geo,[]);bins.get(geo).push([obj.matrix.clone(),new T.Color(c),currentPost])
  }
  const b=(...a)=>put(box,...a);
  function bar(c,a,e,r){
   const u=new V(...a),v=new V(...e),dir=v.clone().sub(u);obj.position.lerpVectors(u,v,.5);
   obj.scale.set(r,dir.length(),r);obj.quaternion.setFromUnitVectors(new V(0,1,0),dir.normalize());obj.updateMatrix();
   if(!bins.has(tube))bins.set(tube,[]);bins.get(tube).push([obj.matrix.clone(),new T.Color(c),currentPost])
  }
  function done(){
   for(const [geo,list] of bins){
    const m=new T.InstancedMesh(geo,mat,list.length);list.forEach(([matrix,col,post],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,col);if(post)post.parts.push([m,i])});
    m.frustumCulled=false;m.receiveShadow=true;g.add(m)
   }
   bins.clear();return g
  }
  function label(s,x,y,z,w,h,bg='#113354',fg='#ffedc4',angle=0){
   const cv=document.createElement('canvas');cv.width=512;cv.height=128;const c=cv.getContext('2d');
   c.fillStyle=bg;c.fillRect(0,0,512,128);c.strokeStyle=fg;c.lineWidth=5;c.strokeRect(6,6,500,116);
   c.fillStyle=fg;c.font='bold 70px sans-serif';c.textBaseline='middle';c.textAlign='center';c.fillText(s,256,69,470);
   const tex=new T.CanvasTexture(cv);tex.encoding=T.sRGBEncoding;
   const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}));m.position.set(x,y,z);m.rotation.y=angle;g.add(m)
  }
  return {g,put,b,bar,done,label}
 }
 function solid(x,y,z,w,h,d){
  const col=[x-w/2,x+w/2,z-d/2,z+d/2,null,0,0,y-h/2,y+h/2,'stone'];BOX.push(col);return col
 }
 function top(x,y,z,w,d){const p=[x-w/2,x+w/2,z-d/2,z+d/2,y];PLAT.push(p);return p}
 function stash(x,y,z){STRUCTURE_CHEST_SPOTS.push([x,z,y])}
 function city(){
  const {b,put,bar,label,done}=batch(804,3,420);
  function lane(x,z,w,d){
   b(0x455067,x,6.045,z,w,.085,d);
   const side=w>d;
   for(let s of [-1,1])b(0xb3b8ae,x+(side?0:s*w/2),6.12,z+(side?s*d/2:0),side?w:1,.2,side?1:d);
   for(let j=-Math.max(w,d)/2+3;j<Math.max(w,d)/2;j+=7)b(0xffdc7b,x+(side?j:0),6.103,z+(side?0:j),side?3:.13,.024,side?.13:3)
  }
  for(const z of [-50,35,92])lane(803,z,330,10);
  for(const x of [650,750,853,952])lane(x,0,11,266);
  for(let x=665;x<950;x+=24)for(const z of [-56,41,86]){
   postAt(x,z);put(tube,ink,x,8.6,z,.18,5.2,.18);bar(ink,[x,11,z],[x,11.5,z-2],.15);b(0xffdf8e,x,11.42,z-2,1,.22,.58);
   currentPost=null;if(z!==41)continue;
   for(let j=0;j<5;j++)b(ivory,x,6.15,31+j*1.9,3.35,.026,.7)
  }
  for(const x of [650,750,853,952])for(const z of [-50,35,92]){
   b(0x454f64,x,6.15,z,12,.08,12);
   const u=x-6.35,v=z+6.35;
   postAt(u,v);put(tube,ink,u,8.2,v,.2,4.4,.2);b(ink,u,10,v,.76,2.1,.5);
   for(let j=0;j<3;j++)put(leaf,[coral,gold,0x4ee48c][j],u,10.64-.6*j,v+.26,.44,.44,.14);currentPost=null
  }
  // Paved hotel courtyards with a shaded promenade and planted street corners.
  for(const [x,z] of [[801,-88],[801,-9],[903,-89],[903,8]]){
   b(0xcaa786,x,6.012,z,70,.02,48);
   for(const side of [-1,1])for(let n=-2;n<=2;n++){
    const u=x+n*14,v=z+22*side;
    if(Math.abs(v-35)<7)continue;
    if(n%2===0)postAt(u,v);
    b(0xb7553d,u,6.35,v,3.2,.66,2.5);b(ivory,u,6.66,v,3.35,.17,2.66);
    put(rock,0x2c8b5d,u,7.1,v,3.2,1.6,2.54);
    for(let j=-1;j<2;j++)put(leaf,j===0?gold:coral,u+j*.72,7.76,v+.31,.53,.45,.53);
    if(n%2===0)put(tube,ink,u,8.85,v,.2,4,.2);
    if(n%2===0)put(leaf,0xffe095,u,11,v,.87,1.25,.87);
    currentPost=null
   }
  }
  for(const x of [762,841,959])for(const z of [-119,-70,-30,18,47,80])Grove.reserve(x,z,"palm",1.12);
  for(const z of [-43,28,99])for(let i=0;i<66;i++)b(0xb8b5a2,640+5*i,6.032,z,4.96,.061,3.14);
  // Planted avenues and garden beds, leaving the petrol stations and all lanes open.
  for(const x of [639,738,761,842,864,941,965])for(const z of [-127,-108,-88,-68,-31,-10,9,24,49,66,79,106]){
   if(x===842&&z>42&&z<84)continue;
   Grove.reserve(x,z,z>29?'palm':x===738?'bloom':'oak',.73+((x+z)%8)*.04);
   for(const d of [-2.4,2.4])Grove.reserve(x,z+d,'bush',.68)
  }
  for(const x of [672,699,723,779,810,835,874,903,932]){
   for(const z of [-134,28,101]){
    if(x===810&&z===28)continue;
    Grove.reserve(x,z,z===101?'palm':'bloom',.84);
    for(const d of [-4,-2,2,4])Grove.reserve(x+d,z,'bush',.62)
   }
  }
  const markets=['КНИГИ','КОФЕ','РЫНОК','ПЕКАРНЯ','МАЯК','ПОЧТА','СОКИ','КАРТЫ'];
  function shop(x,z,i){
   const col=[0x307da3,0xd5744a,0x138781,0x894779][i%4],w=19,d=15,y=6.12;
   const wall=(c,u,v,a,h)=>{b(c,x+u,y+2.6,z+v,a,5.2,h);solid(x+u,y+2.6,z+v,a,5.2,h)};
   wall(col,0,-7.4,w,.35);for(const s of [-1,1]){
    wall(col,9.35*s,0,.3,d);wall(ivory,5.8*s,7.35,7.4,.35);
    b(0x3e8496,x+5.8*s,y+2.15,z+7.56,6.25,3,.12);
    for(const j of [-1,0,1])b(ink,x+5.8*s+2*j,y+2.15,z+7.65,.1,3,.14);
    b(ink,x+5.8*s,y+2.15,z+7.65,6.25,.12,.14)
   }
   b(0xc69b6e,x,y-.065,z,w,.13,d);top(x,y,z,w,d);
   b(ink,x,y+5.32,z,20,.46,16);solid(x,y+5.32,z,20,.46,16);top(x,y+5.55,z,20,16);
   b(col,x,y+5.66,z,20.25,.28,16.25);
   for(let j=-9;j<=9;j++)b(j%2?ivory:col,x+j,y+3.95,z+8.5,1, .28,2.1,.22);
   label(markets[i],x,y+5.88,z+8.27,9,2.2,['#056787','#993538','#116859','#7d3564'][i%4]);
   solid(x,y+1.99,z-6,16,3.98,1);
   for(let k=0;k<3;k++){
    b(wood,x,y+.48+k*1.28,z-6,16,.18,1);
    for(let j=-7;j<=7;j++)b([gold,coral,sea,ivory][(j+8+k)%4],x+j,y+.93+k*1.28,z-6,.72,.75,.65)
   }
   b(wood,x-4,y+.6,z+1,6,1.2,1.4);solid(x-4,y+.6,z+1,6,1.2,1.4);b(ivory,x-4,y+1.28,z+1,6.3,.16,1.58);b(ink,x-3,y+1.7,z+1,1.13,.75,.57);
   stash(x+4,y,z-2.5);stash(x-2,y,z-3.1)
  }
  for(let j=0;j<8;j++)shop(670+Math.floor(j/2)*21,-103+j%2*28,j);
  for(const [j,h] of Districts.buildings.filter(h=>h.x>770&&h.x<940&&h.z> -120&&h.z<22).entries()){
   const y=h.y+h.levels*5.15;
   if(j%2===0){
    label(j%4?'ОТЕЛЬ  •  ВОЛНА':'ГРАНД  ОТЕЛЬ',h.x,y+1.1,h.z+h.d/2+.6,17,3,'#372e59','#ffda80');
    for(const s of [-1,1])b(ink,h.x+7*s,y,h.z+h.d/2+.42,.2,4,.2);
    b(0x982f55,h.x,6.22,h.z+10.45,3.5,.1,4.1)
   }
  }
  // Two open forecourts, six pumps, lit canopies and marked parking spaces.
  for(const x of [687,915]){
   b(0x888f9d,x,6.067,63,54,.12,34);const z=61;
   for(const a of [-12,0,12]){
    b(ink,x+a,9.24,z,.66,6.5,.66);solid(x+a,9.24,z,.66,6.5,.66);
    for(const s of [-1,1]){
     b(teal,x+a,7.16,z+s*2,1.5,2,1);b(ivory,x+a,7.62,z+s*2,1.55,1.4,1.08);
     b(ink,x+a,7.8,z+s*2+.59,1.1,.52,.06);solid(x+a,7.16,z+s*2,1.5,2,1)
    }
   }
   b(teal,x,12.4,z,35,1.1,14);b(gold,x,12.46,z,35.2,.3,14.15);solid(x,12.4,z,35,1.1,14);top(x,12.95,z,35,14);
   label('АЗС   •   24',x,12.65,z+7.2,8,1.9,'#006b76');stash(x+6,6.12,60);stash(x-4,12.95,61)
  }
  b(slate,806,6.055,65,69,.1,36);
  for(let j=0;j<=12;j++)for(const z of [53,78])b(ivory,776+j*5,6.126,z,.16,.03,8);
  for(let i=0;i<9;i++){
   const x=670+(i%3)*26,z=-24+Math.floor(i/3)*18;
   b(0x589345,x,6.14,z,12,.24,9);top(x,6.26,z,12,9);Grove.reserve(x,z,"oak",.87);
   for(const d of [-4.7,4.7])for(let n=-2;n<=2;n++)Grove.reserve(x+d,z+n*1.63,'bush',.59);
   postAt(x,z+3.33);b(wood,x,6.73,z+3.4,5,.35,.8);b(wood,x,7.2,z+3,5,.78,.2);currentPost=null
  }
  done()
 }
 function palm(a,x,y,z,s=1){
  a.put(tube,wood,x,y+3*s,z,.68*s,6*s,.68*s,0,0,.08);
  for(let i=0;i<9;i++){
   const t=i*2.4,r=(i%2?2.3:1.86)*s;
   a.put(leaf,[0x08795d,0x3bb673,0x68bb59][i%3],x+Math.sin(t)*r,y+6.15*s,z+Math.cos(t)*r,1.75*s,.55*s,6*s,.21,t)
  }
  for(let i=0;i<3;i++)a.put(leaf,0xa3672b,x+.44*Math.sin(i*2),y+5.7*s,z+.4*Math.cos(i*2),.62*s,.77*s,.66*s)
 }
 function jungle(){
  const a=batch(-858,60,360),{b,put,label,done}=a;
  for(let i=0;i<159;i++){
   const t=i*2.39996,r=23+Math.sqrt(i/159)*87,x=-858+1.2*r*Math.sin(t),z=60+r*Math.cos(t),y=H(x,z);
   if(y<.5||Math.abs(x+858)<8||Math.abs(z-60)<7||Math.abs(x+858)<60&&Math.abs(z-60)<34)continue;
   Grove.reserve(x,z,"palm",.7+(i%9)*.11)
  }
  for(const [x,z,size] of [[-858,46,1],[-910,44,.7],[-806,44,.7]]){
   const y=H(x,z);
   for(let j=0;j<7;j++){
    const w=(34-j*3.6)*size,h=(j+1)*1.48;
    b(j%2?0x999461:0xb9ad72,x,y+h-.75,z,w,1.5,w);top(x,y+h,z,w,w);for(const side of [-1,1])solid(x+side*(w+4.65)/4,y+h-.75,z,(w-4.65)/2,1.5,w);
    b(0x507a55,x,y+h,z,w+.1,.21,w+.1)
   }
   for(let j=0;j<35;j++){
    const v=z+(19.06-j*.372)*size,sy=y+(j+1)*.297;
    b(0xdac087,x,sy-.22,v,4.6,.44,.38*size);top(x,sy,v,4.6,.39*size)
   }
   b(0xdac087,x,y+10.15,z+6.32*size,4.6,.5,.64*size);top(x,y+10.4,z+6.32*size,4.6,.68*size);
   for(const side of [-1,1]){
    for(let j=0;j<7;j++){
     const w=(34-j*3.6)*size,h=(j+1)*1.48;
     b(0x4c6746,x+side*(w*.25+1.2),y+h-.37,z+w/2+.08,w/2-2.4,.23,.19);
     for(let k=3;k<w/2-.3;k+=1.5)put(gems,0xd9af53,x+k*side,y+h-.8,z+w/2+.12,.47,.7,.28);
     b(0x85764e,x+side*2.53,y+h-.72,z+(18.35-j*1.86)*size,.49,1.54,1.96*size)
    }
    for(const s of [-1,1])for(let k=0;k<6;k++){
     const u=x+side*4.1+.18*Math.sin(k),v=z+s*4.1;
     put(leaf,k%2?0x197348:0x3d9c59,u,y+15.5-k*.46,v,.6,.73,.61)
    }
   }
   for(const u of [-3,3])for(const v of [-3,3]){
    put(tube,0x75664c,x+u,y+13,z+v,1.5,5.5,1.5);b(gold,x+u,y+15.6,z+v,1.9,.4,1.9)
   }
   b(0x627450,x,y+16,z,9,.8,9);put(cone,teal,x,y+18,z,9,3.6,9);put(gems,gold,x,y+20,z,1.7,2.8,1.7);
   for(const t of [-1,1]){
    for(const j of [-1,1]){
     const u=x+t*7,v=z+20*size+j*2;
     b(0x4f5c3f,u,y+1.6,v,1.48,3.2,1.44);b(gold,u,y+3.05,v,1.61,.26,1.6);
     put(gems,0x41e6ba,u,y+4,v,1.18,2.18,1.18)
    }
   }
   stash(x,y+10.36,z);stash(x+3,y,z+22)
  }
  label('ХРАМЫ ЛИАН',-858,10.5,76,11,2,'#135444');
  for(const s of [-1,1]){postAt(-858+4.9*s,76);b(wood,-858+4.9*s,9,76,.35,4,.35);currentPost=null}
  done()
 }
 function cave(x,z,ice){
  const a=batch(x,z),{b,put,bar,label,done}=a,base=5,stone=ice?0x4c6890:0x8b5045,accent=ice?0x56e9ff:0xffaf35;
  // Excavated path under a walkable, irregular rock roof with a side vault.
  for(const side of [-1,1])for(let j=-5;j<=5;j++){
   const u=x+j*4.45,v=z+side*8.2;
   if(side>0&&Math.abs(j)<=1)continue;
   put(rock,stone,u,10,v,7,14,6,.1,j,.06);solid(u,10,v,4.5,10,3.2);
   put(gems,accent,u,6,v-side*2.2,1.4,2+j%3*.4,1.4,.1,.1,.28)
  }
  for(const s of [-1,1]){b(stone,x+s*23,10,z,2,11,16);solid(x+s*23,10,z,2,11,16)}
  b(stone,x,14.6,z,49,5,20);solid(x,14.6,z,49,5,20);top(x,17.1,z,49,20);
  for(let j=0;j<32;j++){
   const u=x+(j%8-3.5)*6,v=z+(Math.floor(j/8)-1.5)*5;
   put(rock,j%2?stone:ice?0xadc9e1:0xbf7343,u,16,v,11,8,10,.16,j,.1);
   put(cone,stone,u,11.8,v,1.7,3,1.7,Math.PI)
  }
  for(const v of [z+11,z,z-4])for(const s of [-1,1]){
   b(wood,x+4.5*s,8.38,v,.6,6.9,.6);bar(wood,[x+4.4*s,9.2,v],[x+2.3*s,11.3,v],.55);b(wood,x,11.4,v,10,.65,.71);
   put(leaf,accent,x+3.8*s,8.5,v,.5,.9,.5)
  }
  // The opening is behind the rear of this screen, accessible by walking round it.
  b(stone,x+12,8.5,z-2.4,2,7,10);solid(x+12,8.5,z-2.4,2,7,10);
  label(ice?'ГРОТ ПРИЛИВОВ':'ШАХТЫ ЯНТАРЯ',x,11.38,z+11.38,8,1.45);
  for(const q of [[-16,2],[-7,-1],[17,-3],[19,3]])stash(x+q[0],base,z+q[1]);
  done()
 }
 function wilderness(){
  const a=batch(-77,558,350),{b,put,bar}=a;
  for(let i=0;i<70;i++){
   const x=-165+(i%35)*5.3,z=550+Math.sin((x+120)*.042)*12+(i<35?-1:1)*(25+5*Math.sin(i*2.4)),y=H(x,z);
   if(y<3)continue;
   const h=5+i%9;put(rock,0xa74a2b,x,y-4,z,13,16,13,.1,i,.1);
   for(let j=0;j<4;j++)put(rock,[0x99402d,0xc75c3b,0xef9d57,0xecc078][j],x,y+h*(.19*j),z,11-j,4+h*.15,10-j,.12,i,.03);
   COL.push([x,z,3.6])
  }
  for(let i=0;i<33;i++){
   const x=-160+i*5.2,z=550+Math.sin((x+120)*.042)*12+(i%2?-1:1)*(7+i%6),y=H(x,z);
   for(let j=0;j<3;j++)put(rock,j%2?0xa05636:0xbd7851,x+Math.cos(i+j)*2,y+.05,z+Math.sin(i+j)*2,1+j*.8,.85,1.2);
   Grove.reserve(x,z,"cactus",1.12)
  }
  for(const x of [-158,-92,-30])stash(x,H(x,550),550);
  a.done();
  const snow=batch(-415,-580,375);
  for(let i=0;i<110;i++){
   const x=-550+i%22*11,z=-658+Math.floor(i/22)*42+12*Math.sin(i*4),y=H(x,z);
   if(y<2||Math.abs(z+576)<12||z> -530&&Math.abs(x+450)<36)continue;
   Grove.reserve(x,z,"snow",.78+(i%5)*.11)
  }
  snow.done();cave(-450,-504,true);cave(-102,630,false);jungle()
 }
 function bridge(x,z,dx,dz,n){
  const a=batch(x+dx*n/2,z+dz*n/2,355),{b,bar}=a,ya=H(x,z)+.1,yb=H(x+dx*n,z+dz*n)+.1;
  const pt=(i,s=0)=>[x+dx*i-dz*s,z+dz*i+dx*s],grade=i=>ya+(yb-ya)*i/n+3.3*Math.sin(pi*i/n);
  bridges.push({x,z,dx,dz,n,grade});
  for(let j=0;j<n;j++){
   const [u,v]=pt(j+.5),h=grade(j+.5);
   b(j%2?0xb58052:0xaf774c,u,h-.22,v,dx?1:10,.44,dz?1:10);top(u,h,v,dx?1.01:10,dz?1.01:10);
   if(j%5===0)for(const s of [-1,1]){
    const [q,p]=pt(j,4.86*s),[f,g]=pt(j+5,4.86*s);
    b(ink,q,h/2,p,.44,h+2.7,.44);
    bar(gold,[q,grade(j)+1.15,p],[f,grade(j+5)+1.15,g],.17);
    if(j===20||j===n-20){b(coral,q,h+7,p,1,18,1);b(gold,q,h+16,p,1.45,.85,1.45)}
    const cable=t=>grade(t)+1.45+13*Math.pow(Math.abs(t-n/2)/(n/2-20),2);
    if(j>=20&&j<n-20){bar(ink,[q,cable(j),p],[f,cable(j+5),g],.21);bar(ink,[q,cable(j),p],[q,h+1,p],.08)}
   }
  }
  for(const i of [20,n-20]){const [u,v]=pt(i);b(coral,u,grade(i)+14,v,dx?1:10,.9,dz?1:10)}
  a.done()
 }
 function bridgeY(x,z){
  for(const s of Trails.spans)if(x>=s.x&&x<=s.x+s.n&&Math.abs(z-s.z)<4.8)return s.grade(x-s.x);
  for(const q of bridges){
   const i=(x-q.x)*q.dx+(z-q.z)*q.dz;
   if(i>=0&&i<=q.n&&Math.abs((z-q.z)*q.dx-(x-q.x)*q.dz)<5)return q.grade(i)
  }return -10
 }
 function ship(ghost=false){
  const root=new T.Group(),a=batch(0,0,0,root),{put,b,bar}=a;
  const hull=ghost?0x174866:0x682e29,trim=ghost?0x64fff6:gold,sail=ghost?0x7bdacd:ivory;
  for(let i=-13;i<=13;i++){
   const w=5.6*Math.sqrt(1-(i/14)**2);
   b(hull,0,.5,i*1.62,w*1.78,3.7,1.65);b(wood,0,2.58,i*1.62,w*2,.55,1.63);
   for(const s of [-1,1]){
    b(trim,s*w,.94,i*1.62,.27,.21,1.68);b(hull,s*w,1.7,i*1.62,.31,1.3,1.65);
    b(trim,s*w,2.52,i*1.62,.25,.28,1.64);
    if(i%2===0)put(tube,ink,s*(w+.2),1.79,i*1.62,.7,.21,.7,0,0,pi/2)
   }
  }
  b(hull,0,4,-13,7.5,2.8,7);b(trim,0,5.53,-13,8.2,.3,7.5);
  for(let j=-2;j<=2;j++)b(0xffd575,j*1.35,4.2,-9.46,.85,1.2,.11);
  for(const [j,z] of [-10,2,13].entries()){
   const height=j===1?28:22;put(tube,wood,0,height/2+2,z,.54,height,.54);
   for(let s of [-1,1])bar(hull,[0,height,z],[s*4,2.9,z-2],.09);
   for(let l=0;l<3;l++){
    const w=11+l*2,y=height-l*5,canvas=new T.PlaneGeometry(w,4.65,12,7),pos=canvas.attributes.position;
    for(let i=0;i<pos.count;i++)pos.setZ(i,1.28*Math.cos(pos.getX(i)/w*pi)*Math.cos(pos.getY(i)/4.65*pi));
    canvas.computeVertexNormals();const panel=new T.Mesh(canvas,new T.MeshLambertMaterial({color:l===1&&!ghost?coral:sail,side:T.DoubleSide}));
    panel.position.set(0,y-2.5,z+.18);root.add(panel);
    b(wood,0,y,z,w+1,.2,.26);b(trim,0,y-4.75,z,w,.13,.14);
    if(l===1)put(gems,trim,0,y-2.5,z+1.41,2.7,3.4,.32)
   }
   for(const s of [-1,1]){
    bar(wood,[0,height+1,z],[s*5.35,3.42,z+2.6],.12);bar(wood,[0,height+1,z],[s*5.35,3.42,z-3.3],.12);
    for(let h=0;h<11;h++){const f=h/12;bar(wood,[s*5.35*(1-f),3.4+f*(height-2.4),z+2.6*(1-f)],[s*5.35*(1-f),3.4+f*(height-2.4),z-3.3*(1-f)],.066)}
   }
   b(ghost?sea:ink,1.64,height+1.39,z,3.4,1.55,.09);put(gems,trim,1.6,height+1.39,z+.065,1.25,1.25,.13)
  }
  for(const s of [-1,1]){
   for(let i=-12;i<12;i++){
    if(i>=-3&&i<=0)continue;
    const u=s*5.5*Math.sqrt(1-(i/14)**2),v=s*5.5*Math.sqrt(1-((i+1)/14)**2);
    b(hull,u,3.35,i*1.62,.21,1.15,.21);bar(trim,[u,3.83,i*1.62],[v,3.83,(i+1)*1.62],.17)
   }
   for(let j=-2;j<=2;j++){b(ink,s*3.81,4.17,-13+j*1.21,.16,1.46,1.1);b(0xffc55b,s*3.89,4.16,-13+j*1.21,.11,1.13,.84)}
   for(let i=0;i<4;i++){put(tube,wood,s*3.23,3.35,4.8+i*1.4,1.1,1.15,1.1);for(let h of [3.03,3.7])put(tube,ink,s*3.23,h,4.8+i*1.4,1.14,.12,1.14)}
   bar(wood,[0,6,29],[0,22,13],.12)
  }
  bar(wood,[0,2.5,17],[0,6,29],.45);a.done();return root
 }
 function harbor(){
  const a=batch(810,185,410),{b,put,bar,label}=a;
  for(let j=0;j<65;j++)b(j%2?wood:0xb9784c,714+j*3,2.12,180,2.99,.65,13);
  top(810,2.445,180,195,13);
  for(const x of [735,777,820,866,899]){
   for(let j=0;j<21;j++)b(j%2?wood:0xaf7652,x,2.14,186+j*2,6,.6,2);
   top(x,2.44,206,6,42);
   for(const s of [-1,1])for(let j=0;j<=5;j++){
    put(tube,wood,x+2.9*s,1.1,186+j*8,.54,4.66,.54);put(tube,gold,x+2.9*s,3.28,186+j*8,.6,.32,.6)
   }

   stash(x,2.44,217);stash(x-4,2.445,181)
  }
  for(const x of [735,777,820,866,899]){
   for(let i=0;i<7;i++){
    const y=2.445-(i+1)*.432,z=227.4+i*.78;
    b(wood,x,y-.19,z,4.2,.38,.8);top(x,y,z,4.22,.81)
   }
  }
  for(const [j,x] of [747,832,878].entries()){
   const g=ship();g.position.set(x,0,214);sc.add(g);groups.push({g,x,z:214,range:415});
   for(let i=-13;i<=13;i++)top(x,2.855,214+i*1.62,11.2*Math.sqrt(1-(i/14)**2),1.64);
   solid(x,4,201,7.5,2.8,7);top(x,5.7,201,8.2,7.5);
   for(const v of [204,216,227])solid(x,12,v,.57,19,.57);
   b(wood,x-7.5,2.5,211,9,.32,3);top(x-7.5,2.66,211,9,3);
   stash(x+2,2.86,220);stash(x-2,2.86,210)
  }
  for(const x of [720,762,808,852,890]){
   b(ink,x,8,168,1.16,12,1.16);bar(gold,[x,6,168],[x+5,13.8,178],.66);bar(gold,[x,13.7,168],[x+5,13.8,178],.52);bar(ink,[x+5,13.8,178],[x+5,5.8,178],.11);
   b(gold,x,12.2,168,3.54,2.6,3.6);b(0x1a6571,x,12.55,169.84,2.7,1.2,.12);solid(x,8,168,1.16,12,1.16)
  }
  label('ПОРТ КОРСАРОВ',810,9,172,19,3,'#7a2c30');a.done()
 }
 function routesBuild(){
  // Rail express and suspended gondola. Stops are also marked on the map.
  const a=batch(803,114,415),{b,put,label}=a;
  for(let s of [-1,1])b(ink,803,6.48,113+1.6*s,357,.28,.28);
  for(let x=625;x<982;x+=2.1)b(wood,x,6.21,113,.52,.26,5);
  for(const x of [662,809,945]){
   b(slate,x,6.87,119,40,1.86,6.4);top(x,7.8,119,40,6.4);
   for(let j=0;j<8;j++){
    const y=7.8-.24*j;b(slate,x,y-.25,122.5+.55*j,7,.5,.6);top(x,y,122.5+.55*j,7,.61)
   }
   for(const v of [-17,-8,8,17])b(ink,x+v,9.8,121,.42,4.4,.42);
   b(teal,x,12.17,120,40,.56,7);b(gold,x,12.28,120,40.2,.16,7.22);
   label(x===662?'ПРИЛИВ':x===809?'ЦЕНТР':'МАЯЧНАЯ',x,11.35,122,9,1.65);
   stash(x-12,7.8,120)
  }
  a.done();
  const train=new T.Group();sc.add(train);
  const c=batch(0,0,0,train),strap=new T.TorusGeometry(.16,.032,5,12);
  for(let i=-1;i<=1;i++){
   const x=i*12.4;
   c.b(ink,x,7.29,0,12,.78,5.2);c.b(0xcc9a56,x,7.72,0,12,.16,4.97);
   c.b(0x144f67,x,11.94,0,12.22,.37,5.72);c.b(gold,x,11.68,0,12.2,.16,5.7);
   for(const s of [-1,1]){
    for(const v of [-1,1]){
     c.b(coral,x+v*3.6,8.59,s*2.49,4.84,1.52,.18);
     c.b(ivory,x+v*3.6,9.21,s*2.5,4.85,.21,.21);
     c.b(0x156978,x+v*3.6,8.39,s*1.76,4.1,.8,1.05);c.b(0x348e9f,x+v*3.6,8.93,s*2.13,4.1,1.4,.3);
     c.put(tube,ink,x+v*4.3,6.88,s*1.75,1.2,.6,1.2,pi/2);
     for(let j=0;j<3;j++)c.b(ivory,x+v*(1.2+j*2.32),10.31,s*2.5,.17,2.72,.2)
    }
    c.b(coral,x,11.43,2.5*s,12,.41,.24);
    c.b(gold,x+1.15*s,9.69,2.22,.1,3.7,.1)
   }
   c.b(0xffe2a3,x,11.53,0,8,.1,.67);
   for(const s of [-1,1]){
    c.b(ink,x,10.99,s*1.98,11.41,.11,.12);c.b(ivory,x,11.62,s*1.4,12,.12,1.12);
    for(let k=-4;k<=4;k++){
     c.b(0xa7643c,x+k*1.27,7.808,0,.04,.016,4.77);
     if(!k)continue;
     c.b(0x1f8898,x+k*1.17,8.8,1.76*s,1.07,.13,1);
     c.b(0xffd773,x+k*1.17,9.31,2.045*s,.94,.39,.17);
     c.put(strap,gold,x+k*1.17,10.62,s*1.98,1,1,1);
     c.b(ink,x+k*1.17,10.88,s*1.98,.063,.24,.065)
    }
   }
  }
  for(const s of [-1,1]){c.b(coral,18.44*s,9.56,0,.32,3.69,5.21);c.b(ink,18.64*s,10.11,0,.11,1.6,4.8);for(const z of [-1.6,1.6])c.put(leaf,0xffeea6,18.72*s,8.7,z,.3,.65,.65)}
  c.done();routes.push({name:'Экспресс',type:'train',g:train,stops:[[662,7.8,113],[809,7.8,113],[945,7.8,113]],speed:19,wait:6});
  const line=batch(-406,-576,360);
  const stops=[[-488,68.3,-576],[-326,21.3,-576]];
  for(const [x,y,z] of stops){
   line.b(wood,x,y-.3,z,17,.6,14);top(x,y,z,17,14);
   for(const s of [-1,1]){line.b(ink,x+s*5,y+4.4,z,.61,9,.61);line.b(gold,x+s*5,y+8.8,z,1.5,1.05,1.55)}
   line.b(teal,x,y+9,z,15,.5,5);line.label('КАНАТНАЯ',x,y+6.91,z+2.6,9,1.7);stash(x-5,y,z+4)
  }
  for(const s of [-1,1])line.bar(ink,[-488,76.6,-576+s*1.1],[-326,29.6,-576+s*1.1],.17);
  line.done();const gondola=new T.Group();sc.add(gondola);
  const g=batch(0,0,0,gondola);g.b(coral,0,.4,0,4.2,1.15,3.8);g.b(ink,0,3.73,0,4.4,.42,4);g.b(gold,0,3.45,0,4.41,.22,4.03);
  for(const x of [-1.94,1.94])for(const z of [-1.72,1.72])g.b(ink,x,2,z,.24,3,.25);
  g.b(ink,0,5.89,0,.35,4.3,.35);g.b(gold,0,8.23,0,2.5,.42,3);g.done();
  routes.push({name:'Канатная дорога',type:'cable',g:gondola,stops,speed:14,wait:6})
 }
 function build(){
  city();wilderness();harbor();routesBuild();
  bridge(473,35,1,0,105);bridge(-467,38,-1,0,125);bridge(54,-302,0,-1,125);bridge(60,299,0,1,100);
  FrontierWorld.invalidate()
 }
 function tick(p){for(const q of groups)q.g.visible=(p.x-q.x)**2+(p.z-q.z)**2<(window.gameQuality?.()==="high"?Math.max(q.range,1400):q.range)**2}
 return {posts,groups,build,tick,bridges,bridgeY,routes,batch,top,solid,stash,ship,palm}
})();
