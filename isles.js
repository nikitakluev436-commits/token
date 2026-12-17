// Three waypoints share one low-poly arch, with one distinct relic and colour each.
const islandStats={chests:0,wins:0};
try{Object.assign(islandStats,JSON.parse(localStorage.getItem('port-log-v1')||'{}'))}catch{}
function saveLog(){try{localStorage.setItem('port-log-v1',JSON.stringify(islandStats))}catch{}}
const tide=(()=>{
 const T=THREE, arch=new T.TorusGeometry(2,.21,6,18), trim=new T.TorusGeometry(1.73,.055,4,24);
 const gold=new T.MeshStandardMaterial({color:0xffb334,roughness:.38,metalness:.25});
 const base=new T.CylinderGeometry(2.6,3,.66,10),stone=new T.MeshLambertMaterial({color:0x374066});
 const gem=new T.OctahedronGeometry(.76),shard=new T.OctahedronGeometry(.19);
 const places=[['Риф эха',-158,-62,0x14ffe0],['Сады затмения',42,-118,0xce66ff],['Солнечные врата',65,119,0xff962a]];
 const gates=places.map(([name,x,z,color],i)=>{
   const root=new T.Group(),light=new T.MeshBasicMaterial({color});
   let best=Infinity,X=x,Z=z;
   for(let j=0;j<180;j++){
    const a=j*2.4,r=3*Math.sqrt(j),u=x+Math.cos(a)*r,v=z+Math.sin(a)*r,h=H(u,v);
    if(h<1.8||Trails.distance(u,v)<9||Hs(u,v)>h+.1||botPointBlocked(u,v,h)||POI.some(p=>Math.hypot(p.x-u,p.z-v)<p.r+4))continue;
    let cost=r*.015;
    for(let k=0;k<8;k++){const xx=u+3*Math.cos(k*.785),zz=v+3*Math.sin(k*.785);cost+=Math.abs(Hs(xx,zz)-h)+(botPointBlocked(xx,zz)?5:0)}
    if(cost<best){best=cost;X=u;Z=v}
   }
   const y=H(X,Z);root.position.set(X,y,Z);root.rotation.y=Math.atan2(-X,-Z);sc.add(root);
   function mesh(g,m,x,y,z){const obj=new T.Mesh(g,m);obj.position.set(x,y,z);root.add(obj);return obj}
   for(const s of [-1,1]){
    const col=[X+s*1.91*Math.cos(root.rotation.y),Z-s*1.91*Math.sin(root.rotation.y),.25];
    col.lo=y+.52;col.hi=y+3.5;COL.push(col)
   }
   mesh(base,stone,0,-.30,0);mesh(arch,gold,0,2.1,0);mesh(trim,light,0,2.1,0);
   const key=mesh(i===0?gem:i===1?new T.IcosahedronGeometry(.72):new T.TorusKnotGeometry(.44,.14,36,5),light,0,2,0);
   const halo=mesh(new T.CylinderGeometry(.09,.8,33,8,1,true),new T.MeshBasicMaterial({color,transparent:true,opacity:.24,depthWrite:false,blending:T.AdditiveBlending}),0,19,0);
   const dust=new T.InstancedMesh(shard,light,14),temp=new T.Object3D();
   for(let j=0;j<14;j++){const a=j*Math.PI/7;temp.position.set(Math.cos(a)*2.48,Math.sin(a)*2.48,0);temp.scale.set(.7,j%2?1:2,.7);temp.rotation.z=a+1.57;temp.updateMatrix();dust.setMatrixAt(j,temp.matrix)}
   dust.position.y=2.1;root.add(dust);
   return {name,root,key,halo,dust,visited:false,color:'#'+color.toString(16).padStart(6,'0')};
 });
 let blocked=false;
 function step(dt,t){
   if(paused||riding||zip||glide||inCan||skyd)return;
   let inside=false;
   gates.forEach(({root,key,dust,halo,name},i)=>{
    const p=root.position,d=pl.position.distanceTo(p);
    root.visible=d<310;
    if(d>150)return;
    key.rotation.y+=dt*1.8;key.position.y=2.15+.22*Math.sin(t*.002);dust.rotation.z+=dt*.38;
    halo.material.opacity=.2+.075*Math.sin(t*.003);
    if(d>2.05)return;
    inside=true;if(blocked)return;blocked=true;
    const first=!gates[i].visited;if(first){gates[i].visited=true;seasonAward(100,'altar');spark(p.x,p.y+2,p.z,14);snd('coin');}
    if(islandStats.wins){
      const dest=gates[(i+1)%3],q=dest.root.position;
      pl.position.copy(q);pl.position.y+=.45;safe.copy(pl.position);vy=hvx=hvz=0;
      spark(q.x,q.y+2,q.z,24);snd('zipline');say('Переход · '+dest.name);
    }else say(name+' · '+gates.filter(g=>g.visited).length+' / 3'+(first?' · +100 XP':''));
   });
   if(!inside)blocked=false;
 }
 function map(ctx,tc,big){
  ctx.save();ctx.font='bold 10px sans-serif';ctx.textAlign='center';
  for(const g of gates){const p=g.root.position,[x,y]=tc(p.x,p.z);ctx.strokeStyle='#081931';ctx.lineWidth=3;ctx.fillStyle=g.color;
   ctx.beginPath();ctx.arc(x,y,5,0,Math.PI*2);ctx.stroke();ctx.fill();
   if(big){islandLabel(ctx,g.name,x,y,'#c9fcff',true)}
  }ctx.restore()
 }
 return {step,map,label(p){return gates.find(g=>Math.hypot(g.root.position.x-p.x,g.root.position.z-p.z)<11)?.name},reset(){blocked=false;gates.forEach(g=>g.visited=false)}}
})();
function returnPort(){Battle.leave();Pilot.reset();
 paused=true;document.exitPointerLock?.();found=false;shopOpen=0;
 for(const id of ['shop','win','lose'])$(id).classList.add('hide');
 $('start').classList.remove('hide');window.refreshPirateLobby()
}
for(const id of ['win','lose','shop']){
 const back=document.createElement('button');back.textContent=id==='shop'?'Завершить матч':'В порт';
 back.className='toPort';back.onclick=returnPort;$(id).querySelector('.card').append(back)
}
$('shx').addEventListener('click',window.refreshPirateLobby);
document.addEventListener('keydown',e=>{
 if(e.code==='Escape'&&!$('start').classList.contains('hide')){
   if($('seasonPanel')&&!$('seasonPanel').classList.contains('hide'))$('seasonClose').click();
   else if(!$('shop').classList.contains('hide'))$('shx').click();
   else $('lobbyInfo')?.classList.add('hide')
 }
});
// Fit an original three-cornered hat to the animated head, outside the shared skeleton.
(()=>{
 const T=THREE,hat=new T.Group(),point=new T.Vector3(),q=new T.Quaternion();
 const ink=new T.MeshLambertMaterial({color:0x102040,side:T.DoubleSide}), gold=new T.MeshLambertMaterial({color:0xffbb36,side:T.DoubleSide}),silk=new T.MeshLambertMaterial({color:0xcf1237,side:T.DoubleSide});
 function part(g,m,x,y,z){const o=new T.Mesh(g,m);o.position.set(x,y,z);hat.add(o);return o}
 function brim(lo,hi,mat){
   const geom=new T.CylinderGeometry(.44,.44,1,30,1,true),v=geom.attributes.position;
   for(let i=0;i<v.count;i++){
     let a=Math.atan2(v.getX(i),v.getZ(i)),k=(v.getY(i)>0?hi:lo),c=Math.cos(3*a),r=.23+k*(.135+.07*c);
     v.setXYZ(i,Math.sin(a)*r,.055+k*(.105-.086*c),Math.cos(a)*r)
   }
   geom.computeVertexNormals();part(geom,mat,0,0,0)
 }
 brim(0,.91,ink);brim(.91,1,gold);
 part(new T.SphereGeometry(.29,16,9),ink,0,.053,0).scale.y=.83;
 part(new T.CylinderGeometry(.295,.286,.065,18),silk,0,.053,0);
 part(new T.OctahedronGeometry(.068),gold,0,.168,-.27);
 part(new T.SphereGeometry(1,8,6),silk,.31,.31,.01).scale.set(.075,.25,.032);
 hat.children.at(-1).rotation.z=-.6;
 pl.add(hat);hat.visible=false;
 let head;
 const update=window.upgCamera;
 window.upgCamera=function(dt,t){
   update?.(dt,t);
   if(!head&&KN)head=KN.scene.getObjectByName('Head');
   if(!head)return;
   head.getWorldPosition(point);pl.worldToLocal(point);
   hat.position.copy(point);pl.getWorldQuaternion(q);head.getWorldQuaternion(hat.quaternion);
   hat.quaternion.premultiply(q.invert());hat.translateY(.333);
   hat.visible=false;
 };
})();
