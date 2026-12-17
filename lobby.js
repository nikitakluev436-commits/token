(()=>{'use strict';
const $=id=>document.getElementById(id), art=window.portArt;
let selectedMode='competition',bootFinished=false;
function setBoot(pct,label){const f=$('bootFill'),t=$('bootStatus');if(f)f.style.width=Math.max(0,Math.min(100,pct))+'%';if(t)t.textContent=label+' · '+Math.round(pct)+'%'}
function delay(ms){return new Promise(r=>setTimeout(r,ms))}
async function imageReady(src){return new Promise(resolve=>{const im=new Image();im.onload=()=>resolve(true);im.onerror=()=>resolve(false);im.src=src;if(im.decode)im.decode().then(()=>resolve(true)).catch(()=>{});setTimeout(()=>resolve(false),6500)})}
async function boot(){
 setBoot(75,'Поднимаем паруса');
 await Promise.race([Promise.all(['assets/bay.webp','assets/pirates.webp','assets/icons.webp'].map(imageReady)),delay(2000)]);
 setBoot(100,'Остров готов');refreshLobby();bootFinished=true;$('bootScreen').classList.add('done');
 const ready=()=>window.sdkReady?.then(s=>s.features?.LoadingAPI?.ready()).catch(()=>{});
 if(window.sdkReady)ready();else window.addEventListener('load',ready,{once:true});
}
function refreshLobby(){
 $('start').classList.toggle('sunset',islandStats.wins>=15);const lv=window.seasonLevel();$('lobbyCoins').textContent=window.__getCoins();
 $('lobbyLevel').textContent='Ур. '+lv;refreshBay()
}
function chooseMode(m){selectedMode=m;for(const id of ['go','goComp'])$(id).setAttribute('aria-pressed',String((id==='go')===(m==='sandbox')))}
function launch(){if(!bootFinished||window.startingGame)return;const mode=selectedMode;queueRace(mode,()=>window.start(mode))}
function info(title,body){let el=$('lobbyInfo');if(!el){el=document.createElement('div');el.id='lobbyInfo';el.className='lobby-info-overlay';el.innerHTML='<section><button class="lobby-info-close">✕</button><h2></h2><div class="lobby-info-body"></div></section>';document.body.appendChild(el);el.querySelector('button').onclick=()=>el.classList.add('hide');el.addEventListener('click',e=>{if(e.target===el)el.classList.add('hide')})}el.querySelector('h2').textContent=title;el.querySelector('.lobby-info-body').innerHTML=body;el.classList.remove('hide')}
function dailyBonus(){const key='ptg_lobby_daily_v1',today=new Date().toLocaleDateString('en-CA');let saved={};try{saved=JSON.parse(localStorage.getItem(key)||'{}')}catch(e){}if(saved.day===today){info('ЕЖЕДНЕВНЫЙ БОНУС','<p>Сегодня бонус уже забран. Загляни завтра — на острове будут новые награды.</p>');return}saved.day=today;localStorage.setItem(key,JSON.stringify(saved));window.__addCoins?.(100);refreshLobby();info('СУНДУК ДНЯ','<div class="daily-prize"><img src="assets/lobby-treasure-card.webp" width="120"></div><p><b>+100 монет</b> добавлено в твой запас. Возвращайся завтра за следующим бонусом.</p>')}
function bind(){ $('go').onclick=()=>chooseMode('sandbox');$('goComp').onclick=()=>chooseMode('competition');$('lobbyPlay').onclick=launch;chooseMode('competition');
  $('lobbyPassTeaser').onclick=()=>window.openTreasureSeason?.('pass');$('lobbyQuests').onclick=()=>window.openTreasureSeason?.('daily');$('lobbyShop').onclick=()=>window.openShop?.();$('lobbyCoinShop').onclick=()=>window.openShop?.();$('lobbyDaily').onclick=dailyBonus;
 $('profile').onclick=()=>info('ЖУРНАЛ КАПИТАНА',`<p>Открыто сундуков с обновления　<b>${islandStats.chests}</b><br>Найдено жетонов　<b>${islandStats.wins}</b><br>Уровень сезона　<b>${window.seasonLevel()}</b></p><p>За 3 жетона — дельтаплан «Лазурь». За 5 — корабль «Флагман». Все трофеи показаны в разделе «Путь капитана».</p>`);
 $('legend').onclick=()=>info('ЗНАКИ И ЖЕТОНЫ','<p>В королевской битве останься последним игроком. Зона постепенно сужается и наносит урон за её пределами.</p><p>Жетон может выпасть из сундука. После 12, 18 и 25 открытий шанс повышается до 15%, 30% и 50%. Каждая находка даёт 150 монет и 350 XP.</p><p>Три жетона открывают облик дельтаплана, пять — воздушного корабля.</p>');
 $('lobbySettings').onclick=()=>info('УПРАВЛЕНИЕ','<p><b>WASD</b> — движение · <b>Мышь</b> — обзор · <b>Пробел</b> — прыжок · <b>E</b> — взаимодействие · <b>F</b> — действие · <b>M</b> — карта · <b>P</b> — кирки и выход в порт.</p><p>На телефоне используй экранный джойстик и кнопки справа. Меню кирок позволяет вернуться в порт.</p>');
}
const css=document.createElement('style');css.textContent=`#start .lobby-mode-picker .mode-grid button.chosen{outline:3px solid #fff7b0;outline-offset:2px;filter:brightness(1.13)}.lobby-info-overlay{position:fixed;z-index:150;inset:0;display:flex;align-items:center;justify-content:center;padding:16px;background:#031321c9;backdrop-filter:blur(8px)}.lobby-info-overlay.hide{display:none}.lobby-info-overlay section{position:relative;width:min(480px,100%);padding:26px;border:2px solid #f3d17b;border-radius:20px;background:linear-gradient(145deg,#173e53,#091e32);color:#fff1ce;box-shadow:0 20px 70px #000b;text-align:center}.lobby-info-overlay h2{margin:0 35px 15px 0;text-align:left;color:#ffe18a;font:1000 23px system-ui}.lobby-info-overlay p{font:600 14px/1.55 system-ui;color:#d5e8e5}.lobby-info-close{position:absolute;right:12px;top:12px;padding:4px 11px;background:#294c5e;color:white;border:1px solid #eacb83;font-size:18px}.daily-prize{font-size:70px;filter:drop-shadow(0 0 18px #ffca48)}.lobby-stats{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.lobby-stats>div{padding:12px 4px;border:1px solid #b68d50;border-radius:12px;background:#0a2639}.lobby-stats b,.lobby-stats small{display:block}.lobby-stats b{font:1000 22px system-ui;color:#ffdf83}.lobby-stats small{font:600 10px system-ui;color:#c2d7d9}`;document.head.appendChild(css);
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{bind();boot()},{once:true});else{bind();boot()}
window.refreshPirateLobby=refreshLobby;
})();
