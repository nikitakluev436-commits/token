// Optional, drop-in MP3s. Only request a slot when its event actually happens.
const SoundSlots=(()=>{
 const missing=new Set(),active=new Set(),loops=new Map(),last=new Map();
 const path=n=>'sfx/'+n+'.mp3';
 // Reuse the compact set first. Individual files from previous builds still work.
 const shared={car_enter:'car_door',car_exit:'car_door',car_land:'car_crash',car_splash:'water_enter',car_hit_post:'car_crash',car_hit_wall:'car_hit_tree',car_hit_bush:'bush_break'};
 function once(n,volume=.65,fallback=null,position=null){
  const common=shared[n];
  if(common)return single(common,volume,()=>single(n,volume,fallback,position),position);
  return single(n,volume,fallback,position)
 }
 function single(n,volume=.65,fallback=null,position=null){
  if(window.mutedFX||document.hidden)return;
  const now=performance.now();
  if(now-(last.get(n)??-Infinity)<75)return;
  last.set(n,now);
  const fail=()=>{missing.add(n);if(!window.mutedFX&&!document.hidden)fallback?.()};
  if(missing.has(n))return fail();
  if(active.size>=14)return;
  const a=new Audio();active.add(a);
  const done=()=>{active.delete(a);a.onerror=a.onended=null};
  const error=()=>{if(active.has(a)){a.pause();done();fail()}};
  a.onended=done;a.onerror=error;a.volume=Math.min(volume,1);a.src=path(n);
  if(position){a.anchor=position;a.level=volume;a.soundName=n}
  a.play().catch(error)
 }
 function world(n,p,vol,old){
  if(window.mutedFX||!p)return;
  const pos=new THREE.Vector3(p.x,p.y,p.z);
  const m=WorldAudio.mix(n,pos);if(!m.gain)return;
  const fallback=old?()=>WorldAudio.play(old,pos,vol):null;
  if(location.protocol==='file:')return once(n,vol*m.gain,fallback,pos);
  const individual=()=>WorldAudio.play(n,pos,vol,fallback||(()=>{}));
  return shared[n]?WorldAudio.play(shared[n],pos,vol,individual):individual()
 }
 function loop(n,on,level,rate=1){
  let a=loops.get(n);
  if(!on||window.mutedFX||document.hidden||missing.has(n)){
   if(a&&!a.paused)a.pause();
   return
  }
  if(!a){
   a=new Audio();loops.set(n,a);a.loop=true;a.preservesPitch=false;
   a.onerror=()=>{a.pause();missing.add(n)};a.src=path(n)
  }
  a.volume=level;
  if(Math.abs(a.playbackRate-rate)>.012)a.playbackRate=rate;
  if(a.paused&&!a.busy){
   a.busy=true;
   a.play().catch(e=>{if(e.name!=='AbortError')missing.add(n)}).finally(()=>a.busy=false)
  }
 }
 function stop(){
  for(const a of loops.values())a.pause();
  for(const a of active){a.onerror=null;a.pause()}
  active.clear();last.clear()
 }
 function tick(){
  window.MatchMusic?.tick();
  if(document.hidden||window.mutedFX){stop();return}
  for(const a of active)if(a.anchor)a.volume=Math.min(1,a.level*WorldAudio.mix(a.soundName,a.anchor).gain);
  const live=!paused&&!Battle.ended&&!Battle.watching&&document.getElementById('start').classList.contains('hide');
  const car=live&&Rally.active,boat=live&&Travel.mount?.type==='boat';
  const c=Math.min(1,Rally.speed/57),b=Math.min(1,Travel.boatSpeed/76);
  loop('car_engine_loop',car,.18+.16*c,.73+.82*c);
  loop('car_drift_loop',car&&Rally.sliding,.26,.9+.28*c);
  loop('boat_engine_loop',boat,.17+.18*b,.76+.7*b);
  loop('boat_wake_loop',boat&&b>.12,.08+.18*b,.87+.28*b);
  loop('glider_wind_loop',live&&glide,.2);
  loop('swim_loop',live&&Travel.swim&&!boat&&!car&&(k.KeyW||k.KeyS||k.KeyA||k.KeyD||k.ArrowUp||k.ArrowDown||k.ArrowLeft||k.ArrowRight||Math.hypot(jx,jz)>.1),.24)
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
 return {once,world,tick,stop}
})();
