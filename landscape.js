// Motor roads are painted in world coordinates on the actual terrain triangles.
// The height grid is graded once, before placing homes, trees or chests.
const Trails=(()=>{
 const routes=[],segments=[],zones=new Map(),key=(x,z)=>Math.floor(x/32)+Math.floor(z/32)*1024;
 const W=401,D=271,N=W*D,clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
 const h=new Float32Array(N),used=new Uint8Array(N),access=new Uint8Array(N);
 const coords=i=>[i%W*6-1200,Math.floor(i/W)*6-810];
 const g=new Float32Array(N),prev=new Int32Array(N),tags=new Int32Array(N);
 let tag=0,painted=0;
 function route(a,b){
  const cell=([x,z])=>{
   const i=Math.round((x+1200)/6)+W*Math.round((z+810)/6);
   if(access[i])return i;
   let best=Infinity,out=-1;
   for(let u=-6;u<=6;u++)for(let v=-6;v<=6;v++){
    const j=i+u+W*v;if(!access[j])continue;
    const d=u*u+v*v;if(d<best){best=d;out=j}
   }return out
  };
  const start=cell(a),end=cell(b);
  if(start<0||end<0||start===end)return null;
  const ex=end%W,ez=end/W|0,ids=[],scores=[];
  function push(i,f){
   let k=ids.length;
   while(k){const p=(k-1)>>1;if(scores[p]<=f)break;
    ids[k]=ids[p];scores[k]=scores[p];k=p}
   ids[k]=i;scores[k]=f
  }
  function pop(){
   const i=ids[0],last=ids.pop(),v=scores.pop(),n=ids.length;
   if(n){let k=0;while(2*k+1<n){
    let c=2*k+1;if(c+1<n&&scores[c+1]<scores[c])c++;
    if(scores[c]>=v)break;ids[k]=ids[c];scores[k]=scores[c];k=c
   }ids[k]=last;scores[k]=v}return i
  }
  const stamp=++tag;
  tags[start]=stamp;g[start]=0;prev[start]=-1;push(start,0);
  const steps=[1,-1,W,-W,W-1,W+1,-W+1,-W-1];
  let budget=4800;
  while(ids.length&&budget--){
   const i=pop();if(tags[i]<0)continue;tags[i]=-stamp;
   if(i===end){
    let pts=[];for(let j=i;j>=0;j=prev[j]){used[j]=1;pts.push(coords(j))}
    pts.reverse();
    for(let k=0;k<3;k++)pts=pts.map(([x,z],i)=>i===0||i===pts.length-1?[x,z]:
     [(pts[i-1][0]+2*x+pts[i+1][0])/4,(pts[i-1][1]+2*z+pts[i+1][1])/4]);
    return pts
   }
   for(let k=0;k<8;k++){
    const j=i+steps[k];if(!access[j]||tags[j]===-stamp)continue;
    const rise=Math.abs(h[i]-h[j]),len=k<4?1:1.414;
    const cost=g[i]+len*(used[j]?.72:1)+.17*rise+.27*rise*rise/len+Math.max(0,rise/len-2.1)**2*2.15+(h[j]<.2?1.8:0)+(prev[i]!==-1&&i-prev[i]!==steps[k]?.37:0);
    if(tags[j]===stamp&&g[j]<=cost)continue;
    g[j]=cost;prev[j]=i;tags[j]=stamp;
    push(j,cost+.91*Math.hypot(j%W-ex,(j/W|0)-ez))
   }
  }
  return null
 }
 function add(pts,width=11){
  if(!pts||pts.length<2)return;
  routes.push({pts,width});
  for(let i=1;i<pts.length;i++){
   const [x,z]=pts[i-1],[u,v]=pts[i],dx=u-x,dz=v-z,l2=dx*dx+dz*dz;
   if(l2<.001)continue;
   const s={x,z,dx,dz,l2,width,y:H(x,z),end:H(u,v)};
   for(let j=Math.floor((Math.min(x,u)-18)/32);j<=Math.floor((Math.max(x,u)+18)/32);j++)
    for(let k=Math.floor((Math.min(z,v)-18)/32);k<=Math.floor((Math.max(z,v)+18)/32);k++){
     const id=j+1024*k;if(!zones.has(id))zones.set(id,[]);zones.get(id).push(s)
    }
   segments.push(s)
  }
 }
 function distance(x,z){
  const list=zones.get(key(x,z));if(!list)return 60;
  let d=3600;
  for(const s of list){
   const u=x-s.x,v=z-s.z,k=clamp((u*s.dx+v*s.dz)/s.l2,0,1);
   const a=u-k*s.dx,b=v-k*s.dz;d=Math.min(d,a*a+b*b)
  }
  return Math.sqrt(d)
 }
 const spans=[],ramps=[];
 function crossings(){
  // Share each span between the construction meshes, the road profile and the car.
  for(const [z,left,right] of [[5,20,20],[117,24,24],[195,38,34]]){
   const x=river(z)-left,n=left+right,lo=Math.max(1.35,H(x,z)),hi=Math.max(1.35,H(x+n,z));
   const rise=z===195?2.45:1.75;
   const grade=i=>lo+.12+(hi-lo)*i/n+rise*Math.sin(Math.PI*i/n);
   spans.push({x,z,n,grade,dx:1,dz:0,west:H(x-21,z),east:H(x+n+21,z)});
   add([[x-8,z],[x,z]],10);add([[x+n,z],[x+n+8,z]],10)
  }
  for(const [x,z,dx,dz] of [[473,35,1,0],[578,35,-1,0],[-467,38,-1,0],[-592,38,1,0],
   [54,-302,0,-1],[54,-427,0,1],[60,299,0,1],[60,399,0,-1]]){
   const n=24,y=H(x,z),back=H(x-dx*n,z-dz*n);
   const h=Math.max(1.5,y,back-6.1);
   ramps.push({x,z,dx,dz,n,h,back})
  }
 }
 function profile(x,z,y){
  for(const r of ramps){
   const i=(r.x-x)*r.dx+(r.z-z)*r.dz,d=Math.abs((x-r.x)*r.dz-(z-r.z)*r.dx);
   if(d>13||i< -9||i>r.n+8)continue;
   const target=r.h+(r.back-r.h)*i/r.n;
   const k=(1-sm(5.2,13,d))*sm(-9,0,i)*(1-sm(r.n-4,r.n+8,i));
   y+=(target-y)*k
  }
  for(const s of spans){
   const d=Math.abs(z-s.z),i=x-s.x;
   if(d>13||i< -25||i>s.n+25)continue;
   const t=Math.max(0,Math.min(i,s.n)),h=s.grade(t)-.12,k=1-sm(5.3,13,d);
   const u=Math.min(i,s.n-i);
   // The river bed stays open. Only grade the two banks and trim earth above the deck.
   const end=i<=0?s.west:s.east;
   const bank=h+Math.max(0,-u)*(end-h)/21;
   const goal=u>=0?Math.min(h,y+(h-y)*(1-sm(1,8,u))):bank;
   y+=(goal-y)*k*sm(-25,-14,u)
  }
  return y
 }
 function init(){
  crossings();
  const nodes=POI.map((p,i)=>[p.x,p.z+(i>=frontierStart?33:Math.min(27,p.r+3))]);
  // Choose dry routes around settlements, protected sites and major cliffs.
  for(let i=0;i<N;i++){
   const x=i%W*6-1200,z=(i/W|0)*6-810,y=h[i]=H(x,z);
   if(y<1.12||x< -1170||x>1170||Math.abs(z)>780||Regions.reserved(x,z))continue;
   if(x>1012&&x<1060&&z> -83&&z< -26)continue;
   if(x< -84&&x> -140&&z> -125&&z< -70)continue;
   if(POI.some((p,j)=>Math.abs(p.x-x)<(j<frontierStart?26:30)&&Math.abs(p.z-z)<(j<frontierStart?21:30)))continue;
   if(Math.abs(x)<540&&Math.abs(z)<360&&Math.abs(x-river(z))<14&&z> -82)continue;
   if(spans.some(s=>Math.abs(z-s.z)<13&&x>s.x&&x<s.x+s.n))continue;
   if(x< -724&&x> -790&&z>69&&z<115)continue;
   if(Math.hypot(x+272,z+69)<9)continue;
   access[i]=1
  }
  // Existing sandy footpaths become secondary access roads.
  for(let i=0;i<SEG.length;i+=2){
   const [a,b,m,n]=SEG[i],[,,c,d]=SEG[i+1],pts=[];
   for(let j=0;j<=30;j++){
    const t=j/30,v=1-t;pts.push([a*v*v+2*m*t*v+c*t*t,b*v*v+2*n*t*v+d*t*t])
   }
   add(pts,6.6)
  }
  const paired=new Set();
  for(let i=0;i<nodes.length;i++){
   const [x,z]=nodes[i];
   if(Regions.reserved(POI[i].x,POI[i].z)||POI[i].nf)continue;
   const around=nodes.map(([u,v],j)=>[j,Math.hypot(x-u,z-v)])
     .filter(([j,d])=>j!==i&&!POI[j].nf&&d<270&&(j<frontierStart)===(i<frontierStart)&&!Regions.reserved(POI[j].x,POI[j].z))
     .sort((a,b)=>a[1]-b[1]);
   for(const [j] of around.slice(0,i<frontierStart?2:3)){
    const k=Math.min(i,j)*128+Math.max(i,j);if(paired.has(k))continue;
    paired.add(k);add(route(nodes[i],nodes[j]),10.8)
   }
  }
  // Link the four bridges, city, mountain pass, palm coast and southern terraces.
  const drives=[
   [2,[453,35],[473,35]],[[578,35],[604,35],[624,35]],[[624,-50],[601,-50],44],
   [44,[745,-153],[851,-153],60],[60,[987,-122],[993,-61],[1020,24],[985,35]],
   [[985,92],[1045,103],[1020,165],[994,182]],[[988,-50],[994,-62]],
   [9,[-420,68],[-445,38]],[[-592,38],75,[-712,123],[-759,91]],
   [75,[-654,27],36], [36,42,50,40,61],[50,[-819,-17]], [40,[-968,25],[-995,111],64,72],
   [10,[54,-279]],[[54,-444],[40,-459],74],[[54,-444],[114,-464],46],[46,62,48],
   [21,[60,286]],[[60,399],[61,452],[69,536],73],[73,77,37,43,52],[73,55,80],
   [51,[-218,485],65,[-182,553]], [65,76,51,49], [68,79,45,47,46],
   [0,[-167,5],[-86,5]],[[-39,5],5],[14,[-104,117]],[[-45,117],7],
   [13,[-88,195]],[[-6,195],7], [6,33,4], [8,29,2], [15,2,3], [3,30,11]
  ];
  for(const path of drives){
   const pts=path.map(q=>typeof q==='number'?nodes[q]:q);
   for(let i=1;i<pts.length;i++)add(route(pts[i-1],pts[i]),12)
  }
  // Continue straight to the bridge decks and to the actual edge of the city lanes.
  for(const p of [[[451,35],[473,35]],[[578,35],[638,35]],[[606,-50],[638,-50]],
    [[968,-50],[1000,-50]],[[968,35],[1000,35]],[[968,92],[1000,92]],
    [[-467,38],[-445,38]],[[-610,38],[-592,38]],[[54,-302],[54,-279]],
    [[54,-444],[54,-427]],[[60,286],[60,299]],[[60,399],[60,420]]])add(p,10);
  // Smooth the centreline profile independently from the terrain on the shoulders.
  for(const {pts,width} of routes){
   if(width<8)continue;
   const heights=pts.map(([x,z])=>H(x,z));
   for(let k=0;k<11;k++){
    const old=heights.slice();
    for(let j=1;j<old.length-1;j++)heights[j]=.5*old[j]+.25*(old[j-1]+old[j+1])
   }
   for(let j=0;j<pts.length;j++){
    const [x,z]=pts[j];for(const s of zones.get(key(x,z))||[]){
     if(s.x===x&&s.z===z&&s.width===width)s.y=heights[j];
     if(Math.abs(s.x+s.dx-x)+Math.abs(s.z+s.dz-z)<.001&&s.width===width)s.end=heights[j]
    }
   }
  }
 }
 function grade(x,z,y){
  if(y<.3||Regions.reserved(x,z))return profile(x,z,y);
  const list=zones.get(key(x,z));if(!list)return profile(x,z,y);
  let sum=0,w=0,k=0;
  for(const s of list){
   if(s.width<8)continue;
   const dx=x-s.x,dz=z-s.z,t=clamp((dx*s.dx+dz*s.dz)/s.l2,0,1);
   const dd=(dx-t*s.dx)**2+(dz-t*s.dz)**2;if(dd>256)continue;
   const f=1-sm(s.width*.44,15.9,Math.sqrt(dd)),wt=f*f/(12+dd);
   sum+=wt*(s.y+(s.end-s.y)*t);w+=wt;k=Math.max(k,f)
  }
  if(!w)return profile(x,z,y);
  for(const p of POI){
   const q=Math.max(Math.abs(x-p.x),Math.abs(z-p.z));
   if(q<35)k*=sm(21,34,q)
  }
  return profile(x,z,y+clamp(sum/w-y,-7,7)*k*.97*sm(.3,2,y))
 }
 // Relax neighbouring terrain vertices in the footprint of the wider roads.
 // The shoulders taper into the original hill. Each edge moves both of its
 // vertices unless one has to stay fixed (water, bridge seat, town or temple).
 function finishGrid(grid,nx,nz,step){
  const stride=nx+1,road=new Float32Array(grid.length),mobility=new Float32Array(grid.length),cells=[];
  for(const s of segments){
   if(s.width<8)continue;
   const lo=Math.floor((Math.min(s.x,s.x+s.dx)+1200-19)/step),hi=Math.ceil((Math.max(s.x,s.x+s.dx)+1200+19)/step);
   const low=Math.floor((Math.min(s.z,s.z+s.dz)+810-19)/step),high=Math.ceil((Math.max(s.z,s.z+s.dz)+810+19)/step);
   for(let j=Math.max(1,low);j<=Math.min(nz-1,high);j++)for(let i=Math.max(1,lo);i<=Math.min(nx-1,hi);i++){
    const u=i*step-1200-s.x,v=j*step-810-s.z,t=clamp((u*s.dx+v*s.dz)/s.l2,0,1);
    const dd=(u-s.dx*t)**2+(v-s.dz*t)**2;
    if(dd>=324)continue;
    const k=j*stride+i;
    if(road[k]===1)continue;
    road[k]=Math.max(road[k],1-sm(6,18,Math.sqrt(dd)))
   }
  }
  for(let k=0;k<road.length;k++){
   if(!road[k])continue;
   const x=k%stride*step-1200,z=(k/stride|0)*step-810;
   if(Regions.reserved(x,z)||grid[k]<.37)continue;
   if(spans.some(s=>Math.abs(s.z-z)<9&&x>s.x-4&&x<s.x+s.n+4))continue;
   if(ramps.some(s=>Math.abs((s.x-x)*s.dz-(s.z-z)*s.dx)<8&&Math.abs((s.x-x)*s.dx+(s.z-z)*s.dz)<7))continue;
   if(POI.some((p,i)=>Math.abs(x-p.x)<(i<frontierStart?21:24)&&Math.abs(z-p.z)<(i<frontierStart?16:25)))continue;
   mobility[k]=road[k]*sm(.34,2,grid[k]);cells.push(k)
  }
  const offsets=[1,stride,stride-1,stride+1],original=grid.slice();
  for(let n=0;n<86;n++)for(let c=0;c<cells.length;c++){
   const k=cells[n%2?cells.length-1-c:c],w=mobility[k];
   for(let j=0;j<4;j++){
    const m=k+offsets[j],v=mobility[m];if(!v)continue;
    const lim=(.247+.54*(1-Math.min(road[k],road[m])))*step*(j>1?1.414:1);
    const delta=grid[k]-grid[m],excess=Math.abs(delta)-lim;
    if(excess<.001)continue;
    const move=(delta>0?1:-1)*excess*.88/(w+v);
    grid[k]=clamp(grid[k]-w*move,original[k]-12*w,original[k]+12*w);
    grid[m]=clamp(grid[m]+v*move,original[m]-12*v,original[m]+12*v)
   }
  }
  for(const k of cells){
   if(grid[k]===original[k])continue;
   const x=k%stride*step-1200,z=(k/stride|0)*step-810;
   let keep=0;
   for(const s of spans){
    const dist=Math.max(0,s.x-x,x-s.x-s.n);
    keep=Math.max(keep,(1-sm(10,26,dist))*(1-sm(6,16,Math.abs(s.z-z))))
   }
   for(const r of ramps){
    const u=(x-r.x)*r.dx+(z-r.z)*r.dz,d=Math.abs((x-r.x)*r.dz-(z-r.z)*r.dx);
    keep=Math.max(keep,(1-sm(11,26,Math.abs(u)))*(1-sm(5,16,d)))
   }
   grid[k]+=(original[k]-grid[k])*keep
  }
 }
 // One low-resolution ground cover map marks pockets of moss, leaf litter and
 // weathered soil. The floor keeps its colour when a tree is felled.
 let cover;
 function woodland(items){
  if(!cover)return;
  const cv=cover.image,b=cv.getContext('2d'),stamp=document.createElement('canvas');
  stamp.width=stamp.height=64;
  const c=stamp.getContext('2d'),fade=c.createRadialGradient(32,32,1,32,32,32);
  fade.addColorStop(0,'rgba(255,255,255,.92)');fade.addColorStop(.4,'rgba(255,255,255,.54)');fade.addColorStop(1,'rgba(255,255,255,0)');
  c.fillStyle=fade;c.fillRect(0,0,64,64);
  b.fillStyle='#000';b.fillRect(0,0,cv.width,cv.height);b.scale(cv.width/2400,cv.height/1620);b.translate(1200,810);
  for(const q of items)if(!q.tuft){
   const r=(q.tree?5.15:q.rock?3.15:2.44)*q.size;
   b.drawImage(stamp,q.x-r,q.z-r*.9,2*r,1.8*r)
  }
  cover.needsUpdate=true
 }
 function surface(material){
  const T=THREE,cv=document.createElement('canvas'),len=Math.min(4096,ren.capabilities.maxTextureSize);
  cv.width=len;cv.height=Math.round(len*1620/2400);
  const floor=document.createElement('canvas');floor.width=Math.min(2048,len);floor.height=Math.round(floor.width*1620/2400);
  cover=new T.CanvasTexture(floor);cover.flipY=false;
  const a=cv.getContext('2d');a.scale(cv.width/2400,cv.height/1620);a.translate(1200,810);
  a.lineJoin=a.lineCap='round';
  for(const main of [false,true]){
   const all=routes.filter(r=>(r.width>=8)===main);
   const paint=(offset,color,dash=null)=>{
    a.setLineDash(dash||[]);
    for(const {pts,width} of all){
     a.beginPath();a.moveTo(...pts[0]);for(let i=1;i<pts.length;i++)a.lineTo(...pts[i]);
     a.strokeStyle=color;a.lineWidth=offset>0?offset:width+offset;a.stroke()
    }
   };
   paint(0,'#80512d');paint(-.6,main?'#dca76e':'#d6a166');
   paint(-1.6,main?'#b78052':'#c79158');paint(-2.6,main?'#c79360':'#cd9b69');
   if(main)paint(.32,'#ffe7a4',[2.7,4.2])
  }
  // Leave the paved streets, the port and the centre of each block intact.
  a.clearRect(637,-135,331,274);
  for(const s of spans)a.clearRect(s.x,s.z-6,s.n,12);
  for(const [i,p] of POI.entries())if(i>=frontierStart)a.clearRect(p.x-22,p.z-22,44,45);
  const roadMap=new T.CanvasTexture(cv);roadMap.flipY=false;
  roadMap.anisotropy=Math.min(8,ren.capabilities.getMaxAnisotropy());
  const tile=document.createElement('canvas');tile.width=tile.height=512;
  const b=tile.getContext('2d');let seed=50736;
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  b.fillStyle='#b8b8b8';b.fillRect(0,0,512,512);
  for(let n=0;n<6800;n++){
   const x=rnd()*512,z=rnd()*512,size=n<570?3+rnd()*14:1+rnd()*3;
   const v=90+rnd()*160|0;b.fillStyle='rgba('+v+','+v+','+v+','+(n<570?.22:.6)+')';
   for(const u of [x,x-512,x+512])for(const w of [z,z-512,z+512]){
    if(u< -18||w< -18||u>530||w>530)continue;
    b.beginPath();b.ellipse(u,w,size,size*(.23+.6*rnd()),rnd()*3,0,6.29);b.fill()
   }
  }
  const noise=new T.CanvasTexture(tile);noise.wrapS=noise.wrapT=T.RepeatWrapping;
  noise.anisotropy=roadMap.anisotropy;
  material.map=null;material.extensions={derivatives:true};
  material.customProgramCacheKey=()=> 'island-texture-3';
  material.onBeforeCompile=s=>{
   s.uniforms.groundCover={value:cover};s.uniforms.trailMap={value:roadMap};s.uniforms.islandGrain={value:noise};
   s.vertexShader='varying vec3 landXYZ;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlandXYZ=(modelMatrix*vec4(position,1.)).xyz;');
   s.fragmentShader='varying vec3 landXYZ;uniform sampler2D trailMap;uniform sampler2D islandGrain;uniform sampler2D groundCover;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
     vec3 L=landXYZ;
     vec2 U=L.xz;
     vec3 n=abs(normalize(cross(dFdx(L),dFdy(L))));
     float esc=smoothstep(.15,.55,1.-n.y);
     float stain=texture2D(islandGrain,U*.019).r-.70;
     float grains=texture2D(islandGrain,U*.127).r-.70;
     float cliffs=texture2D(islandGrain,vec2(L.x+L.z,L.y*1.7)*.09).r-.70;
     float groundPatch=sin(U.x*.22+cos(U.y*.13))*cos(U.y*.24+sin(U.x*.07));
     float strata=sin(L.y*2.35+sin(U.y*.8)+cos(U.x*.34));
     vec3 color=diffuseColor.rgb;
     float weave=texture2D(islandGrain,U*.051+vec2(.17,.73)).r-.70;
     color=pow(color,vec3(1.37))*(.82+grains*.98+stain*1.14+weave*.93+groundPatch*.085);
     float grass=smoothstep(.02,.18,color.g-color.r);
     color=mix(color,color*vec3(.69,.94,.87),grass*(.67+.33*sin(U.x*.041-U.y*.056)));
     vec3 rock=mix(vec3(.33,.31,.32),vec3(.50,.37,.27),smoothstep(330.,520.,U.y));
     if(U.y< -385.)rock=vec3(.38,.47,.59);
     color=mix(color,rock*(1.+strata*.12+cliffs*.89+stain*.76),esc*.83);
     vec2 localUV=U/vec2(2400.,1620.)+.5;
     float litter=texture2D(groundCover,localUV).r;
     color*=mix(vec3(1.),vec3(.39,.55,.42),litter);
     vec4 rd=texture2D(trailMap,localUV);
     float edge=4.*rd.a*(1.-rd.a);
     rd.a=clamp(rd.a+edge*(grains*1.1+weave*.93),0.,1.);
     float roadBlend=rd.a*smoothstep(-.1,.69,L.y)*(1.-smoothstep(.21,.39,1.-n.y));
     vec3 dust=pow(rd.rgb,vec3(1.78))*(.81+grains*.77+stain*.84+weave*.52+groundPatch*.043);
     diffuseColor.rgb=mix(color,dust,roadBlend);
     diffuseColor.rgb*=.79+.21*smoothstep(.05,1.3,L.y);`);
  };
  material.needsUpdate=true;painted=routes.length
 }
 return {init,grade,finishGrid,woodland,distance,routes,segments,spans,surface,get painted(){return painted}}
})();
