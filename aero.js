// Wings in local flight coordinates: +Z forward, +Y up. One indexed mesh per finish.
const Aero=(()=>{
 const T=THREE,V=T.Vector3,S=Math.sin,C=Math.cos,P=Math.PI,cache=new Map(),colors=new Map();
 const rgb=c=>{if(!colors.has(c))colors.set(c,new T.Color(c).convertSRGBToLinear());return colors.get(c)};
 const gold=0xffb032,light=0xffed9b,bronze=0x863a1f,ink=0x241536;
 const metal=new T.MeshStandardMaterial({color:new T.Color(0xc89b51).convertSRGBToLinear(),metalness:.57,roughness:.31}),
  spar=new T.MeshStandardMaterial({color:new T.Color(0x42546a).convertSRGBToLinear(),metalness:.55,roughness:.36}),
  cord=new T.MeshStandardMaterial({color:new T.Color(0xf1d9a1).convertSRGBToLinear(),roughness:.72}),
  grip=new T.MeshStandardMaterial({color:new T.Color(0x693c37).convertSRGBToLinear(),roughness:.88});
 function group(p){const g=new T.Group();p?.add(g);return g}
 function mesh(p,g,m){const o=new T.Mesh(g,m);p.add(o);return o}
 function tube(p,pts,r,m,segments=20){
  const curve=new T.CatmullRomCurve3(pts.map(q=>new V(...q)));
  return mesh(p,new T.TubeGeometry(curve,segments,r,7,false),m)
 }
 function dot(p,q,r,m){
  const o=mesh(p,new T.SphereGeometry(r,12,8),m);o.position.set(...q);return o
 }
 function bake(g){
  const by=new Map();
  for(const o of [...g.children]){
   if(!o.isMesh)continue;
   if(!by.has(o.material))by.set(o.material,[]);by.get(o.material).push(o)
  }
  for(const [m,arr] of by){
   if(arr.length<2)continue;
   const pos=[],norm=[],idx=[],q=new V();
   for(const o of arr){
    o.updateMatrix();const a=o.geometry.attributes,nm=new T.Matrix3().getNormalMatrix(o.matrix),off=pos.length/3;
    for(let i=0;i<a.position.count;i++){
     q.fromBufferAttribute(a.position,i).applyMatrix4(o.matrix);pos.push(q.x,q.y,q.z);
     q.fromBufferAttribute(a.normal,i).applyNormalMatrix(nm);norm.push(q.x,q.y,q.z)
    }
    if(o.geometry.index)for(const j of o.geometry.index.array)idx.push(off+j);
    else for(let j=0;j<a.position.count;j++)idx.push(off+j);
    g.remove(o);o.geometry.dispose()
   }
   const geo=new T.BufferGeometry();geo.setIndex(idx);geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
   geo.setAttribute('normal',new T.Float32BufferAttribute(norm,3));mesh(g,geo,m)
  }
 }
 function make(side,v,hd){
  const root=new T.Group(),bins=[0,1,2].map(()=>({p:[],c:[],i:[]}));
  const N=hd?18:7;
  function grid(n,m,fn,col,finish=0){
   const {p,c,i}=bins[finish],base=p.length/3;
   for(let j=0;j<=m;j++)for(let k=0;k<=n;k++){
    const u=k/n,t=j/m,[x,y,z]=fn(u,t),a=typeof col==='function'?col(u,t):rgb(col);
    p.push(side*x,y,z);c.push(a.r,a.g,a.b);
    if(j<m&&k<n){const q=base+j*(n+1)+k;i.push(q,q+1,q+n+1,q+1,q+n+2,q+n+1)}
   }
  }
  const mix=(a,b,t)=>rgb(a).clone().lerp(rgb(b),Math.min(1,Math.max(0,t)));
  function bead([x,y,z],w,h,d,col,f=1){
   grid(hd?16:7,hd?10:4,(u,t)=>[x+w*C(u*2*P)*S(P*t),y+h*C(P*t),z+d*S(2*P*u)*S(P*t)],col,f)
  }
  function rod(fn,r,col,f=1,m=N){
   const rows=[];
   for(let j=0;j<=m;j++){
    const t=j/m,a=new V(...fn(t)),dir=new V(...fn(Math.min(1,t+.001))).sub(new V(...fn(Math.max(0,t-.001)))).normalize();
    const b=new V().crossVectors(dir,Math.abs(dir.y)>.97?new V(1,0,0):new V(0,1,0)).normalize(),d=new V().crossVectors(dir,b);
    rows.push([a,b,d])
   }
   grid(hd?9:5,m,(u,t)=>{let [a,b,d]=rows[Math.round(t*m)],w=typeof r==='function'?r(t):r;return a.clone().addScaledVector(b,w*C(u*2*P)).addScaledVector(d,w*S(u*2*P)).toArray()},col,f)
  }
  function line(a,b,r,col,f=1){rod(t=>a.map((x,i)=>x+(b[i]-x)*t),r,col,f,2)}
  // A tapered, cambered vane with separate ridge and coloured tip.
  function plume(x,z,X,Z,w,h,bow,rise,a,b,detail=true){
   const dx=X-x,dz=Z-z,l=Math.hypot(dx,dz),nx=-dz/l,nz=dx/l;
   function at(u,t){
    const q=S(P*t),width=w*Math.pow(Math.max(.0001,S(.22+(P-.22)*t)),.73)*(1-.26*t);
    const off=bow*q+u*width;
    return [x+t*dx+nx*off,h+rise*t+q*(.14-.078*Math.abs(u))+.022*(1-u*u),z+t*dz+nz*off]
   }
   grid(hd?10:4,hd?24:8,(u,t)=>at(2*u-1,t),(u,t)=>mix(a,b,t**1.82).multiplyScalar(.76+.28*S(P*u)+.12*(u<.5)));
   if(detail&&hd)rod(t=>at(0,.08+.83*t),t=>.012*(1-t)+.002,b,1,12)
  }
  if(v===0||v===5){
   const red=v===0,base=red?0x7c091b:0x173c76,top=red?0xf21714:0x149cc6;
   const sail=(u,t)=>[2.56*u,.26*S(P*t)*(1-u)+.06*S(P*u)+.055*S(P*(u*4%1))*S(P*t),1.64-2.72*u-(1-u)*(2.02+.13*S(P*(u*4%1)))*t];
   for(let j=0;j<4;j++){
    grid(hd?18:6,N,(u,t)=>sail((j+u)/4,t),(u,t)=>mix(j%2?0xf5bb85:base,j%2?0xfff6da:top,.24+.72*S(P*t)).multiplyScalar(.8+.23*S(P*u)));
    rod(t=>sail(j/4,t),.014,light);
    if(hd)for(let k=0;k<16;k++){
     const stitch=t=>{let p=sail((j+.045)/4,t);p[1]+=.008;return p};
     line(stitch(k/16),stitch((k+.48)/16),.004,light)
    }
   }
   rod(t=>sail(t,1),.033,bronze);rod(t=>sail(t,0),.071,0x793121,0);
   for(let i=0;i<=5;i++){let t=i/5;bead(sail(t,0),.094,.087,.094,gold);if(hd)bead(sail(t,0).map((x,i)=>x+(i===1?.08:0)),.04,.034,.04,light)}
   if(side===1){
    rod(t=>sail(0,t),.081,bronze);
    for(let j=0;j<5;j++)bead(sail(0,j/4),.103,.098,.09,gold);
    bead([0,.07,1.65],.177,.13,.176,gold);bead([0,.19,1.65],.091,.045,.093,0x42ffed,2)
   }
  }else if(v===1||v===4){
   const ice=v===4,dark=ice?0x172778:0x053360,mid=ice?0x337bff:0x008f9e,glow=ice?0xa1faff:0x3affec;
   function manta(u,t){
    const lead=1.24-1.86*u+.21*S(2*P*u),back=-1.18+.56*u+.54*S(P*u);
    return [u*2.68,.29*(1-u)*S(P*t)+.25*S(1.57*P*u)+.14*(1-t)*(1-u),lead+(back-lead)*t]
   }
   grid(N*2,N,manta,(u,t)=>mix(dark,mid,.12+.85*S(P*u)*S(P*t)).lerp(rgb(glow),t**4));
   rod(t=>manta(t,0),.038,glow,2);rod(t=>manta(t,1),.027,glow,2);
   for(let j=0;j<5;j++){
    let q=.08+.168*j;
    rod(t=>manta(q+.09*t,t),.013,mid);
    for(let k=0;k<3;k++){
     let p=manta(q+.05*k,.24+.205*k);p[1]+=.014;
     bead(p,.048+.022*k,.032,.112*(1-q)+.042,glow,2)
    }
    if(ice)plume(q*2.35,.61-q,.77+q*2.82,-2.06+q*2.81,.26,.22,.11,.07,0x26369c,0x87ffff)
   }
   rod(t=>[.34-.19*t+.12*S(P*t),.13+.15*t,1.02+.64*t],t=>.131*(1-t)+.009,glow,2);
   bead([.23,.23,.95],.087,.083,.118,ink,0);bead([.25,.30,.97],.049,.03,.074,light,2);
   if(ice){
    for(let j=0;j<4;j++){
     const u=j/4;
     plume(.16+u*.99,.49-u*.34,.37+2.76*u,1.83-u*1.7,.16+.13*u,.32,.14,.10,0x132b91,0x75faff)
    }
   }
   if(side===1){
    bead([0,.14,.25],.32,.26,1.06,dark,0);
    rod(t=>[.16*S(2*P*t)*t,.12-.32*t,-.47-1.95*t],t=>.091*(1-t)+.01,glow,2);
    for(let j=0;j<6;j++)bead([0,.405-j*.011,.53-.15*j],.047,.023,.057,glow,2)
   }
  }else if(v===2){
   const shoulder=[1.14,.48,.84],tips=[[0,.12,-.38],[.88,-.18,-1.41],[1.85,-.09,-.98],[2.52,.06,-.66],[2.78,.19,.10]];
   function ray(j,t){return shoulder.map((x,i)=>x+(tips[j][i]-x)*t+(i===1?.10:i===0&&j>1?.105:0)*S(P*t))}
   for(let j=0;j<4;j++){
    const web=(u,t)=>{const a=ray(j,t),b=ray(j+1,t);return a.map((x,i)=>x+(b[i]-x)*u+S(P*u)*(i===2?.33*t*t:i===1?-.16*S(P*t):0))};
    grid(N,N,web,(u,t)=>mix(0x31144b,0xe045fa,S(P*u)**.68*t).multiplyScalar(.82+.14*S(4*P*u)));
    rod(u=>web(u,1),.025,0x351032);
    if(j<3)for(let k=0;k<2;k++)bead(web(.36+.25*k,.70-.11*k),.066,.04,.097,0x37134f,0)
   }
   for(let j=0;j<5;j++)rod(t=>ray(j,t),t=>.051-.032*t,0x411039);
   const edge=t=>[1.14*t,.48+.055*S(P*t),1.57-.73*t-.13*S(P*t)];
   grid(N,N,(u,t)=>{const a=edge(u),b=ray(0,1-u);return a.map((x,i)=>x+(b[i]-x)*t)},(u,t)=>mix(0x321047,0x8732cc,S(P*t)));
   rod(edge,.062,0x481538);rod(t=>ray(4,t),.057,0x56174b);
   bead(shoulder,.109,.106,.126,gold);bead([1.14,.57,.84],.072,.056,.072,0xfc63ff,2);
   rod(t=>[1.14+.13*t,.49+.12*t,.86+.33*t],t=>.076*(1-t)+.003,light);
   if(side===1){line([0,.48,1.57],[0,.12,-.38],.059,gold);bead([0,.5,1.55],.15,.13,.19,gold);bead([0,.62,1.55],.082,.062,.106,0xff50fc,2)}
  }else{
   // Three overlapping fans, each with its own arc and feather lengths.
   for(let row=0;row<3;row++){
    const n=[9,8,7][row];
    for(let j=n-1;j>=0;j--){
     const t=j/(n-1),x=.14+t*1.06,z=.66+.18*S(P*t);
     plume(x,z,.33+2.42*t+.16*row*(1-t),-1.14+1.14*t*t+.41*row,.275-.03*row,.03+.104*row+.03*(1-t),.14,.08+.12*t, [0x8b1104,0xb02603,0xeb5304][row],[0xff6a01,0xffac09,0xffe550][row])
    }
   }
   rod(t=>[.08+1.25*t,.42+.08*S(P*t),.53+.36*t],.046,light);
   for(let j=0;j<3;j++)plume(.04,-.15,.15+.266*j,-2.31+.42*j,.23,.04+.04*(2-j),.05,-.12,0xd8300d,0xffdc2b);
   if(side===1){
    plume(0,.13,0,-2.6,.25,.16,0,-.21,0xff7300,0xffed51);
    bead([0,.32,.12],.26,.25,.89,0xf16a09,0);
    bead([0,.48,.85],.237,.233,.44,gold);
    rod(t=>[0,.51-.09*t,1.15+.32*t],t=>.128*(1-t)+.005,bronze);
    for(let j=0;j<5;j++)plume(0,.69,0,.05-.22*j,.21,.58-j*.067,0,.06,0xe33b0e,0xffed76)
   }
   bead([.157,.643,.99],.051,.045,.079,ink,0);
   plume(.05,.86,.36,1.36,.073,.64,.06,.09,0xff7020,light)
  }
  const anchor=[[1.92,0,-.4],[1.61,.28,-.13],[1.14,.48,.84],[1.06,.24,.44],[1.61,.28,-.13],[1.92,0,-.4]][v];
  line([.53,-1.6,.2],anchor,.014,light);bead(anchor,.056,.055,.058,gold);
  bins.forEach(({p,c,i},j)=>{
   if(!i.length)return;
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(i);g.computeVertexNormals();
   const opts={vertexColors:true,side:T.DoubleSide};
   const mat=j===2?new T.MeshBasicMaterial(opts):new T.MeshStandardMaterial({...opts,roughness:j?.33:.58,metalness:j?.33:.035});
   root.add(new T.Mesh(g,mat))
  });return root
 }
 function style(w,i,v=5,hd=false){
  const key=[i,v,hd].join('/');
  if(w.userData.aeroKey===key)return;
  if(!cache.has(key))cache.set(key,make(i?1:-1,v,hd));
  w.clear();w.add(cache.get(key).clone());w.userData.aeroKey=key
 }
 function attach(w,s){style(w,s>0?1:0)}
 function frame(g){
  const p=group(g);
  tube(p,[[0,.01,.2],[0,-.65,.2],[0,-1.59,.2]],.035,spar,14);
  tube(p,[[-.53,-1.60,.2],[0,-1.62,.2],[.53,-1.60,.2]],.039,grip,14);
  for(const s of [-1,1]){
   tube(p,[[0,.03,.73],[s*.24,-.79,.45],[s*.53,-1.60,.2]],.019,metal,15);
   dot(p,[s*.53,-1.6,.2],.061,metal);
   for(let j=0;j<4;j++)tube(p,[[s*(.28+j*.055),-1.61,.16],[s*(.28+j*.055),-1.57,.24]],.007,metal,4)
  }
  bake(p)
 }
 return {attach,style,frame}
})();
