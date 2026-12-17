// Breakable timber and stucco buildings with open stairwells.
const Districts=(()=>{
 const ids=new Set([0,2,3,6,7,11,13,15,20,21]),buildings=[],spots=[],clusters=[],chunks=new Set(),broken=new Set();
 const selected=i=>ids.has(i);
 function build(){
  for(let i=frontierStart;i<POI.length;i++)ids.add(i);
  const T=THREE,box=new T.BoxGeometry(),cyl=new T.CylinderGeometry(.5,.5,1,10),gem=new T.OctahedronGeometry(.5);
  const material=new T.MeshStandardMaterial({color:0xffffff,roughness:.82});
  // A single solid triangular prism keeps the gable free of overlapping courses.
  const gable=new T.BufferGeometry();
  gable.setAttribute('position',new T.Float32BufferAttribute([
   -.5,-.5,.5, .5,-.5,.5, 0,.5,.5, -.5,-.5,-.5, .5,-.5,-.5, 0,.5,-.5
  ],3));
  gable.setIndex([0,1,2, 4,3,5, 3,4,1,3,1,0, 3,0,2,3,2,5, 1,4,5,1,5,2]);
  const gableFlat=gable.toNonIndexed();gableFlat.computeVertexNormals();
  const wedge=gable.clone();wedge.attributes.position.setX(2,.5);wedge.attributes.position.setX(5,.5);
  const wedgeFlat=wedge.toNonIndexed();wedgeFlat.computeVertexNormals();
  const palettes=[
   [0xf0c582,0x963d2c,0x345875,0xffe2a6],
   [0x8dc7c0,0x28627b,0x753b40,0xd7ecdd],
   [0xe7a295,0x813c51,0x514b75,0xffdbad],
   [0xb8b8e0,0x554775,0x365772,0xf5d696]
  ];
  const tmp=new T.Object3D();
  for(const id of ids){
   const poi=POI[id],batch=new Map(),root=new T.Group();sc.add(root);clusters.push({root,x:poi.x,z:poi.z});
   function chunk(bounds,hp=85,floor=null){
    const [a,b,c,d,lo,hi]=bounds, ch={parts:[],floor,cols:[]};
    const col=[a,b,c,d,new T.Object3D(),hp,hp,lo,hi,'wood'];col.chunk=ch;ch.cols.push(col);BOX.push(col);chunks.add(ch);
    if(floor)PLAT.push(floor);return ch
   }
   // Extra collision shapes share the owning part's health, destruction and restoration.
   function attach(ch,x,y,z,w,h,d){
    const hp=ch.cols[0][6],q=[x-w/2,x+w/2,z-d/2,z+d/2,null,hp,hp,y-h/2,y+h/2,'wood'];
    q.chunk=ch;ch.cols.push(q);BOX.push(q);return q
   }
   function put(geo,color,x,y,z,w,h,d,rx=0,ry=0,rz=0,ch=null){
    tmp.position.set(x,y,z);tmp.rotation.set(rx,ry,rz);tmp.scale.set(w,h,d);tmp.updateMatrix();
    if(!batch.has(geo))batch.set(geo,[]);
    batch.get(geo).push({matrix:tmp.matrix.clone(),color:new T.Color(color),ch})
   }
   const b=(color,x,y,z,w,h,d,ch=null,rx=0,ry=0,rz=0)=>put(box,color,x,y,z,w,h,d,rx,ry,rz,ch);
   function wallbox(color,x,y,z,w,h,d,ch){b(color,x,y,z,w,h,d,ch)}
   function house(x,z,w,d,levels,style){
    const y=Math.max(H(x,z),H(x-w/2,z-d/2),H(x+w/2,z+d/2))+.15;
    const [stucco,trim,roof,cream]=palettes[style],wood=0x855334,dark=0x513725,glass=0x497d9b,stone=0x88817a;
    const W=w/2,D=d/2,F=5.15,stairX=x+W-1.6;
    buildings.push({x,z,y,w,d,levels,style,stairX,root});
    const bottom=Math.min(H(x-W,z-D),H(x+W,z+D),y)-2;
    BOX.push([x-W-.07,x+W+.07,z-D-.07,z+D+.07,null,0,0,bottom,y-.32,'stone']);
    // The foundation ends below the floor slab to prevent coplanar faces.
    b(stone,x,(y-.32+bottom)/2,z,w+.14,y-.32-bottom,d+.14);
    // Floor tiles share edges and have a single visible top surface.
    for(let n=0;n<=levels;n++){
     const fy=y+n*F;
     function slab(a,e,c,g){
      if(e-a<.01||g-c<.01)return;
      const fl=[a,e,c,g,fy],ch=chunk([a,e,c,g,fy-.28,fy],70,fl);
      b(n===levels?roof:wood,(a+e)/2,fy-.14,(c+g)/2,e-a,.28,g-c,ch)
     }
     if(n===0||n===levels)slab(x-W,x+W,z-D,z+D);
     else{
      slab(x-W,stairX-1.3,z-D,z+D);
      slab(stairX-1.3,x+W,z-D,z-D+1.55);
      slab(stairX-1.3,x+W,z+D-1.55,z+D)
     }
     b(trim,x,fy-.18,z+D+.06,w+.24,.22,.18);
     b(trim,x,fy-.18,z-D-.06,w+.24,.22,.18);
     for(const side of [-1,1])b(trim,x+side*(W+.06),fy-.18,z,.18,.22,d)
    }
    for(let n=0;n<levels;n++){
     const fy=y+n*F;
     function facade(axis,side,count,span){
      for(let j=0;j<count;j++){
       const along=-span/2+(j+.5)*span/count,sz=span/count;
       // Open corner galleries give the ground floor a walk-through porch.
       const gallerySide=style===2?1:-1;
       const gallery=(n===0&&(style===0||style===2||style===3))||(n>0&&style===2);
       if(gallery&&((n===0&&axis===0&&side===1&&j===(gallerySide===1?count-1:0))||(axis===1&&side===gallerySide&&j===count-1))){
        if(axis===0){
         const px=x+gallerySide*(W-.24),pz=z+D-.24,ch=chunk([px-.23,px+.23,pz-.23,pz+.23,fy,fy+F-.28],65);
         b(trim,px,fy+(F-.28)/2,pz,.46,F-.28,.46,ch);
         b(cream,px,fy+.23,pz,.62,.46,.62,ch);
         b(cream,px,fy+F-.55,pz,.60,.28,.60,ch);
        }
        continue
       }
       if(n>0&&style===2&&axis===0&&side===1&&j===count-1){
        const px=x+W-.24,pz=z+D-.24,ch=chunk([px-.23,px+.23,pz-.23,pz+.23,fy,fy+F-.28],65);
        b(trim,px,fy+(F-.28)/2,pz,.46,F-.28,.46,ch);
        b(cream,px,fy+.23,pz,.62,.46,.62,ch)
       }
       const door=axis===0&&side===1&&j===Math.floor(count/2);
       const inset=axis===0&&side===1&&n>0&&((style%2===1&&j===0)||(style===2&&j===count-1))?2.15:0;
       if(inset){
        const rx=style===2?x+W-sz:x-W+sz,rz=z+D-inset/2-.15;
        const ret=chunk([rx-.15,rx+.15,rz-inset/2,rz+inset/2,fy,fy+F-.28],70);
        b(stucco,rx,fy+(F-.28)/2,rz,.30,F-.28,inset,ret);
        b(trim,rx,fy+F-.45,rz,.36,.16,inset,ret);
       }
       const xx=axis===0?x+along:x+side*(W-.15);
       const zz=axis===0?z+side*(D-.15)-inset:z+along;
       const storefront=style%2===1&&n===0&&axis===0&&side===1;
       const width=door?(storefront?2.15:1.85):Math.min(storefront?3.65:2.85,sz-.85);
       const low=door?0:storefront?.40:1.02,high=door?3.55:storefront?4.12:3.72;
       // One collision chunk includes the wall, frame and its decorative pieces.
       const bw=axis===0?sz:.30,bd=axis===0?.30:sz;
       const ch={parts:[],cols:[],floor:null};chunks.add(ch);
       function collider(u,v,ww,hh,dd){
        const cx=axis===0?xx+u:xx,cz=axis===0?zz:zz+u;
        const hx=(axis===0?ww:dd)/2,hz=(axis===0?dd:ww)/2;
        const col=[cx-hx,cx+hx,cz-hz,cz+hz,new T.Object3D(),48,48,fy+v-hh/2,fy+v+hh/2,'wood'];
        col.chunk=ch;ch.cols.push(col);BOX.push(col)
       }
       function panel(col,u,v,dep,ww,hh,dd){
        b(col,axis===0?xx+u:xx+side*dep,fy+v,axis===0?zz+side*dep:zz+u,
         axis===0?ww:dd,hh,axis===0?dd:ww,ch)
       }
       if(low){panel(stucco,0,low/2,0,sz,low,.30);collider(0,low/2,sz,low,.30)}
       // Stop below the next slab's top surface.
       panel(stucco,0,(high+F-.26)/2,0,sz,F-.26-high,.30);collider(0,(high+F-.26)/2,sz,F-.26-high,.30);
       const pier=(sz-width)/2;
       for(const s of [-1,1]){panel(stucco,s*(width+pier)/2,(low+high)/2,0,pier,high-low,.30);collider(s*(width+pier)/2,(low+high)/2,pier,high-low,.30)}
       for(const s of [-1,1])panel(cream,s*(width/2+.07),(low+high)/2,.19,.14,high-low+.15,.16);
       panel(cream,0,high+.055,.2,width+.29,.15,.22);
       if(!door){
        panel(glass,0,(low+high)/2,.01,width,high-low,.10);collider(0,(low+high)/2,width,high-low,.10);
        panel(trim,0,(low+high)/2,.13,.10,high-low,.10);
        panel(cream,0,low-.05,.21,width+.3,.16,.52);
        panel(trim,0,low+.76,.13,width,.09,.10);
        if((j+n+style)%2===0)for(const s of [-1,1])panel(trim,s*(width/2+.29),(low+high)/2,.21,.30,high-low,.12);
        if(axis===0&&side===1&&j===0){
         // Projecting bay with a sill, cap and inset glazing.
         panel(trim,0,low-.13,.44,width+.42,.20,.86);
         panel(glass,0,(low+high)/2,.72,width*.86,high-low-.14,.11);
         for(const sign of [-1,1])panel(cream,sign*width*.43,(low+high)/2,.76,.11,high-low,.15);
         panel(cream,0,high+.13,.45,width+.48,.19,.94);
        }else if((j+n+style)%3===0){
         panel(trim,0,high+.18,.39,width+.36,.15,.72)
        }
        if(axis===0&&side===1&&style%2===0&&(j+style)%2===1){
         for(const sign of [-1,1]){
          panel(trim,sign*(width/2+.34),(low+high)/2,.24,.38,high-low,.13);
          for(let k=1;k<5;k++)panel(cream,sign*(width/2+.34),low+k*(high-low)/5,.32,.27,.035,.055)
         }
        }
       }
       // Raised battens make the plaster and timber façades readable at a distance.
       panel(trim,0,F-.23,.18,sz,.13,.13);
       if(style%2===0&&!door)panel(trim,0,.18,.23,sz-.08,.18,.12)
      }
     }
     facade(0,1,3,w);facade(0,-1,3,w);facade(1,1,3,d-.6);facade(1,-1,3,d-.6);
     if(n<levels-1){
      const start=z+D-1.55,end=z-D+1.55,steps=20,run=(start-end)/steps;
      for(let j=0;j<steps;j++){
       const sy=fy+(j+1)*F/steps,sz=start-(j+.5)*run;
       b(wood,stairX,sy-.11,sz,2.4,.22,run);
       PLAT.push([stairX-1.2,stairX+1.2,sz-run/2,sz+run/2,sy])
      }
      for(let j=0;j<=5;j++){
       const t=j/5;put(cyl,dark,stairX-1.16,fy+F*t+.49,start+(end-start)*t,.075,.98,.075)
      }
     }
     if(n>0&&style===2){
      const rx=x+W-.12,front=z+D-.12,extent=w/3;
      b(trim,rx,fy+.96,front-(d-.6)/3/2,.12,.12,(d-.6)/3);
      b(trim,x+W-extent/2,fy+.96,front,extent,.12,.12);
      for(let k=0;k<=6;k++){
       b(trim,rx,fy+.48,front-(d-.6)/3*k/6,.075,.96,.075);
       b(trim,x+W-extent*k/6,fy+.48,front,.075,.96,.075)
      }
     }
     if(n>0){
      const bz=z+D+1.12,bw=w*(style%2?.78:.53),bx=x+(style===2?W*.22:style===1?-W*.12:0);
      const fl=[bx-bw/2,bx+bw/2,bz-1.1,bz+1.1,fy];
      const ch=chunk([fl[0],fl[1],fl[2],fl[3],fy-.24,fy],60,fl);
      b(wood,bx,fy-.12,bz,bw,.24,2.2,ch);
      attach(ch,bx,fy+.51,bz+1.03,bw,1.02,.12);
      b(trim,bx,fy+.96,bz+1.03,bw,.12,.12,ch);
      for(let j=0;j<=Math.ceil(bw/.7);j++){
       const xx=bx-bw/2+bw*j/Math.ceil(bw/.7);b(trim,xx,fy+.48,bz+1.03,.075,.96,.075,ch)
      }
     }
     // Loot positions leave the entry and stair lanes clear.
     for(const [u,v] of [[-.29,.23],[.03,-.28],[-.28,-.23]]){
      const spot=[x+w*u,z+d*v,fy];spots.push(spot);STRUCTURE_CHEST_SPOTS.push(spot)
     }
     const table=chunk([x-W+.14,x-W+1.46,z-.78,z+.78,fy,fy+.89],32);
     b(wood,x-W+.8,fy+.4,z,1.25,.8,1.5,table);
     b(cream,x-W+.8,fy+.83,z,1.32,.12,1.56,table);
     // Rug and seating in the living area, away from the stairwell.
     b(style%2?0x487586:0x9d5146,x-w*.12,fy+.045,z,3.05,.04,2.62);
     b(trim,x-w*.12,fy+.082,z,2.74,.025,2.31);
     const seat=chunk([x-w*.31-.52,x-w*.31+.52,z-d*.06-.9,z-d*.06+.9,fy,fy+.81],30);
     b(style%2?0x55848c:0xa96745,x-w*.31,fy+.40,z-d*.06,1.03,.75,1.8,seat);
     b(cream,x-w*.31-.38,fy+.75,z-d*.06,.20,.53,1.8,seat);
     put(cyl,dark,x,fy+F-.32,z,.09,.6,.09);
     put(gem,0xffc770,x,fy+F-.65,z,.43,.5,.43)
    }
    // Two steep, individually breakable roof slopes and a raised ridge.
    const top=y+levels*F,rise=2.9,run=W+.55,angle=Math.atan2(rise,run),len=Math.hypot(run,rise);
    if(style===0){
    for(const side of [-1,1]){
     const xx=x+side*run/2,yy=top+rise/2;
     const ch=chunk([xx-run/2,xx+run/2,z-D-.5,z+D+.5,top-.1,top+rise],60);
     ch.cols[0].surface=u=>top+.13+rise*Math.max(0,1-Math.abs(u-x)/run);
     b(roof,xx,yy,z,len,.24,d+1.1,ch,0,0,-side*angle);
     for(let j=0;j<Math.ceil((d+1)/.76);j++){
      const zz=z-D-.4+j*.76;
      b(trim,xx,yy+.19,zz,len,.075,.06,ch,0,0,-side*angle)
     }
     b(cream,x+side*run,top-.04,z,.18,.25,d+1.18,ch);
     // Dormers sit above the sloped roof, with framed windows and a small cap.
     for(const zz of [z-D*.49,z+D*.43]){
      const dx=x+side*run*.62,dy=top+rise*.39;
      attach(ch,dx,dy+.61,zz,1.35,1.5,1.55);
      b(stucco,dx,dy+.57,zz,1.35,1.32,1.55,ch);
      b(glass,dx+side*.69,dy+.65,zz,.08,.88,1.09,ch);
      b(cream,dx+side*.75,dy+.65,zz,.10,.94,.075,ch);
      b(roof,dx,dy+1.28,zz,1.68,.18,1.92,ch);
     }
     if(side===1){
      attach(ch,x+run*.23,top+rise+.38,z-D*.64,.77,1.55,.86);
      b(stone,x+run*.23,top+rise+ .38,z-D*.64,.74,1.36,.83,ch);
      b(cream,x+run*.23,top+rise+1.08,z-D*.64,.92,.18,1.01,ch)
     }
    }
    b(trim,x,top+rise+.05,z,.27,.23,d+1.15);
    for(const end of [-1,1]){
     const ez=z+end*(D-.13),ch=chunk([x-W,x+W,ez-.13,ez+.13,top,top+rise],55);
     ch.cols[0].surface=u=>top+.12+rise*Math.max(0,1-Math.abs(u-x)/run);
     put(gableFlat,stucco,x,top+rise/2,ez,w,rise,.26,0,0,0,ch);
     b(trim,x,top+.06,z+end*(D+.06),w,.18,.20,ch);
     for(const side of [-1,1])
      b(cream,x+side*W/2,top+rise/2,z+end*(D+.08),len,.18,.18,ch,0,0,-side*angle);
     b(trim,x,top+rise*.4,z+end*(D+.08),.19,rise*.8,.18,ch)
    }
    }else if(style===2){
     // A single sloping roof covers the open corner terrace.
     const span=w+1.1,tilt=Math.atan2(rise,span),length=Math.hypot(span,rise);
     const ch=chunk([x-W-.55,x+W+.55,z-D-.55,z+D+.55,top-.15,top+rise+.2],60);
     ch.cols[0].surface=u=>top+.13+rise*Math.min(1,Math.max(0,(u-x)/span+.5));
     b(roof,x,top+rise/2,z,length,.24,d+1.1,ch,0,0,tilt);
     for(let k=0;k<Math.ceil((d+1)/.85);k++)
      b(trim,x,top+rise/2+.19,z-D-.4+k*.85,length,.075,.065,ch,0,0,tilt);
     for(const end of [-1,1]){
      put(wedgeFlat,stucco,x,top+rise/2,z+end*(D-.13),w,rise,.26,0,0,0,ch);
      b(cream,x,top+rise/2,z+end*(D+.08),length,.18,.18,ch,0,0,tilt)
     }
     b(stucco,x+W-.13,top+rise/2,z,.26,rise,d-.52,ch);
     b(cream,x+W+.45,top+rise,z,.18,.22,d+1.12,ch);
    }else{
     // Flat roof terraces, shaded seating and stepped parapets on the modern houses.
     const roofCh=chunk([x-W,x-W+.34,z-D,z+D,top,top+.845],80);
     attach(roofCh,x+W-.17,top+.42,z,.34,.84,d);
     for(const side of [-1,1]){
      attach(roofCh,x,top+.42,z+side*(D-.17),w-.68,.84,.34);
      b(stucco,x+side*(W-.17),top+.38,z,.34,.76,d,roofCh);
      b(cream,x+side*(W-.17),top+.78,z,.46,.13,d+.10,roofCh);
      b(stucco,x,top+.38,z+side*(D-.17),w-.68,.76,.34,roofCh);
      b(cream,x,top+.78,z+side*(D-.17),w-.82,.13,.46,roofCh);
     }
     const tx=x-W*.38,tz=z-D*.34;
     for(const sx of [-1,1])for(const sz of [-1,1])attach(roofCh,tx+sx*1.7,top+1.35,tz+sz*1.45,.16,2.7,.16);
     attach(roofCh,tx,top+2.74,tz,4,.16,3.4);
     attach(roofCh,x+W*.32,top+.38,z,2.6,.76,2.1);
     for(const sx of [-1,1])for(const sz of [-1,1])
      b(trim,tx+sx*1.7,top+1.35,tz+sz*1.45,.16,2.7,.16,roofCh);
     for(let k=0;k<9;k++)b(wood,tx-1.9+k*.475,top+2.74,tz,.20,.16,3.4,roofCh);
     b(trim,x+W*.32,top+.32,z,2.6,.64,2.1,roofCh);
     b(glass,x+W*.32,top+.70,z,2.3,.14,1.8,roofCh);
    }
    const porchZ=z+D+1.4;
    b(wood,x,y-.1,porchZ,w*.65,.22,2.8);
    PLAT.push([x-w*.325,x+w*.325,porchZ-1.4,porchZ+1.4,y+.01]);
    for(const side of [-1,1]){
     const px=x+side*w*.29,pz=porchZ+1.12,pillar=chunk([px-.15,px+.15,pz-.15,pz+.15,y,y+3.8],42);
     b(trim,px,y+1.9,pz,.23,3.8,.23,pillar);
     b(cream,px,y+.24,pz,.42,.48,.42,pillar)
    }
    BOX.push([x-w*.35,x+w*.35,porchZ-1.52,porchZ+1.52,null,0,0,y+3.68,y+3.97,'wood']);
    if(style%2===0){
     b(roof,x,y+3.85,porchZ,w*.70,.22,3.05,null,.08);
     b(trim,x,y+3.7,porchZ+1.46,w*.72,.2,.17);
     for(const side of [-1,1]){
      const px=x+side*w*.38,pz=porchZ;
      BOX.push([px-.51,px+.51,pz-.51,pz+.51,null,0,0,y,y+1.26,'stone']);
      b(trim,px,y+.20,pz,1.02,.40,1.02);
      put(gem,0x369c64,px,y+.83,pz,.94,1.12,.94);
      put(gem,0x69bd72,px+.25,y+.96,pz-.1,.52,.73,.52)
     }
    }else{
     b(roof,x,y+3.86,porchZ,w*.71,.26,3.18);
     b(cream,x,y+3.70,porchZ+1.5,w*.73,.19,.20);
     for(let k=0;k<9;k++)b(wood,x-w*.32+k*w*.08,y+3.65,porchZ,.12,.12,2.78);
     // Vertical sun screens break up the side elevations.
     const sx=x-W-.23,sz=z-D*.35;
     b(trim,sx,y+2.22,sz,.16,4.2,3.35);
     for(let k=0;k<7;k++)b(cream,sx-.13,y+2.22,sz-1.44+k*.48,.20,4.0,.11)
    }
    // Broad entrance steps meet the terrain and remain walkable.
    for(let k=0;k<5;k++){
     const ez=porchZ+1.4+(k+.5)*.48,sy=y-(k+1)*.23,base=H(x,ez)-.12;
     if(sy<=base+.05)break;
     b(stone,x,(sy+base)/2,ez,w*.36,sy-base,.48);
     PLAT.push([x-w*.18,x+w*.18,ez-.24,ez+.24,sy])
    }
   }
   if(id===53||id===56||id===58||id===59){
    for(let j=0;j<4;j++)house(poi.x+(j%2?14:-14),poi.z+(j<2?-13:13),19,17,3+(j+id)%4,(j+id)%4)
   }else if(id>=frontierStart){
    for(let j=0;j<4;j++)house(poi.x+(j%2?12:-12),poi.z+(j<2?-12:12),15+(id+j)%3,13+(id+2*j)%5,2+((id+j)%5===0?1:0),(id+j)%4);
   }else for(let j=0;j<2;j++)house(poi.x+(j?11:-11),poi.z+(j?-3:2),15+(id+j)%3,13+(id+2*j)%6,2+((id*3+j*2)%4===0?1:0),(id+j)%4);
   for(const [geo,list] of batch){
    const mesh=new T.InstancedMesh(geo,material,list.length);
    list.forEach(({matrix,color,ch},i)=>{
     mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color);
     if(ch)ch.parts.push([mesh,i])
    });
    mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false;root.add(mesh)
   }
  }
 }
 function damage(b,d,p,hv){
  if(b[5]<=0)return;
  if(hv)addMat('wood',Math.max(2,Math.round(d*.22)));
  const hp=Math.max(0,b[5]-d);for(const col of b.chunk.cols)col[5]=hp;
  if(!hp){
   const zero=new THREE.Matrix4().makeScale(0,0,0);
   broken.add(b.chunk);
   for(const part of b.chunk.parts){const [mesh,i]=part;part[2]=new THREE.Matrix4();mesh.getMatrixAt(i,part[2]);mesh.setMatrixAt(i,zero);mesh.instanceMatrix.needsUpdate=true}
   if(b.chunk.floor){const k=PLAT.indexOf(b.chunk.floor);if(k>=0)removeFloor(k)}
   if(!b.carImpact)WorldAudio.play('wall_break',p,.8);burst(p.x,p.y,p.z,0xb68754,24)
  }else burst(p.x,p.y,p.z,0xc69c62,5)
 }
 function reset(){
  for(const ch of chunks)for(const col of ch.cols)col[5]=col[6];
  for(const ch of broken){
   for(const [mesh,i,matrix] of ch.parts){mesh.setMatrixAt(i,matrix);mesh.instanceMatrix.needsUpdate=true}
   for(const col of ch.cols)BOX.push(col);
   if(ch.floor)PLAT.push(ch.floor)
  }
  broken.clear()
 }
 function tick(camera){
  const near=window.gameQuality?.()==='high'?260:window.gameQuality?.()==='low'?96:145;
  for(const q of clusters){
   const d=(camera.position.x-q.x)**2+(camera.position.z-q.z)**2;
   if(!q.lod){
    const list=buildings.filter(b=>b.root===q.root);
    const o=new THREE.Object3D(),m=new THREE.InstancedMesh(boxProxy,matProxy,list.reduce((n,h)=>n+3+h.levels*2,0));
    let i=0;
    for(const h of list){
     const add=(y,w,a,d,c)=>{o.position.set(h.x,y,h.z);o.scale.set(w,a,d);o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i++,new THREE.Color(c))};
     const height=h.levels*5.15;
     add(h.y+height*.5,h.w,height,h.d,[0xeec78e,0x8dc7c0,0xe7a295,0xb8b8e0][h.style]);
     add(h.y+height+.48,h.w+1,.96,h.d+1,[0x345875,0x753b40,0x514b75,0x365772][h.style]);
     for(let j=0;j<h.levels;j++){
      add(h.y+j*5.15+2.32,h.w+.07,1.55,h.d+.07,0x42759b);
      add(h.y+j*5.15+1.46,h.w+.51,.26,h.d+.52,0xffebc6)
     }
     add(h.y+1.52,2.9,3.04,h.d+.16,0x293351)
    }
    m.frustumCulled=false;sc.add(m);q.lod=m
   }
   q.root.visible=d<near*near;q.lod.visible=!q.root.visible&&d<(window.gameQuality?.()==="high"?3500:riding?850:560)**2;
   for(const m of [q.root,q.lod]){if(m.visible){if(!m.parent)sc.add(m)}else if(m.parent)sc.remove(m)}
  }
 }
 const boxProxy=new THREE.BoxGeometry(),matProxy=new THREE.MeshLambertMaterial({color:0xffffff});
 // Camera collision includes the floors, so the view stays in the current room.
 function cameraAvoid(camera,target){
  if(!buildings.some(b=>Math.abs(target.x-b.x)<26&&Math.abs(target.z-b.z)<26)&&!Regions.reserved(target.x,target.z))return;
  const dir=camera.position.clone().sub(target);let limit=1;
  for(let j=1;j<=32;j++){
   const t=j/32,x=target.x+dir.x*t,y=target.y+dir.y*t,z=target.z+dir.z*t;
   if(FrontierWorld.boxNear(x,z).some(([a,b,c,d,,,,lo,hi])=>x>a-.1&&x<b+.1&&z>c-.1&&z<d+.1&&y>lo-.1&&y<hi+.1)){limit=Math.max(.025,(j-1)/32);break}
  }
  if(limit<1)camera.position.copy(target).addScaledVector(dir,limit)
 }
 return {selected,build,tick,cameraAvoid,damage,reset,buildings,spots,register:ch=>chunks.add(ch)}
})();
