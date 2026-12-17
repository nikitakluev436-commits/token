// Draw local forest stands and ground tiles. Position, normal and UV seams
// use identical source vertices. The collision height field stays resident.
const WorldStream=(()=>{
 const T=THREE,tiles=[],rgb=new T.Color();
 function terrain(){
  const src=TG.attributes;sc.remove(TM);
  for(let iz=0;iz<240;iz+=40)for(let ix=0;ix<360;ix+=40){
   const g=new T.PlaneGeometry(120,120,40,40);
   for(const key of ['position','normal','color','uv']){
    const original=src[key],s=original.itemSize,a=new Float32Array(41*41*s);
    for(let j=0;j<=40;j++){
     const first=((iz+j)*361+ix)*s;
     a.set(original.array.subarray(first,first+41*s),41*s*j)
    }
    g.setAttribute(key,new T.BufferAttribute(a,s))
   }
   g.computeBoundingSphere();
   const m=new T.Mesh(g,TM.material);m.receiveShadow=true;tiles.push({m,x:ix*3-480,z:iz*3-300})
  }
 }
 function build(){terrain()}
 let lastX=1e8,lastZ=1e8;
 function tick(p){
  if((lastX-p.x)**2+(lastZ-p.z)**2<36)return;
  lastX=p.x;lastZ=p.z;
  const low=window.gameQuality?.()==='low',max=window.gameQuality?.()==="high"?3500:riding?1000:low?225:650;
  for(const q of tiles){
   const d=(q.x-p.x)**2+(q.z-p.z)**2;
   if(d<(window.gameQuality?.()==="high"?3500:low?700:1500)**2){if(!q.m.parent)sc.add(q.m)}else if(q.m.parent)sc.remove(q.m)
  }
 }
 // Stream the original animated chest at all chest ranges. Batch only the lights.
 const box=new T.Object3D();
 const beams=new T.InstancedMesh(new T.CylinderGeometry(.38,.7,1,10,1,true),new T.MeshBasicMaterial({color:0xffe88a,transparent:true,opacity:.22,depthWrite:false,blending:T.AdditiveBlending}),640);
 beams.frustumCulled=false;beams.count=0;sc.add(beams);
 function chestPass(p,dt){
  let j=0;
  for(const c of loadedChests){
   const g=c.g;c.detail=true;g.visible=true;
   if(c.open&&c.t<1){c.t=Math.min(1,c.t+dt*3);c.lid.rotation.x=-c.t*1.9}
   if(!c.open&&j<640){
    const h=c.rare?66:44;box.position.copy(g.position);box.position.y+=h*.5;box.scale.set(1,h,1);box.rotation.set(0,0,0);box.updateMatrix();beams.setMatrixAt(j++,box.matrix)
   }
  }
  beams.count=j;beams.visible=!!j;beams.instanceMatrix.needsUpdate=true
 }
 return {build,tick,chestPass}
})();
