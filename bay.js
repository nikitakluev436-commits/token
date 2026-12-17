(()=>{
const $=id=>document.getElementById(id),ui=i=>'<i class="bu row'+Math.floor(i/4)+'" style="background-position:'+i%4*100/3+'% '+Math.floor(i/4)*100/3+'%"></i>';
const read=k=>{try{return localStorage.getItem('harbor.'+k)}catch{}},write=(k,v)=>{try{localStorage.setItem('harbor.'+k,v)}catch{}};
window.bayIcon=ui;
$('port').innerHTML=`<div id="sea"></div><div id="hero"></div>
<div id="bar"><button id="profile"><span id="face"></span><span>Капитан<small id="lobbyLevel"></small><progress id="pXP" max="350"></progress></span></button>
<button id="path" aria-label="Жетоны и путь капитана">${ui(5)}<b></b></button><button id="lobbyCoinShop">${ui(6)}<b id="lobbyCoins"></b></button><button id="lobbySettings" aria-label="Настройки">${ui(3)}</button></div>
<div id="rail">${['lobbyShop','locker','lobbyQuests'].map((id,i)=>'<button id="'+id+'">'+ui(i)+['Магазин','Гардероб','Задания'][i]+'</button>').join('')}</div>
<button id="legend">${ui(5)}<span>Найди пиратский жетон!</span></button>
<button id="lobbyDaily" title="Сундук дня" aria-label="Сундук дня">${ui(8)}</button>
<button id="lobbyPassTeaser"></button>
<div id="launch"><button id="mode"></button><button id="lobbyPlay">ИГРАТЬ <b>▸</b></button></div>
<dialog id="modes"><button id="exitMode" aria-label="Закрыть">×</button><h2>Выбери режим</h2><div>
<button id="go"><i></i>Свободный поиск<small>Исследуй остров и ищи жетон в своём темпе</small></button>
<button id="goComp"><i></i>Королевская битва<small>Останься последним среди 150 соперников · Локальная игра</small></button></div></dialog>`;
window.refreshBay=()=>{
 const lv=seasonLevel(),{xp,ready}=passState(),o=Fleet.item(ready||Math.min(lv+1,40));
 $('path').lastChild.textContent=islandStats.wins;$('pXP').value=lv===40?350:xp;
 $('face').innerHTML=crewPortrait().includes('captain')?Fleet.icon(Fleet.current(0)):crewPortrait();
 $('legend').querySelector('span').textContent=islandStats.wins?'Как найти жетон?':'Найди пиратский жетон!';
 $('lobbyPassTeaser').innerHTML=Fleet.icon(o)+'<span>Боевой пропуск · '+lv+'<small>'+(ready?'Забрать · ':lv===40?'Сезон завершён':'Далее · ')+(lv===40&&!ready?'':o.name)+'</small><progress max="350" value="'+(lv===40?350:xp)+'"></progress></span>';
 try{$('lobbyDaily').classList.toggle('taken',JSON.parse(localStorage.ptg_lobby_daily_v1||'{}').day===new Date().toLocaleDateString('en-CA'))}catch{}
};
let music=read('music')!=='0',audio,step=0;window.mutedFX=read('fx')==='0';
// Two audio elements overlap at the loop boundary. Playback survives match and menu transitions.
const tracks=[new Audio(),new Audio()];
const overlap=a=>Math.min(8.5,a.duration*.12);
let level=Number(read('matchVolume')??22),active=0,crossing=false,starting=false,joining=false,blocked=false,failed=false,lastTime=0;
if(!Number.isFinite(level))level=22;
level=Math.max(0,Math.min(100,level));
for(const a of tracks){a.loop=true;a.preload='auto';a.volume=0;a.src='sfx/music.mp3'}
function applyMusicVolume(){
 const a=tracks[active],b=tracks[1-active],v=music?level/100:0;
 if(!crossing){a.volume=v;b.volume=0;return}
 const f=Math.max(0,Math.min(1,(a.currentTime-(a.duration-overlap(a)))/overlap(a)));
 a.volume=v*Math.cos(f*Math.PI/2);b.volume=v*Math.sin(f*Math.PI/2)
}
function suspend(){
 for(const a of tracks)if(!a.paused)a.pause();
 crossing=false;joining=false;applyMusicVolume()
}
// Match resets intentionally keep the soundtrack's position.
function resetTrack(){applyMusicVolume()}
function tickTrack(){
 if(!music||!level){suspend();return}
 const a=tracks[active],b=tracks[1-active];
 if(a.paused&&!starting&&!blocked&&!failed){
  starting=true;a.play().catch(e=>{if(e.name==='NotAllowedError')blocked=true;else if(e.name!=='AbortError')failed=true}).finally(()=>starting=false)
 }
 if(!a.paused&&Number.isFinite(a.duration)&&a.duration>3){
  const remain=a.duration-a.currentTime;
  if(remain<overlap(a)&&!crossing&&!joining){
   joining=true;try{b.currentTime=0}catch{}
   b.play().then(()=>{if(music&&level)crossing=true;else b.pause()}).catch(()=>{}).finally(()=>joining=false)
  }
  if(crossing&&(remain<.1||a.currentTime+0.2<lastTime)){
   a.pause();active=1-active;crossing=false;lastTime=b.currentTime;try{a.currentTime=0}catch{}
  }
  lastTime=tracks[active].currentTime;
 }
 applyMusicVolume()
}
window.MatchMusic={tick:tickTrack,reset:resetTrack};
for(const evt of ['pointerdown','keydown'])document.addEventListener(evt,e=>{if(e.isTrusted){blocked=false;tickTrack()}},true);
function tone(hz,len,vol,delay=0){if(!audio||audio.state!=='running')return;let o=audio.createOscillator(),g=audio.createGain(),n=audio.currentTime+delay;o.frequency.value=hz;o.connect(g);g.connect(audio.destination);g.gain.setValueAtTime(.0001,n);g.gain.exponentialRampToValueAtTime(vol,n+.016);g.gain.exponentialRampToValueAtTime(.0001,n+len);o.start(n);o.stop(n+len+.02)}
document.addEventListener('click',e=>{if(!e.target.closest('button')||!e.isTrusted)return;audio=ac();if(!mutedFX){tone(540,.09,.045);if(e.target.closest('#claim,#wear,#lobbyDaily,#buyPick,#takeAll')){tone(740,.25,.05,.06);tone(980,.35,.05,.15)}}},true);
document.addEventListener('DOMContentLoaded',()=>{
 $('locker').onclick=()=>Fleet.wardrobe();$('path').onclick=()=>Fleet.wardrobe(Array.from({length:6},(_,i)=>Fleet.trophy(i)).find(j=>!Fleet.owned(j))||Fleet.trophy(5),true);
 $('mode').onclick=()=>$('modes').showModal();$('exitMode').onclick=()=>$('modes').close();
 for(let id of ['go','goComp']){const btn=$(id),fn=btn.onclick;btn.onclick=()=>{fn();write('mode',id);$('mode').innerHTML=ui(id==='go'?10:9)+(id==='go'?'Свободный поиск':'Королевская битва')+'<b>⌃</b>';$('modes').close()}}
 $(read('mode')==='go'?'go':'goComp').click();
 const settings=$('lobbySettings').onclick;$('lobbySettings').onclick=()=>{settings();$('lobbyInfo').querySelector('h2').textContent='Настройки';const el=$('lobbyInfo').querySelector('.lobby-info-body');el.insertAdjacentHTML('afterbegin','<button id="musicOpt"></button> <button id="fxOpt"></button><p><label>Громкость музыки <input type="range" min="0" max="100" id="matchVolume"> <output id="matchPercent"></output></label></p><p><label>Графика <select id="qualityOpt"><option value="auto">Авто</option><option value="low">Эконом</option><option value="high">Высокое</option></select></label></p>');const slider=$('matchVolume');slider.value=level;slider.oninput=()=>{level=Number(slider.value);applyMusicVolume();write('matchVolume',level);$('matchPercent').textContent=level+'%'};$('matchPercent').textContent=level+'%';$('qualityOpt').value=window.gameQuality?.()||'auto';$('qualityOpt').onchange=e=>window.setGameQuality?.(e.target.value);function sync(){$('musicOpt').textContent='Музыка '+(music?'вкл':'выкл');$('fxOpt').textContent='Звуки '+(mutedFX?'выкл':'вкл')}sync();$('musicOpt').onclick=()=>{music=!music;write('music',+music);sync()};$('fxOpt').onclick=()=>{window.mutedFX=!mutedFX;write('fx',+!mutedFX);sync()}};
 $('port').onpointermove=e=>$('sea').style.setProperty('--offset',(e.clientX/innerWidth-.5)*12+'px')
})
})();
