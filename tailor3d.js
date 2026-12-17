// Softly shaped clothing, gloves, boots and a continuous rolled tricorn.
const Tailor3D=(()=>{
 function limbs(root,body,p,h){
  const {T,group,ball,loft,surface,interp,stroke,line,jewel}=h,pi=Math.PI,S=Math.sin,C=Math.cos;
  function cloth(g,c,rows,amount,phase=0){
   return surface(g,c,48,rows.length*7,(u,v)=>{
    const [y,w,d,z=0]=interp(rows,v),a=u*2*pi,
     fold=1+amount*Math.sin(pi*v)**2*(.62*S(5*a+v*3+phase)+.38*S(9*a-v*5));
    return [w*S(a)*fold,y,z+d*C(a)*fold]
   })
  }
  const result=[];
  for(const s of [-1,1]){
   const leg=group(root,'leg'+s,s*.144,.665,0),shin=group(leg,'shin'+s,0,-.30,0);
   cloth(leg,p.dark,[[-.32,.09,.09,0],[-.27,.108,.109,0],[-.18,.12,.135,-.008],[-.06,.133,.145,0],[.03,.128,.135,0]],.065,s);
   // Small folded knee overlaps both joints in the running pose.
   ball(shin,p.dark,0,-.006,0,.105,.09,.105);
   cloth(shin,0x392638,[[-.349,.119,.188,.05],[-.321,.132,.202,.063],[-.286,.125,.192,.061],
    [-.235,.113,.151,.031],[-.16,.108,.113,.003],[-.06,.112,.111,0],[.004,.106,.104,0]],.045,2*s);
   loft(shin,0x222338,[[-.365,.115,.184,.049],[-.357,.134,.205,.063],[-.334,.139,.211,.063],[-.321,.129,.202,.06]]);
   loft(shin,0x4d3040,[[-.125,.12,.117,0],[-.103,.137,.135,0],[-.04,.14,.139,0],[.016,.133,.134,0],[.032,.116,.116,0]]);
   loft(shin,p.trim,[[-.098,.139,.138,0],[-.085,.142,.14,0],[-.078,.14,.138,0]],'metal');
   const seam=[];
   for(let j=0;j<=32;j++){
    const a=2*pi*j/32;seam.push([.134*S(a),-.337,.063+.207*C(a)])
   }
   line(shin,0x9e6352,seam,.003,'cloth');
   for(const side of [-1,1]){
    stroke(shin,0x805044,[[side*.102,-.255,.10],[side*.09,-.22,.106],[side*.074,-.196,.103]],.006,.003);
   }
   ball(shin,p.trim,0,-.235,.177,.04,.021,.012,'metal');
   jewel(shin,p.accent,0,-.226,.191,.017,.022,.009);
   const arm=group(body,'arm'+s,s*.291,.391,0),fore=group(arm,'fore'+s,0,-.255,0);
   ball(arm,p.coat,0,.012,0,.107,.096,.114);
   cloth(arm,p.coat,[[-.271,.069,.071,0],[-.22,.081,.085,0],[-.15,.093,.097,0],
    [-.065,.106,.112,0],[.018,.11,.119,0],[.067,.07,.083,0]],.07,s*.9);
   // Padded shoulder pieces sit over the sleeve and taper at the outside.
   ball(arm,p.dark,0,.036,0,.143,.075,.157);
   surface(arm,p.trim,48,8,(u,v)=>{
    const a=u*2*pi,r=.139+.008*S(pi*v);
    return [r*S(a),-.022+v*.045+.014*C(a),(.149+.009*S(pi*v))*C(a)]
   },'metal');
   for(let j=0;j<9;j++){
    const a=-pi*.72+j*pi*1.44/8,x=s*(.112+.027*C(a)),z=.129*S(a);
    stroke(arm,p.trim,[[x,.012,z],[x+s*.015,-.03,z],[x+s*.007,-.077,z+.005]],.012,.007,.86,'metal');
    ball(arm,p.trim,x+s*.007,-.072,z+.005,.009,.014,.009,'metal')
   }
   ball(fore,p.coat,0,.004,0,.077,.075,.078);
   cloth(fore,p.coat,[[-.253,.065,.069,0],[-.19,.083,.087,0],[-.105,.091,.095,0],[-.035,.078,.08,0],[.023,.07,.072,0]],.065,-s);
   loft(fore,0x603348,[[-.252,.084,.088,0],[-.236,.095,.10,0],[-.18,.106,.108,0],[-.144,.111,.111,0],[-.132,.098,.10,0]]);
   for(const y of [-.233,-.151])loft(fore,p.trim,[[y,.103,.107,0],[y+.012,.11,.112,0]],'metal');
   // A rounded palm and individually curled fingers.
   ball(fore,0x603348,0,-.276,.004,.069,.081,.071);
   for(let j=0;j<4;j++){
    const z=-.047+j*.031,y=-.303-(j===1||j===2?.014:0);
    stroke(fore,0x603348,[[s*.036,-.273,z],[s*.056,y,z],[s*.038,y-.031,z+.003],[s*.010,y-.034,z+.006]],.019,.013,.90);
    ball(fore,0x603348,s*.010,y-.034,z+.006,.014,.014,.014);
    stroke(fore,0x9d645c,[[s*.063,y+.014,z-.009],[s*.068,y+.009,z],[s*.063,y+.005,z+.009]],.0028,.0018)
   }
   stroke(fore,0x603348,[[-s*.035,-.264,.052],[-s*.054,-.288,.072],[-s*.033,-.312,.08],[-s*.015,-.312,.07]],.024,.014);
   result.push({s})
  }
  return result
 }
 function hatBrim(hat,p,h,kind){
  const {T,surface,stroke,line,ball,loft}=h,pi=Math.PI,S=Math.sin,C=Math.cos,exp=Math.exp;
  function point(t,v,under=0){
   const front=Math.pow(Math.max(0,C(t)),8),lobe=.5+.5*C(3*t),
    r=.91+.09*C(3*t),edge=.105+.125*lobe-.07*front+.13*front*exp(-Math.pow((Math.abs(S(t))-.34)/.22,2)),
    x=(.307*(1-v)+.635*r*v)*S(t),z=(.30*(1-v)+.635*r*v)*C(t),
    y=.018+(edge-.018)*Math.pow(v,2.15)-under;
   return [x,y,z]
  }
  // Upper and lower felt surfaces meet at a rolled edge.
  surface(hat,p.dark,120,20,(u,v)=>point(u*2*pi,v),'cloth');
  surface(hat,p.coat,120,20,(u,v)=>point(u*2*pi,v,.016),'cloth');
  const rim=[],seam=[];
  for(let j=0;j<=120;j++){
   const t=2*pi*j/120;rim.push(point(t,1,.007));seam.push(point(t,.92,.017))
  }
  line(hat,p.trim,rim,.015);line(hat,p.trim,seam,.0045);
  loft(hat,0x603348,[[.005,.35,.337,0],[.021,.36,.345,0],[.052,.36,.345,0],[.065,.349,.337,0]]);
  for(let j=0;j<48;j++){
   const q=point(j*2*pi/48,.87,.019);ball(hat,p.trim,...q,.005,.005,.005,'metal')
  }
  // Embroidered scrolls on the visible outside of the brim.
  for(const s of [-1,1]){
   const q=(t,v)=>point(s*t,v,.021);
   stroke(hat,p.trim,[q(.12,.83),q(.30,.75),q(.48,.75),q(.67,.86),q(.81,.87)],.007,.004,1,'metal');
   stroke(hat,p.trim,[q(.39,.77),q(.44,.87),q(.53,.88),q(.57,.82),q(.52,.80)],.005,.002,1,'metal');
  }
 }
 return {limbs,hatBrim}
})();
