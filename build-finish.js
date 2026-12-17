// Material-specific, tileable construction finishes.
const BuildFinish=(()=>{
 const T=THREE,cache=new Map(),previews=new Map();
 const palettes=[
  ['#8d4031','#bc6248','#512b28','#e09171','#e6ba85'],
  ['#2679ae','#4297ca','#16446b','#71c5ef','#badfff'],
  ['#75449c','#9964bd','#432967','#c593e3','#e1c3fa'],
  ['#a47324','#ce9b43','#624311','#ebc66d','#ffeba6']
 ];
 const natural=['#93887b','#b1a799','#574e47','#d3c8b7','#e8dfd2'];
 function texture(kind,colors){
  const [base,light,dark,edge,accent]=colors,c=document.createElement('canvas');
  c.width=c.height=256;const g=c.getContext('2d');let seed=1871+['wood','stone','concrete','metal'].indexOf(kind)*173;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  const rect=(color,x,y,w,h)=>{g.fillStyle=color;g.fillRect(x,y,w,h)};
  const line=(color,w,points)=>{g.strokeStyle=color;g.lineWidth=w;g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke()};
  rect(base,0,0,256,256);
  if(kind==='wood'){
   for(let row=0;row<4;row++){
    const y=row*64;rect(row%2?base:light,0,y,256,64);
    for(let j=0;j<19;j++){
     const yy=y+5+j*3,phase=random()*6.28,amp=1+random()*2.5,pts=[];
     for(let x=0;x<=256;x+=8)pts.push([x,yy+Math.sin(x*Math.PI/64+phase)*amp]);
     g.globalAlpha=.25+random()*.32;line(j%3?dark:edge,.6+random()*1.2,pts)
    }g.globalAlpha=1;
    const joint=(row%2?178:72);rect(dark,joint,y,3,64);rect(edge,joint+3,y+2,1,60);
    const kx=(row*67+112)%230+12,ky=y+29;
    for(let r=3;r<13;r+=3){g.strokeStyle=dark;g.globalAlpha=.5;g.lineWidth=1;g.beginPath();g.ellipse(kx,ky,r*1.7,r*.48,0,0,Math.PI*2);g.stroke()}g.globalAlpha=1;
    rect(dark,0,y,256,4);rect(edge,0,y+4,256,2);
    for(const x of [8,248,joint-6,joint+10]){g.fillStyle=dark;g.beginPath();g.arc(x,y+10,2.1,0,6.29);g.fill();rect(accent,x-1,y+8,1.5,1)}
   }
  }else if(kind==='stone'){
   rect(dark,0,0,256,256);
   for(let row=0;row<4;row++)for(let col=-1;col<4;col++){
    const x=col*76+(row%2?38:0),y=row*64,w=74,h=61;
    const points=[[x+5,y+2],[x+w-5,y+2],[x+w,y+8],[x+w-2,y+h-5],[x+w-8,y+h],[x+5,y+h-1],[x+1,y+h-7],[x+2,y+8]];
    g.fillStyle=(row+col+8)%3===0?light:base;g.beginPath();points.forEach(([u,v],i)=>i?g.lineTo(u,v):g.moveTo(u,v));g.closePath();g.fill();
    line(edge,2,[[x+3,y+9],[x+6,y+4],[x+w-6,y+4]]);line(dark,2,[[x+6,y+h-2],[x+w-6,y+h-2],[x+w-2,y+h-7]]);
    for(let j=0;j<8;j++){const u=x+7+random()*(w-14),v=y+8+random()*(h-16);g.globalAlpha=.24;line(j%2?edge:dark,1,[[u,v],[u+3+random()*8,v-2]])}g.globalAlpha=1
   }
  }else if(kind==='concrete'){
   rect(base,0,0,256,256);
   for(let row=0;row<2;row++)for(let col=0;col<2;col++){
    const x=col*128,y=row*128;rect((row+col)%2?base:light,x+2,y+2,124,124);
    rect(dark,x,y,128,3);rect(dark,x,y,3,128);rect(edge,x+3,y+3,123,1);rect(edge,x+3,y+3,1,123);
    for(const dx of [13,115])for(const dy of [13,115]){
     g.fillStyle=dark;g.beginPath();g.arc(x+dx,y+dy,3.2,0,6.29);g.fill();
     g.strokeStyle=edge;g.lineWidth=1;g.beginPath();g.arc(x+dx+.6,y+dy+.6,3.5,0,3);g.stroke()
    }
   }
  }else{
   for(let x=0;x<256;x+=32){rect(dark,x,0,4,256);rect(light,x+4,0,6,256);rect(edge,x+5,0,1,256)}
   for(let y of [5,251]){rect(dark,0,y,256,3);for(let x=14;x<256;x+=32){g.fillStyle=accent;g.beginPath();g.arc(x,y+1,2,0,6.29);g.fill()}}
  }
  // Fine, deterministic surface grain keeps large panels from looking flat.
  const pixels=g.getImageData(0,0,256,256),a=pixels.data;
  for(let i=0;i<a.length;i+=4){const n=(random()-.5)*(kind==='concrete'?18:9);for(let j=0;j<3;j++)a[i+j]=Math.max(0,Math.min(255,a[i+j]+n))}
  g.putImageData(pixels,0,0);
  const tex=new T.CanvasTexture(c);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;if(T.sRGBEncoding)tex.encoding=T.sRGBEncoding;return tex
 }
 function get(kind,skin=null){
  const key=kind+':'+(skin?.id??'base');if(cache.has(key))return cache.get(key);
  const colors=skin?palettes[skin.v]||palettes[1]:natural,map=texture(kind,colors);
  const mat=new T.MeshStandardMaterial({map,bumpMap:map,bumpScale:kind==='stone'?.055:.025,
   roughness:kind==='metal'?.46:.84,metalness:kind==='metal'?.32:.025});
  cache.set(key,mat);return mat
 }
 function preview(kind,skin,fallback){
  const key=kind+':'+(skin?.id??'base');
  if(!previews.has(key)){
   const m=(skin?get(kind,skin):fallback||get(kind)).clone();
   m.transparent=true;m.opacity=.52;m.depthWrite=false;previews.set(key,m)
  }
  return previews.get(key)
 }
 return {get,preview}
})();
