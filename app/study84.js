const livingButton=document.querySelector('[data-room=living]')
let livingMode=0
function loadLounge(scene,w,h){
 const T=THREE,data=scene.userData
 const lounge=new T.Group();lounge.name='74A 거실';lounge.visible=false
 lounge.position.set(-w/2,.12,-h/2);lounge.scale.setScalar(w/500)

 // Master suite, 84A option A. Door opening from plan x146..261.
 const suite=new T.Group()
 suite.position.copy(lounge.position)
 suite.scale.copy(lounge.scale)
 suite.visible=false
 data.masterOptionA=suite
 scene.add(suite)
 if(data.type==='102A1'){
   const u=w/500
   suite.position.x-=3*u;suite.position.z-=21*u
   lounge.position.x-=2*u;lounge.position.z-=24*u
 }
 const trim=new T.MeshStandardMaterial({color:0xf2efe6,roughness:.45})
 const metal=new T.MeshStandardMaterial({color:0x73797a,metalness:.35})
 const glass=new T.MeshPhongMaterial({color:0xb0dae4,opacity:.29,transparent:true,depthWrite:false})
 function part(x,y,z,w,h,d,material){
   const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),material)
   mesh.position.set(x,y,z);suite.add(mesh)
 }
 const tvMount=new T.Group()
 tvMount.position.copy(suite.position)
 if(data.type==='102A1')tvMount.position.x-=5*w/500
 tvMount.scale.copy(suite.scale)
 scene.add(tvMount)
 data.furnished.push(tvMount)
 const tvHeight=37.5
 part(137,tvHeight,251,1,12,16,metal)
 part(135.8,tvHeight,251,1.45,24.6,43.5,new T.MeshStandardMaterial({color:0x161719}))
 const display=new T.Mesh(new T.PlaneGeometry(42,23.625),tvScreen)
 display.name='Master TV'
 display.rotation.y=-Math.PI/2
 display.position.set(135,tvHeight,251)
 suite.add(display)
 part(134.87,tvHeight-11.95,251,.12,.2,1.4,metal)
 tvMount.add(...suite.children.slice())
 for(const y of [.55,55.5])part(101.75,y,297,57.5,1,3.5,trim)
 for(let i=0;i<2;i++){
   const x=87.6+i*28.3,z=296.25+i*1.5
   part(x,28,z,27.9,52,.25,glass)
   for(const side of [-1,1])part(x+side*14,28,z,.95,54,1.25,trim)
   for(const y of [1.6,54.4])part(x,y,z,28,1.2,1.25,trim)
   part(x+(i?-12:12),23,z-.8,.58,7,.65,metal)
 }
 const layout={
 'premium-two-seat-sofa':[147,.05,225,34],
 'curved-conversation-sofa':[149,.08,299,34],
 'luxury-lounge-chair':[233,.08,297,34],
 'living-neutral-art':[279.5,21,235,33],
 'gallery-floating-ledge':[274.1,12,233,32],
 'oval-coffee-table':[194,11,269,33]}
 // 102A wall face x=137.5, window return z=312.5. Lounge origin is offset (-2,-24).
 if(data.type==='102A1'){
   layout['premium-two-seat-sofa']=[140.2,.05,224,34]
   layout['curved-conversation-sofa']=[146.4,.08,305.3,27]
   layout['luxury-lounge-chair']=[235.3,.08,304.3,27]
   layout['oval-coffee-table']=[191,11,263,33]
 }
 const materials=new Map()
 data.readLounge=async()=>{
 const res=await fetch('seating74a.gz')
 if(!res.ok)throw Error('소파 파일 오류')
 const bytes=await res.arrayBuffer()
 const parts=new Uint8Array(bytes)[0]===31?await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).json():JSON.parse(new TextDecoder().decode(bytes))
 const seating=new T.Group()
 for(const [name,xyz,norm,idx,color] of parts){
  if(name==='living-neutral-art'||name==='gallery-floating-ledge')continue
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(Float32Array.from(xyz,n=>n/10000),3))
  geo.setAttribute('normal',new T.BufferAttribute(Int8Array.from(norm),3,true))
  if(idx)geo.setIndex(idx)
  if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color,roughness:.86,emissive:color,emissiveIntensity:.28,side:T.DoubleSide}))
  const part=new T.Mesh(geo,materials.get(color)),[x,y,z,s]=layout[name]
  part.name=name;part.scale.setScalar(s);part.position.set(x,y,z)
  if(data.type==="102A1"&&name==="premium-two-seat-sofa"){
    part.scale.z*=1.1
    geo.computeBoundingBox()
    const {min,max}=geo.boundingBox
    // Match the cushion and piping pairs, leaving arms, feet and base at full length.
    if(min.z>.14 && max.z<1.81 && max.z-min.z>.79){
      if(min.z>.98){geo.dispose();continue}
      const full=part.scale.z
      part.scale.z=full*.54/.82
      for(let i=0;i<3;i++){
        const panel=part.clone()
        panel.position.z=z+full*(.1453+i*.56)-part.scale.z*.1453
        seating.add(panel)
      }
      continue
    }
  }
  seating.add(part)
 }
 const artMap=new T.TextureLoader().load('art84-reference.png',()=>drawModel())
 artMap.colorSpace=T.SRGBColorSpace
 if(T.sRGBEncoding)artMap.encoding=T.sRGBEncoding
 const artGeo=new T.PlaneGeometry(64,34.1)
 artGeo.setAttribute('uv',new T.Float32BufferAttribute([47,150,304,143,47,29,304,23].map((v,i)=>v/(i%2?186:332)),2))
 const print=new T.Mesh(artGeo,new T.MeshBasicMaterial({map:artMap}))
 print.rotation.y=-Math.PI/2;print.position.set(280.45,34.2,268);seating.add(print)
 const frame=new T.Mesh(new T.BoxGeometry(2.32,36,66),new T.MeshStandardMaterial({color:0x907955}))
 frame.position.set(281.8,34.2,268);seating.add(frame)
 lounge.add(seating);lounge.updateMatrixWorld(true)
 }
 function piece(geo,color,x,y,z){
 const o=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.75,emissive:color,emissiveIntensity:.115,side:T.DoubleSide}))
 o.position.set(x,y,z);lounge.add(o);return o
 }
 if(data.type==="102A1")piece(new T.BoxGeometry(87,.25,80),0xdcd4c7,216,.25,263)
 else piece(new T.BoxGeometry(89,.25,84),0xdcd4c7,218,.25,266)
 for(const x of [205,222]){const base=piece(new T.CylinderGeometry(4.7,5.2,10.8,36),0x896949,data.type==="102A1"?x-3:x,5.72,data.type==="102A1"?275:281);base.scale.z=.71}
 piece(new T.CylinderGeometry(6.6,6.6,1.2,48),0xf3e8da,266,14,289)
 piece(new T.CylinderGeometry(1.05,1.35,13,32),0x99744a,266,7,289)
 piece(new T.CylinderGeometry(4.25,4.25,.7,32),0x96764f,266,.52,289)
 data.lounge84=lounge;scene.add(lounge)
 data.sectional=data.furnished.filter(p=>p.name==='거실 ㄱ자 소파'||p.name==='거실 원탁')
 data.studySofa=data.furnished.filter(p=>p.name==='거실 ㄱ자 소파')
 data.loungeReady=data.readLounge().then(()=>true).catch(()=>false)
}
async function readingRoomB(scene){
 const T=THREE,d=scene.userData,g=new T.Group(),unit=d.size[0]/500
 const [chair,lamp]=await Promise.all(['sofa1','floor-lamp'].map(buildRoomFurniture))
 const deep=d.type==='102B', length=deep?139:132
 g.position.set(79*unit-d.size[0]/2,.14,(deep?191:138)*unit-d.size[1]/2)
 g.scale.setScalar(unit);g.name='독서 거실'
 const mat=c=>new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:.31,roughness:.72})
 const oak=mat(0xdec19e),ivory=mat(0xf7f3ea),bronze=mat(0xa38461),ink=mat(0x485059),lit=new T.MeshBasicMaterial({color:0xfff1cf})
 function put(geo,m,x,y,z){const p=new T.Mesh(geo,m);p.position.set(x,y,z);g.add(p);return p}
 const box=(x,y,z,w,h,l,m)=>put(new T.BoxGeometry(w,h,l),m,x,y,z)
 const disc=(x,y,z,r,h,m)=>put(new T.CylinderGeometry(r,r,h,36),m,x,y,z)
 function soft(x,y,z,w,l,h,r,m){
  const s=new T.Shape(),a=w/2,b=l/2
  s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r);s.lineTo(a,b-r);s.quadraticCurveTo(a,b,a-r,b);s.lineTo(-a+r,b);s.quadraticCurveTo(-a,b,-a,b-r);s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b)
  put(new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:false}),m,x,y,z).rotation.x=-Math.PI/2
 }
 soft(-3,.08,58,74,90,.23,4,mat(0xd4cabd))
 function asset(items,x,z,angle,k){
  const m=new T.Group();m.position.set(x,.33,z);m.rotation.y=angle;m.scale.setScalar(k)
  for(const p of items){const q=p.clone();q.material=p.material.clone();if(q.material.emissive)q.material.emissive.copy(q.material.color).multiplyScalar(.42);m.add(q)}
  g.add(m)
 }
 asset(chair,9,12.3,-2.50,30);asset(chair,deep?41:45,deep?29:26,-3.15,30);asset(lamp,-49,10,0,33)
 disc(15,13,41,7.6,1.2,ivory);disc(15,6.7,41,1,12,bronze);disc(15,.86,41,4.6,1,bronze)
 const z=deep?139:130,shelfX=deep?-2.15:1.65,shelfWidth=deep?112.3:111.3,shelfHeight=planWallHeight-.14/unit-.02
 const left=shelfX-shelfWidth/2,bayWidth=(shelfWidth-.8)/4,doorWidth=shelfWidth/8,step=(shelfHeight-.425-12)/5
 box(shelfX,shelfHeight/2,z+4.8,shelfWidth,shelfHeight,.7,oak)
 box(shelfX,.425,z,shelfWidth,.85,10,oak)
 for(let j=0;j<=5;j++)box(shelfX,12+j*step,z,shelfWidth,.85,10,oak)
 for(let i=0;i<=4;i++)box(left+.4+i*bayWidth,shelfHeight/2,z,.8,shelfHeight,10,ivory)
 for(let i=0;i<8;i++)box(left+(i+.5)*doorWidth,6.4,z-5,doorWidth-.4,10,.7,ivory)
 const colors=[0x73847f,0xdac5a8,0xf6eee0,0x828c94,0xc6b49b].map(mat)
 for(let j=0;j<5;j++)for(let i=0;i<4;i++){
  const y=12.5+j*step,x=left+.4+(i+.5)*bayWidth
  if((i+j)%3===0){disc(x,y+2,z,2.3,4,ivory);disc(x,y+4.6,z,1.3,1.4,ivory);disc(x,y+5.32,z,1,.1,ink);continue}
  for(let k=0;k<8;k++){const h=6+(i+j+k*3)%5*.59;box(x+(k-3.5)*2.3,y+h/2,z-.7,2,h,6,colors[(k+j)%5])}
 }
 const t=length-43
 soft(0,23,t,48,18,1.65,2,oak)
 box(-18,11.7,t,10,22.6,15,ivory);box(20,11.7,t,2,22.6,15,oak)
 box(0,25,t,11,.65,7,ink);box(0,25.4,t+1,9,.15,4,mat(0x89979a))
 box(0,29,t-4,11,7.5,.6,ink).rotation.x=-.15
 box(0,29,t-3.63,10.4,6.9,.1,mat(0x86acbc)).rotation.x=-.15
 disc(17,25,t,2.1,.6,bronze);disc(17,27,t,.3,4,bronze);disc(17,30,t,2.9,4,lit)
 box(0,14,t+14,15,2,13,ivory);box(0,21,t+20,15,15,1.4,ivory)
 for(const x of [-6,6])for(const a of [9,19])box(x,7,t+a,.8,14,.8,bronze)
 g.rotation.y=Math.PI;g.position.z+=(deep?145:135)*unit
 g.visible=false;scene.add(g);return g
}
function setMasterBedroomB(data,b){
 const furnished=layoutMode==='B'
 data.masterBalcony.visible=furnished&&!b
 data.masterOptionA.visible=furnished&&b
}
function updateStudy84(mode=0){
 const data=activeScene?.userData,enabled=layoutMode==='B'&&!!data?.lounge84
 livingMode=enabled?(mode||1):0

 if(mode===0&&['84B','102B'].includes(data?.type)&&data.masterBalcony)setMasterBedroomB(data,false)
 if(mode===0&&data?.readingB)data.readingB.visible=false
 if(mode===0&&(data?.dining84?.plan?.endsWith('B')||data?.dining84?.plan==='116'))setDining84(data.dining84,0)
 if(!data?.lounge84)return
 if(mode===0){
   data.office84.visible=false
   for(const o of data.nursery84)o.visible=true
   data.gym84.visible=false
   for(const p of data.smallBed84)p.visible=true
   data.masterOptionA.visible=enabled
   data.masterBalcony.visible=false
   if(data.dining84)setDining84(data.dining84,0)
 }
 data.lounge84.visible=livingMode===1
 data.studyTv.visible=enabled&&livingMode!==1
 for(const p of data.sectional)p.visible=enabled&&livingMode!==1
 if(enabled)playTV()
 drawModel()
}

