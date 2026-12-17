/* Treasure Tide season pass: progression and rewards are cosmetic/soft-currency only. */
(()=>{'use strict';
const KEY='ptg_season_treasure_tide_v2',MAX=40,STEP=350,$=id=>document.getElementById(id);
const today=()=>new Date().toLocaleDateString('en-CA');
const fresh=()=>({xp:0,claimed:[],cards:[],day:today(),daily:{chests:0,kills:0,minutes:0},dailyClaimed:[]});
let data=fresh(),panel=null,ysdk=null,adBusy=false,activeTab='pass';
try{const old=JSON.parse(localStorage.getItem(KEY)||'null');if(old&&typeof old==='object')data={...fresh(),...old,daily:{...fresh().daily,...(old.daily||{})}};else{const legacy=JSON.parse(localStorage.getItem('ptg_season_treasure_tide_v1')||'null');if(legacy)data={...fresh(),...legacy,daily:{...fresh().daily,...(legacy.daily||{})}}}}catch(e){}
function save(){try{localStorage.setItem(KEY,JSON.stringify(data))}catch(e){}}
function checkDay(){if(data.day!==today()){data.day=today();data.daily={chests:0,kills:0,minutes:0};data.dailyClaimed=[];save()}}checkDay();
function level(){return Math.min(MAX,Math.floor(data.xp/STEP)+1)}function levelXp(){return data.xp%STEP}
function toast(t){if(typeof window.say==='function')window.say(t);else console.info(t)}
window.collectSeal=()=>{checkDay();data.daily.seals=(data.daily.seals||0)+1;save()};
function award(n,reason){if(reason==='token'){checkDay();data.daily.expedition=1}const before=level();data.xp=Math.min(MAX*STEP,data.xp+n);save();if(level()>before)toast('⭐ Сезонный уровень '+level()+'!');refresh()}
function reward(l){if(l%10===0)return {kind:'chest',amount:0,label:'Капитанский сундук',art:'🎁'};if(l%5===0){const ci=Math.min(4,Math.floor((l+5)/10));return {kind:'card',amount:1,label:['','Неоновый прилив','Розовый шторм','Золотой горизонт','Праздничный залп'][ci]||'Карточка оружия',art:'image',img:`blast${ci}.webp`}}const amount=l%3===0?65:35;return {kind:'coins',amount,label:`${amount} монет`,art:'🪙'}}
function claimable(l){return level()>=l&&!data.claimed.includes(l)}
function giveReward(l,batch=false){if(!claimable(l))return;if(!data.relic&&relicLevels.includes(l))data.relic=l;const r=reward(l);if(r.kind==='coins'){window.__addCoins?.(r.amount)}else if(r.kind==='card'){data.cards.push(Math.min(4,Math.floor((l+5)/10)));data.cards=[...new Set(data.cards)]}else{window.__addCoins?.(180);data.cards.push(5);data.cards=[...new Set(data.cards)]}data.claimed.push(l);save();if(batch)return;refresh();toast('🎁 Награда уровня '+l+' получена!')}
const quests=[{id:'chests',key:'chests',name:'Открой 3 сундука',desc:'Исследуй остров и обыщи тайники',goal:3,xp:180,icon:'📦'},{id:'seals',key:'seals',name:'Собери 2 печати',desc:'Ищи золотые ромбы на карте',goal:2,xp:220},{id:'expedition',key:'expedition',name:'Найди пиратский жетон',desc:'Обыщи сундуки на острове',goal:1,xp:350}];
quests.push({id:'build',key:'build',name:'Поставь 3 постройки',desc:'Выбери деталь на панели строительства',goal:3,xp:150},{id:'dig',key:'dig',name:'Откопай сундук',desc:'Найди бугорок в песке',goal:1,xp:160});
window.progressQuest=k=>{checkDay();data.daily[k]=(data.daily[k]||0)+1;save()};
function questProgress(q){return Math.min(q.goal,data.daily[q.key]||0)}
const art=window.portArt=(i,crew=false)=>`<i class="tile ${crew?'crew':''}" style="background-position:${i%4*100/3}% ${Math.floor(i/4)*100/3}%"></i>`;
const names=['Рыжий Боцман','Матрос Крик','Клык','Капитан Вега','Барон Краб','Мастер Панцирь','Повар Фугу','Седой Шторм','Лис Туман','Лорд Бездны','Сова Пилот','Призрак рифа','Бронзовый Боб','Искра','Лев Адмирал','Золотой король'];
const tiers=names.map((_,i)=>Math.floor(i/4)*10+[1,4,7,10][i%4]);
const chapters=['Вольная гавань','Жемчужный риф','Ночное море','Корона вулкана'];
const portrait=l=>tiers.includes(l)?art(tiers.indexOf(l),true):'<i class="tile captain"></i>';
window.crewPortrait=()=>portrait(data.portrait);
let selected=1;
function makePanel(){
 if(panel)return panel;
 panel=document.createElement('section');panel.id='seasonPanel';panel.className='hide';
 panel.innerHTML=`<header>${art(11)}<strong>Боевой пропуск</strong><nav><button data-tab="pass">Награды</button><button data-tab="daily">Задания</button><button data-tab="collection">Коллекция</button></nav><button id="seasonClose" aria-label="Закрыть">✕</button></header>
 <div class="xp"><b id="lv"></b><progress max="350"></progress><span id="xp"></span><button id="takeAll"></button></div><div id="seasonBody"></div>
 <footer>Сундук от 45 XP　·　Печать от 120 XP　·　Жетон +350 XP<button id="seasonAd">▶ Видео · +50 монет</button></footer>`;
 document.body.appendChild(panel);$('seasonClose').onclick=close;$('seasonAd').onclick=watchRewarded;
 panel.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{activeTab=b.dataset.tab;refresh()});
 $('seasonAd').hidden=true;
 window.sdkReady?.then(s=>{ysdk=s;$('seasonAd').hidden=!s.adv?.showRewardedVideo}).catch(()=>{});
}
function open(tab='pass'){checkDay();makePanel();selected=Array.from({length:level()},(_,i)=>i+1).find(claimable)||level();activeTab=tab;panel.classList.remove('hide');window.__setPaused(true);document.exitPointerLock?.();refresh()}
function close(){panel.classList.add('hide');window.refreshPirateLobby()}
function refresh(){
 if(!panel||panel.classList.contains('hide'))return;
 panel.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('active',b.dataset.tab===activeTab));
 $('lv').textContent='Уровень '+level()+' / 40';$('xp').textContent=level()===MAX?'Максимум':levelXp()+' / 350 XP';
 panel.querySelector('progress').value=level()===MAX?350:levelXp();
 const available=Array.from({length:level()},(_,i)=>i+1).filter(claimable);
 $('takeAll').hidden=available.length<2;$('takeAll').textContent='Забрать все · '+available.length;
 $('takeAll').onclick=()=>{available.forEach(l=>giveReward(l,true));selected=level();refresh()};
 panel.classList.toggle('showPath',activeTab==='pass');$('seasonBody').scrollTop=0;if(activeTab==='pass')renderPass();else if(activeTab==='collection')renderCollection();else renderDaily()
}
const relicNames=['Крылья ветра','Указ короля','Песнь сирены','Астролябия','Прилив','Морская звезда','Яйцо змея','Нефрит','Рог глубин','Жемчужина','Перо ворона','Полумесяц','Часы бездны','Шар теней','Летучий голландец','Маска солнца','Пески времени','Перо феникса','Алмазный череп','Сердце вулкана'];
const relicLevels=relicNames.map((_,i)=>Math.floor(i/5)*10+[2,3,6,8,9][i%5]);
const gear={
 5:['Подзорная труба','Видишь сундуки на 22 м дальше. Шанс найти волшебный предмет — 45% вместо 30%.',10],
 10:['Кошель капитана','Ещё 2 монеты из каждого сундука.',1],
 15:['Компас глубин','Золотые сундуки видны на всей карте.',3],
 20:['Свиток прилива','Для пути печатей нужно на один сундук меньше.',2],
 25:['Кубок искателя','За каждую печать ещё 15 монет.',8],
 30:['Морское эхо','Каждый четвёртый сундук даёт компас «Эхо».',15],
 35:['Ключ прилива','Открываешь сундуки на 15% быстрее.',12],
 40:['Корона острова','Ещё на один сундук меньше для пути печатей.',11]
};
window.hasGear=l=>data.claimed.includes(l);
if(!data.relic)data.relic=data.claimed.find(l=>relicLevels.includes(l));
function bonus(l){
 const i=relicLevels.indexOf(l),rank=1+Math.floor(i/5);
 return [rank,rank*5,rank*.25,rank*9,rank*4][i%5]||0
}
window.relicBonus=k=>relicLevels.indexOf(data.relic)%5===k?bonus(data.relic):0;
function power(l){
 if(gear[l])return gear[l][1];
 const n=bonus(l);
 return [`+${n} мон. за сундук`,`+${n} XP за сундук`,`+${n} м к дальности открытия`,`+${n} м к поиску сундуков`,`+${n} материалов из сундука`][relicLevels.indexOf(l)%5]||'Портрет для профиля'
}

