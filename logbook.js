const Logbook=(()=>{
 const key='archipelago.career.2',T=THREE;
 let data={games:0,wins:0,top3:0,top10:0,history:[],bestTime:0,bestChests:0,bestScore:0,rides:[],equipped:-1},duration=0,finished=false,startCoins=0;
 try{Object.assign(data,JSON.parse(localStorage.getItem(key)||'{}'))}catch{}
 const rewards=[
  ['Первая высадка','Заверши матч','Лазурные искры',0x58e4ff,()=>data.games>=1],
  ['Морской волк','Попади в десятку','Звёздная орбита',0xdc94ff,()=>data.top10>=1],
  ['Покоритель стихий','Прокатись на катере, поезде и канатке','Зелёная комета',0x58ffd0,()=>data.rides.length>=3],
  ['Золото прилива','Займи первое место','Солнечная корона',0xffc33b,()=>data.wins>=1],
  ['Кладоискатель','Открой 12 сундуков за матч','Рубиновый шлейф',0xff617a,()=>data.bestChests>=12]
 ];
 const grid=document.createElement('dialog');grid.id='seasonBook';document.body.append(grid);
 const btn=document.createElement('button');btn.id='openBook';btn.innerHTML='<span>★</span> Статистика';$('port').append(btn);
 const time=s=>Math.floor(s/60)+' мин '+Math.floor(s%60)+' с';
 const save=()=>{try{localStorage.setItem(key,JSON.stringify(data))}catch{}};
 function open(){
  const stats=[['Матчи',data.games],['Победы',data.wins],['Топ-3',data.top3],['Топ-10',data.top10]];
  grid.innerHTML='<header><div><small>СЕЗОН 02　/　АРХИПЕЛАГ</small><h2>Журнал капитана</h2></div><button id="closeBook">Закрыть ×</button></header><section class="s2marks">'+stats.map(([s,v])=>'<div><b>'+v+'</b>'+s+'</div>').join('')+'</section>'+
  '<h3>Личные рекорды</h3><p>Выживание　<strong>'+time(data.bestTime)+'</strong>　·　Сундуки　<strong>'+data.bestChests+'</strong>　·　Побеждено соперников　<strong>'+data.bestScore+'</strong></p>'+
  '<h3>Достижения и эффекты капитана</h3><section class="s2rewards">'+rewards.map(([title,desc,look,c,ok],i)=>'<button data-reward="'+i+'" '+(ok()?'':'disabled')+' style="--tint:#'+c.toString(16).padStart(6,'0')+'"><i>'+['✦','✧','☄','♛','◆'][i]+'</i><b>'+title+'</b><small>'+desc+'</small><span>'+look+'</span><strong>'+(ok()?data.equipped===i?'Снять':'Надеть':'Закрыто')+'</strong></button>').join('')+'</section>'+
  '<h3>Последние матчи</h3>'+(data.history.length?'<div class="s2history">'+data.history.map(r=>'<p><b>#'+r.place+'</b><span>'+new Date(r.date).toLocaleDateString('ru-RU')+'</span><span>'+time(r.seconds)+'</span><span>Сундуки · '+r.chests+'</span><span>Устранено · '+r.score+'</span></p>').join('')+'</div>':'<p>Заверши королевскую битву, чтобы записать результат.</p>');
  if(!grid.open)grid.showModal();
  $('closeBook').onclick=()=>grid.close();
  for(const el of grid.querySelectorAll('[data-reward]'))el.onclick=()=>{
   const i=+el.dataset.reward;if(!rewards[i][4]())return;data.equipped=data.equipped===i?-1:i;save();open()
  }
 }
 btn.onclick=open;
 function reset(){duration=0;startCoins=coins;finished=false}
 function ride(type){if(!data.rides.includes(type)){data.rides.push(type);save()}}
 function complete(place){
  if(finished||gameMode!=='competition')return '';finished=true;
  const old=rewards.map(a=>a[4]());
  data.games++;if(place===1)data.wins++;if(place<=3)data.top3++;if(place<=10)data.top10++;
  data.bestTime=Math.max(data.bestTime,Math.floor(duration));data.bestChests=Math.max(data.bestChests,opened);data.bestScore=Math.max(data.bestScore,botKills);
  data.history.unshift({date:Date.now(),seconds:Math.floor(duration),place,chests:opened,score:botKills});
  data.history.length=Math.min(30,data.history.length);save();
  return rewards.filter((a,i)=>!old[i]&&a[4]()).map(a=>a[0]).join(' · ')
 }
 const sparkle=new T.OctahedronGeometry(1),ring=new T.TorusGeometry(.46,.021,6,36),cache=new Map();
 function aura(actor,t){
  if(!actor)return;const i=data.equipped,r=actor.root;
  if(r.userData.medalStyle!==i){
   if(actor.medal)r.remove(actor.medal);actor.medal=null;r.userData.medalStyle=i;
   if(!rewards[i]?.[4]())return;
   const group=new T.Group();r.add(group);actor.medal=group;
   if(!cache.has(i))cache.set(i,new T.MeshBasicMaterial({color:rewards[i][3]}));
   for(let j=0;j<12;j++){const s=new T.Mesh(sparkle,cache.get(i));group.add(s)}
   if(i===3||i===1)group.add(new T.Mesh(ring,cache.get(i)))
  }
  if(!actor.medal)return;
  for(const [j,m] of actor.medal.children.entries()){
   const f=(j/12+t*.55)%1,a=t*1.6+j*2.4;
   if(j===12){m.rotation.x=Math.PI*.5;m.position.y=i===3?2.33:1.27;continue}
   if(i===3){m.position.set(.46*Math.cos(j*Math.PI/6),2.4,.46*Math.sin(j*Math.PI/6));m.scale.set(.073,j%2?.112:.175,.07)}
   else if(i===1){m.position.set(.46*Math.cos(a),1.27+.23*Math.sin(a*2),.46*Math.sin(a));m.scale.setScalar(.045)}
   else{m.position.set(Math.cos(a)*(.38+.41*f),i===0?2*f:.25+.34*Math.sin(f*3),i===0?Math.sin(a)*.7:-(.18+f*(i===4?1.8:.99)));m.scale.set(.05*(1-f),.09*(1-f),.08*(1-f))}
   m.rotation.y=a
  }
 }
 return {reset,ride,complete,open,aura,tick(dt){if(!finished)duration+=dt},get data(){return data},get seconds(){return duration},get earned(){return coins-startCoins}}
})();
