// Sculpt the outer terrain before triangulating it. Paths and rooftops use the same coordinates as the mesh.
const Regions=(()=>{
 const clamp=t=>Math.max(0,Math.min(1,t)),s=t=>clamp(t)**2*(3-2*clamp(t));
 const areas=[
  ['Биржевой город',804,34,135,'#ffda71'],['Порт корсаров',810,163,42,'#ff9f72'],
  ['Облачный хребет',-412,-573,80,'#d3f6ff'],['Грот приливов',-452,-502,27,'#b997ff'],
  ['Храмы лиан',-858,60,85,'#72ffbe'],['Красный каньон',-80,561,78,'#ffb473'],
  ['Шахты янтаря',-102,635,25,'#fba060'],['Вокзал «Прилив»',662,123,22,'#ffe193']
 ];
 function rect(x,z,a,b,w,d,f){return s(1-Math.max(Math.abs(x-a)-w,Math.abs(z-b)-d,0)/f)}
 const peaks=[[-488,-579,63,82],[-399,-644,70,94],[-333,-622,51,60],[-561,-550,48,63],[-237,-542,54,52],[65,-596,57,70],[480,-529,55,90]];
 function shape(x,z,h){
  const flat=(a,b,w,d,f,y)=>{h+=(y-h)*rect(x,z,a,b,w,d,f)};
  if(x>555){
   flat(801,1,172,143,38,6);
   flat(810,173,116,26,33,2.15);
   flat(810,300,115,105,14,-7);
   flat(810,191,105,9,5,-5);
   if(z>390&&x>520)flat(836,452,136,54,18,-6)
  }
  if(z< -385){
   for(const [a,b,r,y] of peaks){const d=Math.hypot(a-x,b-z)/r;if(d<1.6)h=Math.max(h,2+y*Math.pow(Math.max(0,1-d/1.6),1.35)+Math.sin(x*.2+z*.12)*s(d*2)*3)}
   flat(-488,-576,16,15,30,68);flat(-326,-576,18,16,34,21);
   const u=rect(x,z,-450,-504,34,24,20);
   h+=(21-h)*u;
   flat(-450,-504,23,10,10,5);flat(-430,-495,7,7,6,5);
   flat(-450,-482,7,18,8,5)
  }
  if(x< -610){flat(-858,60,77,59,34,7);flat(-977,70,24,28,27,12)}
  if(z>405&&x<180){
   const r=rect(x,z,-75,559,94,57,34),v=Math.abs(z-(550+Math.sin((x+120)*.042)*12));
   h+=((7+s((v-10)/25)*(21+5*Math.sin(x*.09)+3*Math.cos(z*.13)))-h)*r;
   flat(-102,630,33,24,18,19);flat(-102,630,23,10,10,5);flat(-102,652,7,18,8,5)
  }
  return h
 }
 function reserved(x,z){
  return (x>622&&x<982&&z> -146&&z<310)||(x< -766&&x> -980&&z> -10&&z<128)||
   (z< -445&&z> -623&&x> -524&&x< -301)||(z>480&&z<677&&x> -173&&x<45)
 }
 function color(x,z,h){
  if(h<.55)return 0xeec679;
  if(z< -405)return h>21?0xf6fcff:h>11?0xb0d7ea:0x84b9ca;
  if(z>405&&x<480)return h>24?0xc36e47:h>12?0xe99755:0xf1bd71;
  if(x< -555)return h>24?0x479663:0x4ca872;
  if(x>620&&x<980&&z<144&&z> -146)return 0x7cafa0;
  return h<1?0xf3d58a:h>32?0xe1eced:h>20?0x83987a:x>560?0x9ab96b:0x65ce75
 }
 return {areas,shape,reserved,color,peaks}
})();
