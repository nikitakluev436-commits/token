const aerialSites=[];
// Curved silhouettes and near-field detail. Mesh families share geometry.
const Vista=(()=>{
 const T=THREE,cache=new Map(),tiles=[];
 function round(radius,detail=3){
 const g=new T.BoxGeometry(1,1,1,detail,detail,detail),a=g.attributes.position,n=g.attributes.normal,q=new T.Vector3(),v=new T.Vector3();
 for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i);q.copy(v).clampScalar(radius-.5,.5-radius);v.sub(q).normalize();n.setXYZ(i,v.x,v.y,v.z);q.addScaledVector(v,radius);a.setXYZ(i,q.x,q.y,q.z)}
 return g}
 function bush(r=1,st=16){
 const g=new T.SphereGeometry(r,st,st*.63|0),a=g.attributes.position;
 for(let i=0;i<a.count;i++){let x=a.getX(i)/r,y=a.getY(i)/r,z=a.getZ(i)/r,d=r*(1+.09*Math.sin(x*6+y*3)*Math.sin(z*7-y*5)+.055*Math.cos(y*8+x*6));a.setXYZ(i,x*d,y*d,z*d)}
 g.computeVertexNormals();return g}
 function fir(r,h,n){
 let pts=[[0,-.38],[.88,-.5],[1,-.435],[.9,-.38],[.49,-.14],[.76,-.19],[.79,-.13],[.36,.095],[.54,.046],[.53,.112],[.18,.33],[.02,.5]];
 const g=new T.LatheGeometry(pts.map(([x,y])=>new T.Vector2(x*r,y*h)),n),a=g.attributes.position,col=[];
 for(let i=0;i<a.count;i++){let x=a.getX(i),y=a.getY(i),z=a.getZ(i),q=Math.atan2(x,z),w=1+.095*Math.sin(5*q+y);a.setXYZ(i,x*w,y+.07*Math.sin(5*q)*Math.hypot(x,z),z*w);const l=.78+y/h*.31+.1*Math.sin(q*5);col.push(l,l+.06,l)}
 g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.computeVertexNormals();return g}
 function fine(geo){
 if(!cache.has(geo)){const p=geo.parameters;let g;
 if(geo.type==='BoxGeometry')g=round(.058);
 if(geo.type==='DodecahedronGeometry')g=bush(.5,10);
 if(geo.type==='CylinderGeometry')g=new T.CylinderGeometry(p.radiusTop,p.radiusBottom,1,14);
 if(geo.type==='SphereGeometry')g=new T.SphereGeometry(.5,16,10);
 if(geo.type==='TorusGeometry')g=new T.TorusGeometry(1,.1,6,24);
 cache.set(geo,g||geo)}
 return cache.get(geo)}
 const track=[],lit=new T.MeshBasicMaterial({color:0x62fffa}),gold=new T.MeshStandardMaterial({color:0xfe9916,metalness:.28,roughness:.32}),tube=new T.TorusGeometry(5,.27,12,72);
 function gates(){
 const path=[[-172,51,-24],[-130,49,-67],[-72,76,-109],[14,87,-125],[70,70,-81],[120,52,-26],[147,40,50],[203,51,88],[274,65,115]];
 for(const q of path)q[1]=Math.max(q[1],H(q[0],q[2])+38);
 for(let i=0;i<path.length;i++){
 let g=new T.Group();g.position.set(...path[i]);g.lookAt(new T.Vector3(...(path[i+1]||path[i-1])));sc.add(g);
 for(let z of [-.27,.27]){let o=new T.Mesh(tube,z<0?gold:lit);o.position.z=z;g.add(o)}
 for(let j=0;j<8;j++){let a=j*Math.PI/4,o=new T.Mesh(new T.OctahedronGeometry(.73),gold);o.position.set(5*Math.cos(a),5*Math.sin(a),0);g.add(o)}
 track.push(g)
 }}
 function reset(){if(!track.length)gates();for(let g of track)g.userData.hit=false}
 function tick(dt){
 for(const [m,b] of sectors){
 const d=b.distanceToPoint(cam.position);m.visible=d<(window.gameQuality?.()==="high"?2250:riding?1060:touchUI?196:430);
 if(m.visible){const base=m.userData.raw||(m.userData.raw=m.geometry);m.geometry=d<(touchUI?18:38)&&m.count<240&&b.max.x-b.min.x<240&&b.max.z-b.min.z<240?fine(base):base}}
 if(!Pilot.airborne||paused){for(let g of track)g.visible=false;return}
 for(let g of track){
 const d=g.position.distanceTo(pl.position);g.visible=!g.userData.hit&&d<310;
 if(!g.visible)continue;
 g.rotation.z+=dt*.48;
 if(d<5.5){
 g.userData.hit=true;g.visible=false;let count=track.filter(o=>o.userData.hit).length;
 const value=count===track.length?70:10;coins+=value;upd();snd('coin');burst(g.position.x,g.position.y,g.position.z,0x42ffee,24);
 say(count===track.length?'Небесная трасса пройдена! +70 монет':'Врата '+count+' / 9   +10 монет')
 }
 }}
 function map(ctx,tc,big){if(!Pilot.airborne||!big)return;for(const g of track)if(!g.userData.hit){const [x,y]=tc(g.position.x,g.position.z);ctx.strokeStyle='#450e67';ctx.lineWidth=4;ctx.beginPath();ctx.arc(x,y,6,0,6.29);ctx.stroke();ctx.strokeStyle='#77ffff';ctx.lineWidth=2;ctx.stroke()}}
 return {round,bush,fir,reset,tick,map}
})();
