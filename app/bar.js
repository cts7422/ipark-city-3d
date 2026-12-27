window.build74BHomebar=function(model){const T=THREE;const mat=(color,roughness=.6,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});const cIvory=mat('#eee6d7'),cOak=mat('#b29672'),cFabric=mat('#ba956e'),cStone=mat('#70685f'),cBronze=mat('#92754e');
const remove=[];model.traverse(o=>{if(o.name==='74-pantry'||/gym|loose-weights|exercise-mat/i.test(o.name))remove.push(o);});for(const o of remove)o.removeFromParent();
function cGroup(room,name){const g=new T.Group();g.name='c-'+room+'-'+name;g.userData.cRoom=room;model.add(g);return g;}
function cBox(g,w,h,d,x,y,z,m=cIvory){const q=new T.Mesh(new T.BoxGeometry(w,h,d),m);q.position.set(x,y,z);q.castShadow=q.receiveShadow=true;g.add(q);return q;}
function cRound(g,w,d,h,x,y,z,m,r=.12){const s=new T.Shape(),a=-w/2,b=-d/2;s.moveTo(a+r,b);s.lineTo(a+w-r,b);s.quadraticCurveTo(a+w,b,a+w,b+r);s.lineTo(a+w,b+d-r);s.quadraticCurveTo(a+w,b+d,a+w-r,b+d);s.lineTo(a+r,b+d);s.quadraticCurveTo(a,b+d,a,b+d-r);s.lineTo(a,b+r);s.quadraticCurveTo(a,b,a+r,b);const q=new T.Mesh(new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:true,bevelThickness:.012,bevelSize:.012,bevelSegments:3,steps:1,curveSegments:12}),m);q.rotation.x=-Math.PI/2;q.position.set(x,y,z);q.castShadow=q.receiveShadow=true;g.add(q);return q;}
function cCylinder(g,r,h,x,y,z,m){const q=new T.Mesh(new T.CylinderGeometry(r,r,h,40),m);q.position.set(x,y,z);q.castShadow=true;g.add(q);return q;}
const cBar=cGroup('pantry','homebar');
const cDisplay=new T.Group();cDisplay.name='c-pantry-slim-display';cBar.add(cDisplay);
cBox(cDisplay,.018,1.45,2.12,5.902,.80,3.20,cOak);
for(const z of [2.14,4.26])cBox(cDisplay,.22,1.45,.022,6.003,.80,z,cOak);
const cGlow=new T.MeshStandardMaterial({color:'#ffe7bc',emissive:'#ffc77d',emissiveIntensity:.75});
for(const y of [.09,.47,.97,1.52]){cBox(cDisplay,.22,.025,2.12,6.003,y,3.20,cOak);if(y>.5)cBox(cDisplay,.012,.008,2.04,6.105,y-.024,3.20,cGlow);}
const brass=mat(0xe5b971,.32,.14),ebony=mat(0x211b18,.35),seal=mat(0x892830,.28)