let livingAction=0
livingButton.onclick=()=>{
 selectRoom(livingButton)
 const s=activeScene
 if(['84B','102B'].includes(s?.userData.type)&&layoutMode==='B'&&!canvas.hidden){
   const d=s.userData
   return window.roomChoices(livingButton,['A TYPE','B TYPE'],d.readingB?.visible?1:0,async i=>{
     const seq=++livingAction,ticket=requestId
     if(i&&!d.readingB){
       try{d.readingB=await(d.readingTask??=readingRoomB(s))}catch(e){d.readingTask=null;throw e}
     }
     if(seq!==livingAction||ticket!==requestId||s!==activeScene||layoutMode!=='B'||canvas.hidden)return
     if(d.readingB)d.readingB.visible=i===1
     for(const o of d.furnished)if(['거실 벽걸이 TV','거실 벽등'].includes(o.name)||o.children.some(c=>c.name==='거실 ㄱ자 소파'))o.visible=i===0
     d.layoutDirty=true
     drawModel()
   })
 }
 if(!s?.userData.lounge84||layoutMode!=='B'||canvas.hidden)return
 window.roomChoices(livingButton,['A TYPE','B TYPE'],livingMode===1?0:1,async i=>{
   const seq=++livingAction,ticket=requestId
   if(i===0&&!await s.userData.loungeReady){
     s.userData.loungeReady=s.userData.readLounge().then(()=>true).catch(()=>false)
     return false
   }
   if(seq!==livingAction||ticket!==requestId||s!==activeScene||layoutMode!=='B'||canvas.hidden)return
   updateStudy84(i+1)
 })
}

