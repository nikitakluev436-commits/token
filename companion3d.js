// Sculpted wardrobe companions. The match rig uses a separate simplified version.
const Companion3D=(()=>{
 function build(pet,v,special,p,h){
  const {T,group,mesh,ball,ring,stroke,line,jewel,surface}=h,pi=Math.PI,S=Math.sin,C=Math.cos;
  const c=special?0x32d6c8:[0xe13d35,0x5baa65,0x9941cf,0xe88a38][v],
   light=special?0x9cf3d6:[0xff8054,0xadd278,0xe27cde,0xffba62][v],
   shade=special?0x187f94:[0x94313b,0x247c62,0x602594,0x9b4730][v],cream=0xffdfaa,ink=0x282239;
  function eye(s,x,y,z,r){
   const e=group(pet,'',s*x,y,z);e.rotation.y=s*.22;
   ball(e,shade,0,0,0,r*1.22,r*1.35,r*.63,'hair');
   ball(e,cream,0,0,r*.23,r,r*1.15,r*.54,'eye');
   ball(e,ink,0,0,r*.61,r*.64,r*.91,r*.32,'eye');
   ball(e,0xfff2c4,-r*.23,r*.40,r*.86,r*.23,r*.23,r*.12,'eye')
  }
  if(v===0){
   // Scarlet parrot with a feather crest, layered wing coverts and a little cap.
   ball(pet,c,0,-.01,-.015,.151,.158,.144,'hair');
   ball(pet,cream,0,-.055,.080,.105,.108,.075,'cloth');
   ball(pet,c,0,.045,.033,.151,.130,.132,'hair');
   for(const s of [-1,1]){
    eye(s,.068,.045,.139,.043);
    const wing=group(pet,'',s*.118,-.011,-.043);
    wing.rotation.z=-s*.22;
    ball(wing,shade,s*.018,-.032,-.016,.064,.113,.100,'hair');
    for(let j=0;j<4;j++){
     stroke(wing,j%2?light:c,[[s*.043,.045-j*.013,.037-j*.02],[s*.06,-.028-j*.018,-.02-j*.015],[s*.041,-.103-j*.009,-.07-j*.016]],.025,.002,.6,'hair')
    }
    ball(pet,0xe9a540,s*.059,-.141,.045,.039,.026,.052,'metal');
   }
   jewel(pet,0xe5a53a,0,-.019,.171,.037,.060,.045);
   for(let j=-1;j<=1;j++)stroke(pet,j?c:light,[[j*.026,.12,-.01],[j*.042,.18,-.04],[j*.05,.202,-.076]],.032,.002,.65,'hair');
   const cap=group(pet,'',0,.137,-.008);
   ball(cap,ink,0,0,0,.151,.027,.145,'cloth');
   ball(cap,ink,0,.027,-.006,.099,.059,.103,'cloth');
   const band=ring(cap,p.trim,0,.02,0,.099,.009);band.rotation.x=pi/2;
   for(let j=-1;j<=1;j++)stroke(pet,j?c:light,[[j*.04,-.06,-.10],[j*.052,-.10,-.17],[j*.065,-.17,-.22]],.032,.002,.65,'hair')
  }else if(v===1){
   // Sea turtle with a domed shell, inset scutes and patterned flippers.
   ball(pet,shade,0,-.045,-.027,.186,.103,.174,'hair');
   ball(pet,0xd1a350,0,-.014,-.038,.181,.096,.175,'metal');
   ball(pet,shade,0,.035,-.047,.164,.119,.156,'hair');
   for(let row=-1;row<=1;row++)for(let col=-1;col<=1;col++){
    const x=col*.075+(row===0?.008:0),z=-.047+row*.077,
     y=.035+.112*Math.sqrt(Math.max(.04,1-(x/.164)**2-((z+.047)/.156)**2));
    const m=mesh(pet,new T.CylinderGeometry(.041,.044,.010,6),row===0?light:c);
    m.position.set(x,y,z);m.rotation.x=(z+.047)*1.7;m.rotation.z=-x*2
   }
   ball(pet,c,0,-.013,.106,.112,.108,.105,'hair');
   for(const s of [-1,1]){
    eye(s,.054,.011,.185,.036);
    for(const z of [-.12,.03]){
     const f=ball(pet,c,s*.174,-.088,z,.091,.034,.059,'hair');f.rotation.y=s*.27;
     ball(pet,light,s*.204,-.065,z,.049,.015,.033,'hair')
    }
   }
   line(pet,shade,[[-.048,-.070,.177],[0,-.083,.193],[.048,-.070,.177]],.006,'hair')
  }else if(v===2){
   // A small octopus with a rounded mantle and curling arms.
   ball(pet,c,0,.019,-.003,.162,.151,.148,'hair');
   ball(pet,light,0,.080,.071,.123,.075,.083,'hair');
   for(const s of [-1,1])eye(s,.064,.031,.132,.042);
   for(let j=0;j<8;j++){
    const t=j*pi/4,x=S(t),z=C(t),pts=[[x*.073,-.063,z*.076],[x*.113,-.123,z*.115],[x*.164,-.151,z*.157],[x*.18,-.118,z*.18]];
    stroke(pet,j%2?c:shade,pts,.037,.009,.95,'hair');
    for(let k=0;k<2;k++)ball(pet,light,x*(.128+k*.024),-.131-k*.012,z*(.133+k*.025)+.009,.013,.009,.012,'hair')
   }
   for(let j=0;j<7;j++){const t=j*2.4;ball(pet,light,S(t)*.097,.108+C(t)*.025,.124,.010,.007,.006,'eye')}
  }else{
   // Fox with tapered ears, cheek ruffs and a curled white-tipped tail.
   stroke(pet,c,[[0,-.06,-.09],[.094,-.11,-.16],[.174,-.063,-.15],[.171,.008,-.11]],.056,.012,1,'hair');
   stroke(pet,cream,[[.153,-.058,-.15],[.175,-.017,-.13],[.17,.011,-.10]],.027,.002,1,'hair');
   ball(pet,c,0,-.012,.018,.155,.142,.135,'hair');
   ball(pet,cream,0,-.054,.115,.089,.060,.070,'hair');
   for(const s of [-1,1]){
    stroke(pet,shade,[[s*.102,.086,0],[s*.125,.15,0],[s*.14,.22,-.01]],.060,.002,.72,'hair');
    stroke(pet,light,[[s*.105,.108,.032],[s*.124,.155,.023],[s*.137,.192,.013]],.030,.001,.45,'hair');
    eye(s,.065,.027,.128,.041);
    for(let j=0;j<2;j++)stroke(pet,cream,[[s*.099,-.02-j*.029,.096],[s*.145,-.045-j*.02,.074],[s*.177,-.04-j*.02,.04]],.026,.002,.65,'hair')
   }
   ball(pet,ink,0,-.025,.179,.029,.022,.025,'eye');
   for(const s of [-1,1])ball(pet,c,s*.066,-.145,.018,.048,.041,.054,'hair')
  }
 }
 return {build}
})();
