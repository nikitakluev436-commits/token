// Sculpted captain rigs. Each costume has its own face, headwear and tailoring.
const CaptainStudio=(()=>{
 const T=THREE,V=T.Vector3,pi=Math.PI,S=Math.sin,C=Math.cos,exp=Math.exp,cache=new Map();
 const profiles={
  '-1':{coat:0x245ccb,dark:0x172953,trim:0xffbf42,skin:0xb96f46,hair:0x382035,accent:0xdf3453,kind:'human'},
  0:{coat:0xc92739,dark:0x651c34,trim:0xffbf48,skin:0xc77b50,hair:0x492633,accent:0xe8404e,kind:'human'},
  1:{coat:0x125b72,dark:0x0b374c,trim:0x62eadf,skin:0x48c6c1,hair:0x42d8cf,accent:0x13a8aa,kind:'ghost'},
  2:{coat:0x50247d,dark:0x27163e,trim:0xe9a43e,skin:0x9950c6,hair:0x752cb0,accent:0xe56ecb,kind:'octopus'},
  3:{coat:0x342142,dark:0x1c1731,trim:0xf6bb38,skin:0xf3bd46,hair:0xe2d6e7,accent:0xb82754,kind:'gold'},
  44:{coat:0x253664,dark:0x131e40,trim:0xa9b8ce,skin:0x355e99,hair:0x293471,accent:0x36dfd2,kind:'abyss'},
  45:{coat:0x194d82,dark:0x172b50,trim:0xeeb94e,skin:0xd58c63,hair:0xe6d9d1,accent:0x43ddd2,kind:'sea'}
 };
 // Seamless woven cloth and fine leather grain, generated once for all rigs.
 const fabrics=(()=>{
  function texture(leath){
   const n=256,c=document.createElement('canvas');c.width=c.height=n;
   const ctx=c.getContext('2d'),im=ctx.createImageData(n,n);let seed=72019;
   for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    seed=(seed*1664525+1013904223)>>>0;
    const noise=(seed/4294967296-.5),weave=leath?noise*18:
     4*Math.sin(x*Math.PI/2)*Math.cos(y*Math.PI/2)+3*Math.cos((x+y)*Math.PI/4)+noise*5;
    const v=Math.max(0,Math.min(255,239+weave)),i=(y*n+x)*4;
    im.data[i]=im.data[i+1]=im.data[i+2]=v;im.data[i+3]=255
   }
   ctx.putImageData(im,0,0);const t=new T.CanvasTexture(c);
   t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(leath?2:5,leath?2:5);t.anisotropy=8;return t
  }
  return [texture(false),texture(true)]
 })();
 function make(a,game){
  const id=a[0]?.id??-1,p=profiles[id]||profiles[-1],kind=p.kind,
   ghost=kind==='ghost',oct=kind==='octopus',gold=kind==='gold',abyss=kind==='abyss',sea=kind==='sea',
   ownGeo=new Set(),ownMat=new Set(),mats=new Map(),moving=new Set();
  const ink=0x18203a,cream=0xffe4b1,leather=0x603348,sole=0x27233a,white=0xfff3de;
  function material(c,finish='cloth'){
   const key=c+':'+finish;if(mats.has(key))return mats.get(key);
   const color=new T.Color(c).convertSRGBToLinear(),m=new T.MeshStandardMaterial({
    color,side:T.DoubleSide,roughness:finish==='metal'?.27:finish==='eye'?.23:finish==='hair'?.43:.72,
    metalness:finish==='metal'?.64:0,
    emissive:(ghost||abyss)&&c===p.accent?new T.Color(c).convertSRGBToLinear():0x000000,
    emissiveIntensity:ghost?.48:abyss?.22:0
   });
   if(finish==='cloth'&&[p.coat,p.dark,p.accent,leather,sole].includes(c)){
    m.map=fabrics[c===leather||c===sole?1:0];m.bumpMap=m.map;m.bumpScale=c===leather||c===sole?.005:.003
   }
   mats.set(key,m);ownMat.add(m);return m
  }
  function vertexMat(f){const m=material(0xffffff,f).clone();m.vertexColors=true;ownMat.add(m);return m}
  function group(parent,name,x=0,y=0,z=0){const g=new T.Group();g.name=name||'';g.position.set(x,y,z);parent?.add(g);return g}
  function mesh(parent,g,c,x=0,y=0,z=0,f='cloth'){
   ownGeo.add(g);const m=new T.Mesh(g,typeof c==='number'?material(c,f):c);m.position.set(x,y,z);parent.add(m);return m
  }
  const sphere=new T.SphereGeometry(1,28,20),mediumSphere=new T.SphereGeometry(1,20,14),
   smallSphere=new T.SphereGeometry(1,12,8),gem=new T.OctahedronGeometry(1);
  for(const g of [sphere,mediumSphere,smallSphere,gem])ownGeo.add(g);
  function ball(g,c,x,y,z,w,h=w,d=w,f='cloth',tilt=0,geo=sphere){
   if(geo===sphere){const size=Math.max(w,h,d);geo=size<.045?smallSphere:size<.13?mediumSphere:sphere}
   let m=mesh(g,geo,c,x,y,z,f);m.scale.set(w,h,d);m.rotation.z=tilt;return m
  }
  function jewel(g,c,x,y,z,w,h,d,tilt=0){return ball(g,c,x,y,z,w,h,d,'metal',tilt,gem)}
  function ring(g,c,x,y,z,r,w=.012){return mesh(g,new T.TorusGeometry(r,w,10,40),c,x,y,z,'metal')}
  function surface(g,c,nu,nv,fn,f='cloth',colorFn=null){
   const pos=[],ind=[],col=[],uv=[];
   for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
    const u=i/nu,v=j/nv,q=fn(u,v);pos.push(...q);uv.push(u,v);
    if(colorFn){let co=colorFn(u,v,q);col.push(co.r,co.g,co.b)}
    if(i<nu&&j<nv){let n=j*(nu+1)+i;ind.push(n,n+1,n+nu+1,n+1,n+nu+2,n+nu+1)}
   }
   const b=new T.BufferGeometry();b.setIndex(ind);b.setAttribute('position',new T.Float32BufferAttribute(pos,3));b.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   if(col.length)b.setAttribute('color',new T.Float32BufferAttribute(col,3));
   b.computeVertexNormals();return mesh(g,b,c,0,0,0,f)
  }
  function interp(rows,t){
   const x=Math.max(0,Math.min(rows.length-1,t*(rows.length-1))),i=Math.min(rows.length-2,Math.floor(x)),u=x-i;
   return rows[i].map((a,k)=>{
    let b=rows[i+1][k],m=(b-rows[Math.max(0,i-1)][k])*.5,n=(rows[Math.min(rows.length-1,i+2)][k]-a)*.5;
    return (2*u**3-3*u*u+1)*a+(u**3-2*u*u+u)*m+(-2*u**3+3*u*u)*b+(u**3-u*u)*n
   })
  }
  // Profile rows contain height, width, depth, and forward offset.
  function loft(g,c,rows,f='cloth',n=56){
   return surface(g,c,n,(rows.length-1)*5,(u,v)=>{
    let [y,w,d,z=0]=interp(rows,v),t=u*2*pi;
    return [Math.max(.0002,w)*S(t),y,z+Math.max(.0002,d)*C(t)]
   },f)
  }
  function stroke(g,c,points,width,end=width,depth=1,f='cloth'){
   let path=new T.CatmullRomCurve3(points.map(q=>new V(...q))),n=Math.max(10,Math.min(96,(points.length-1)*4)),frames=path.computeFrenetFrames(n,false);
   return surface(g,c,8,n,(u,v)=>{
    const i=Math.min(n,Math.round(v*n)),q=path.getPointAt(v),r=width*(1-v)+end*v,
     // A rounded, tapered cross section gives locks and trim real volume.
     t=u*2*pi;
    q.addScaledVector(frames.normals[i],C(t)*r).addScaledVector(frames.binormals[i],S(t)*r*depth);
    return q.toArray()
   },f)
  }
  function lock(g,c,points,width,depth){
   const curve=new T.CatmullRomCurve3(points.map(q=>new V(...q)));
   return surface(g,c,18,40,(u,v)=>{
    const q=curve.getPointAt(v),t=curve.getTangentAt(v),side=new V(t.y,-t.x,0).normalize(),
     front=new V().crossVectors(side,t).normalize(),theta=u*2*pi,
     r=width*(.62+.52*S(pi*Math.min(1,v*1.45)))*Math.pow(1-v,.58),
     ridge=1+.045*C(theta*6+v*3);
    q.addScaledVector(side,C(theta)*r*ridge).addScaledVector(front,S(theta)*r*depth*ridge);
    return q.toArray()
   },'hair')
  }
  function line(g,c,points,w=.012,f='metal'){return stroke(g,c,points,w,w,1,f)}
  function panel(g,c,points,f='cloth'){
   const b=new T.BufferGeometry(),pos=points.flat(),ind=[];
   for(let i=1;i<points.length-1;i++)ind.push(0,i,i+1);
   b.setIndex(ind);b.setAttribute('position',new T.Float32BufferAttribute(pos,3));b.computeVertexNormals();return mesh(g,b,c,0,0,0,f)
  }
  function crest(g,type,x,y,z,scale){
   const h=group(g,'',x,y,z);h.scale.setScalar(scale);
   const m=oct?p.accent:p.trim;
   if(type==='octopus'){
    ball(h,m,0,.17,0,.23,.23,.09,'metal');
    for(let j=-2;j<=2;j++)stroke(h,m,[[j*.06,.05,.02],[j*.12,-.12,.04],[j*.16,-.26+Math.abs(j)*.025,.06],[j*.16+.045,-.19+Math.abs(j)*.025,.08]],.058,.016,1,'metal')
   }else if(type==='anchor'){
    ring(h,m,0,.23,0,.082,.028);line(h,m,[[0,.17,0],[0,-.21,0]],.036);
    line(h,m,[[-.15,.08,0],[.15,.08,0]],.03);
    stroke(h,m,[[-.25,-.06,0],[-.15,-.23,0],[0,-.26,0],[.16,-.22,0],[.25,-.06,0]],.038,.03,1,'metal')
   }else if(type==='shell'){
    for(let j=-3;j<=3;j++)ball(h,m,j*.056,.02-Math.abs(j)*.014,0,.055,.25-Math.abs(j)*.026,.05,'metal',-j*.24);
    jewel(h,p.accent,0,-.12,.05,.09,.11,.065)
   }else{
    ring(h,m,0,0,0,.24,.035);jewel(h,p.accent,0,0,.055,.13,.19,.085)
   }
   return h
  }
  const root=group(null,'root'),body=group(root,'body',0,.66,0),head=group(body,'head',0,.84,0);
  if(game){
   CaptainLite.build(root,body,head,p,kind,a,{T,group,mesh,ball,surface,interp});
  }else{
  // Tailored coat, shirt, vest and collar.
  const coatRows=[[-.145,.284,.189,-.006],[-.12,.28,.19,-.003],[-.10,.274,.188,0],[.04,.242,.171,0],[.20,.248,.169,0],[.38,.312,.195,0],[.46,.266,.164,0],[.51,.113,.12,0]];
  surface(body,p.coat,72,48,(u,v)=>{
   const [y,w,d,z]=interp(coatRows,v),t=u*2*pi,
    fold=1+.028*S(pi*v)**2*(.65*S(t*7+v*5)+.35*S(t*11-v*4));
   return [w*S(t)*fold,y,z+d*C(t)*fold]
  });
  // Open-front coat tails expose the trousers and sweep behind the knees.
  for(const side of [-1,1]){
   function tail(u,v){
    const t=side*(.69+u*2.34),r=.249+v*.155,back=(1-C(t))*.5;
    return [r*S(t),.065-v*(.23+.25*back),r*C(t)-v*.084];
   }
   surface(body,p.coat,32,18,tail);
   const edge=[];for(let j=0;j<=14;j++)edge.push(tail(0,j/14));
   line(body,p.trim,edge,.009);
   const hem=[];for(let j=0;j<=32;j++)hem.push(tail(j/32,1));
   line(body,p.trim,hem,.008);
  }
  loft(body,cream,[[.08,.085,.045,.145],[.23,.13,.06,.15],[.43,.15,.052,.134],[.49,.112,.06,.09]]);
  for(let j=0;j<4;j++)ball(body,white,0,.28+j*.046,.201,.066,.034,.023);
  loft(body,leather,[[-.003,.253,.183,0],[.018,.259,.19,0],[.102,.254,.186,0],[.122,.242,.175,0]]);
  ball(body,p.trim,0,.061,.204,.098,.071,.032,'metal');ball(body,p.dark,0,.061,.231,.062,.043,.017);
  jewel(body,p.accent,0,.061,.251,.031,.039,.019);
  for(const s of [-1,1]){
   const lap=[[s*.066,.17,.186],[s*.102,.32,.199],[s*.20,.477,.139],[s*.263,.45,.11],[s*.173,.30,.185]];
   const inside=[[.066,.17,.19],[.091,.26,.204],[.132,.38,.187],[.20,.477,.139]],
    outside=[[.067,.17,.19],[.173,.30,.185],[.23,.40,.15],[.263,.45,.11]];
   surface(body,p.dark,12,28,(u,v)=>{
    const a=interp(inside,v),b=interp(outside,v);
    return [s*(a[0]*(1-u)+b[0]*u),a[1]*(1-u)+b[1]*u,a[2]*(1-u)+b[2]*u+.012*S(pi*u)*S(pi*v)]
   });
   line(body,p.trim,[lap[0],lap[1],lap[2],lap[3]],.014);
   line(body,p.trim,[[s*.10,-.279,.158],[s*.12,-.17,.176],[s*.08,.045,.173]],.009);
   for(let j=0;j<4;j++){
    ball(body,p.trim,s*(.125+j*.018),.13+j*.067,.183-j*.006,.021,.021,.013,'metal');
    ball(body,0xffe9a5,s*(.125+j*.018)-.004,.137+j*.067,.195-j*.006,.006,.006,.004,'eye')
   }
   line(body,p.trim,[[s*.19,-.079,.151],[s*.27,-.064,.12]],.008);
   for(let j=0;j<7;j++)ball(body,p.trim,s*(.118+j*.018),-.218+j*.004,.17-j*.009,.006,.006,.006,'metal')
  }
  // Embroidered scrollwork follows the coat seams.
  for(const side of [-1,1]){
   for(let j=0;j<3;j++){
    let y=.15+j*.075,x=side*(.195+j*.009);
    line(body,p.trim,[[x,y,.155],[x+side*.025,y+.018,.143],[x+side*.02,y+.039,.143],[x+side*.006,y+.042,.151]],.004);
   }
  }
  // Folded scarf ends trail behind the shoulders.
  if(!gold&&!oct){
   for(const s of [-1,1]){
    stroke(body,p.accent,[[s*.055,.49,-.13],[s*.10,.43,-.23],[s*.14,.29,-.27],[s*.20,.21,-.30]],.050,.024,.34,'cloth');
    line(body,p.trim,[[s*.055,.48,-.16],[s*.10,.42,-.25],[s*.14,.29,-.29],[s*.20,.21,-.31]],.004)
   }
  }
  // Braided shoulder cords and inset buttons.
  for(const s of [-1,1]){
   for(let j=0;j<2;j++){
    const pts=[];
    for(let k=0;k<=20;k++){
     const u=k/20,phase=u*8*pi+j*pi;
     pts.push([s*(.25-.105*u+.008*C(phase)),.425-.19*u-.026*S(pi*u),.137+.071*u+.008*S(phase)])
    }
    stroke(body,j?p.trim:0xd5902f,pts,.008,.007,1,'metal')
   }
  }
  stroke(body,leather,[[-.25,.46,.108],[-.15,.36,.205],[.02,.21,.209],[.22,.106,.135]],.042,.036);
  line(body,p.trim,[[-.245,.463,.149],[-.148,.365,.24],[.02,.215,.244],[.22,.11,.162]],.005);
  // A raised collar has a lower opening at the front.
  surface(body,p.dark,64,12,(u,v)=>{
   let t=u*2*pi,back=(1-C(t))*.5,rad=.155+v*(.035+back*.075);
   return [rad*S(t),.43+v*(.086+back*.19),rad*C(t)-.018]
  });
  let collar=[];for(let i=0;i<=64;i++){let t=i*2*pi/64,b=(1-C(t))*.5,r=.19+b*.075;collar.push([r*S(t),.516+b*.19,r*C(t)-.018])}
  line(body,p.trim,collar,.013);
  loft(body,p.accent,[[.444,.151,.15,0],[.482,.171,.159,0],[.518,.142,.14,0]]);
  if(gold||ghost||abyss||sea){
   surface(body,gold?p.dark:p.coat,48,14,(u,v)=>{
    const t=pi*.48+u*pi*1.04,r=.25+v*(gold?.24:.17);
    return [r*S(t),.43-v*(.90+.13*S(t*3)),r*C(t)-.07-v*.13]
   });
  }
  const limbs=Tailor3D.limbs(root,body,p,{T,group,ball,loft,surface,interp,stroke,line,jewel});
  // Character-specific head shapes and hair.
  const hairShade=ghost?0x218f9e:abyss?0x161d51:sea?0xa79fb6:gold?0xaaa5c6:oct?0x59218b:0x261b2c;
  const hairLight=ghost?0x82f8df:abyss?0x5466b1:sea||gold?0xffe9e0:oct?0xc064ea:0x99504b;
  const portraitTools={T,group,mesh,ball,jewel,ring,surface,interp,loft,stroke,line,panel,material,vertexMat};
  if(!gold&&!oct)Portrait3D.face(head,p,portraitTools,kind,game);
  if(oct)Portrait3D.octopus(head,p,portraitTools);
  if(gold){
   // A sculpted ridged mask with dark recessed-looking eye slots.
   const rows=[[-.337,.016,.332],[-.266,.10,.345],[-.175,.197,.337],[-.038,.252,.323],[.082,.263,.308],[.19,.211,.271],[.235,.094,.208]];
   surface(head,p.trim,48,48,(u,v)=>{
    const [y,w,z]=interp(rows,v),x=(u*2-1)*w,r=Math.abs(u*2-1);
    return [x,y,z-.119*Math.pow(r,1.65)+.047*Math.pow(1-r,4)]
   },'metal');
   for(const s of [-1,1]){
    const pts=[[s*.047,.028,.361],[s*.13,.068,.332],[s*.222,.073,.265],[s*.181,.012,.298],[s*.09,-.008,.34]];
    panel(head,ink,pts,'eye');line(head,0xffd777,[...pts,pts[0]],.009);
    line(head,0xc88721,[[s*.222,-.015,.247],[s*.168,-.131,.292],[s*.074,-.251,.322]],.009);
    for(let j=0;j<4;j++)ball(head,0xffdf83,s*(.17-j*.023),-.12-j*.026,.30+j*.01,.008,.008,.007,'metal')
   }
   line(head,0xffdf85,[[0,.2,.288],[0,.02,.373],[0,-.13,.383],[0,-.315,.354]],.012)
  }
  const locks=group(head,'locks');moving.add(locks);
  Portrait3D.hair(head,locks,p,portraitTools,kind);
  const beard=group(head,'beard',0,-.19,.218);moving.add(beard);
  if(ghost||sea||oct){
   const n=oct?7:ghost?7:5;
   for(let j=0;j<n;j++){
    const x=(j-(n-1)/2)/((n-1)/2),sign=x<0?-1:1;
    const strand=group(beard,'',x*.238,0,0);moving.add(strand);
    let pts;
    if(oct){
     const dx=sign*(.105+Math.abs(x)*.08),len=.34-.055*Math.abs(x);
     pts=[[0,.045,.013],[dx*.10,-.07,.12],[dx*.38,-len*.56,.17],
       [dx*.9,-len*.9,.16],[dx*1.52,-len*.96,.13],[dx*1.75,-len*.76,.11],
       [dx*1.53,-len*.61,.105]];
     stroke(strand,j%2?p.skin:0x8831ad,pts,.076,.009,.95,'hair');
     const curve=new T.CatmullRomCurve3(pts.map(q=>new V(...q)));
     for(let k=0;k<4;k++){
      const f=.17+k*.15,q=curve.getPointAt(f),r=.076*(1-f)+.009*f;
      ball(strand,0x742b9e,q.x,q.y,q.z+r*.86,.022-k*.002,.020-k*.002,.009,'hair');
      ring(strand,0xe685d4,q.x,q.y,q.z+r*.88+.008,.016-k*.0015,.004)
     }
    }else{
     const len=(ghost?.41:.205)*(1-.39*Math.abs(x));
     const dx=ghost?.14:.045;
     pts=[[0,.036,.006],[sign*dx*.22,-len*.26,.082],[sign*dx*.72,-len*.60,.102],
       [sign*dx,-len*.89,.065],[sign*dx*1.28,-len*.91,.038],[sign*dx*1.36,-len*.77,.031]];
     lock(strand,p.hair,pts,ghost?.085:.058,.59);
     stroke(strand,hairLight,pts.map(q=>[q[0]-.013,q[1]+.008,q[2]+.036]),.012,.001,.65,'hair');
    }
   }
   if(!oct)for(const s of [-1,1]){
    stroke(head,p.hair,[[0,-.168,.331],[s*.094,-.181,.321],[s*.20,-.216,.257],[s*.273,-.157,.23]],.051,.008,.76,'hair');
    stroke(head,hairLight,[[s*.012,-.157,.362],[s*.101,-.176,.354],[s*.2,-.197,.286]],.009,.002,1,'hair')
   }
  }
  // Tricorn with a curved felt crown, rolled rim and continuous gold piping.
  const hat=group(head,'hat',0,.18,0);hat.rotation.z=id===0?-.115:abyss?.1:0;
  loft(hat,p.dark,[[0,.345,.329,0],[.13,.354,.33,0],[.25,.313,.299,-.006],[.32,.222,.231,-.008],[.345,.05,.063,-.01]]);
  // Separate folded front and rear panels give the tricorn a broad, continuous silhouette.
  Tailor3D.hatBrim(hat,p,portraitTools,kind);
  // Curved seams follow the crown over its top.
  for(let j=0;j<6;j++){
   const t=j*2*pi/6;
   line(hat,p.coat,[[.347*S(t),.07,.33*C(t)],[.34*S(t),.19,.315*C(t)],
    [.27*S(t),.29,.25*C(t)-.006],[.08*S(t),.343,.08*C(t)-.01]],.005,'cloth')
  }
  crest(hat,ghost||oct?'octopus':abyss?'anchor':sea?'shell':'gem',0,.172,.644,ghost||oct?.27:.30);
  if(gold){
   for(let j=-2;j<=2;j++){
    let x=j*.112,y=.34-Math.abs(j)*.033,z=.26-Math.abs(j)*.033;
    jewel(hat,p.trim,x,y+.063,z,.052,.115-Math.abs(j)*.018,.039,-j*.21)
   }
  }
  if(sea){
   crest(hat,'shell',0,.338,.44,.48);
   for(let j=-4;j<=4;j++)ball(hat,white,j*.038,.165-.018*Math.abs(j),.52,.017,.017,.017,'metal')
  }
  if(abyss){
   // Silver branching coral and a large turquoise plume.
   for(let j=0;j<4;j++){
    let x=-.19+j*.115;
    stroke(hat,p.trim,[[x,.13,.545],[x-.035,.23,.55],[x-.07,.30+j*.012,.53],[x-.12,.34+j*.014,.51]],.015,.004,1,'metal');
    ball(hat,white,x-.12,.34+j*.014,.51,.019,.019,.019,'metal');
    stroke(hat,p.trim,[[x-.04,.23,.55],[x+.01,.28,.54],[x+.025,.31,.52]],.012,.003,1,'metal')
   }
   const plume=group(hat,'',-.32,.15,.075);
   stroke(plume,p.accent,[[0,0,0],[-.09,.18,.015],[-.22,.30,.02],[-.39,.34,0],[-.47,.29,-.02]],.12,.002,.57,'hair');
   line(plume,p.trim,[[0,0,.045],[-.09,.18,.05],[-.22,.30,.046],[-.42,.32,.014]],.007);
   for(let j=0;j<6;j++){
    let x=-.055-j*.049,y=.11+j*.038;
    stroke(plume,0x8af4de,[[x,y,.043],[x-.049,y+.055,.035],[x-.083,y+.069,.015]],.012,.001,.7,'hair')
   }
  }else if(!ghost&&!oct){
   const plume=group(hat,'plume',-.32,.16,.07);plume.rotation.z=.15;
   stroke(plume,p.accent,[[0,0,0],[-.12,.17,0],[-.28,.28,-.015],[-.40,.29,-.04]],.088,.003,.45,'hair');
   line(plume,p.trim,[[0,0,.027],[-.13,.17,.028],[-.28,.27,.006],[-.39,.29,-.03]],.008);
   for(let j=0;j<5;j++){
    let x=-.075-j*.046,y=.11+j*.035;
    stroke(plume,p.accent,[[x,y,.014],[x-.042,y+.054,.008],[x-.075,y+.067,-.01]],.018,.001,.7,'hair')
   }
  }
  // Fur mantle, scaled sea mantle and underwater collar are unique to rare captains.
  if(gold||sea||abyss){
   const mantle=group(body,'mantle');
   for(const s of [-1,1]){
    ball(mantle,gold?0xd6c2c4:p.dark,s*.24,.39,-.005,.178,.126,.212,'hair',s*.2);
    for(let j=0;j<12;j++){
     let t=j/11*pi,xx=s*(.15+.20*S(t)),zz=.19*C(t)-.015,yy=.39-.04*S(t);
     if(gold){
      ball(mantle,j%3?0xe8d3cd:0xc9acb7,xx,yy,zz,.054,.09,.056,'hair',s*.45);
      if(j%3===0)ball(mantle,0x59334e,xx+s*.025,yy+.054,zz+.025,.022,.017,.021,'hair')
      stroke(mantle,j%3?0xead3d0:0xb9a0ab,[[xx,yy+.06,zz],[xx+s*.032,yy-.01,zz+.035],[xx+s*.058,yy-.082,zz+.045]],.042,.002,.7,'hair')
     }else if(sea){
      for(let k=0;k<3;k++)ball(mantle,k===1?p.accent:0x258fa1,xx+s*k*.023,yy+.032-k*.041,zz,.042,.036,.033,'metal',s*.3)
     }else ball(mantle,p.trim,xx,yy,zz,.026,.055,.028,'metal',s*.3)
    }
   }
   if(sea||abyss){
    crest(body,sea?'shell':'anchor',0,.365,.223,sea?.21:.18);
    if(abyss){let b=ring(body,p.trim,0,.47,-.018,.21,.028);b.rotation.x=pi/2}
   }
   if(gold||sea)for(const s of [-1,1]){
    let points=[];for(let j=0;j<11;j++){let t=j/10;points.push([s*(.25-.17*t),.39-.16*S(t*pi),.16+.075*S(t*pi)])}
    for(const q of points)ball(body,p.trim,...q,.014,.014,.014,'metal')
   }
  }
  // Raised seams and a small embroidered motif on the back of each coat.
  for(const s of [-1,1]){
   line(body,p.trim,[[s*.08,.48,-.118],[s*.19,.43,-.157],[s*.26,.30,-.143],[s*.21,.12,-.112]],.006);
   for(let j=0;j<5;j++){
    const y=.15+j*.049;
    ball(body,p.trim,s*(.184+j*.012),y,-.14-j*.003,.006,.008,.006,'metal')
   }
   for(let j=0;j<3;j++){
    const y=-.18+j*.059;
    line(body,p.trim,[[s*.12,y,-.183],[s*.18,y-.018,-.16],[s*.23,y+.005,-.127]],.004)
   }
  }
  const base=game?null:group(root,'base',0,-.004,0);
  if(base){
   base.rotation.x=.156;
   loft(base,leather,[[-.115,.855,.855,0],[-.081,.902,.902,0],[0,.902,.902,0],[0,.001,.001,0]]);
   loft(base,p.trim,[[-.059,.912,.912,0],[-.024,.912,.912,0],[.005,.886,.886,0],[.005,.854,.854,0]],'metal');
   for(let j=0;j<16;j++){
    const q=group(base,'');q.rotation.y=j*pi/8;
    jewel(q,p.trim,0,.012,.545,j%2?.028:.067,.009,j%2?.12:.279)
   }
   ball(base,ink,0,.018,0,.41,.013,.312)
  }
  if(a[1]){const b=group(body,'',0,.24,-.3);b.rotation.y=pi;Rally.bag(b,a[1].v,a[1].id)}
  if(!game){
   const pick=toolShape(a[9]?[9,1,10,15][a[9].v]:0,true);
   const hand=limbs[0]; // Attach to the forearm in the cloned rig below.
   const holder=body.getObjectByName('fore-1');holder.add(pick);pick.name='pick';
   pick.position.set(0,-.255,.025);pick.scale.setScalar(.39);pick.rotation.set(0,-.39,2.62)
  }
  const pet=!game&&a[2]?group(root,'pet',.643,.51,0):null,v=a[2]?.v;
  if(pet){
   moving.add(pet);Companion3D.build(pet,v,!!a[2].w,p,{T,group,mesh,ball,ring,stroke,line,jewel,surface})
  }
  const coin=group(root,'coin',-.58,1.27,.16);moving.add(coin);
  ball(coin,p.trim,0,0,0,.095,.095,.023,'metal');ring(coin,p.dark,0,0,.022,.061,.008);
  } // End of the high-detail wardrobe model.
  // Combine rigid meshes by material within each joint. Animated joints remain independent.
  function batch(g){
   for(const c of [...g.children])if(c.isGroup)batch(c);
   const by=new Map();
   for(const m of [...g.children]){
    if(!m.isMesh||!ownGeo.has(m.geometry)||!ownMat.has(m.material))continue;
    if(!by.has(m.material))by.set(m.material,[]);by.get(m.material).push(m)
   }
   for(const [mat,arr] of by){
    if(arr.length<2)continue;
    const pos=[],norm=[],idx=[],uv=[],col=[],q=new V();
    for(const m of arr){
     m.updateMatrix();const nmat=new T.Matrix3().getNormalMatrix(m.matrix),geo=m.geometry,off=pos.length/3;
     for(let i=0;i<geo.attributes.position.count;i++){
      q.fromBufferAttribute(geo.attributes.position,i).applyMatrix4(m.matrix);pos.push(q.x,q.y,q.z);
      q.fromBufferAttribute(geo.attributes.normal,i).applyNormalMatrix(nmat);norm.push(q.x,q.y,q.z);
      const tex=geo.attributes.uv;uv.push(tex?tex.getX(i):q.x,tex?tex.getY(i):q.y);
      if(mat.vertexColors){const c=geo.attributes.color;col.push(c?c.getX(i):1,c?c.getY(i):1,c?c.getZ(i):1)}
     }
     if(geo.index)for(const j of geo.index.array)idx.push(off+j);else for(let j=0;j<geo.attributes.position.count;j++)idx.push(off+j);
     g.remove(m)
    }
    const geo=new T.BufferGeometry();geo.setIndex(idx);geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('normal',new T.Float32BufferAttribute(norm,3));if(mat.vertexColors)geo.setAttribute('color',new T.Float32BufferAttribute(col,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));ownGeo.add(geo);g.add(new T.Mesh(geo,mat))
   }
  }
  batch(root);
  const used=new Set();root.traverse(m=>{if(m.isMesh)used.add(m.geometry)});
  for(const geo of ownGeo)if(!used.has(geo)){geo.dispose();ownGeo.delete(geo)}
  return {root,refs:0,release(){ownGeo.forEach(g=>g.dispose());ownMat.forEach(m=>m.dispose())}}
 }
 function rig(a,options={}){
  const game=!!options.game,key=[game,...[0,1,2,9].map(i=>a[i]?.id??-1)].join('/');
  let tpl=cache.get(key);
  if(!tpl){tpl=make(a,game);cache.set(key,tpl)}else{cache.delete(key);cache.set(key,tpl)}
  tpl.refs++;
  // Keep a small studio cache and a larger cache of shared match rigs.
  for(const mode of [false,true]){
   const prefix=String(mode)+',',limit=mode?24:3;
   let count=0;for(const k of cache.keys())if(k.startsWith(prefix))count++;
   for(const [k,v] of cache)if(count>limit&&k.startsWith(prefix)&&!v.refs){v.release();cache.delete(k);count--}
  }
  const root=tpl.root.clone(true),get=n=>root.getObjectByName(n),body=get('body'),head=get('head'),hat=get('hat'),coin=get('coin'),pet=get('pet'),pick=get('pick'),
   eyes=[get('eye-1'),get('eye1')].filter(Boolean),beard=get('beard'),locks=get('locks'),
   limbs=[-1,1].map(k=>({k,leg:get('leg'+k),shin:get('shin'+k),arm:get('arm'+k),fore:get('fore'+k)}));
  let until=-1,next=0,act=0,prev=0,stride=0,run=0,lift=0,disposed=false,blinkOffset=Math.random()*4.1;
  const down=new V(0,-1,0),aim=new V(),bend=new V(),seg=new V();
  function reach({arm,fore,k},x,y,z){
   aim.set(x,y,z).sub(arm.position);const d=Math.min(.509,aim.length());aim.normalize();
   bend.set(k*.72,-1,-.38).addScaledVector(aim,-bend.dot(aim)).normalize().multiplyScalar(Math.sqrt(.255**2-d*d*.25));
   seg.copy(aim).multiplyScalar(d*.5).add(bend).normalize();arm.quaternion.setFromUnitVectors(down,seg);
   seg.copy(aim).multiplyScalar(d*.5).sub(bend).normalize();
   fore.quaternion.copy(arm.quaternion).invert().multiply(new T.Quaternion().setFromUnitVectors(down,seg))
  }
  function react(t,e){until=t+2.1;next=t+8+Math.random()*5;act=e??4}
  function grip(gl,weight){
   gl.updateWorldMatrix(true,false);body.updateWorldMatrix(true,false);
   for(const l of limbs){
    const q=new V(l.k*.45,-1.6,.2).applyMatrix4(gl.matrixWorld);body.worldToLocal(q);
    const a=l.arm.quaternion.clone(),f=l.fore.quaternion.clone();
    reach(l,q.x,q.y,q.z);l.arm.quaternion.slerp(a,1-weight);l.fore.quaternion.slerp(f,1-weight)
   }
  }
  return {root,body,head,pet,limbs,react,grip,dispose(){if(!disposed){disposed=true;tpl.refs--}},
   pose(t,speed=0,emo=-1,air=false,carry=false,jump=0){
    const dt=Math.min(.08,Math.max(0,t-prev));prev=t;
    run+=((emo===1?1:speed)-run)*(1-Math.exp(-dt*14));lift+=((air||jump?1:0)-lift)*(1-Math.exp(-dt*16));
    stride+=dt*(6+run*5);let wave=S(stride),ground=run*(1-lift),bounce=Math.abs(wave)*ground;
    if(!game&&!next)next=t+13;
    if(!game&&t>next)react(t,Math.random()<.5?4:0);
    const e=emo>=0?emo:act,f=emo>=0?1:Math.max(0,Math.min(1,(until-t)*3,(t-until+2.1)*3)),dance=e===1?f:0;
    body.position.y=.661+S(t*3)*.01+bounce*.042-.03*lift;
    body.rotation.set(.16*ground-.09*lift,.18*wave*ground+(e===3?f*.48*S(t*6):0),.035*wave*ground+.02*S(t*1.8)+dance*.16*S(t*8));
    head.rotation.set(-body.rotation.x*.72+.025*S(t*3.2),-body.rotation.y*.6+.13*S(t*1.2)+(e===4?-.43*f:0),-body.rotation.z*.52+(e===2?f*.12*S(t*16):0));
    for(const l of limbs){
     const {k,leg,shin,arm,fore}=l;
     leg.position.y=.665+bounce*.024;
     leg.rotation.set(wave*ground*k*.81-.14*ground-lift*(.46+.29*k),0,0);
     shin.rotation.set(ground*(.13+Math.max(0,-C(stride)*k)*1.06)+lift*(.66-.19*k),0,0);
     if(carry&&!air){reach(l,k<0?-.106:.012,k<0?.253:.329,k<0?.255:.38);continue}
     arm.rotation.set(air?-2.82:.04-wave*ground*k*.78-lift*.62-(e===0&&k>0?f*2.1:0),0,k*(.15+.06*ground+.39*lift+dance*(1.1+.2*S(t*8))));
     fore.rotation.set(air?-.14:-.29-.62*ground-(e===4&&k<0?f*.79:0),0,e===0?f*.31*S(t*14):0)
    }
    for(const eye of eyes)eye.scale.y=(a[0]?.id===2?.88:1)*Math.max(.045,Math.min(1,Math.abs((t+blinkOffset)%4.1-2)*20));
    hat.rotation.x=.025*S(t*2);locks.rotation.z=.018*S(t*2.5);beard.rotation.z=.023*S(t*3);
    coin.visible=!game&&e===4&&f>.15;coin.position.y=1.27+.35*Math.abs(S((until-t)*pi));coin.rotation.y=t*9;
    if(pick)pick.visible=!coin.visible;
    if(pet){pet.position.set(game?.757:.643,(a[2]?.v===0?.95:a[2]?.v===2?.55:.25)+.035*S(t*4)+f*.09,game?-.52:0);pet.rotation.y=-.3+.22*S(t*2)}
   }
  }
 }
 return rig
})();
function sculpt(a,options){return CaptainStudio(a,options)}
