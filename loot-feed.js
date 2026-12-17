// Compact pickup history. Repeated resources are combined while mining.
const LootFeed=(()=>{
 let root=null;const rows=new Map();
 function ensure(){
  if(root)return;
  root=document.createElement('section');root.id='lootFeed';root.setAttribute('aria-label','Подобранные предметы');
  root.setAttribute('aria-live','polite');document.body.append(root)
 }
 function remove(key){const r=rows.get(key);if(!r)return;clearTimeout(r.timer);r.el.remove();rows.delete(key)}
 function show(key,name,icon,count=1,color='#8ce9ff',img=null){
  ensure();const now=performance.now();let r=rows.get(key);
  if(r&&now-r.at<950){r.count+=count;r.at=now;r.amount.textContent=r.count>1?'×'+r.count:'';
   clearTimeout(r.timer);r.timer=setTimeout(()=>remove(key),4800);return}
  if(r)remove(key);
  while(rows.size>=5)remove(rows.keys().next().value);
  const el=document.createElement('div');el.className='lootNotice';el.style.setProperty('--loot-color',color);
  const art=document.createElement('span');art.className='lootArt';art.textContent=icon;
  if(img){const im=new Image();im.alt='';im.src=img;im.onload=()=>{art.textContent='';art.append(im)};im.onerror=()=>{}}
  const text=document.createElement('span');text.className='lootText';const sub=document.createElement('small');sub.textContent='ПОЛУЧЕНО';
  const title=document.createElement('strong');title.textContent=name;text.append(sub,title);
  const amount=document.createElement('b');amount.textContent=count>1?'×'+count:'';
  el.append(art,text,amount);root.prepend(el);
  r={el,amount,count,at:now,timer:setTimeout(()=>remove(key),4800)};rows.set(key,r)
 }
 function item(id,count=1){const t=IT[id];if(t)show('item:'+id,t.n,t.i,count,RC[t.r]||'#8ce9ff',t.img)}
 const names={wood:'Дерево',stone:'Камень',metal:'Металл',concrete:'Бетон'};
 const icons={wood:'🪵',stone:'🪨',metal:'⚙️',concrete:'▦'};
 function material(k,n){show('material:'+k,names[k]||k,icons[k]||'◆',n)}
 function coins(n){if(n>0)show('coins','Монеты','🪙',n,'#ffd56d')}
 function clear(){for(const key of [...rows.keys()])remove(key)}
 return {item,material,coins,clear}
})();