const collection=[
 ['CAIRN','HIGHLAND SINGLE MALT','18',0xaf5115,'#f7e7c4','#392317',.056,.348],
 ['BELLEVUE','SAINT-ÉMILION','2016',0x18382b,'#fff1d0','#622737',.045,.408],
 ['ROWAN','SHERRY CASK','25',0x843410,'#231e20','#f8da94',.071,.307],
 ['MONTCLAIR','PINOT NOIR','2019',0x392022,'#eadbc2','#522322',.049,.389],
 ['DORVAL','BRUT MILLÉSIME','2012',0x174135,'#18342b','#ffe2a6',.054,.404],
 ['GLENVALE','SPEYSIDE MALT','21',0xcd791e,'#682526','#fff1cc',.059,.356]
]
const gold=new T.MeshBasicMaterial({color:0xeac080})
const shine=new T.MeshBasicMaterial({color:0xfff3ce,transparent:true,opacity:.35,depthWrite:false})
function vintage([word,style,year,color,paper,ink,r,h],i){
 const wine=year.length===4, b=h*(i===3?.49:wine?.62:.58), n=wine?.016:.019
 const body=new T.Group()
 function add(geo,m,y=0){const q=new T.Mesh(geo,m);q.position.y=y;body.add(q);return q}
 const glass=new T.MeshPhongMaterial({color,emissive:color,emissiveIntensity:.34,shininess:92,specular:0xe6bd8a})
 const contour=[[0,0],[r*.85,0],[r,.008],[r,b],[r*.97,b+.009],[r*.82,b+.019],[n+.004,h-.104],[n,h-.086],[n,h-.034],[0,h-.034]]
 add(new T.LatheGeometry(contour.map(([x,y])=>new T.Vector2(x,y)),32),glass)
 const sleeve=i===4?brass:i===3||i===5?seal:ebony
 function ring(y,radius,depth,m){return add(new T.CylinderGeometry(radius,radius,depth,24),m,y)}
 ring(h-.056,n+.002,.047,sleeve)
 ring(h-.018,i===2?.033:n+.005,.036,i===2||i===0?brass:sleeve)
 for(const y of [h-.036,h-.076])ring(y,n+.003,.004,gold)
 ring(.013,r+.0003,.003,brass)
 const cv=document.createElement('canvas');cv.width=512;cv.height=448
 const ctx=cv.getContext('2d')
 ctx.fillStyle=paper;ctx.fillRect(0,0,512,448)
 ctx.strokeStyle='#ba9050';ctx.lineWidth=8;ctx.strokeRect(9,9,494,430);ctx.lineWidth=2;ctx.strokeRect(20,20,472,408)
 ctx.textAlign='center';ctx.fillStyle='#b58b46'
 ctx.font='bold 58px Georgia';ctx.fillText('♛',256,92)
 ctx.fillStyle=ink;ctx.font='bold 66px Georgia';ctx.fillText(word,256,177,416)
 ctx.font='bold 30px Georgia';ctx.fillText(style,256,234,415)
 ctx.fillStyle='#be9557';ctx.fillRect(150,257,212,4)
 ctx.fillStyle=ink;ctx.font='bold 78px Georgia';ctx.fillText(year,256,341)
 ctx.font='24px Georgia';ctx.fillText(wine?'GRANDE RÉSERVE':'YEARS OLD',256,391)
 const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 add(new T.CylinderGeometry(r+.0007,r+.0007,b*.62,32,1,true,Math.PI/2-1.19,2.38),new T.MeshBasicMaterial({map}),b*.51)
 for(const theta of [.29,2.85])add(new T.CylinderGeometry(r+.001,r+.001,b*.84,3,1,true,theta,.055),shine,b*.54)
 if(i===2)for(let j=0;j<24;j++)add(new T.CylinderGeometry(r+.0008,r+.0008,.021,2,1,true,j*Math.PI/12,.042),gold,.029)
 return body
}
const bottles=collection.map(vintage)
function row(y,space,ids){
 ids.forEach((i,j)=>{
   const q=bottles[i].clone(),z=3.2+(j-(ids.length-1)/2)*(1.86/(ids.length-1))
   q.name='bottle-'+collection[i][0];q.position.set(6.017,y,z)
   q.rotation.y=(3.2-z)*.09
   q.scale.y=Math.min(space/.41,1.15)
   cDisplay.add(q)
 })
}
row(.483,.435,[1,1,3,3,0,5,2,5,0,3,3,1,1])
row(.983,.478,[0,5,2,0,5,2,5,0,2,5,0])
for(const y of [.47,.97,1.52]){
 cBox(cDisplay,.004,.009,2.10,6.115,y,3.20,brass)
 if(y>.5){
 const cv=document.createElement('canvas');cv.width=8;cv.height=128;const ctx=cv.getContext('2d'),fade=ctx.createLinearGradient(0,0,0,128)
 fade.addColorStop(0,'rgba(255,190,108,.55)');fade.addColorStop(.45,'rgba(250,145,60,.15)');fade.addColorStop(1,'rgba(220,145,80,0)');ctx.fillStyle=fade;ctx.fillRect(0,0,8,128)
 const glow=new T.Mesh(new T.PlaneGeometry(2.09,.445),new T.MeshBasicMaterial({map:new T.CanvasTexture(cv),transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 glow.rotation.y=Math.PI/2;glow.position.set(5.913,y-.24,3.2);cDisplay.add(glow)
 }
}
for(const z of [2.17,2.86,3.55])cBox(cDisplay,.015,.31,.66,6.12,.28,z+.32,cIvory);

cDisplay.populateUpper=(base,cap)=>{
 const count=Math.max(1,Math.floor((cap-base)/.46)),step=(cap-base)/count
 const wash=cDisplay.children.find(o=>o.material?.blending===T.AdditiveBlending)
 for(let i=0;i<count;i++){
   const y=base+i*step
   if(i)cBox(cDisplay,.22,.024,2.12,6.003,y,3.2,mat(0x584032))
   cBox(cDisplay,.006,.009,2.10,6.115,y+step-.016,3.2,brass)
   cBox(cDisplay,.012,.008,2.04,6.105,y+step-.032,3.2,cGlow)
   if(wash){const strip=wash.clone();strip.position.y=y+step/2;strip.scale.y=(step-.04)/.445;cDisplay.add(strip)}
   row(y+.013,step-.067,i%2?[1,1,3,3,4,4,4,4,3,3,1,1]:[4,4,1,0,5,2,5,0,1,4,4])
 }
}
const cIsland=new T.Group();cIsland.name='c-pantry-independent-island';cBar.add(cIsland);
cRound(cIsland,.76,1.62,.077,7.13,.86,3.20,cStone,.09);
cRound(cIsland,.30,.94,.80,7.13,.06,3.20,cOak,.06);
// Tall circular cafe stools: one on each side, face-to-face across the island.
for(const x of [6.54,7.72]){const stool=new T.Group();stool.name='c-pantry-round-bar-stool';cBar.add(stool);cCylinder(stool,.20,.065,x,.645,3.20,cFabric);cCylinder(stool,.026,.57,x,.33,3.20,cBronze);cCylinder(stool,.175,.025,x,.057,3.20,cBronze);const ring=new T.Mesh(new T.TorusGeometry(.125,.012,10,40),cBronze);ring.rotation.x=Math.PI/2;ring.position.set(x,.26,3.20);stool.add(ring);}
// Homebar-only rich walnut, charcoal stone and cognac upholstery; other rooms stay unchanged.
const barWalnut=mat('#574033',.57),barFront=mat('#635044',.63),barLeather=mat('#87664e',.64),barStone=mat('#66605b',.30,.08),barMetal=mat('#92754e',.32,.65);
for(const furniture of [cDisplay,cIsland,...cBar.children.filter(q=>q.name==='c-pantry-round-bar-stool')])furniture.traverse(q=>{if(!q.isMesh)return;if(q.material===cOak)q.material=barWalnut;else if(q.material===cFabric)q.material=barLeather;else if(q.material===cStone)q.material=barStone;else if(q.material===cBronze)q.material=barMetal;else if(q.material===cIvory&&q.geometry.type==='BoxGeometry')q.material=barFront;});
const barWindowStorage=new T.Group();barWindowStorage.name='c-pantry-window-low-storage';cBar.add(barWindowStorage);
cRound(barWindowStorage,2.18,.26,.43,7.28,.065,1.99,barWalnut,.025);
cRound(barWindowStorage,2.20,.28,.025,7.28,.51,1.99,barWalnut,.025);
for(const x of [6.46,7.00,7.54,8.08]){cBox(barWindowStorage,.52,.37,.012,x,.285,2.128,barFront);cBox(barWindowStorage,.12,.012,.014,x,.42,2.142,barMetal);}
// Compact stereo and restrained decor on the low cabinet, facing the bar.
const barDecor=new T.Group();barDecor.name='c-pantry-window-speakers-decor';cBar.add(barDecor);
const speakerBlack=mat('#343330',.82),speakerCone=mat('#161918',.70);
for(const x of [6.43,8.10]){
 cRound(barDecor,.29,.22,.43,x,.55,1.99,barWalnut,.014);
 cBox(barDecor,.266,.40,.009,x,.768,2.108,speakerBlack);
 for(const [y,r] of [[.685,.092],[.875,.043]]){const cone=new T.Mesh(new T.CircleGeometry(r,32),speakerCone);cone.position.set(x,y,2.115);barDecor.add(cone);const dome=new T.Mesh(new T.SphereGeometry(r*.32,16,12),speakerBlack);dome.scale.z=.25;dome.position.set(x,y,2.118);barDecor.add(dome);}
}
cBox(barDecor,.28,.026,.16,7.75,.562,1.99,cIvory);
cBox(barDecor,.25,.024,.15,7.77,.587,1.99,barFront);
const globeLamp=new T.Group();globeLamp.name='homebar-speaker-opal-globe-lamp';globeLamp.position.set(7.86,.60,1.99);barDecor.add(globeLamp);
const lampBrass=new T.MeshStandardMaterial({color:'#ad9364',metalness:.75,roughness:.3});cCylinder(globeLamp,.052,.014,0,.007,0,lampBrass);cCylinder(globeLamp,.011,.026,0,.026,0,lampBrass);
const opal=new T.Mesh(new T.SphereGeometry(.072,40,28),new T.MeshPhysicalMaterial({color:'#fff3d9',emissive:'#ffd49b',emissiveIntensity:.8,roughness:.55,clearcoat:.12}));opal.name='warm-opal-globe';opal.position.y=.106;globeLamp.add(opal);
const globeLight=new T.PointLight('#ffdbab',.75,1.8,2);globeLight.name='speaker-globe-warm-light';globeLight.position.set(0,.13,.07);globeLamp.add(globeLight);document.body.dataset.homebarGlobeLamp='warm opal globe / brass base / local wall and shelf glow';
cDisplay.position.x=.94;cIsland.position.x=.72;for(const o of cBar.children)if(o.name==='c-pantry-round-bar-stool')o.position.x=.72;
barWindowStorage.scale.x=.79;barWindowStorage.position.x=7.75-7.28*.79;
for(const o of barDecor.children){o.position.x+=o.position.x<7?.69:o.position.x>8?.30:.05;}
// Compact bar and stools; keep their centers and the window cabinetry unchanged.
cIsland.scale.set(.85,1,.85);cIsland.position.x+=7.13*.15;cIsland.position.z=3.20*.15;
for(const stool of cBar.children.filter(o=>o.name==='c-pantry-round-bar-stool')){const center=stool.children[0].position.x;for(const o of stool.children){o.position.x=center+(o.position.x-center)*.9;o.position.z=3.20+(o.position.z-3.20)*.9;o.scale.x*=.9;o.scale.z*=.9;}}
// Move the left speaker toward the marked inner edge, clear of the tall display.
for(const stool of cBar.children.filter(o=>o.name==='c-pantry-round-bar-stool'))stool.position.x+=stool.children[0].position.x<7.13?.15:-.15;
// Restore the original lengthwise arrangement; narrow only the tabletop width.
for(const o of cIsland.children){o.position.x-=7.13;o.position.z-=3.20;}
cIsland.scale.set(.72,1,.85);cIsland.position.set(7.85,0,3.20);cIsland.rotation.y=0;
// Retain the original solid walnut pedestal beneath the tabletop.
for(const o of barDecor.children)if(o.position.x<7.3)o.position.x+=.10;
cBar.name='74-B-pantry-homebar';cBar.userData.room='pantry';cBar.userData.layoutRoom='pantry';model.updateMatrixWorld(true);
// Framed abstract artwork and paired warm sconces on the free right-hand wall.
const wallArt=new T.Group();wallArt.name='74-B-homebar-wall-art';cBar.add(wallArt);
cBox(wallArt,.035,.68,1.12,8.635,1.08,3.20,barMetal);
cBox(wallArt,.012,.63,1.07,8.611,1.08,3.20,cIvory);
function artDisc(y,z,r,color,sy=1){const q=new T.Mesh(new T.CircleGeometry(r,48),mat(color,.9));q.rotation.y=-Math.PI/2;q.scale.y=sy;q.position.set(8.60,y,z);wallArt.add(q);}
artDisc(1.15,3.40,.205,'#84443b',.85);artDisc(.98,3.04,.15,'#b7a477');
artDisc(.995,3.28,.07,'#527163',.4);artDisc(1.04,3.24,.075,'#527163',.35);
const sconces=new T.Group();sconces.name='74-B-homebar-wall-sconces';cBar.add(sconces);
for(const z of [2.47,3.93]){cBox(sconces,.045,.24,.045,8.63,1.10,z,barMetal);cBox(sconces,.08,.16,.06,8.57,1.10,z,cGlow);const light=new T.PointLight('#ffd6a0',1.4,.95,2);light.position.set(8.48,1.10,z);sconces.add(light);}
model.updateMatrixWorld(true);
};




