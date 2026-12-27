function buildGym84(scene,w,h){
 const T=THREE,g=new T.Group(),data=scene.userData
 data.gym84=g;data.smallBed84=[...scene.userData.smallCloset84]
 g.scale.setScalar(w/500);g.position.set(-w/2,.12,-h/2);scene.add(g);g.visible=false
 if(data.type==='102A1'){
   const u=w/500
   g.scale.set(u*.89,u,u*.95)
   g.position.x+=(398-387*.89)*u
   g.position.z+=(204-224*.95)*u
 }
 const mat=(color,metalness=.05,roughness=.65)=>new T.MeshStandardMaterial({color,metalness,roughness,emissive:color,emissiveIntensity:.24})
 const black=mat(0x25292b),rubber=mat(0x38413e),steel=mat(0xaeb6bc,.44,.26),edge=mat(0x525759,.32),sage=mat(0xa7b7a6),linen=mat(0xd7cec0)
 function add(geo,m,x,y,z){const o=new T.Mesh(geo,m);o.position.set(x,y,z);g.add(o);return o}
 function box(x,y,z,a,b,c,m){return add(new T.BoxGeometry(a,b,c),m,x,y,z)}
 function pad(x,y,z,a,b,c,r,m){
   const s=new T.Shape(),u=a/2,v=c/2
   s.moveTo(-u+r,-v);s.lineTo(u-r,-v);s.quadraticCurveTo(u,-v,u,-v+r)
   s.lineTo(u,v-r);s.quadraticCurveTo(u,v,u-r,v);s.lineTo(-u+r,v)
   s.quadraticCurveTo(-u,v,-u,v-r);s.lineTo(-u,-v+r);s.quadraticCurveTo(-u,-v,-u+r,-v)
   const o=add(new T.ExtrudeGeometry(s,{depth:b,bevelEnabled:false,curveSegments:6}),m,x,y,z)
   o.rotation.x=-Math.PI/2;return o
 }
 pad(435,.03,280,76,.24,89,1,linen)
 pad(412,.29,286,22,.44,57,2,sage)
 // Window-facing running deck
 pad(462,.34,298,33,4.1,71,2.6,black)
 pad(462,4.46,295,25,.36,59,1,rubber)
 pad(462,4.5,327,31,2,9,1.4,edge)
 for(const x of [447.5,476.5]){
   box(x,4.6,295,1.2,.3,55,edge)
   box(x,20,320,1.6,33,2.2,edge).rotation.x=-.13
   box(x,33,311,1.8,1.8,17,black)
   box(x,33,303,1.85,1.85,1.2,steel)
 }
 pad(462,36,318,32,2.4,10,1.5,black)
 const c=document.createElement('canvas');c.width=512;c.height=128
 const ctx=c.getContext('2d');ctx.fillStyle='#142d35';ctx.fillRect(0,0,512,128)
 ctx.fillStyle='#9cf7ef';ctx.font='bold 62px monospace';ctx.fillText('06.5  12:30',48,78)
 ctx.font='22px sans-serif';ctx.fillText('KM/H                            TIME',58,110)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 const screen=add(new T.PlaneGeometry(20,5),new T.MeshBasicMaterial({map}),462,38.46,319)
 screen.rotation.x=-Math.PI/2
 box(462,38.56,314.5,3,.4,1.4,mat(0xc74532))
 const rackStart=g.children.length
 // Two tiers, three hand weights per tier
 for(const z of [228,258])box(479,10,z,12,20,1,black)
 for(const y of [4,14]){
   box(479,y,243,11,1,30,black)
   for(const x of [474,484])box(x,y+.9,243,.6,1.2,30,edge)
   for(const z of [233,243,253]){
     const r=y===4?3.1:2.55
     add(new T.CylinderGeometry(.62,.62,8,16),steel,479,y+.5+r,z).rotation.x=Math.PI/2
     for(const sign of [-1,1]){
       add(new T.CylinderGeometry(r,r,1.9,12),edge,479,y+.5+r,z+sign*3.3).rotation.x=Math.PI/2
       add(new T.CylinderGeometry(r*.68,r*.68,.25,20),steel,479,y+.5+r,z+sign*4.3).rotation.x=Math.PI/2
     }
   }
 }
 // Place the rack on the short return beside the glazing.
 const rack=new T.Group()
 for(const item of g.children.slice(rackStart)){
   item.position.x-=479
   item.position.z-=243
   rack.add(item)
 }
 rack.rotation.y=Math.PI/2
 rack.scale.z=.68
 rack.position.set(399.6,0,330.5)
 g.add(rack)
 box(387.55,27,279,.7,53,82,edge)
 const panels=[258.75,299.25].map(z=>box(388,27,z,.3,52,40.5,steel))
 // Door jamb ends at x=429. The glass faces the window (+Z).
 box(458,25,224.05,56,49,.7,edge)
 const entryPanels=[444.25,471.75].map(x=>{
   const pane=box(x,25,224.5,.3,48,27.5,steel)
   pane.rotation.y=-Math.PI/2
   return pane
 })
 const gymPanels=[...panels,...entryPanels]
 for(const pair of [panels,entryPanels]){
   (data.bathMirrors??=[]).push({panels:pair,mirror:steel,east:true,gym:g,gymPanels})
 }
}
const smallRoom84=document.querySelector('[data-room=small1]')
smallRoom84.onclick=()=>{
 selectRoom(smallRoom84)
 const data=activeScene?.userData
 if(data?.type==='84B'&&data.smallRoom84B&&layoutMode==='B'&&!canvas.hidden){
   window.roomChoices(smallRoom84,['A TYPE','B TYPE'],Number(data.smallRoom84B.replacement.visible),i=>{
     setSmallRoom84B(data,i===1)
     drawModel()
   })
   return
 }
 if(!data?.gym84||layoutMode!=='B'||canvas.hidden)return
 window.roomChoices(smallRoom84,['A TYPE','B TYPE'],Number(data.gym84.visible),i=>{
   data.gym84.visible=i===1
   for(const p of data.smallBed84)p.visible=i===0
   drawModel()
 })
}
