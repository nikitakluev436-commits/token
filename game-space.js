// Shared visibility queries for the rendered world and game simulation.
const GameSpace=(()=>{
 const V=THREE.Vector3;
 function box(o,d,q,limit){
  let lo=0,hi=limit;
  const bounds=[[o.x,d.x,q[0],q[1]],[o.y,d.y,q[7],q[8]],[o.z,d.z,q[2],q[3]]];
  for(const [v,s,a,b] of bounds){
   if(Math.abs(s)<1e-9){if(v<a||v>b)return Infinity;continue}
   let u=(a-v)/s,w=(b-v)/s;if(u>w)[u,w]=[w,u];
   lo=Math.max(lo,u);hi=Math.min(hi,w);if(lo>hi)return Infinity
  }
  if(!q.surface)return lo;
  // Sloped surfaces occupy only the space below their local height.
  for(let t=lo;;t=Math.min(hi,t+.12)){
   const x=o.x+d.x*t,y=o.y+d.y*t;
   if(y<=q.surface(x)+.005)return t;
   if(t>=hi)break
  }
  return Infinity
 }
 function cylinder(o,d,c,r,bottom,top,limit){
  const x=o.x-c.x,z=o.z-c.z,A=d.x*d.x+d.z*d.z,B=x*d.x+z*d.z,C=x*x+z*z-r*r;
  let lo=0,hi=limit;
  if(A<1e-10){if(C>0)return Infinity}
  else{const h=B*B-A*C;if(h<0)return Infinity;const s=Math.sqrt(h);lo=Math.max(lo,(-B-s)/A);hi=Math.min(hi,(-B+s)/A)}
  if(Math.abs(d.y)<1e-9){if(o.y<bottom||o.y>top)return Infinity}
  else{const a=(bottom-o.y)/d.y,b=(top-o.y)/d.y;lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b))}
  return lo<=hi?lo:Infinity
 }
 function first(o,d,limit){
  let best=limit;
  for(const q of FrontierWorld.along(o,d,limit,false))if(!q.inactive)best=Math.min(best,box(o,d,q,best));
  for(const c of FrontierWorld.along(o,d,limit,true)){
   if(c.inactive||c.grove?.bush||!Number.isFinite(c.lo)||!Number.isFinite(c.hi))continue;
   best=Math.min(best,cylinder(o,d,{x:c[0],z:c[1]},c[2],c.lo,c.hi,best))
  }
  // Sample terrain only up to the nearest solid, then refine the crossing.
  for(let t=0;t<best;){
   const x=o.x+d.x*t,y=o.y+d.y*t,z=o.z+d.z*t;
   if(y<H(x,z)+.035){
    let a=Math.max(0,t-(t<45?.3:1.2)),b=t;
    for(let j=0;j<7;j++){const m=(a+b)*.5;if(o.y+d.y*m<H(o.x+d.x*m,o.z+d.z*m)+.035)b=m;else a=m}
    best=b;break
   }
   t+=t<45?.3:1.2
  }
  return best
 }
 // Exact contacts for short projectile steps, including thin walls between samples.
 function contact(a,b){
  const d=new V().subVectors(b,a),len=d.length();if(len<1e-8)return null;
  d.multiplyScalar(1/len);
  const x=(a.x+b.x)*.5,z=(a.z+b.z)*.5;
  let best=Infinity,hit=null;
  for(const q of FrontierWorld.boxNear(x,z)){
   if(q.inactive)continue;const t=box(a,d,q,len);
   if(t<=len&&t<best){best=t;hit={q,t,len}}
  }
  for(const c of FrontierWorld.circleNear(x,z)){
   if(c.inactive||c.grove?.bush||!Number.isFinite(c.lo)||!Number.isFinite(c.hi))continue;
   const t=cylinder(a,d,{x:c[0],z:c[1]},c[2],c.lo,c.hi,len);
   if(t<=len&&t<best){best=t;hit={q:null,t,len}}
  }
  if(b.y<H(b.x,b.z)+.025&&!hit)hit={q:null,t:len,len};
  return hit
 }
 function clear(a,b){
  const d=new V().subVectors(b,a),len=d.length();if(len<.14)return true;
  d.multiplyScalar(1/len);const end=Math.max(0,len-.075);
  return first(a,d,end)>=end-.001
 }
 function blastNear(origin,base,r){
  const target=new V(base.x,base.y+1.05,base.z);
  return origin.distanceToSquared(target)<r*r&&clear(origin,target)
 }
 function bearing(source){
  if(!source||!Number.isFinite(source.x))return;
  let el=document.getElementById('damageBearing');
  if(!el){el=document.createElement('div');el.id='damageBearing';el.innerHTML='<i></i>';document.body.append(el)}
  const d=new V().subVectors(source,cam.position);
  const inverse=cam.quaternion.clone().invert();d.applyQuaternion(inverse);
  const angle=Math.atan2(d.x,-d.z)*180/Math.PI;
  el.style.setProperty('--bearing',angle+'deg');el.classList.remove('flash');void el.offsetWidth;el.classList.add('flash')
 }
 return {box,cylinder,first,contact,clear,blastNear,bearing}
})();
