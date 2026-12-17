// Additional walkable houses, travel pads and terrain surface detail.
const HorizonWorld=(()=>{
 const T=THREE,sites=[],pads=[];let built=false;
 function valid(x,z,r){
  const y=H(x,z);if(y<2||y>32||Regions.reserved(x,z)||FrontierWorld.roadDist(x,z)<r+5)return false;
  for(const [a,b] of [[-r,-r],[-r,r],[r,-r],[r,r]])if(Math.abs(H(x+a,z+b)-y)>1.1)return false;
  if(FrontierWorld.boxNear(x,z).some(q=>x+r>q[0]&&x-r<q[1]&&z+r>q[2]&&z-r<q[3]))return false;
  if(FrontierWorld.circleNear(x,z).some(([u,v,d])=>Math.hypot(x-u,z-v)<r+d))return false;
  if(STRUCTURE_CHEST_SPOTS.some(([u,v])=>Math.hypot(x-u,z-v)<r+2))return false;
  return !sites.some(q=>Math.hypot(x-q.x,z-q.z)<r+q.r+3)
 }
 function house(x,z){
  const y=H(x,z),a=HarborWorld.batch(x,z,390),{b,put,bar,label}=a;
  const color=[0xe6a35b,0x63b9b6,0xe88087,0x8e9edf][sites.length%4],roof=[0xb83f39,0x326e86,0x87467b][sites.length%3];
  const box=(c,u,h,v,w,d,l)=>b(c,x+u,y+h,z+v,w,d,l);
  const solid=(u,h,v,w,d,l)=>HarborWorld.solid(x+u,y+h,z+v,w,d,l);
  box(0x92705a,0,-.13,0,13,.55,11);HarborWorld.top(x,y+.15,z,13,11);
  box(0xb98251,0,.12,0,12.5,.14,10.5);
  box(color,0,2.6,-5,12,5,.32);solid(0,2.6,-5,12,5,.32);
  for(const s of [-1,1]){
   box(color,s*5.9,2.6,0,.32,5,10);solid(s*5.9,2.6,0,.32,5,10);
   box(color,s*3.65,2.6,5,4.5,5,.32);solid(s*3.65,2.6,5,4.5,5,.32);
   box(0x3a829b,s*3.7,2.8,5.19,2.6,2.15,.1);
   box(0xf8dfa0,s*3.7,1.67,5.24,2.95,.18,.5);
   box(0xf8dfa0,s*3.7,2.8,5.26,.11,2.2,.11);
   box(0x3a829b,s*6.08,2.8,0,.1,2.1,3.6);
   box(0xf8dfa0,s*6.16,1.7,0,.4,.17,4);
   box(0x775036,s*1.42,2.15,5.21,.18,4.1,.2)
  }
  box(color,0,4.65,5,3,1,.32);solid(0,4.65,5,3,1,.32);
  box(0x825738,0,1.05,-3.5,8,1.9,1.6);solid(0,1.05,-3.5,8,1.9,1.6);
  box(0xffce7e,0,2.06,-3.5,8.3,.18,1.8);
  // Two pitched roof panels and a ridge.
  for(const s of [-1,1]){
   b(roof,x+s*3.25,y+6.1,z,7.15,.36,11.7,0,0,-s*.34);
   for(let j=-5;j<=5;j++)b(0xd8905e,x+s*3.25,y+6.33,z+j*.98,7.12,.045,.045,0,0,-s*.34)
  }
  box(roof,0,7.25,0,.4,.35,11.8);box(0x7f665d,-3,7,-2,1.1,2.4,1.1);
  label(['Дом садовника','Морская дача','Дом у тропы'][sites.length%3],x,y+4.72,z+5.24,4,.65);
  for(const s of [-1,1]){box(0x987046,s*5.1,.4,6.2,1.5,.6,1);put(new T.IcosahedronGeometry(.5,0),0x43b66a,x+s*5.1,y+.9,z+6.2,1.8,1.4,1.1)}
  HarborWorld.stash(x+3,y+.17,z-1);a.done();sites.push({x,z,r:10})
 }
 function pad(x,z){
  const y=H(x,z),a=HarborWorld.batch(x,z,330),{b,put,label}=a;
  b(0x304863,x,y+.14,z,5,.28,5);b(0xf5ae35,x,y+.32,z,4.6,.16,4.6);
  b(0x147d98,x,y+.45,z,3.9,.14,3.9);
  for(let j=-1;j<=1;j++)b(0x75f4dc,x,y+.54,z+j*1.1,2.7,.05,.25);
  for(const s of [-1,1]){b(0x344766,x+s*2.5,y+.7,z,.35,1.4,4.9);put(new T.OctahedronGeometry(.5),0xffbf47,x+s*2.5,y+1.5,z,.52,.7,.52)}
  label('ПРЫЖОК',x,y+1.15,z+2.65,2.5,.5);a.done();PADS.push([x,z,y,48]);pads.push([x,z]);sites.push({x,z,r:5})
 }
 function build(){
  if(built)return;built=true;Trails.surface(TM.material);
  for(const p of POI){if(Regions.reserved(p.x,p.z))continue;
   for(let j=0;j<12;j++){const a=j*2.39996+p.x*.01,r=39+(j%3)*8,x=p.x+Math.cos(a)*r,z=p.z+Math.sin(a)*r;
    if(valid(x,z,12)){house(x,z);break}}
  }
  // Fill suitable open land near settlements with additional cottages.
  for(let i=0;i<2400&&sites.length<24;i++){
   const p=POI[i%POI.length],a=i*2.399963,r=55+(i%13)*5;
   const x=p.x+Math.cos(a)*r,z=p.z+Math.sin(a)*r;
   if(Math.abs(x)<1160&&Math.abs(z)<770&&valid(x,z,12))house(x,z)
  }
  for(const p of POI){for(let j=0;j<8;j++){const a=j*.785+1.1,x=p.x+Math.cos(a)*28,z=p.z+Math.sin(a)*28;if(valid(x,z,5)&&!PADS.some(q=>Math.hypot(q[0]-x,q[1]-z)<12)){pad(x,z);break}}}
  FrontierWorld.invalidate()
 }
 return {build,sites,pads}
})();
