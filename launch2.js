window.Logbook=Logbook;
WorldStream.build();LivingColor.build();HarborWorld.build();HorizonWorld.build();Travel.build();Tides2.build();Meadow.build();Scenery.build();Grove.build();
const AtlasMenu=(()=>{
 const list=document.createElement('aside'),stops=[[804,35],[777,200],[-488,-575],[-450,-486],[-858,78],[-81,559],[-102,646],[662,119]];
 list.id='atlasMenu';list.hidden=true;document.body.append(list);
 function close(){const c=$('mm');list.hidden=true;c.classList.remove('big');c.width=c.height=240}
 function refresh(){list.hidden=gameMode!=='sandbox'||!$('mm').classList.contains('big')||Battle.ended||Battle.watching}
 function teleport(i){
  if(gameMode!=='sandbox'||Battle.ended||paused||!stops[i])return;
  if(Pilot.active||Travel.mount||Travel.climbing){say('Сначала выйди из транспорта или закончи подъём');return}
  if(riding)jumpBus();diveAge=99;closeGlide();Travel.stopSlide();zip=inCan=null;skyd=vy=hvx=hvz=jb=0;near=nl=null;prog=0;
  const [x,z]=stops[i];pl.position.set(x,Math.max(-.68,Hs(x,z)),z);safe.copy(pl.position);yaw=i===1?Math.PI:i===2||i===5?-Math.PI/2:0;pitch=.25;
  close();if(!touchUI)lock();say(Regions.areas[i][0])
 }
 Regions.areas.forEach(([name],i)=>{
  const b=document.createElement('button');b.textContent=name;b.onclick=()=>teleport(i);list.append(b)
 });
 return {close,refresh,teleport}
})();
