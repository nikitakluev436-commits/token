// Positional one-shots. Camera right axis sets stereo, avatar sets listening distance.
const WorldAudio=(()=>{
 const cache=new Map(),voices=new Set(),right=new THREE.Vector3();let generation=0;
 const ranges={car_crash:42,bush_break:18,car_hit_tree:46,car_hit_bush:18,car_hit_post:42,car_hit_wall:48,tree_land:38,tree_snap:35,build_wall:29,chest_open:22,pickup:12,build:29,enemy_hit:19,enemy_die:24,wall_break:32,pickaxe_hit:18,blaster:54,shotgun:60,sniper:85,explosion:92,rocket:68};
 function mix(name,pos){
  const ear=Battle.watching?cam.position:pl.position,dx=pos.x-ear.x,dy=pos.y-ear.y-(Battle.watching?0:1.35),dz=pos.z-ear.z;
  const d=Math.hypot(dx,dy,dz),r=ranges[name]||32;
  right.set(1,0,0).applyQuaternion(cam.quaternion);
  const pan=(right.x*dx+right.z*dz)/Math.max(1,Math.hypot(dx,dz));
  const gain=Math.max(0,1-(d/r)**2)**2/(1+(d/8)**1.65);
  return {gain,pan,hz:Math.max(950,17500/(1+d*.14))}
 }
 function update(){
  for(const v of voices){
   const m=mix(v.name,v.pos),t=AC.currentTime;
   if(!m.gain||window.mutedFX){v.src.stop();voices.delete(v);continue}
   v.pan.pan.setTargetAtTime(m.pan,t,.022);v.filter.frequency.setTargetAtTime(m.hz,t,.05);
   v.gain.gain.setTargetAtTime(m.gain*v.volume,t,.028)
  }
 }
 async function play(name,position,volume=.45,fallback=null){
  if(window.mutedFX||!position)return;
  const pos=new THREE.Vector3().copy(position),id=generation;
  if(!mix(name,pos).gain)return;
  const ctx=ac();if(!ctx)return;
  if(!cache.has(name))cache.set(name,fetch('sfx/'+name+'.mp3').then(r=>r.arrayBuffer()).then(a=>ctx.decodeAudioData(a)).catch(()=>null));
  const buf=await cache.get(name),m=mix(name,pos);
  if(!buf&&fallback){if(id===generation&&m.gain&&!window.mutedFX)fallback();return}
  if(id!==generation||!m.gain||window.mutedFX||ctx.state!=='running')return;
  if(voices.size>=12){
   const quiet=[...voices].sort((a,b)=>a.gain.gain.value-b.gain.gain.value)[0];
   if(quiet.gain.gain.value>volume*m.gain)return;
   quiet.src.stop();voices.delete(quiet)
  }
  const src=buf?ctx.createBufferSource():ctx.createOscillator(),filter=ctx.createBiquadFilter(),pan=ctx.createStereoPanner(),gain=ctx.createGain();
  if(buf)src.buffer=buf;else src.frequency.value=330;
  filter.channelCountMode='explicit';filter.channelCount=1;filter.frequency.value=m.hz;
  pan.pan.value=m.pan;gain.gain.value=volume*m.gain;
  src.connect(filter).connect(pan).connect(gain).connect(ctx.destination);
  const v={src,pos,name,volume,filter,pan,gain};voices.add(v);
  src.onended=()=>{voices.delete(v);for(const node of [src,filter,pan,gain])node.disconnect()};
  src.start();if(!buf)src.stop(ctx.currentTime+.085)
 }
 return {mix,play,update,clear(){generation++;for(const v of voices)v.src.stop();voices.clear()}}
})();