const bedroomButton=document.querySelector('[data-room=bedroom]')
bedroomButton.onclick=()=>{
 selectRoom(bedroomButton)
 const data=activeScene?.userData
 if(!data?.masterOptionA||layoutMode!=='B'||canvas.hidden)return
 if(['84B','102B'].includes(data.type)){
   window.roomChoices(bedroomButton,['A TYPE','B TYPE'],data.masterBalcony.visible?0:1,i=>{
     setMasterBedroomB(data,i===1)
     playTV()
     drawModel()
   })
   return
 }
 window.roomChoices(bedroomButton,['A TYPE','B TYPE'],data.masterOptionA.visible?0:1,i=>{
   data.masterOptionA.visible=i===0
   data.masterBalcony.visible=i===1
   playTV()
   drawModel()
 })
}

const kitchen84=document.querySelector('[data-room=kitchen]')
kitchen84.onclick=()=>{
 selectRoom(kitchen84)
 const dining=activeScene?.userData.dining84
 if(!dining||layoutMode!=='B'||canvas.hidden)return
 window.roomChoices(kitchen84,['A TYPE','B TYPE'],Number(dining.vertical),i=>{
   setDining84(dining,i)
   if(dining.plan?.endsWith('B')||dining.plan==='116')activeScene.userData.layoutDirty=true
   drawModel()
 })
}
function setDining84(dining,i){
   const {group,x,z,angle}=dining
   dining.vertical=i===1
   if(dining.plan==='116')group.position.set(x,0,z+9*i)
   else if(dining.plan?.endsWith('B'))group.position.set(x-i*(dining.plan==='102B'?6:2),0,z-6*i)
   else group.position.set(x-2*i,0,z+13*i)
   group.rotation.y=angle+i*Math.PI/2
   group.updateMatrix()
   group.updateMatrixWorld(true)
}
