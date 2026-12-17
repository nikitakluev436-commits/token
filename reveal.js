// Vector reveal with the timing of the 4.57 s reference.
const PrizeShow=(()=>{
 const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d'),music=new Audio('sfx/reveal.mp3');
 canvas.id='prizeReveal';canvas.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:410;touch-action:none';
 canvas.setAttribute('aria-label','Найден пиратский жетон! +150 монет и 350 XP');
 const medal=new Image(),clamp=v=>Math.min(1,Math.max(0,v));
 const footage=document.createElement('video'),layer=document.createElement('canvas');
 footage.src='assets/token-reveal.webm';footage.preload='auto';footage.playsInline=true;
 layer.width=640;layer.height=360;const ink=layer.getContext('2d');
 function warm(){if(!medal.src)medal.src='assets/crest.svg'}
 warm();
 function drawFallback(t){
  const W=innerWidth,H=innerHeight,s=Math.min(Math.max(1.5,devicePixelRatio),3840/Math.max(W,H));
  if(canvas.width!==Math.round(W*s)||canvas.height!==Math.round(H*s)){canvas.width=Math.round(W*s);canvas.height=Math.round(H*s)}
  const c=ctx,scale=Math.min(W/(W<H?392:570),H/305),rise=clamp(t*5),hit=clamp((t-1.53)*7),base=H*(W<H?.42:.24);
  c.resetTransform();c.clearRect(0,0,canvas.width,canvas.height);
  c.fillStyle='rgba(5,9,28,'+(.58*rise)+')';c.fillRect(0,0,canvas.width,canvas.height);
  c.scale(s,s);c.translate(W/2,base);c.scale(scale,scale);c.translate(0,-87);
  c.save();c.translate(0,77);
  const glow=c.createRadialGradient(0,0,2,0,0,170);glow.addColorStop(0,'#ffef9c');glow.addColorStop(.4,'#ffb02875');glow.addColorStop(1,'#f2800000');
  c.globalAlpha=clamp((t-1.24)*3);c.fillStyle=glow;c.fillRect(-175,-175,350,350);
  c.rotate(t*.41);c.globalAlpha=.52*hit;
  for(let j=0;j<13;j++){c.rotate(2*Math.PI/13);c.beginPath();c.moveTo(0,0);c.lineTo(-8,165);c.lineTo(19,165);c.fill()}c.restore();
  function type(label,size,y,color,width){c.font=size+'px Deck, sans-serif';c.textAlign='center';c.fillStyle=color;c.fillText(label,0,y,width)}
  c.save();c.globalAlpha=.115*hit;type('ПИРАТСКИЙ ЖЕТОН',66,109,'#ffba31',Math.min(625,W/scale-12));c.restore();
  c.save();c.translate(0,76);
  const u=clamp((t-1.33)/.46),pop=1-Math.pow(1-u,3);
  if(t<1.58){
   c.save();c.translate(0,-115*(1-clamp(t*2.7))**3+5*Math.sin(t*6));c.rotate(.32*Math.sin(t*5)+u*3);
   c.globalAlpha=clamp(t*7)*(1-clamp(u*2));
   const w=14+6*clamp(t*2)+12*u;
   c.shadowBlur=35;c.shadowColor='#ff9a12';c.fillStyle='#fff3b3';c.fillRect(-w,-w,w*2,w*2);
   c.fillStyle='#f28b12';c.fillRect(2-w,2-w,w*2-4,w*2-4);
   c.rotate(t*5);c.fillStyle='#ffed83';c.fillRect(-9,-9,18,18);c.restore()
  }
  if(u>0){
   c.save();c.globalAlpha=(1-u)**1.5;c.strokeStyle='#fff4ab';c.lineWidth=1+14*(1-u);c.beginPath();c.arc(0,0,17+197*u,0,7);c.stroke();c.restore();
   for(let j=0;j<74;j++){
    let age=(t-1.33)/(.66+.037*(j%31)),a=j*2.39996;
    if(age>1)continue;
    let r=17+(88+13*(j%19))*(1-(1-age)**3);
    c.save();c.translate(Math.cos(a)*r,Math.sin(a)*r*.82+136*age*age);
    c.rotate(a+age*6);c.globalAlpha=1-age*age;c.fillStyle=['#fff9b5','#ffb026','#ff6641','#70ffeb'][j%4];
    c.beginPath();c.moveTo(-4,-2);c.lineTo(6,0);c.lineTo(-3,3);c.fill();c.restore()
   }
   c.save();c.translate(0,2*Math.sin(t*4));let m=pop+.24*Math.sin(Math.PI*u);
   c.scale(m*Math.max(.084,Math.abs(Math.cos(Math.PI*2*pop))),m);
   c.rotate(-.36*(1-u)+.042*Math.sin(t*4));
   c.shadowBlur=20;c.shadowColor='#ffad00';if(medal.naturalWidth)c.drawImage(medal,-51,-51,102,102);
   c.shadowBlur=0;c.beginPath();c.arc(0,0,44,0,7);c.clip();
   const glint=((t-1.68)%1.82)*237-80;
   c.rotate(.4);let beam=c.createLinearGradient(glint-16,0,glint+16,0);
   beam.addColorStop(0,'#ffffff00');beam.addColorStop(.5,'#fffed7a6');beam.addColorStop(1,'#ffffff00');c.fillStyle=beam;c.fillRect(-50,-50,100,100);c.restore();
   for(let j=0;j<12;j++){
    let a=j*2.4+t*.22,r=48+j%3*11;
    c.save();c.translate(Math.cos(a)*r,Math.sin(a)*r);c.fillStyle='#fffde0';let size=pop*(.5+.5*Math.sin(6*t+2*j))**4;
    c.scale(size,size);c.beginPath();c.moveTo(0,-8);c.lineTo(1,-1);c.lineTo(6,0);c.lineTo(1,1);c.lineTo(0,8);c.lineTo(-1,1);c.lineTo(-6,0);c.lineTo(-1,-1);c.fill();c.restore()
   }
  }
  c.restore();
  const a=clamp((t-1.66)*8),b=clamp((t-1.87)*6),k=1-(1-b)**3;
  c.save();c.shadowColor='#47220e';c.shadowBlur=6;c.shadowOffsetY=2;
  c.globalAlpha=a;type('ТЫ НАШЁЛ',16,142+8*(1-b),'white',130);
  c.globalAlpha=b;type('ПИРАТСКИЙ ЖЕТОН',23,167+11*(1-k),'#ffdf68',241);c.restore();
  for(const dir of [-1,1]){
   c.save();c.globalAlpha=a;c.scale(dir,1);c.translate(29+100*k,147);c.scale(.35+.65*k,.5+.5*k);
   const stripe=c.createLinearGradient(23,0,144,0);stripe.addColorStop(0,'#ff7330');stripe.addColorStop(.24,'#ffe77d');stripe.addColorStop(1,'#ff812000');
   c.fillStyle=stripe;c.beginPath();c.moveTo(24,10);c.lineTo(34,-10);c.lineTo(147,0);c.fill();
   c.fillStyle='#ff8728';c.strokeStyle='#fff49f';c.lineWidth=1.5;c.beginPath();c.moveTo(-4,-17);c.lineTo(26,-30);c.lineTo(9,29);c.lineTo(6,13);c.lineTo(14,-16);c.closePath();c.fill();c.stroke();c.restore()
  }
  if(t>2.5){c.save();c.globalAlpha=clamp((t-2.5)*4);c.shadowColor='#000';c.shadowBlur=6;type('+150 монет    +350 XP',14,205,'white',210);c.restore()}
 }
 // The supplied chroma-keyed footage supplies the original flash, particles and rays.
 // Replace the reference lettering with the game's Russian labels.
 function draw(t){
  drawFallback(t);return;
  const W=innerWidth,H=innerHeight,s=Math.min(Math.max(1.5,devicePixelRatio),3840/Math.max(W,H));
  if(canvas.width!==Math.round(W*s)||canvas.height!==Math.round(H*s)){canvas.width=Math.round(W*s);canvas.height=Math.round(H*s)}
  ink.clearRect(0,0,640,360);ink.drawImage(footage,0,0,640,360);
  if(t>1.52){
   ink.save();ink.globalCompositeOperation='destination-out';
   ink.fillRect(0,55,282,58);ink.fillRect(358,55,282,58);ink.fillRect(207,120,226,55);ink.restore()
  }
  ctx.resetTransform();ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle='rgba(5,9,28,'+(.5*clamp(t*5))+')';ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.scale(s,s);const scale=W<H?Math.min(W/510,H/360):Math.min(W/640,H/360);
  ctx.translate(W/2,H*.24);ctx.scale(scale,scale);ctx.translate(-320,-80);
  const a=clamp((t-1.55)*5),b=clamp((t-1.76)*5);
  function label(text,size,y,color,alpha,max){
   ctx.save();ctx.globalAlpha=alpha;ctx.font='800 '+size+'px Deck, sans-serif';ctx.textAlign='center';
   ctx.fillStyle=color;ctx.fillText(text,320,y,max);ctx.restore()
  }
  label('ПИРАТСКИЙ ЖЕТОН',51,104,'#ffbd37',a*.16,630);
  ctx.drawImage(layer,0,0);
  ctx.save();ctx.shadowColor='#492009';ctx.shadowBlur=5;ctx.shadowOffsetY=2;
  label('ТЫ НАШЁЛ',15,140,'#fff',a,125);
  label('ПИРАТСКИЙ ЖЕТОН',21,170,'#ffdb67',b,224);
  label('+150 монет · +350 XP',14,199,'#fff',clamp((t-2.35)*3),220);ctx.restore()
 }
 function playFootage(time){
  try{if(footage.readyState>=1)footage.currentTime=Math.min(time,4.5);else footage.currentTime=0}catch{}
  footage.muted=!!window.mutedFX;footage.volume=.72;
  const p=footage.play();p?.catch(()=>{footage.muted=true;footage.play().catch(()=>{})})
 }
 let active=false;
 function play(done){
  if(active)return;active=true;warm();document.body.append(canvas);
  let elapsed=0,from=performance.now(),frame,raf,timer,finished=false;
  music.currentTime=0;music.volume=.72;music.muted=!!window.mutedFX;
  function finish(){
   if(finished||document.hidden)return;
   finished=true;active=false;cancelAnimationFrame(raf);clearTimeout(timer);
   document.removeEventListener('visibilitychange',visibility);music.pause();footage.pause();canvas.remove();done()
  }
  function visibility(){
   clearTimeout(timer);cancelAnimationFrame(raf);
   if(document.hidden){elapsed+=performance.now()-from;music.pause();footage.pause();return}
   from=performance.now();timer=setTimeout(finish,Math.max(0,4570-elapsed));
   playFootage(elapsed/1000);if(footage.readyState<2)music.play().catch(()=>{});tick(from)
  }
  function tick(now){
   if(document.hidden||finished)return;
   const t=(elapsed+Math.max(0,now-from))/1000;
   if(t>=4.57)return finish();
   music.muted=!!window.mutedFX;footage.muted=!!window.mutedFX;
   const key=Math.floor(t*120)+'/'+innerWidth+'/'+innerHeight;
   if(frame!==key){draw(t);frame=key}
   raf=requestAnimationFrame(tick)
  }
  document.addEventListener('visibilitychange',visibility);if(!document.hidden)visibility()
 }
 return {play,warm,get active(){return active}}
})();
