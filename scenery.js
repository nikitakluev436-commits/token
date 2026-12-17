// Fixed scenery, walkable tops, and the same local obstacle lists for every traveller.
const Scenery=(()=>{
 const T=THREE,crates=[],solids=[];
 function block(x,y,z,w,h,d,stand=false){
  const q=HarborWorld.solid(x,y,z,w,h,d);solids.push(q);
  if(stand)HarborWorld.top(x,y+h/2,z,w,d);
  return q
 }
 function crate(x,y,z,size=1.92){
  const w=size*.5,ch={parts:[],cols:[],floor:HarborWorld.top(x,y+size,z,size,size)};
  const q=[x-w,x+w,z-w,z+w,null,48,48,y,y+size,'wood'];
  q.chunk=ch;ch.cols.push(q);Districts.register(ch);BOX.push(q);
  crates.push({x,y,z,size,ch});return ch
 }
 function buildCrates(){
  const o=new T.Object3D(),list=[];
  for(const {x,y,z,size,ch} of crates){
   const b=(c,u,h,v,w,d,l,rz=0,rx=0)=>{
    o.position.set(x+u*size,y+h*size,z+v*size);o.scale.set(w*size,d*size,l*size);
    o.rotation.set(rx,0,rz);o.updateMatrix();list.push([o.matrix.clone(),new T.Color(c),ch])
   };
   b(0x9b4c23,0,.5,0,.934,.96,.934);
   for(const j of [.08,.92])b(0xf0ac49,0,j,0,1,.13,1);
   for(const s of [-1,1]){
    for(const t of [-1,1])b(0xd38a38,.449*t,.5,.449*s,.1,.79,.1);
    b(0xd48b35,0,.5,s*.471,1.05,.1,.045,.735*s);
    b(0xd48b35,s*.471,.5,0,.045,.1,1.05,0,.735*s);
    b(0x473b3f,s*.361,.5,0,.065,1.012,1.02);
    b(0xffdf8d,0,.52,s*.493,.255,.255,.025,.785)
   }
  }
  const m=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial({color:0xffffff}),list.length);
  m.frustumCulled=false;m.receiveShadow=true;m.name='Port cargo';
  list.forEach(([matrix,col,ch],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,col);ch.parts.push([m,i])});
  sc.add(m)
 }
 function roadside(x,z,height,width,base=6,planter=false){
  const post=HarborWorld.posts.get(x+','+z);
  const cols=[block(x,base+height/2,z,width,height,width)];
  if(planter)cols.push(block(x,6.65,z,3.26,1.26,2.5));
  for(const q of cols){q.post=true;q.chunk=post;q[5]=q[6]=45;post.cols.push(q)}
  Districts.register(post)
 }
 function build(){
  // Retaining walls, street lamps, station columns, railings and posts.
  block(810,2.12,180,195,.65,13).deck=true;
  for(const x of [735,777,820,866,899]){
   block(x,2.14,206,6,.60,42).deck=true;
   for(let j=0;j<4;j++)crate(x+6+j*2,2.445,178);
   for(const s of [-1,1])for(let j=0;j<=5;j++)block(x+s*2.9,1.1,186+j*8,.54,4.66,.54,true)
  }
  for(const x of [747,832,878]){
   block(x-7.5,2.5,211,9,.32,3).deck=true;
   for(let j=-13;j<=13;j++){
    const w=5.6*Math.sqrt(1-(j/14)**2);
    block(x,.76,214+j*1.62,w*1.97,4.17,1.62);
    if(j>=-3&&j<=0)continue;
    for(const side of [-1,1])block(x+side*(w-.12),3.35,214+j*1.62,.19,1.06,1.66)
   }
   for(const s of [-1,1])for(let i=0;i<4;i++)block(x+s*3.23,3.35,218.8+i*1.4,1.08,1.15,1.1,true)
  }
  for(const x of [662,809,945]){
   block(x,6.87,119,40,1.86,6.4);
   for(const v of [-17,-8,8,17])block(x+v,9.8,121,.42,4.4,.42);
   block(x,12.17,120,40,.56,7,true)
  }
  for(const x of [650,750,853,952])for(const z of [-50,35,92])roadside(x-6.35,z+6.35,4.4,.2);
  for(let x=665;x<950;x+=24)for(const z of [-56,41,86])roadside(x,z,5.2,.22);
  for(const [x,z] of [[801,-88],[801,-9],[903,-89],[903,8]]){
   for(const s of [-1,1])for(let n=-2;n<=2;n++){
    const u=x+n*14,v=z+22*s;if(Math.abs(v-35)<7)continue;
    if(n%2===0)roadside(u,v,4,.22,6.85,true);
    else block(u,6.65,v,3.26,1.26,2.5)
   }
  }
  for(let i=0;i<9;i++){
   const x=670+(i%3)*26,z=-24+Math.floor(i/3)*18;
   const post=HarborWorld.posts.get(x+','+(z+3.33)),q=block(x,6.61,z+3.33,5,1.2,.91,true);
   q.post=true;q.chunk=post;q[5]=q[6]=45;post.cols.push(q);Districts.register(post);post.floor=PLAT[PLAT.length-1]
  }
  for(const [x,z] of [[-450,-504],[-102,630]])for(const v of [z+11,z,z-4])for(const s of [-1,1])block(x+s*4.5,8.38,v,.6,6.9,.6);
  for(const [x,z,size] of [[-858,46,1],[-910,44,.7],[-806,44,.7]]){
   const y=H(x,z);
   for(const t of [-1,1])for(const j of [-1,1]){
    block(x+3*t,y+13,z+3*j,1.51,5.5,1.51);
    block(x+t*7,y+1.6,z+20*size+2*j,1.48,3.2,1.44,true)
   }
   block(x,y+16,z,9,.8,9,true)
  }
  for(const s of [-1,1])roadside(-858+4.9*s,76,4,.35,7);
  for(const [x,y,z] of [[-488,68.3,-576],[-326,21.3,-576]]){
   for(const s of [-1,1])block(x+s*5,y+4.4,z,.61,9,.61);
   block(x,y+9,z,15,.5,5,true)
  }
  for(const q of HarborWorld.bridges){
   const {x,z,dx,dz,n,grade}=q;
   for(let i=0;i<n;i+=5)for(const s of [-1,1]){
    const h=grade(i),u=x+dx*i-dz*4.86*s,v=z+dz*i+dx*4.86*s;
    block(u,h/2,v,.44,Math.max(1,h+2.7),.44);
    block(u+dx*2.5,grade(i+2.5)+.78,v+dz*2.5,dx?5.08:.18,1.1,dz?5.08:.18);
    if(i===20||i===n-20)block(u,h+7,v,1,18,1)
   }
  }
  for(const span of Trails.spans){
   for(let j=0;j<span.n;j+=4)for(const s of [-1,1]){
    const x=span.x+j+.5,z=span.z+4.65*s,base=H(x,z)-.48,y=span.grade(j+.5);
    block(x,(y+1+base)/2,z,.49,y+1-base,.49);
    block(x+1.5,span.grade(j+2)+.55,z,4.02,.92,.19);
    if(j+4<span.n&&y-base>6&&span.grade(j+4.5)-H(x+4,z)>6){
     block(x+2,span.grade(j+2.5)-2.94,z,4,4.74,.22)
    }
   }
  }
  // Deck undersides stop jumps from below and permit passage under high spans.
  for(const {x,z,dx,dz,n,grade} of HarborWorld.bridges.concat(Trails.spans)){
   for(let j=.5;j<n;j++){
    const q=block(x+dx*j,grade(j)-.18,z+dz*j,dx?1:9.6,.36,dz?1:9.6);
    q.deck=true
   }
  }
  for(const h of HorizonWorld.sites)if(h.r===10){
   const y=H(h.x,h.z);
   for(const s of [-1,1])block(h.x+s*5.1,y+.58,h.z+6.2,1.51,1.07,1);
   // Narrow strips approximate a pitched roof while preserving the open interior.
   for(let j=-6;j<=6;j++){
    const height=y+7.41-Math.abs(j)*.35;
    block(h.x+j,height-.17,h.z,1.01,.34,11.67,true)
   }
   block(h.x-3,y+7,h.z-2,1.1,2.4,1.1,true)
  }
  for(const q of Meadow.sites){
   const ground=Hs(q.x,q.z,H(q.x,q.z)+1.4);
   if(q.kind===2){
    for(const side of [-1,1])block(q.x+side*3.55,ground+.3,q.z,1.64,.6,2)
   }
  }
  for(const [x,z] of [[-287,13],[114,64]]){
   const u=x-10;
   block(u,.94,z,7.16,2.11,15.9);
   for(const s of [-1,1])block(u,6,z+s*4,.51,13,.51);
   for(let j=0;j<31;j+=4)for(const k of [-2,2])block(x+j+.5,.7+.016*j-1,z+9+k,.43,3.6,.43)
  }
  for(const s of [-1,1])for(let j=0;j<11;j++)block(-112+s*(10+j*1.25),11-j*.7,-93+Math.cos(j)*2,4.62,33-j*1.65,5.65,true);
  for(const p of aerialSites){
   for(let i=0;i<10;i++)block(p.x+7*Math.cos(i*.62832),p.y+5,p.z+7*Math.sin(i*.62832),.88,8,.88);
   block(p.x,p.y+9,p.z,13,1,13,true)
  }
  for(const q of COL)if(q.hi==null){const y=H(q[0],q[1]);q.lo=y-1;q.hi=y+Math.max(3.2,Math.min(17,q[2]*4.3+3.5))}
  for(const b of BLD){b.c.hi=b.m.position.y+b.r*.71;b.c.lo=b.m.position.y-b.r}
  buildCrates();FrontierWorld.invalidate()
 }
 // Resolve each short horizontal step before sampling the player's footing.
 function walk(p,x0,z0){
  const dx=p.x-x0,dz=p.z-z0,n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.21));
  p.x=x0;p.z=z0;
  for(let i=0;i<n;i++){
   const prevX=p.x,prevZ=p.z;
   p.x+=dx/n;p.z+=dz/n;
   for(let pass=0;pass<3;pass++){
    let contact=Travel.contact(p.x,p.y,p.z,.32,p);
    for(const q of FrontierWorld.boxNear(p.x,p.z)){
     if(q.stair){
      // Each tread is climbed separately, including during slides and long frames.
      if(p.y>=q[8]-.65||p.y+1.76<=q[7])continue
     }else if(p.y>=(q.surface?q.surface(p.x):q[8])-(q.deck?.49:.27)||p.y+1.76<=q[7]+.08)continue;
     const r=q.stair?.16:.34,a=q[0]-r,b=q[1]+r,c=q[2]-r,d=q[3]+r;
     if(p.x<=a||p.x>=b||p.z<=c||p.z>=d)continue;
     if(prevX<=a)p.x=a;else if(prevX>=b)p.x=b;else if(prevZ<=c)p.z=c;else if(prevZ>=d)p.z=d;
     else{
      const k=Math.min(p.x-a,b-p.x,p.z-c,d-p.z);
      if(k===p.x-a)p.x=a;else if(k===b-p.x)p.x=b;else if(k===p.z-c)p.z=c;else p.z=d
     }
     contact=true
    }
    for(const q of FrontierWorld.circleNear(p.x,p.z)){
     if(q.inactive||p.y>=q.hi-.07||p.y+1.77<=q.lo)continue;
     const ox=p.x-q[0],oz=p.z-q[1],r=q[2]+(q.grove?.bush?.17:.31),l2=ox*ox+oz*oz;
     if(l2>=r*r-.0000001)continue;
     const l=Math.sqrt(l2);
     if(l>.00001){p.x=q[0]+ox*r/l;p.z=q[1]+oz*r/l}else p.x=q[0]-r;
     contact=true
    }
    if(!contact)break
   }
   for(const q of FrontierWorld.boxNear(p.x,p.z)){
    if(!q.stair||p.x<q[0]-.16||p.x>q[1]+.16||p.z<q[2]-.16||p.z>q[3]+.16)continue;
    if(p.y<q[8]&&p.y>=q[8]-.65)p.y=q[8]
   }
  }
 }
 function floor(p){
  let y=Hs(p.x,p.z,p.y);
  for(const q of FrontierWorld.boxNear(p.x,p.z)){
   const edge=q.stair?.161:.09;
   if(p.x<q[0]-edge||p.x>q[1]+edge||p.z<q[2]-edge||p.z>q[3]+edge)continue;
   const top=q.surface?q.surface(p.x):q[8];
   if(p.y>=top-.27&&top>y)y=top
  }
  for(const q of FrontierWorld.circleNear(p.x,p.z)){
   if(q.grove?.rock&&p.y>=q.hi-.18&&(p.x-q[0])**2+(p.z-q[1])**2<q[2]**2)y=Math.max(y,q.hi)
  }
  return Math.max(y,-.68)
 }
 function headroom(p,dt){
  if(vy<=0)return;
  for(const q of FrontierWorld.boxNear(p.x,p.z)){
   const h=q[7]-1.77;
   if(p.y<=h+.015&&p.y+vy*dt>h&&p.x>q[0]-.14&&p.x<q[1]+.14&&p.z>q[2]-.14&&p.z<q[3]+.14){
    p.y=h;vy=0;return
   }
  }
 }
 function cover(x,y,z){
  for(const c of FrontierWorld.circleNear(x,z)){
   if(c.inactive||c.grove?.bush||y<=c.lo||y>=c.hi)continue;
   if((x-c[0])**2+(z-c[1])**2<c[2]**2)return true
  }
  return false
 }
 function wall(x,y,z){
  for(const q of FrontierWorld.boxNear(x,z)){
   if(x>q[0]&&x<q[1]&&z>q[2]&&z<q[3]&&y>q[7]&&y<(q.surface?q.surface(x):q[8]))return q
  }
  return null
 }
 // Take one snapshot per impact. Removing a part may remove multiple shapes.
 function area(x,z,r,d,p=null){
  const targets=new Map();
  for(const q of BOX){
   if(!q[5]||targets.has(q.chunk||q))continue;
   const a=Math.max(q[0],Math.min(q[1],x)),b=Math.max(q[2],Math.min(q[3],z));
   const dy=p?Math.max(q[7]-p.y,p.y-q[8],0):0;
   if((a-x)**2+(b-z)**2+dy*dy<=r*r)targets.set(q.chunk||q,q)
  }
  for(const q of targets.values()){
   const j=BOX.indexOf(q);
   if(j>=0)dmgWall(j,d,p||{x:(q[0]+q[1])/2,y:q[7]+.7,z:(q[2]+q[3])/2},0)
  }
 }
 return {walk,floor,headroom,build,crates,solids,cover,wall,area}
})();
