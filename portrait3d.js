// Sculpted facial surfaces and swept, shaded hair for the captain rigs.
const Portrait3D=(()=>{
 function face(head,p,h,kind,game){
  const {T,group,ball,ring,surface,interp,stroke,material,vertexMat}=h;
  const pi=Math.PI,S=Math.sin,C=Math.cos,exp=Math.exp,V=T.Vector3;
  const rows=[[-.344,.025,.047,.064],[-.328,.104,.122,.055],[-.286,.176,.184,.039],
   [-.22,.235,.236,.018],[-.135,.274,.267,.003],[-.035,.292,.278,-.006],
   [.07,.286,.275,-.012],[.17,.249,.239,-.017],[.24,.165,.165,-.021],[.275,.003,.004,-.022]];
  const G=(x,y)=>exp(-x*x-y*y);
  function relief(x,y){
   const a=Math.abs(x);
   return .025*G((a-.177)/.077,(y+.132)/.064)
    -.028*G((a-.129)/.071,(y+.035)/.055)
    +.018*G((a-.12)/.103,(y-.038)/.047)
    +.041*G(x/.038,(y+.065)/.123)
    +.050*G(x/.049,(y+.145)/.039)
    +.023*G((a-.048)/.024,(y+.157)/.024)
    +.016*G(x/.092,(y+.217)/.04)
    +.018*G(x/.105,(y+.295)/.04)
  }
  function atY(y){
   let lo=0,hi=1;
   for(let i=0;i<13;i++){const m=(lo+hi)*.5;if(interp(rows,m)[0]<y)lo=m;else hi=m}
   return interp(rows,(lo+hi)*.5)
  }
  function zAt(x,y){
   const [,w,d,z]=atY(y),c=Math.sqrt(Math.max(.001,1-(x/w)**2));
   return z+d*c+c*c*relief(x,y)
  }
  const skin=new T.Color(p.skin).convertSRGBToLinear(),
   warm=new T.Color(kind==='ghost'?0x82e6d4:kind==='abyss'?0x9a91d5:0xe97854).convertSRGBToLinear(),
   shadow=new T.Color(kind==='ghost'?0x25959c:kind==='abyss'?0x29477b:0x9d5143).convertSRGBToLinear();
  surface(head,vertexMat('face'),game?72:100,game?52:76,(u,v)=>{
   const [y,w,d,z]=interp(rows,v),t=u*2*pi,c=C(t),x=w*S(t);
   return [x,y,z+d*c+Math.max(0,c)**2*relief(x,y)]
  },'face',(u,v,[x,y])=>{
   const front=Math.max(0,C(u*2*pi))**2,a=Math.abs(x);
   return skin.clone().lerp(warm,front*(.35*G((a-.18)/.10,(y+.135)/.071)+.29*G(x/.07,(y+.15)/.045)))
    .lerp(shadow,front*(.22*G((a-.13)/.08,(y+.065)/.052)+.13*G(x/.12,(y+.258)/.035)))
  });
  // Cartilage and a recessed inner ear.
  for(const s of [-1,1]){
   const ear=group(head,'',s*.282,-.081,-.006);ear.rotation.z=-s*.20;ear.rotation.y=s*.40;
   ball(ear,p.skin,s*.016,0,0,.065,.096,.042,'face');
   ball(ear,kind==='ghost'?0x329b9c:kind==='abyss'?0x52669b:0xc47760,s*.026,.001,.033,.033,.057,.013,'face');
   stroke(ear,p.skin,[[s*.003,-.059,.035],[s*.052,-.025,.041],[s*.057,.042,.032],[s*.027,.070,.032],[s*.006,.051,.037]],.012,.008,1,'face');
   ring(ear,p.trim,s*.023,-.088,.016,.047,.010);
   ball(ear,p.trim,s*.021,-.065,.037,.016,.019,.013,'metal')
   // Nostril shadows lie on the continuous nose surface.
   const nx=s*.046,ny=-.167;
   const nost=ball(head,kind==='ghost'?0x236e76:kind==='abyss'?0x304473:0x874635,nx,ny,zAt(nx,ny)+.001,.013,.005,.005,'face',s*.20);
   nost.rotation.y=s*.34
  }
  // A gently curved mouth, with a thin parted lip and a softer lower lip.
  const mx=.080,lip=kind==='ghost'?0x4aaca9:kind==='abyss'?0x696aa0:0xad5849;
  const mouthY=t=>-.222+.014*t*t+.0025*t;
  function lipPatch(upper){
   surface(head,lip,36,8,(u,v)=>{
    const t=u*2-1,x=mx*t,fade=Math.pow(Math.max(0,1-t*t),.7),m=mouthY(t),
     y=m+(upper?1:-1)*fade*(.002+v*(upper?.013:.017));
    return [x,y,zAt(x,y)+.002+fade*.009*S(pi*v)]
   },'face')
  }
  lipPatch(true);lipPatch(false);
  surface(head,kind==='ghost'?0x347d81:0x663c3a,36,3,(u,v)=>{
   const t=2*u-1,x=t*mx,fade=1-t*t,y=mouthY(t)+(v-.5)*.005*fade;
   return [x,y,zAt(x,y)+.004]
  },'face');
  // Almond-shaped sclera and curved irises follow the facial surface.
  for(const s of [-1,1]){
   const cx=s*.128,cy=-.038,eye=group(head,'eye'+s,cx,cy,0);
   const baseY=u=>-.046+.018*u+.004*S(pi*u);
   const upper=u=>.037*Math.pow(Math.max(0,S(pi*u)),.78);
   const lower=u=>.026*Math.pow(Math.max(0,S(pi*u)),.83);
   function eyeZ(x,y){
    const u=Math.max(.0001,Math.min(.9999,(s*x-.043)/.176)),b=baseY(u),
     v=Math.max(0,Math.min(1,(y-b+lower(u))/(upper(u)+lower(u))));
    return zAt(x,y)+.006+.020*S(pi*u)*S(pi*v)
   }
   surface(eye,0xffebcf,40,12,(u,v)=>{
    const x=s*(.043+.176*u),y=baseY(u)-lower(u)+(upper(u)+lower(u))*v;
    return [x-cx,y-cy,eyeZ(x,y)]
   },'eye');
   const irisMat=vertexMat('eye'),ic=new T.Color(kind==='ghost'?0x43dacc:kind==='abyss'?0x42c5d3:kind==='sea'?0x4c9cb5:0x9c6033).convertSRGBToLinear(),
    dark=new T.Color(0x29304a).convertSRGBToLinear(),bright=new T.Color(0xf7c36d).convertSRGBToLinear();
   const ix=cx+.002,iy=-.033,rx=.030,ry=.028;
   surface(eye,irisMat,48,10,(u,v)=>{
    const t=u*2*pi,r=Math.max(.0001,v),x=ix+rx*r*C(t),y=iy+ry*r*S(t);
    return [x-cx,y-cy,eyeZ(x,y)+.0016]
   },'eye',(u,v)=>{
    const fibre=.10+.11*Math.cos(u*2*pi*19+v*3)+.07*Math.sin(u*2*pi*31);
    return ic.clone().lerp(bright,Math.max(0,fibre)*(1-v*.6)).lerp(dark,Math.max(0,(v-.79)/.21)*.9)
   });
   surface(eye,0x182039,32,5,(u,v)=>{
    const t=u*2*pi,x=ix+.013*v*C(t),y=iy+.020*v*S(t);
    return [x-cx,y-cy,eyeZ(x,y)+.003]
   },'eye');
   const gx=ix-.009,gy=iy+.012;
   ball(eye,0xfff7e4,gx-cx,gy-cy,eyeZ(gx,gy)+.005,.008,.009,.004,'eye');
   ball(eye,0xffffff,ix+.010-cx,iy-.009-cy,eyeZ(ix+.010,iy-.009)+.004,.0035,.0035,.002,'eye');
   const upperPts=[],lowerPts=[];
   for(let j=0;j<=16;j++){
    const u=j/16,x=s*(.043+.176*u),yu=baseY(u)+upper(u),yl=baseY(u)-lower(u);
    upperPts.push([x-cx,yu-cy,zAt(x,yu)+.008]);
    lowerPts.push([x-cx,yl-cy,zAt(x,yl)+.007])
   }
   stroke(eye,kind==='ghost'?0x278b91:kind==='abyss'?0x303e71:0x58323a,upperPts,.0045,.002,1,'hair');
   stroke(eye,p.skin,lowerPts,.005,.003,1,'face');
   // Tapered, arched brows sit on the brow ridge.
   const browPts=[];
   for(let j=0;j<=16;j++){
    const u=j/16,x=s*(.053+.174*u),y=.026+.031*S(pi*u)+.006*u;
    browPts.push([x,y,zAt(x,y)+.008])
   }
   stroke(head,p.hair,browPts,.014,.004,.72,'hair');
   if(!game)for(let j=0;j<7;j++){
    const u=(j+.7)/8,x=s*(.053+.174*u),y=.026+.031*S(pi*u)+.006*u;
    stroke(head,kind==='ghost'?0x7cddd4:kind==='abyss'?0x6571a4:0x875149,
     [[x-s*.006,y-.005,zAt(x,y)+.017],[x,y+.002,zAt(x,y)+.019],[x+s*.007,y+.006,zAt(x,y)+.014]],.0017,.0007,1,'hair')
   }
   // Small, uneven cheek freckles follow the surface.
   if(kind==='human'||kind==='sea')for(let j=0;j<11;j++){
    const x=s*(.111+(j%5)*.023+(Math.floor(j/5)%2)*.009),
     y=-.115-Math.floor(j/5)*.021+(j%3)*.005,r=.0028+(j%3)*.0006;
    ball(head,0xa15c42,x,y,zAt(x,y)+.001,r,r*.72,.0018,'face')
   }
  }
 }
 function octopus(head,p,h){
  const {T,group,ball,surface,interp,stroke,vertexMat}=h,pi=Math.PI,S=Math.sin,C=Math.cos;
  const rows=[[-.315,.045,.065,.06],[-.26,.18,.18,.04],[-.16,.273,.254,.026],
   [-.02,.316,.285,.012],[.11,.304,.269,0],[.22,.226,.20,-.018],[.30,.004,.004,-.02]];
  const base=new T.Color(p.skin).convertSRGBToLinear(),shade=new T.Color(0x612c91).convertSRGBToLinear(),
   lit=new T.Color(0xe078d4).convertSRGBToLinear();
  surface(head,vertexMat('face'),80,56,(u,v)=>{
   const [y,w,d,z]=interp(rows,v),a=u*2*pi,x=w*S(a),c=C(a),
    brow=.026*Math.exp(-Math.pow((y-.075)/.059,2))*Math.exp(-Math.pow((Math.abs(x)-.13)/.12,2));
   return [x,y,z+d*c+Math.max(0,c)**2*brow]
  },'face',(u,v)=>base.clone().lerp(shade,.22*(1-v)).lerp(lit,.13*Math.max(0,C(u*2*pi))*S(pi*v)));
  for(const s of [-1,1]){
   const eye=group(head,'eye'+s,s*.132,.006,.292);eye.rotation.y=s*.27;eye.rotation.z=s*.19;
   ball(eye,0x4c246e,0,0,0,.105,.052,.027,'eye');
   ball(eye,0xf8bf46,0,0,.016,.091,.039,.022,'eye');
   ball(eye,0x66317a,-s*.006,0,.033,.026,.033,.012,'eye');
   ball(eye,0x241c41,-s*.006,0,.042,.012,.026,.008,'eye');
   ball(eye,0xffe9b3,-.013,.014,.049,.008,.008,.004,'eye');
   stroke(head,p.hair,[[s*.031,.058,.302],[s*.103,.096,.297],[s*.191,.09,.263],[s*.25,.049,.209]],.036,.009,.7,'hair');
   stroke(head,0xc25cde,[[s*.042,.073,.317],[s*.105,.105,.306],[s*.187,.10,.273]],.008,.002,.7,'hair');
   for(let j=0;j<8;j++){
    const x=s*(.18+(j%4)*.026),y=-.073-Math.floor(j/4)*.029+(j%2)*.007,
     z=.026+.26*Math.sqrt(Math.max(.1,1-(x/.313)**2));
    ball(head,0xe187d6,x,y,z,.008,.006,.004,'eye')
   }
  }
 }
 function hair(head,locks,p,h,kind){
  const {T,surface,stroke,vertexMat}=h,pi=Math.PI,S=Math.sin,C=Math.cos,V=T.Vector3;
  const base=new T.Color(p.hair).convertSRGBToLinear(),
   hi=new T.Color(kind==='ghost'?0x83f3df:kind==='abyss'?0x687bc4:kind==='sea'||kind==='gold'?0xffe3d3:kind==='oct'?0xbf69e1:0xa4614e).convertSRGBToLinear(),
   low=base.clone().multiplyScalar(.53),hm=vertexMat('hair');
  // Scalp is a shaped cap with a natural, asymmetric hairline.
  surface(head,hm,64,28,(u,v)=>{
   const t=u*2*pi,front=C(t),bottom=-.19+.335*Math.max(0,front)**1.6+.012*S(t*3),
    y=.31*(1-v)+bottom*v,r=Math.sqrt(Math.max(.001,1-((y-.015)/.31)**2));
   return [.315*r*S(t),y,-.032+.30*r*C(t)]
  },'hair',(u,v)=>base.clone().lerp(hi,.06+.06*C(u*2*pi*3)).lerp(low,v*.12));
  function sweep(points,width,depth){
   const curve=new T.CatmullRomCurve3(points.map(q=>new V(...q)));
   surface(locks,hm,14,24,(u,v)=>{
    const q=curve.getPointAt(v),t=curve.getTangentAt(v),n=new V(q.x*1.3,(q.y-.035)*.55,q.z+.045);
    n.addScaledVector(t,-n.dot(t)).normalize();
    if(n.lengthSq()<.01)n.set(0,0,1);
    const side=new V().crossVectors(t,n).normalize(),a=u*2*pi,
     r=width*Math.pow(Math.max(.0001,S(pi*(.13+.87*v))),.70),
     groove=1+.035*C(a*6+v*4);
    q.addScaledVector(side,C(a)*r*groove).addScaledVector(n,S(a)*r*depth*groove);
    return q.toArray()
   },'hair',(u,v)=>{
    const a=u*2*pi,shine=Math.max(0,S(a))**3;
    return base.clone().lerp(low,.18*(1-Math.max(0,S(a))))
     .lerp(hi,shine*(.18+.09*Math.pow(Math.max(0,C(a*5+v*4)),8))*(1-v*.30))
   });
  }
  const length=kind==='ghost'||kind==='abyss'?.46:kind==='gold'?.43:kind==='sea'?.31:.25;
  // Staggered layers sweep around the back and curl away from the cheeks.
  for(let layer=0;layer<2;layer++){
   const count=layer?9:12;
   for(let j=0;j<count;j++){
    const t=.86+(j+.43*layer)/(count-1+.43)*4.56,s=S(t),c=C(t),
     y0=layer?.11:.23,shift=.22*(layer?1:-1),t2=t+shift;
    sweep([[.19*s,y0,.17*c-.036],[.30*s,y0-.04,.275*c-.036],
     [.328*S(t2),y0-.17,.294*C(t2)-.035],
     [.37*S(t2),-length*(layer?.96:.65),.29*C(t2)-.045],
     [.39*S(t2)+.025*S(j*2),-length*(layer?1.03:.77),.27*C(t2)-.065]],
     layer?.065:.075,.56)
   }
  }
  if(kind!=='oct'){
   const locksFront=[
    [[-.27,.19,.11],[-.27,.25,.20],[-.20,.22,.27],[-.13,.16,.30],[-.10,.13,.29]],
    [[-.22,.23,.13],[-.15,.27,.22],[-.07,.23,.28],[.01,.17,.30],[.06,.15,.28]],
    [[-.12,.25,.12],[-.05,.28,.20],[.05,.24,.27],[.12,.18,.29],[.17,.15,.25]],
    [[.00,.25,.12],[.07,.27,.21],[.16,.22,.26],[.23,.16,.25],[.27,.13,.20]],
    [[.12,.22,.10],[.21,.24,.17],[.28,.18,.21],[.31,.11,.20],[.32,.07,.15]]
   ];
   for(let j=0;j<locksFront.length;j++)sweep(locksFront[j],.068+(j===2?.014:0),.53)
  }
 }
 return {face,hair,octopus}
})();