function pic(l){if(gear[l]&&l%10)return art(gear[l][2]);const j=relicLevels.indexOf(l);if(j>=0)return j%5===4?art([12,13,15,14][Math.floor(j/5)]):art(j-Math.floor(j/5)).replace('tile ','tile relic ');const r=reward(l);return tiers.includes(l)?portrait(l):r.img?`<img src="${r.img}" alt="">`:art(0)}
function rewardsFor(l){
 const r=reward(l),face=tiers.includes(l),relic=relicNames[relicLevels.indexOf(l)];
 const main=gear[l]?.[0]||relic||names[tiers.indexOf(l)];
 const image=gear[l]?art(gear[l][2]):pic(l);
 const extra=r.img?'Карточка':face&&gear[l]?names[tiers.indexOf(l)]+' +180':(r.amount||180)+' монет';
 const extraImage=r.img?`<img src="${r.img}" alt="">`:face&&gear[l]?portrait(l):art(0);
 const desc=r.img?'Коллекционная карточка «'+r.label+'»':face&&gear[l]?'Портрет «'+names[tiers.indexOf(l)]+'» и 180 монет':extra;
 const o=Fleet.item(l);return {face,relic,main:o.name,image:Fleet.icon(o),extra,extraImage,desc}
}
function renderPass(){
 const lv=level(),body=$('seasonBody');
 const cols=Array.from({length:MAX},(_,i)=>{
  const l=i+1,{main,image,extra,extraImage}=rewardsFor(l),got=data.claimed.includes(l);
  const state=got?'Получено':l<=lv?'Забрать':'Закрыто';
  return `<button data-tier="${l}" class="${got?'taken':l<=lv?'ready':'future'}"><small>Ур. ${l}</small>${image}<b>${main}</b><span>${state}</span></button>`
 }).join('');
 body.innerHTML=`<div id="routePass"><div class="paging"><button id="prev" aria-label="Назад">‹</button><button id="current">К моему уровню</button><button id="next" aria-label="Вперёд">›</button></div>
 <div id="rewardsLine">${cols}</div><div id="detail" aria-live="polite"></div></div>`;
 const roll=$('rewardsLine'),cards=[...roll.children];
 function focus(l,smooth=false){
  selected=Math.max(1,Math.min(l,MAX));l=selected;
  cards.forEach((el,i)=>el.setAttribute('aria-pressed',String(l===i+1)));
  const node=cards[l-1];
  const dx=node.offsetLeft-(roll.clientWidth-node.offsetWidth)/2;
  roll.scrollTo({left:dx,behavior:smooth&&!matchMedia('(prefers-reduced-motion: reduce)').matches?'smooth':'instant'});
  const {main,desc,image,relic}=rewardsFor(l),o=Fleet.item(l),got=Fleet.owned(o),locked=l>lv;
  const bonus=l===30?'Комплект из 4 предметов + компас «Эхо»':gear[l]?power(l):relic?'Реликвия «'+relic+'»':'';
  $('detail').innerHTML=`<button id="tryItem">${image}Примерить</button><div class="text"><small>${l>30?'БОНУС':'УР.'} ${l} · ${Fleet.cats[o.cat]} · ${locked?'Ещё '+((l-1)*STEP-data.xp)+' XP':got?'Получено':'Доступно'}</small><h2>${main}</h2><div>Бонус · ${desc}${bonus?' · '+bonus:''}</div></div><button id="claim">${locked?'К заданиям':!got?'Забрать':l===30?'Надеть комплект':Fleet.current(o.cat)===o?'Снять':'Надеть'}</button>`;
  $('tryItem').onclick=()=>Fleet.wardrobe(o);
  $('claim').onclick=()=>{if(locked){activeTab='daily';refresh()}else if(!got){giveReward(l);$('detail').classList.add('celebrating')}else if(l===30){Fleet.royal();$('claim').textContent='Комплект надет'}else{Fleet.equip(o);focus(l)}}

 }
 function page(delta){
  const w=cards[0].offsetWidth,step=Math.max(1,Math.floor(roll.clientWidth/w)-1);
  focus(Math.floor(roll.scrollLeft/w)+1+delta*step,true)
 }
 const edges=()=>{$('prev').disabled=roll.scrollLeft<2;$('next').disabled=roll.scrollWidth-roll.clientWidth-roll.scrollLeft<2};
 roll.onscroll=edges;
 roll.onwheel=e=>{if(Math.abs(e.deltaY)>Math.abs(e.deltaX)){e.preventDefault();roll.scrollLeft+=e.deltaY}};
 $('prev').onclick=()=>page(-1);$('next').onclick=()=>page(1);
 $('current').onclick=()=>focus(lv,true);
 cards.forEach((el,i)=>el.onclick=()=>focus(i+1,true));
 roll.onkeydown=e=>{if(['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();focus(selected+(e.key==='ArrowRight'?1:-1),true);cards[selected-1].focus({preventScroll:true})}};
 focus(selected);edges()
}
window.addEventListener('resize',()=>{if(panel&&!panel.classList.contains('hide')&&activeTab==='pass')renderPass()});
function renderCollection(){
 const faces=[0,...tiers.filter(l=>data.claimed.includes(l))];
 $('seasonBody').innerHTML=`<h2>Снаряжение</h2>Каждый пятый уровень даёт постоянное улучшение. Забери его в пропуске.
 <div class="faces gearList">${Object.entries(gear).map(([l,[name,desc,i]])=>`<button data-gear="${l}" class="${hasGear(+l)?'active':''}">${art(i)}${name}<small>${hasGear(+l)?'Активно':'Ур. '+l} · ${desc}</small></button>`).join('')}</div><h2>Портрет капитана · ${faces.length-1} / 16</h2>Выбери портрет для профиля. Новые открываются в пропуске.
 <div class="faces">${faces.map(l=>`<button data-face="${l}" class="${(data.portrait||0)===l?'active':''}">${portrait(l)}${l?names[tiers.indexOf(l)]:'Капитан'}</button>`).join('')}</div>
 <h2>Реликвии · ${relicLevels.filter(l=>data.claimed.includes(l)).length} / 20</h2>Можно надеть одну реликвию.<div class="faces">${relicLevels.filter(l=>data.claimed.includes(l)).map(l=>`<button data-gear="${l}" class="${data.relic===l?'active':''}">${pic(l)}${relicNames[relicLevels.indexOf(l)]}<small>${power(l)}</small></button>`).join('')||'Первая реликвия на уровне 2'}</div><h2>Карточки</h2><div class="faces">${data.cards.map(i=>`<div>${i===5?art(1):'<img src="blast'+i+'.webp">' }${i===5?'Сундук капитана':reward(i*10-5).label}</div>`).join('')||'Первая карточка на уровне 5'}</div>`;
 panel.querySelectorAll('[data-gear]').forEach(b=>b.onclick=()=>{selected=+b.dataset.gear;if(relicLevels.includes(selected)&&hasGear(selected)){data.relic=selected;save();refresh();return}activeTab='pass';refresh();$('seasonBody').scrollTop=0});panel.querySelectorAll('[data-face]').forEach(b=>b.onclick=()=>{data.portrait=+b.dataset.face;save();refresh()})
}
function renderDaily(){const body=$('seasonBody'),ready=quests.filter(q=>questProgress(q)>=q.goal&&!data.dailyClaimed.includes(q.id)).length;const total=quests.reduce((n,q)=>n+questProgress(q),0);body.innerHTML=`<div class="quest-summary"><div><b>ЗАДАНИЯ ДНЯ</b><small>Обновляются каждый день · выполняй в обычных матчах</small></div><strong>${ready} ГОТОВО</strong></div><div class="quest-list">${quests.map(q=>{const n=questProgress(q),done=data.dailyClaimed.includes(q.id),ok=n>=q.goal&&!done;return `<article class="quest-card"><div class="quest-icon">${art({chests:1,seals:3,expedition:0,build:7,dig:1}[q.id])}</div><div class="quest-copy"><b>${q.name}</b><small>${q.desc}</small><div class="quest-meter"><i style="width:${n/q.goal*100}%"></i></div><span>${n} / ${q.goal} · +${q.xp} XP</span></div><button data-quest="${q.id}" ${(!ok||done)?'disabled':''}>${done?'ПОЛУЧЕНО':ok?'ЗАБРАТЬ':'В ПРОЦЕССЕ'}</button></article>`}).join('')}<div class="quest-bonus">${art(11)}<div><b>БОНУС ДНЯ</b><small>Заверши все 5 заданий и получи ещё 120 XP.</small></div><button id="questAll" ${data.dailyClaimed.includes('all')||!quests.every(q=>data.dailyClaimed.includes(q.id))?'disabled':''}>${data.dailyClaimed.includes('all')?'ПОЛУЧЕНО':quests.every(q=>data.dailyClaimed.includes(q.id))?'ЗАБРАТЬ +120 XP':'ВЫПОЛНИ ВСЕ'}</button></div></div>`;body.querySelectorAll('[data-quest]').forEach(b=>b.onclick=()=>claimQuest(b.dataset.quest));const all=$('questAll');if(all)all.onclick=()=>{if(!data.dailyClaimed.includes('all')&&quests.every(q=>data.dailyClaimed.includes(q.id))){award(120,'daily-complete');data.dailyClaimed.push('all');save();renderDaily()}}}
function claimQuest(id){if(id==='all'||data.dailyClaimed.includes(id))return;const q=quests.find(x=>x.id===id);if(!q||questProgress(q)<q.goal)return;data.dailyClaimed.push(id);award(q.xp,'daily');save();renderDaily()}
function watchRewarded(){if(adBusy)return;if(!ysdk?.adv?.showRewardedVideo){toast('Видео будет доступно на площадке Яндекс Игр');return}adBusy=true;const b=$('seasonAd');b.disabled=true;b.textContent='ЗАГРУЗКА…';let rewarded=false;try{ysdk.adv.showRewardedVideo({callbacks:{onOpen:()=>{window.__setPaused?.(true)},onRewarded:()=>{if(rewarded)return;rewarded=true;window.__addCoins?.(50);toast('🎁 +50 монет за просмотр!')},onClose:()=>{adBusy=false;b.disabled=false;b.textContent='▶ Посмотреть видео · +50 монет';refresh()},onError:()=>{adBusy=false;b.disabled=false;b.textContent='▶ Посмотреть видео · +50 монет';toast('Не удалось загрузить рекламу')}}})}catch(e){adBusy=false;b.disabled=false;b.textContent='▶ Посмотреть видео · +50 монет'}}
function installHooks(){if(typeof window.openChest==='function'&&!window.openChest.__seasonHook){const original=window.openChest;const wrapped=function(...args){const before=window.__getOpened?.()??0;const result=original.apply(this,args);if((window.__getOpened?.()??before)>before){checkDay();data.daily.chests++;award(45+(pi===12?18:0)+relicBonus(1),'chest');save()}return result};wrapped.__seasonHook=true;window.openChest=wrapped}}
window.openTreasureSeason=open;window.seasonAward=award;window.passState=()=>({xp:levelXp(),ready:Array.from({length:level()},(_,i)=>i+1).find(claimable)});window.seasonLevel=level;window.seasonRefresh=refresh;window.openSeason=open;
installHooks();})();
