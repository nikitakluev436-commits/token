// Rounded, layered game props.
const Artisan=(()=>{
 const T=THREE, V=T.Vector3, pi=Math.PI, sin=Math.sin, cos=Math.cos;
 const mats=new Map(),sphere=new T.SphereGeometry(1,24,16),gem=new T.OctahedronGeometry(1),box=Vista.round(.11,4);
 const metal=0xf1b94f,light=0xffe3a0,ink=0x25304b;
 function group(p,x=0,y=0,z=0){const g=new T.Group();p?.add(g);g.position.set(x,y,z);return g}
 function mat(c,f='soft'){
  const key=c+':'+f;if(!mats.has(key))mats.set(key,new T.MeshStandardMaterial({
   color:new T.Color(c).convertSRGBToLinear(),roughness:f==='metal'?.3:f==='eye'?.22:.72,metalness:f==='metal'?.52:0,side:T.DoubleSide
  }));return mats.get(key)
 }
 function mesh(p,geo,c,x=0,y=0,z=0,f='soft'){
  const m=new T.Mesh(geo,mat(c,f));p.add(m);m.position.set(x,y,z);return m
 }
 function ball(p,c,x,y,z,a,b=a,d=a,f='soft',tilt=0){
  const m=mesh(p,sphere,c,x,y,z,f);m.scale.set(a,b,d);m.rotation.z=tilt;return m
 }
 function block(p,c,x,y,z,a,b,d,f='soft',tilt=0){
  const m=mesh(p,box,c,x,y,z,f);m.scale.set(a,b,d);m.rotation.z=tilt;return m
 }
 function jewel(p,c,x,y,z,a,b,d){const m=mesh(p,gem,c,x,y,z,'metal');m.scale.set(a,b,d);return m}
 function ring(p,c,x,y,z,r,t=.018){
  return mesh(p,new T.TorusGeometry(r,t,8,32),c,x,y,z,'metal')
 }
 function path(p,c,points,r,f='soft'){
  const curve=new T.CatmullRomCurve3(points.map(q=>new V(...q)));
  return mesh(p,new T.TubeGeometry(curve,Math.max(10,points.length*4),r,7,false),c,0,0,0,f)
 }
 // Merge static pieces by material. Animated joints are kept in separate groups.
 function tapered(p,c,points,radii,flatten=1,f='soft'){
  const curve=new T.CatmullRomCurve3(points.map(q=>new V(...q))),n=32,sides=12;
  const geo=new T.TubeGeometry(curve,n,1,sides,false),pos=geo.attributes.position,q=new V(),center=new V();
  for(let i=0;i<=n;i++){
   const t=i/n*(radii.length-1),j=Math.min(radii.length-2,Math.floor(t)),u=t-j,
    r=radii[j]*(1-u)+radii[j+1]*u;
   center.copy(curve.getPointAt(i/n));
   for(let k=0;k<=sides;k++){
    const a=i*(sides+1)+k;q.fromBufferAttribute(pos,a).sub(center);
    q.y*=flatten;q.multiplyScalar(r).add(center);pos.setXYZ(a,q.x,q.y,q.z)
   }
  }
  geo.computeVertexNormals();return mesh(p,geo,c,0,0,0,f)
 }
 function bake(g){
  const by=new Map();
  for(const o of [...g.children]){
   if(o.isGroup){bake(o);continue}
   if(!o.isMesh)continue;
   if(!by.has(o.material))by.set(o.material,[]);by.get(o.material).push(o)
  }
  for(const [material,items] of by){
   if(items.length<2)continue;
   const pos=[],norm=[],idx=[],q=new V();
   for(const o of items){
    o.updateMatrix();const a=o.geometry.attributes,nm=new T.Matrix3().getNormalMatrix(o.matrix),off=pos.length/3;
    for(let i=0;i<a.position.count;i++){
     q.fromBufferAttribute(a.position,i).applyMatrix4(o.matrix);pos.push(q.x,q.y,q.z);
     q.fromBufferAttribute(a.normal,i).applyNormalMatrix(nm);norm.push(q.x,q.y,q.z)
    }
    if(o.geometry.index)for(const j of o.geometry.index.array)idx.push(off+j);
    else for(let j=0;j<a.position.count;j++)idx.push(off+j);
    g.remove(o)
   }
   const geo=new T.BufferGeometry();geo.setIndex(idx);geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
   geo.setAttribute('normal',new T.Float32BufferAttribute(norm,3));g.add(new T.Mesh(geo,material))
  }
  return g
 }
 const bagCache=[];
 function backpack(parent,v=0,id=-1){
  v=Math.max(0,Math.min(3,v??0));
  const spectral=id===46,key=spectral?4:v;
  if(!bagCache[key]){
   const p=group(),body=spectral?0x17495a:[0x834333,0x147a80,0x67409a,0x694322][v],
    flap=spectral?0x419ca7:[0xb97039,0x35b6ae,0xa45bc2,0xc28b35][v],trim=spectral?0x8df5dd:[0xe6a84a,0x71e4dc,0xef94d9,metal][v];
   block(p,body,0,0,.073,.51,.408,.27);
   ball(p,body,0,.015,.078,.251,.198,.148);
   block(p,flap,0,.095,.196,.49,.20,.064,'soft');
   ball(p,flap,0,.07,.217,.22,.102,.04);
   for(const s of [-1,1]){
    block(p,body,s*.216,-.064,.105,.105,.19,.18);
    ball(p,flap,s*.222,-.004,.134,.059,.056,.092);
    path(p,trim,[[s*.20,.15,.215],[s*.205,.05,.246],[s*.192,-.115,.214],[s*.16,-.18,.16]],.008,'metal');
    block(p,body,s*.132,-.02,.246,.045,.29,.027);
    block(p,trim,s*.132,-.057,.264,.067,.047,.022,'metal');
    block(p,ink,s*.132,-.056,.278,.035,.021,.012);
    for(let j=0;j<5;j++)ball(p,light,s*(.044+j*.036),-.17,.218-j*.004,.008,.005,.005,'metal');
   }
   path(p,body,[[-.12,.185,.067],[-.09,.254,.062],[.09,.254,.062],[.12,.185,.067]],.025);
   // Saddle stitching along the flap and reinforced corners.
   for(let j=0;j<12;j++){
    const x=-.20+j*.036;
    ball(p,trim,x,.008+Math.abs(x)*.09,.253-Math.abs(x)*.035,.009,.004,.004,'metal')
   }
   for(const s of [-1,1]){
    block(p,trim,s*.22,-.157,.195,.062,.046,.025,'metal',s*.16);
    ball(p,light,s*.219,-.156,.212,.012,.012,.007,'metal')
   }
   if(v===0){
    for(let j=0;j<4;j++){
     const y=-.15+j*.043;
     path(p,0x9d5830,[[-.20,y,.213],[-.07,y+.008,.224],[.07,y-.003,.227],[.20,y,.213]],.004)
    }
    const roll=mesh(p,new T.CylinderGeometry(.078,.078,.48,20),flap,0,.181,.095);
    roll.rotation.z=pi/2;
    for(const s of [-1,1]){
     const r=mesh(p,new T.CylinderGeometry(.083,.083,.029,20),trim,s*.157,.181,.095,'metal');r.rotation.z=pi/2;
     ball(p,body,s*.245,.181,.095,.012,.053,.053)
    }
    ring(p,trim,0,.064,.27,.053,.012);jewel(p,light,0,.064,.282,.024,.038,.02)
   }else if(v===2){
    ball(p,flap,0,.07,.255,.123,.096,.043);
    for(const s of [-1,1]){
     ball(p,light,s*.053,.084,.284,.034,.034,.018,'eye');
     ball(p,ink,s*.053,.084,.3,.016,.023,.009,'eye')
    }
    for(let j=-2;j<=2;j++){
     const x=j*.039;path(p,flap,[[x,.015,.269],[x*1.23,-.055,.29],[x*1.34,-.094,.274]],.017);
     ball(p,trim,x*1.23,-.052,.304,.009,.009,.006,'metal');
     ring(p,0xf0a5dc,x*1.15,-.034,.304,.009,.003)
    }
   }else{
    if(v===1){
     // Fluted shell and pearl trim on the marine pack.
     for(let j=-3;j<=3;j++){
      const a=j*.22;
      tapered(p,trim,[[0,.015,.275],[Math.sin(a)*.095,.077,.282],[Math.sin(a)*.16,.145-Math.abs(j)*.009,.251]],[.007,.012,.004],.7,'metal')
     }
     for(const s of [-1,1])for(let j=0;j<4;j++)
      ball(p,0xb9fff0,s*.19,-.11+j*.05,.243,.012,.012,.01,'eye')
    }else{
     for(let j=0;j<12;j++){
      const a=j*pi/6;
      jewel(p,trim,.097*sin(a),.075+.097*cos(a),.268,.013,.027,.012).rotation.z=-a
     }
     for(const s of [-1,1])path(p,trim,[[s*.06,-.12,.23],[s*.12,-.14,.23],[s*.17,-.12,.22]],.006,'metal')
    }
    ring(p,trim,0,.075,.263,.075,.014);
    for(let j=0;j<8;j++){let a=j*pi/4;ball(p,light,.057*sin(a),.075+.057*cos(a),.274,.006,.01,.005,'metal',-a)}
    jewel(p,v===1?0x79fff1:0xffe18b,0,.075,.288,.028,.052,.018)
   }
   if(v===1){
    // Domed shell with separate raised scutes and a braided rim.
    ball(p,0x176c62,0,.008,.215,.205,.205,.083);
    const scutes=[[0,0],[-.11,0],[.11,0],[-.056,.096],[.056,.096],[-.056,-.096],[.056,-.096]];
    for(const [x,y] of scutes){
     const z=.215+.082*Math.sqrt(Math.max(.1,1-(x/.205)**2-(y/.205)**2));
     const scute=mesh(p,new T.CylinderGeometry(.057,.066,.025,6),x===0?0x4cb596:0x309c82,x,.008+y,z);
     scute.rotation.x=pi/2;
     ball(p,0x76caa5,x-.012,.019+y,z+.015,.019,.009,.005)
    }
    const rim=Array.from({length:33},(_,j)=>[.203*sin(j*2*pi/32),.008+.203*cos(j*2*pi/32),.237]);
    path(p,0xd5aa64,rim,.014,'metal')
   }else if(spectral){
    ball(p,0x43c6c7,0,.053,.261,.117,.123,.041);
    for(let j=-1;j<=1;j++)tapered(p,0x43c6c7,[[j*.057,.01,.267],[j*.074,-.047,.274],[j*.054,-.085,.269]],[.04,.037,.003],.7);
    for(const s of [-1,1]){
     ball(p,0x173b52,s*.04,.064,.296,.024,.037,.014,'eye');
     ball(p,0xc6fff4,s*.04-.007,.078,.308,.009,.011,.006,'eye')
    }
   }else if(v===3){
    ring(p,metal,0,-.008,.267,.105,.017);
    ball(p,0xead3a0,0,-.008,.266,.092,.092,.015);
    for(let j=0;j<12;j++){
     const a=j*pi/6;
     ball(p,ink,.075*sin(a),-.008+.075*cos(a),.282,.006,.012,.005,'metal',-a)
    }
    jewel(p,0xd74832,0,-.008,.292,.021,.064,.012).rotation.z=-.55;
    ball(p,metal,0,-.008,.306,.018,.018,.01,'metal')
   }
   bagCache[key]=bake(p)
  }
  const copy=bagCache[key].clone(true);parent.add(copy);return copy
 }
 function wing(p,s){
  // Curved membrane in the wing's local XY plane, with the top at negative Z.
  const point=(u,v,offset=0)=>{
   const leading=1.50-2.35*u,trailing=u<.52?-.35-.15*u/.52:-.50-.35*(u-.52)/.48;
   return [s*2.5*u,leading*(1-v)+trailing*v,-.068*sin(pi*v)*sin(pi*u)+offset]
  };
  function membrane(u0,u1,v0,v1,off){
   const pos=[],idx=[],nu=26,nv=10;
   for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
    pos.push(...point(u0+(u1-u0)*i/nu,v0+(v1-v0)*j/nv,off));
    if(i<nu&&j<nv){let n=j*(nu+1)+i;idx.push(n,n+1,n+nu+1,n+1,n+nu+2,n+nu+1)}
   }
   const g=new T.BufferGeometry();g.setIndex(idx);g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();return g
  }
  const main=p.children[0],panel=p.children[1];
  if(!main?.isMesh||!panel?.isMesh)return;
  main.geometry.dispose();panel.geometry.dispose();
  main.geometry=membrane(0,1,0,1,0);panel.geometry=membrane(.06,.83,.16,.70,-.012);panel.position.z=0;
  const decor=group(p);
  for(const sign of [-1,1]){
   for(let j=1;j<=8;j++){
    const u=j/10,pts=Array.from({length:7},(_,k)=>point(u,.06+k*.145,sign*.015));
    path(decor,light,pts,.008,'metal');
    for(let k=1;k<=4;k++){
     const q=point(u-.012,k/5,sign*.023);ball(decor,metal,...q,.011,.011,.008,'metal')
    }
   }
   const edge=Array.from({length:25},(_,j)=>point(j/24,.94,sign*.017));
   path(decor,metal,edge,.019,'metal');
  }
  bake(decor)
 }
 // Decorative details for shared world props.
 function chest(base,lid){
  const a=group(base),b=group(lid),wood=0x713b23;
  for(const s of [-1,1]){
   for(let j=0;j<4;j++){
    const y=.14+j*.145;
    path(a,wood,[[s*.14,y,.485],[s*.26,y+.012,.49],[s*.39,y-.006,.488],[s*.49,y,.487]],.006);
    ball(a,metal,s*.43,y,.497,.016,.016,.009,'metal')
   }
   for(let j=0;j<5;j++){
    const z=-.33+j*.16;
    ball(a,metal,s*.786,.12,z,.012,.019,.019,'metal')
   }
   path(b,metal,[[s*.46,.08,.98],[s*.46,.28,.91],[s*.46,.42,.75],[s*.46,.48,.52],[s*.46,.42,.28]],.012,'metal');
   for(let j=0;j<4;j++){
    const y=.13+j*.074,z=.97-j*.052;
    ball(b,light,s*.46,y,z,.021,.017,.013,'metal')
   }
  }
  bake(a);bake(b)
 }
 function vehicle(parent,color){
  const p=group(parent),accent=0xf5c465;
  for(const s of [-1,1]){
   path(p,accent,[[s*1.13,.79,-1.09],[s*1.16,.77,-.48],[s*1.13,.72,.23],[s*1.13,.68,.87]],.018,'metal');
   for(let j=0;j<5;j++){
    const z=-.87+j*.19;
    ball(p,light,s*1.158,.745-j*.014,z,.014,.021,.028,'metal')
   }
   path(p,ink,[[s*.86,1.03,-.52],[s*.92,1.15,-.38],[s*.90,1.21,-.15]],.022);
   path(p,accent,[[s*.30,1.55,-.53],[s*.30,1.56,.01],[s*.45,1.33,.52]],.014,'metal')
  }
  bake(p)
 }
 return {backpack,wing,chest,vehicle}
})();
