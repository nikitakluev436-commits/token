// Small animated flower patches and fireflies, grouped into local regions.
const LivingColor=(()=>{
 const T=THREE,groups=[],dummy=new T.Object3D();
 function build(){
  const geo=new T.SphereGeometry(.5,6,4),mat=new T.MeshLambertMaterial({color:0xffffff});
  const colors=[0xffda55,0xff7e9e,0xf8a6ef,0x7fece6,0xffb35c];
  for(let x=-1000;x<=1000;x+=140)for(let z=-700;z<=700;z+=140){
   const items=[];
   for(let j=0;j<65;j++){
    const u=x+Math.sin(j*8.91+x)*65,v=z+Math.cos(j*4.17+z)*65,y=H(u,v);
    if(y<2||y>31||Regions.reserved(u,v)||FrontierWorld.roadDist(u,v)<7||POI.some(p=>Math.hypot(u-p.x,v-p.z)<p.r+8))continue;
    items.push([u,y,v,j]);
   }
   if(!items.length)continue;
   const mesh=new T.InstancedMesh(geo,mat,items.length);mesh.frustumCulled=false;
   items.forEach(([u,y,v,j],i)=>{dummy.position.set(u,y+.16,v);dummy.scale.set(.38,.25,.38);dummy.rotation.set(0,0,0);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);mesh.setColorAt(i,new T.Color(colors[j%colors.length]))});
   groups.push({mesh,x,z});
  }
 }
 let time=0,last=0;
 function tick(p,dt){time+=dt;last+=dt;if(last<.25)return;last=0;
  for(const q of groups){const show=(p.x-q.x)**2+(p.z-q.z)**2<300**2;if(show&&!q.mesh.parent)sc.add(q.mesh);else if(!show&&q.mesh.parent)sc.remove(q.mesh);if(show)q.mesh.position.y=.045*Math.sin(time*2+q.x*.03+q.z*.02)}
 }
 return {build,tick}
})();
