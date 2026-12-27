function createOffice84(scene,suite,warmGlow){
 const T=THREE,d=scene.userData,office=new T.Group()
 office.visible=false;office.name='84A study';suite.add(office)
 if(d.type==='102A1'){
   office.scale.set(84/90.5,1,108/113.5)
   office.position.set(291-293.5*office.scale.x,0,204-224*office.scale.z)
 }
 d.office84=office
 d.nursery84=suite.children.filter(o=>o.userData.nurseryLight||['crib','nursery','nursery-storage','bear-art'].includes(o.name))
 const mat=(color,metalness=0)=>new T.MeshStandardMaterial({color,roughness:.64,metalness,emissive:color,emissiveIntensity:.32})
 const oak=mat(0xc99c70),birch=mat(0xdbbc96),white=mat(0xf8f3e9),black=mat(0x242728,.18),brass=mat(0xad8454,.35)
 const lit=new T.MeshBasicMaterial({color:0xfff6d9,toneMapped:false})
 function part(geometry,x,y,z,m){
   const o=new T.Mesh(geometry,m);o.position.set(x,y,z);office.add(o);return o
 }
 const box=(x,y,z,a,b,c,m)=>part(new T.BoxGeometry(a,b,c),x,y,z,m)
 const cyl=(x,y,z,a,b,h,m)=>part(new T.CylinderGeometry(a,b,h,32),x,y,z,m)
 // Freestanding workstation, seat between the desk and glazing.
 const x=336,z=296
 box(x,23,z,55,1.2,15,oak)
 for(const side of [-1,1])for(const dz of [-6,6]){
   box(x+side*26,11.2,z+dz,.85,22.4,.85,black)
   box(x+side*5.5,7,314+dz,.72,14,.72,black)
 }
 box(x+20,20.4,z,11.5,4,13,oak)
 box(x+20,20.4,z+6.65,6,.42,.5,black)
 box(x,14.5,314,13,1.5,13,white)
 box(x,19.7,320.2,13,10.5,1.1,white)
 box(x,23.85,z-4,7,.5,4,brass)
 box(x,27,z-4,.85,6,.9,black)
 box(x,32.2,z-4,16,9.3,.8,black)
 box(x,32.2,z-3.55,15.4,8.7,.12,mat(0x19323a))
 box(x,23.77,z+2,9,.32,3.3,white)
 for(let i=0;i<4;i++)box(x,23.95,z+1+i*.68,8.5,.06,.12,mat(0xbdbbb2))
 cyl(x-21,24,z,2.7,2.9,.8,brass)
 cyl(x-21,27,z,.24,.24,6,brass)
 cyl(x-21,30.4,z,2.1,3.5,4.5,lit)
 warmGlow(office,x-21,23.68,z,22)
 warmGlow(office,x-21,.12,z,33)
 // Fit the run between the return walls without stretching the books.
 const shelf=new T.Group();office.add(shelf)
 const shortRun=d.type==='102A1',bays=shortRun?3:5,doors=shortRun?5:8
 const start=shortRun?269.06:224.1,span=337.4-start,ceiling=planWallHeight-suite.position.y/suite.scale.y-.02
 const bayWidth=(span-.9)/bays,doorWidth=span/doors,step=(ceiling-.425-14.5)/4
 shelf.rotation.y=-Math.PI/2;shelf.position.set(383.85,0,start)
 function board(u,y,v,a,b,c,m){
   const p=new T.Mesh(new T.BoxGeometry(a,b,c),m);p.position.set(u,y,v);shelf.add(p)
 }
 board(span/2,ceiling/2,.4,span,ceiling,.8,birch)
 board(span/2,7,5,span,14,10,oak)
 for(let i=0;i<doors;i++){
   const mid=(i+.5)*doorWidth
   board(mid,7.3,10,doorWidth-.3,12.8,.85,white)
   board(mid,12,10.6,3.1,.34,.45,black)
 }
 for(let i=0;i<=bays;i++)board(.45+i*bayWidth,(ceiling+14)/2,5,.9,ceiling-14,10,white)
 for(let i=0;i<=4;i++)board(span/2,14.5+i*step,5.25,span,.85,10.5,birch)
 const covers=[0x344b50,0xf3e9d5,0xc4ac8f,0x828e89,0xefe4d9,0x506168,0xab9272].map(v=>mat(v))
 for(let slot=0;slot<bays;slot++)for(let row=0;row<4;row++){
   const bay=slot+5-bays,u=(slot+.5)*bayWidth+.45,y=14.94+row*step
   if((row===1&&bay%2)||(row===2&&bay===2)){
     cyl(377.8,y+step-1.3,start+u,1.7,1.85,.75,lit)
     warmGlow(office,377.8,y+.08,start+u,18)
     warmGlow(office,382.7,y+6,start+u,17,true).rotation.y=-Math.PI/2
     continue
   }
   const count=6+(bay*2+row)%4
   for(let i=0;i<count;i++){
     const h=7+((i*7+bay+row)%5)*.65,t=u+(bay%2?8.9-i*2:i*2-8.9)
     board(t,y+h/2,5.3,1.88,h,6.5,covers[(i+bay*3+row)%7])
     board(t,y+h*.76,8.58,1.5,.24,.1,brass)
   }
 }
}
const studyRoomButton=document.querySelector('[data-room=small2]')
studyRoomButton.onclick=()=>{
 selectRoom(studyRoomButton)
 const data=activeScene?.userData
 if(!data?.office84||layoutMode!=='B'||canvas.hidden)return
 window.roomChoices(studyRoomButton,['A TYPE','B TYPE'],Number(data.office84.visible),i=>{
   data.office84.visible=i===1
   for(const o of data.nursery84)o.visible=i===0
   drawModel()
 })
}
