// All route progress is local to the current expedition.
const hunt=(()=>{
 const T=THREE, hud=document.createElement('div');
 hud.id='route';hud.hidden=true;document.body.append(hud);
 const mat=c=>new T.MeshLambertMaterial({color:c}),gold=mat(0xffb838),slate=mat(0x27385a),oak=mat(0x81492e),mint=mat(0x38cbaf);
 const box=new T.BoxGeometry(),crystal=new T.OctahedronGeometry(),disc=new T.CylinderGeometry(1,1,1,10),cone=new T.ConeGeometry(1,1,6);
 const names=['Коралловая арка','Лунная обсерватория','Дом солнца'];
 const marks=[[-155,121,0xff5868],[8,-145,0xaa67fc],[174,76,0xffad18]].map(([x,z,c],i)=>{
  let best=Infinity,X=x,Z=z;
  for(let j=0;j<230;j++){
   const r=3*Math.sqrt(j),u=x+Math.cos(2.4*j)*r,v=z+Math.sin(2.4*j)*r,h=H(u,v);
   if(h<1.7||Trails.distance(u,v)<12||botPointBlocked(u,v)||Hs(u,v)>h+.1||POI.some(p=>Math.hypot(p.x-u,p.z-v)<p.r+8))continue;
   let d=r*.02;
   for(let k=0;k<10;k++){let a=k*.628,xx=u+Math.sin(a)*5,zz=v+Math.cos(a)*5;d+=Math.abs(Hs(xx,zz)-h)+(botPointBlocked(xx,zz)?6:0)}
   if(d<best){X=u;Z=v;best=d}
  }
  const root=new T.Group();root.position.set(X,H(X,Z),Z);root.rotation.y=Math.atan2(-X,-Z);sc.add(root);
  function obstacle(u,v,r,h){
   const theta=root.rotation.y,c=Math.cos(theta),s=Math.sin(theta),col=[X+c*u+s*v,Z-s*u+c*v,r];
   col.lo=root.position.y-.36;col.hi=root.position.y+h;COL.push(col)
  }
  for(const s of [-1,1]){
   if(i===2){obstacle(4*s,4,.43,6.6);obstacle(4*s,-4,.43,6.6)}
   else if(i===1)obstacle(4*s,0,.8,9.5);
   else{
    obstacle(4*s,0,1.29,5.7);
    for(let j=0;j<4;j++)obstacle(s*(4+j),j-2,.59,1.6+j*.43)
   }
  }
  const bright=new T.MeshBasicMaterial({color:c}),accent=mat(c);
  function part(g,m,x,y,z,a,b,d){const o=new T.Mesh(g,m);o.scale.set(a,b,d);o.position.set(x,y,z);root.add(o);return o}
  part(disc,slate,0,-.55,0,3.7,1.12,3.7);part(disc,gold,0,.045,0,2.5,.06,2.5);
  part(disc,slate,0,.09,0,2.3,.04,2.3);
  if(!i){
   for(const s of [-1,1]){
    part(crystal,accent,4*s,2,0,1.6,5,1.4).rotation.z=s*.22;
    for(let j=0;j<4;j++)part(crystal,j%2?mint:accent,s*(4+j),.7,j-2,.75,1.6+j*.58,.8).rotation.z=-s*.48;
   }
   part(new T.TorusGeometry(4,.53,6,16,Math.PI),gold,0,2,0,1,1,1);
  }else if(i===1){
   for(const s of [-1,1]){
    part(disc,slate,s*4,3,0,.67,9,.67);part(disc,gold,s*4,7.6,0,1,.4,1);
    part(cone,accent,s*4,9,0,1.2,2.5,1.2)
   }
   for(let j=0;j<3;j++)part(new T.TorusGeometry(3,.14,5,32),j===1?gold:accent,0,7,0,1,1,1).rotation.set(j*.95,j*.74,0);
   part(new T.IcosahedronGeometry(1,1),bright,0,7,0,1.25,1.25,1.25);
  }else{
   for(let a of [-1,1])for(let b of [-1,1]){part(box,oak,4*a,2.6,4*b,.7,8,.7);part(box,gold,4*a,5.8,4*b,1,.7,1)}
   for(let j=0;j<3;j++)part(new T.CylinderGeometry(.7,8-j*1.6,3,4),j===1?gold:accent,0,7+j*1.7,0,1,1,1).rotation.y=.785;
   part(crystal,gold,0,12,0,1,1.7,1);
  }
  // Low-poly detail repeated in batches to keep the number of draw calls small.
  function repeat(g,m,n,place){
   const batch=new T.InstancedMesh(g,m,n),o=new T.Object3D();
   for(let j=0;j<n;j++){
    o.rotation.set(0,0,0);o.scale.setScalar(1);place(o,j,j*2*Math.PI/n);
    o.updateMatrix();batch.setMatrixAt(j,o.matrix)
   }
   root.add(batch);
  }
  repeat(box,gold,16,(o,j,a)=>{
    o.position.set(2*Math.cos(a),.132,2*Math.sin(a));o.rotation.y=-a;o.scale.set(j%4?.2:.55,.04,.09)
  });
  repeat(crystal,accent,14,(o,j,a)=>{
    const r=5.6+Math.cos(j*3)*.55;
    o.position.set(r*Math.cos(a),.02,r*Math.sin(a));
    const s=.32+.15*Math.cos(j*1.81);
    o.scale.set(s,.8+.47*Math.sin(j*2.2),s);o.rotation.z=.25*Math.cos(a)
  });
  repeat(disc,gold,4,(o,j)=>{
    const a=i===2?4:i===1?4:4.42;
    o.position.set(j%2?a:-a,j>1?.64:.29,i===2?4:0);
    o.scale.set(.92,.14,.92)
  });
  if(i===1){
   repeat(box,gold,12,(o,j,a)=>{
    o.position.set(Math.cos(a)*3,7+Math.sin(a)*3,0);o.rotation.z=a;
    o.scale.set(.52,.15,.38)
   });
   for(const s of [-1,1]){
    part(disc,gold,4*s,5.4,0,.77,.21,.77);
    part(crystal,accent,4*s,3.4,.67,.36,1.43,.18);
    part(disc,slate,4*s,.32,0,1.18,1.05,1.18)
   }
  }else if(i===2){
   repeat(box,gold,8,(o,j)=>{
    o.position.set(j%2?4:-4,1.15+Math.floor(j/4)*3.9,j%4<2?4:-4);o.scale.set(.88,.22,.88)
   });
   for(const s of [-1,1]){
    part(box,oak,0,6,4*s,9.3,.48,.58);
    part(disc,gold,2.75*s,5,4,.09,2,.09);
    part(new T.IcosahedronGeometry(.6,0),bright,2.75*s,4.25,4,1,1.45,1)
   }
  }else{
   repeat(crystal,mint,11,(o,j)=>{
    const a=Math.PI*j/10;o.position.set(4*Math.cos(a),2+4*Math.sin(a),.4);o.rotation.z=a;
    o.scale.set(j%2?.43:.72,.23,.22)
   });
  }
  const seal=part(new T.CylinderGeometry(.88,.88,.27,12),gold,0,2,0,1,1,1);
  const inset=new T.Mesh(crystal,bright);inset.scale.set(.6,.24,.6);seal.add(inset);
  const beam=part(new T.CylinderGeometry(.12,1.3,54,8,1,true),new T.MeshBasicMaterial({color:c,transparent:true,opacity:.32,depthWrite:false,blending:T.AdditiveBlending}),0,28,0,1,1,1);
  return {root,seal,beam,bright,name:names[i],c,got:false};
 });
 let count=0,cache=[],timer=0,active=false;
 function reset(){
  count=0;active=true;cache=[];timer=0;
  for(const m of marks){m.got=false;m.seal.visible=m.beam.visible=true;m.bright.color.setHex(m.c)}
  hud.hidden=false;draw();
 }
 function draw(){
  hud.innerHTML=`<b>Знаки острова</b><span>Печати ${count}/3　 Сундуки ${opened}</span>`;
 }
 function step(dt,t){
  if(paused||!active)return;
  timer-=dt;
  const P=pl.position;
  if(timer<=0){
   timer=.24;
   const radius=18+(pi===8?36:0)+(hasGear(5)?22:0)+relicBonus(3);
   cache=chests.filter(o=>!o.open&&(o.g.position.distanceToSquared(P)<radius**2||o.gold&&hasGear(15)));
  }
  for(const m of marks){
   if(m.got)continue;
   m.seal.rotation.set(Math.PI/2,t*.002,0,'YXZ');m.seal.position.y=2+.25*Math.sin(t*.003);
   if(riding||glide||skyd||zip||inCan||P.distanceTo(m.root.position)>3.35)continue;
   count++;window.collectSeal();m.got=true;m.beam.visible=m.seal.visible=false;m.bright.color.setHex(0x59ff94);
   const xp=120+(pi===10?70:0);seasonAward(xp,'seal');
   const extra=(pi===7?25:0)+(hasGear(25)?15:0);
   if(extra)window.__addCoins(extra);
   spark(P.x,P.y+1,P.z,24);snd('pickup');say(m.name+' · +'+xp+' XP'+(extra?' · +'+extra+' монет':''));draw()
  }
 }
 function map(ctx,tc,big){
  ctx.save();ctx.textAlign='center';ctx.font='bold 10px sans-serif';ctx.lineWidth=3;ctx.strokeStyle='#091930';
  for(const o of cache){if(o.open)continue;const [x,y]=tc(o.g.position.x,o.g.position.z);ctx.fillStyle=o.gold?'#ffb138':'#fff1ae';ctx.strokeRect(x-2,y-2,5,4);ctx.fillRect(x-2,y-2,5,4)}
  for(const m of marks){
   let [x,y]=tc(m.root.position.x,m.root.position.z);
   if(!big){const mid=$('mm').width/2,lim=mid-12,d=Math.hypot(x-mid,y-mid);if(d>lim){if(m.got)continue;x=mid+lim*(x-mid)/d;y=mid+lim*(y-mid)/d}}
   ctx.fillStyle=m.got?'#55efab':'#ffcf36';ctx.beginPath();ctx.moveTo(x,y-8);ctx.lineTo(x+6,y);ctx.lineTo(x,y+8);ctx.lineTo(x-6,y);ctx.closePath();ctx.stroke();ctx.fill();
   if(big){islandLabel(ctx,m.name,x,y,'#ffce50',true)}
  }
  ctx.restore()
 }
 function chest(o){
  draw();timer=0;
  const extra=(pi===0?1:pi===5?4:pi===9&&opened%3===0?16:pi===13&&o.gold?40:0)+relicBonus(0)+(hasGear(10)?2:0);
  coins+=extra;
  if(pi===4)addMat('wood',16);
  if(pi===6)addMat('metal',12);
  if(pi===11)addMat('stone',20);
  if(hasGear(30)&&opened%4===0)spawnLoot('echo',pl.position.x+1,pl.position.z);
 }
 return {reset,step,map,chest,label(p){return marks.find(m=>m.root.position.distanceTo(p)<12)?.name}}
})();

// Permanent trophy styles are applied each time the airship departs.
function trophyStyles(){
 // Fleet applies the unlocked Azure model when no other wing is equipped.
 if(islandStats.wins>=5&&!BUS.g.userData.captain){
  BUS.g.userData.captain=true;
  for(const part of BUS.g.children){
   if(part.geometry?.type==='SphereGeometry')part.material.color.setHex(0x1a3283);
   if(part.geometry?.type==='TorusGeometry')part.material.color.setHex(0xffb222)
  }
  for(const s of [-1,1]){
   const coin=mkToken();for(const sprite of [...coin.children])if(sprite.isSprite)coin.remove(sprite);coin.position.set(s*7,9,0);coin.rotation.y=s*Math.PI/2;coin.scale.setScalar(3.5);BUS.g.add(coin)
  }
 }
}
