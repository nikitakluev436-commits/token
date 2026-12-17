// Match meshes share the wardrobe silhouette and skeleton, with fewer surfaces.
const CaptainLite=(()=>{
 function build(root,body,head,p,kind,a,h){
  const {T,group,mesh,ball,surface,interp}=h,pi=Math.PI,S=Math.sin,C=Math.cos,V=T.Vector3;
  const small=new T.SphereGeometry(1,12,8),cube=new T.BoxGeometry(1,1,1);
  function b(g,c,x,y,z,w,hh=w,d=w,f='cloth',tilt=0){return ball(g,c,x,y,z,w,hh,d,f,tilt,small)}
  function box(g,c,x,y,z,w,hh,d,f='cloth'){
   const m=mesh(g,cube,c,x,y,z,f);m.scale.set(w,hh,d);return m
  }
  function loft(g,c,rows,f='cloth',n=18){
   return surface(g,c,n,(rows.length-1)*2,(u,v)=>{
    const [y,w,d,z=0]=interp(rows,v),t=u*2*pi;return [w*S(t),y,z+d*C(t)]
   },f)
  }
  function sweep(g,c,pts,w,d,f='hair'){
   const curve=new T.CatmullRomCurve3(pts.map(q=>new V(...q)));
   return surface(g,c,8,10,(u,v)=>{
    const q=curve.getPointAt(v),t=curve.getTangentAt(v),n=new V(q.x,(q.y-.03)*.4,q.z+.035);
    n.addScaledVector(t,-n.dot(t)).normalize();if(n.lengthSq()<.01)n.set(0,0,1);
    const side=new V().crossVectors(t,n).normalize(),r=w*Math.pow(Math.max(.0001,S(pi*(.16+.84*v))),.72);
    q.addScaledVector(side,r*C(u*2*pi)).addScaledVector(n,r*d*S(u*2*pi));return q.toArray()
   },f)
  }
  loft(body,p.coat,[[-.15,.285,.19,0],[.05,.245,.172,0],[.22,.26,.18,0],[.39,.31,.19,0],[.5,.11,.12,0]]);
  for(const s of [-1,1]){
   surface(body,p.coat,16,5,(u,v)=>{
    const t=s*(.70+u*2.40),r=.25+.15*v,back=(1-C(t))*.5;
    return [r*S(t),.06-v*(.23+.25*back),r*C(t)-.084*v]
   });
   // Folded lapels and trim.
   surface(body,p.dark,8,4,(u,v)=>[
    s*(.065+.15*u+.05*v*S(pi*u)),.18+.28*u-.025*v,.188-.048*u+.018*S(pi*v)
   ]);
   sweep(body,p.trim,[[s*.068,.18,.19],[s*.12,.34,.202],[s*.20,.47,.14]],.014,.65,'metal');
   for(let j=0;j<3;j++)b(body,p.trim,s*(.13+j*.018),.16+j*.083,.182-j*.006,.021,.021,.012,'metal')
  }
  loft(body,0xffe4b1,[[.10,.07,.045,.145],[.29,.12,.052,.151],[.48,.10,.05,.10]]);
  loft(body,0x603348,[[-.005,.25,.183,0],[.035,.26,.19,0],[.12,.244,.177,0]]);
  b(body,p.trim,0,.062,.208,.088,.061,.025,'metal');b(body,p.accent,0,.062,.23,.044,.035,.012,'metal');
  loft(body,p.dark,[[.43,.16,.15,0],[.53,.19,.18,-.025],[.63,.23,.22,-.04]]);
  loft(body,p.accent,[[.44,.15,.15,0],[.49,.17,.16,0],[.52,.14,.14,0]]);
  sweep(body,0x603348,[[-.25,.46,.11],[-.13,.34,.20],[.03,.20,.21],[.22,.10,.14]],.04,.72,'cloth');
  if(!['octopus','gold'].includes(kind))for(const s of [-1,1])
   sweep(body,p.accent,[[s*.05,.49,-.13],[s*.10,.43,-.24],[s*.19,.23,-.30]],.05,.34,'cloth');
  for(const s of [-1,1]){
   const leg=group(root,'leg'+s,s*.144,.665,0),shin=group(leg,'shin'+s,0,-.30,0);
   loft(leg,p.dark,[[-.32,.09,.09,0],[-.19,.12,.13,0],[-.04,.13,.145,0],[.03,.12,.13,0]],'cloth',14);
   loft(shin,0x392638,[[-.35,.12,.19,.06],[-.29,.13,.20,.06],[-.18,.11,.12,0],[-.03,.11,.11,0],[.02,.10,.10,0]],'cloth',14);
   loft(shin,0x222338,[[-.365,.12,.19,.06],[-.34,.14,.21,.06],[-.32,.13,.20,.06]],'cloth',14);
   loft(shin,0x603348,[[-.12,.12,.12,0],[-.10,.14,.14,0],[.03,.12,.12,0]],'cloth',14);
   loft(shin,p.trim,[[-.09,.142,.142,0],[-.074,.142,.142,0]],'metal',14);
   const arm=group(body,'arm'+s,s*.291,.391,0),fore=group(arm,'fore'+s,0,-.255,0);
   loft(arm,p.coat,[[-.27,.07,.07,0],[-.16,.092,.094,0],[-.04,.11,.115,0],[.06,.075,.085,0]],'cloth',14);
   b(arm,p.dark,0,.026,0,.144,.075,.16);
   loft(arm,p.trim,[[-.02,.14,.15,0],[.018,.15,.16,0]],'metal',14);
   loft(fore,p.coat,[[-.25,.065,.07,0],[-.12,.088,.09,0],[.02,.071,.072,0]],'cloth',14);
   loft(fore,0x603348,[[-.25,.088,.09,0],[-.15,.108,.11,0]],'cloth',14);
   loft(fore,p.trim,[[-.17,.109,.11,0],[-.155,.109,.11,0]],'metal',14);
   b(fore,0x603348,0,-.278,.008,.069,.091,.074);
  }
  const hat=group(head,'hat',0,.18,0);hat.rotation.z=a[0]?.id===0?-.115:0;
  loft(hat,p.dark,[[0,.345,.329,0],[.14,.35,.33,0],[.27,.29,.27,-.006],[.34,.06,.06,-.01]],'cloth',20);
  function brim(u,v,under=0){
   const t=u*2*pi,front=Math.pow(Math.max(0,C(t)),8),lobe=.5+.5*C(3*t),r=.91+.09*C(3*t),
    edge=.105+.125*lobe-.07*front+.13*front*Math.exp(-Math.pow((Math.abs(S(t))-.34)/.22,2));
   return [(.307*(1-v)+.635*r*v)*S(t),.018+(edge-.018)*v*v-under,(.30*(1-v)+.635*r*v)*C(t)]
  }
  surface(hat,p.coat,40,5,(u,v)=>brim(u,v),'cloth');
  surface(hat,p.trim,40,2,(u,v)=>brim(u,.94+v*.06,.003),'metal');
  loft(hat,0x603348,[[.012,.35,.34,0],[.06,.36,.345,0]],'cloth',20);
  b(hat,p.trim,0,.17,.63,.067,.076,.018,'metal');
  b(hat,p.accent,0,.17,.646,.031,.043,.012,'metal');
  if(!['ghost','octopus'].includes(kind)){
   sweep(hat,p.accent,[[-.32,.16,.07],[-.48,.33,.05],[-.72,.46,.03]],.09,.45,'hair')
  }
  const locks=group(head,'locks');
  b(head,p.hair,0,.02,-.115,.323,.317,.255,'hair');
  for(let j=0;j<7;j++){
   const t=.92+j*4.4/6,s=S(t),c=C(t),len=kind==='ghost'||kind==='abyss'?.46:kind==='gold'?.43:.28;
   sweep(locks,p.hair,[[s*.20,.20,c*.17-.035],[s*.31,.06,c*.28-.035],[s*.37,-len*.8,c*.28-.06]],.082,.63)
  }
  if(kind!=='octopus')for(let j=0;j<4;j++){
   const x=-.24+j*.13;
   sweep(locks,p.hair,[[x-.03,.23,.15],[x,.23,.23],[x+.06,.16,.28],[x+.08,.13,.26]],.072,.52)
  }
  if(kind==='gold'){
   surface(head,p.trim,20,16,(u,v)=>{
    const t=2*u-1,y=-.32+v*.54,w=.025+.23*Math.sin(pi*v*.82);
    return [t*w,y,.355-.11*Math.pow(Math.abs(t),1.6)-.045*(1-v)]
   },'metal');
   for(const s of [-1,1])b(head,0x27243a,s*.13,.033,.323,.091,.030,.012,'eye',s*.17)
  }else{
   loft(head,p.skin,[[-.34,.045,.06,.06],[-.29,.17,.18,.04],[-.18,.25,.25,.01],[-.035,.29,.28,-.006],[.13,.27,.26,-.014],[.24,.16,.16,-.02],[.27,.01,.01,-.02]],'face',24);
   if(kind!=='octopus'){
    b(head,p.skin,0,-.13,.297,.047,.066,.061,'face');
    b(head,p.skin,0,-.15,.33,.052,.034,.036,'face');
    b(head,0xab5849,0,-.222,.273,.075,.011,.015,'face')
   }
   for(const s of [-1,1]){
    b(head,p.skin,s*.296,-.08,0,.062,.09,.044,'face');
    const eye=group(head,'eye'+s,s*.128,-.038,0);
    b(eye,0xffebcf,0,0,.262,.086,.034,.025,'eye');
    b(eye,kind==='ghost'||kind==='abyss'?0x43dacc:0x9c6033,.002,.001,.281,.029,.028,.012,'eye');
    b(eye,0x182039,.002,.001,.291,.013,.019,.006,'eye');
    b(eye,0xffffff,-.007,.013,.296,.007,.007,.004,'eye');
    b(head,p.hair,s*.133,.055,.274,.108,.023,.032,'hair',s*.14);
   }
  }
  const beard=group(head,'beard',0,-.19,.218);
  if(['ghost','sea','octopus'].includes(kind))for(let j=-2;j<=2;j++){
   const x=j*.081;
   sweep(beard,p.hair,[[x,.035,.01],[x*1.12,-.08,.10],[x*1.25,-(kind==='ghost'?.33:.22),.075],[x*1.35,-(kind==='ghost'?.35:.23),.03]],.061,.8)
  }
  if(a[1]){
   const bag=group(body,'',0,.24,-.30);bag.rotation.y=pi;
   const v=a[1].v,colors=[0x834333,0x147a80,0x67409a,0x694322];
   box(bag,colors[v]||colors[0],0,0,.06,.48,.39,.25);
   b(bag,colors[v]||colors[0],0,.075,.17,.24,.13,.075);
   for(const s of [-1,1])box(bag,p.trim,s*.13,-.02,.24,.038,.27,.022,'metal');
  }
  const pet=a[2]?group(root,'pet',.643,.51,0):null;
  if(pet){
   const v=a[2].v,c=a[2].w?0x32d6c8:[0xe13d35,0x5baa65,0x9941cf,0xe88a38][v];
   b(pet,c,0,0,0,.16,.15,.14);
   if(v===1){b(pet,0x247c62,0,.025,-.068,.17,.115,.16);b(pet,c,0,-.02,.11,.11,.10,.10)}
   if(v===2)for(let j=-2;j<=2;j++)b(pet,c,j*.063,-.12,.06,.043,.075,.06);
   for(const s of [-1,1]){
    b(pet,0xffebcf,s*.065,.018,.14,.043,.055,.024,'eye');
    b(pet,0x282239,s*.065,.018,.159,.025,.037,.014,'eye');
    if(v===0||v===1)b(pet,c,s*.16,-.04,-.03,.065,.083,.105);
    if(v===3)sweep(pet,c,[[s*.10,.08,0],[s*.13,.15,0],[s*.15,.22,-.01]],.053,.72,'hair');
   }
   if(v===0){b(pet,0xe5a53a,0,-.025,.16,.034,.048,.036,'metal');b(pet,0x282239,0,.14,0,.15,.036,.14)}
   if(v===3)b(pet,0x282239,0,-.03,.17,.026,.021,.023,'eye')
  }
  const coin=group(root,'coin',-.58,1.27,.16);
  return {hat,locks,beard,coin,pet}
 }
 return {build}
})();
