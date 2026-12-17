const centralPorts=POI.slice().sort((a,b)=>Math.hypot(a.x,a.z)-Math.hypot(b.x,b.z)).slice(0,4);
function wallStep(p,x,z){
 for(const q of FrontierWorld.boxNear((p.x+x)*.5,(p.z+z)*.5))if(p.y<q[8]-(q.stair?.65:.06)&&p.y+1.75>q[7]&&Math.max(p.x,x)>q[0]-.34&&Math.min(p.x,x)<q[1]+.34&&Math.max(p.z,z)>q[2]-.34&&Math.min(p.z,z)<q[3]+.34)return true;
 return false
}
function breakHouse(h){
 const b=h.wall,j=Math.min(4,Math.floor((1-b[5]/b[6])*4));
 if(h.stage===j)return;h.stage=j;
 const top=h.y+h.h*(1-j/4),mesh=b[4];
 if(!h.unique){mesh.material=mesh.material.clone();h.unique=true}mesh.material.color.setHex([0xffedc8,0xeac195,0xb5886b,0x805440,0x513932][j]);
 mesh.position.y=(h.y-.4+top)*.5;mesh.scale.y=(top-h.y+.4)/(h.h+.4);
 b[8]=top;h.floor[4]=top;
 for(const [m,i,mat,col] of h.parts){
 const e=mat.elements;
 const hidden=j===4||j>0&&(e[13]>top+.12||(Math.abs(e[12]-h.x)>4.2&&e[13]>h.y+1&&Math.abs(e[14]-h.z)<.1)||e[13]+Math.abs(e[5])*.5>top+.2);
 m.setMatrixAt(i,hidden?new THREE.Matrix4().makeScale(0,0,0):mat);
 m.setColorAt(i,col.clone().multiplyScalar(1-j*.13));m.instanceMatrix.needsUpdate=m.instanceColor.needsUpdate=true
 }
 if(j){burst(h.x,top+1,h.z,0xb16c43,32);WorldAudio.play('wall_break',{x:h.x,y:top,z:h.z},.4)}
 if(j===4){let i=PLAT.indexOf(h.floor);if(i>=0)removeFloor(i)}
 BOT_NAV.ready=false;BOT_NAV.buckets=null
}
function restoreHouses(){
 for(const h of homes){
 let b=h.wall;if(!BOX.includes(b)){BOX.push(b);sc.add(b[4]);PLAT.push(h.floor)}
 b[5]=b[6];breakHouse(h)
 }
 lavaCooldown=0
}
const volcano=(()=>{
 const T=THREE,geo=new T.CircleGeometry(6.6,96);geo.rotateX(-Math.PI/2);
 const mat=new T.ShaderMaterial({uniforms:{clock:{value:0}},vertexShader:`varying vec2 q;void main(){q=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 q;uniform float clock;
 vec2 hash(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.545);}
 void main(){float t=clock*.6;vec2 p=q*.97+sin(q.yx*1.7+t)*.18+sin(q*3.1-t)*.05;
 float d=9.,e=9.;for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){vec2 g=vec2(float(i),float(j));vec2 h=g+.5+.38*sin(t+6.28*hash(floor(p)+g))-fract(p);float l=length(h);e=min(e,max(d,l));d=min(d,l);}
 float hot=1.-smoothstep(.018,.26,e-d);vec3 col=mix(vec3(.27,.027,.055),vec3(1.,.19,.015),.48+.44*sin(d*4.+t+q.y));col=mix(col,vec3(1.,.82,.18),hot*hot);gl_FragColor=vec4(col,1.);}`});
 const m=new T.Mesh(geo,mat);m.position.set(-210,VOLC+.24,125);sc.add(m);
 const basalt=new T.IcosahedronGeometry(1,1),rock=new T.MeshStandardMaterial({color:0x46253a,roughness:.76});
 for(let j=0;j<48;j++){const a=j*Math.PI/24,r=6.96+.27*Math.sin(j*8),o=new T.Mesh(basalt,rock);
 o.scale.set(.63+.27*Math.cos(j*9),.44+.31*Math.sin(j*4),.76);o.position.set(r*Math.cos(a),-.14,r*Math.sin(a));o.rotation.y=a*3.5;m.add(o)}
 const beads=[];for(let j=0;j<18;j++){let a=j*2.4,r=1+j%6*.91;
 const o=new T.Mesh(new T.SphereGeometry(.23,14,9),new T.MeshBasicMaterial({color:j%2?0xffbf16:0xff5410}));o.position.set(Math.cos(a)*r,0,Math.sin(a)*r);m.add(o);beads.push(o)}
 return t=>{mat.uniforms.clock.value=t;beads.forEach((o,i)=>{let f=(t*.55+i*.36)%1;o.position.y=Math.sin(f*3.14)*.28-.14;o.scale.setScalar(.25+f)})}
})();
let lavaCooldown=0;
function cockpit(u,on){
 if(!u.bridge){
 const T=THREE,g=new T.Group(),a=Fleet.driver();g.add(a.root);u.tilt.add(g);u.bridge=g;
 a.root.scale.setScalar(.56);a.root.position.set(0,.41,-.12);
 for(const l of a.limbs){l.leg.rotation.x=-1.5;l.shin.rotation.x=1.45;l.arm.rotation.x=-1.3;l.fore.rotation.x=-.5}
 function panel(c,x,y,z,w,h,d){let m=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshBasicMaterial({color:c}));m.position.set(x,y,z);m.rotation.x=-.42;g.add(m)}
 panel(0x0b204a,0,.83,.35,.98,.32,.13);
 for(let j=-3;j<4;j++){panel(j%2?0x22eaff:0xffb32b,j*.118,.855,.26,.072,.053,.03);panel(0x53ffeb,j*.118,.975,.31,.09,.025,.05)}
 }
 u.bridge.visible=on;u.visitor.visible=false
}
const viewRay=new THREE.Ray(),wallBounds=new THREE.Box3(),viewHit=new THREE.Vector3();
function surgeFrame(dt,n){
 const p=pl.position;volcano(n*.001);
 if(!paused){
 lavaCooldown-=dt;
 if(!Pilot.airborne&&!riding&&Math.hypot(p.x+210,p.z-125)<6.6&&p.y<VOLC+.95&&lavaCooldown<=0){lavaCooldown=.56;if(!Pilot.active)hurt(12);burst(p.x,p.y+.35,p.z,0xff7610,8)}
 }
 if(Pilot.active||riding||inCan||window.__cam)return;
 const o=viewRay.origin.set(p.x,p.y+1.42,p.z),d=viewRay.direction;
 if(pitch<0&&!glide&&!skyd){
 const a=-pitch,c=Math.cos(a),s=Math.sin(a);
 d.set(-Math.sin(yaw)*c,s,-Math.cos(yaw)*c);
 cam.position.copy(o).addScaledVector(d,-Math.min(5.2-adsK*2.4,1.09/Math.max(.02,s)));
 cam.position.x+=Math.cos(yaw)*.89;cam.position.z-=Math.sin(yaw)*.89;
 cam.lookAt(cam.position.clone().addScaledVector(d,30))
 }
 d.subVectors(cam.position,o);let len=d.length();if(len<.01)return;d.normalize();
 for(let b of FrontierWorld.along(o,d,len,false)){
 wallBounds.min.set(b[0]-.16,b[7]-.16,b[2]-.16);wallBounds.max.set(b[1]+.16,b[8]+.16,b[3]+.16);
 if(!wallBounds.containsPoint(o)&&viewRay.intersectBox(wallBounds,viewHit))len=Math.min(len,Math.max(.05,viewHit.distanceTo(o)-.08))
 }
 for(const col of FrontierWorld.along(o,d,len,true)){
 const [x,z,r]=col;
 if(col.grove?.bush)continue;
 if(r<1.1||Math.abs(x-o.x)>r+len||Math.abs(z-o.z)>r+len)continue;
 const a=d.x*d.x+d.z*d.z,b=(o.x-x)*d.x+(o.z-z)*d.z,c=(o.x-x)**2+(o.z-z)**2-r*r;
 if(a>.0001&&b<0&&c>=0&&b*b>=a*c){let l=(-b-Math.sqrt(b*b-a*c))/a;if(o.y+l*d.y<col.hi&&o.y+l*d.y>col.lo)len=Math.min(len,Math.max(.08,l-.11))}
 }
 for(let l=.2;l<len;l+=.17){const x=o.x+d.x*l,z=o.z+d.z*l;if(o.y+d.y*l<H(x,z)+.16){len=l-.13;break}}
 cam.position.copy(o).addScaledVector(d,len);
 if(len<.84)pl.visible=false
}
