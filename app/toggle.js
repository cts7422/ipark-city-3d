(()=>{
 const button=document.querySelector('[data-room=pantry]')
 function valid(){return layoutMode==='B'&&['84A','102A'].includes(selectedType?.name)&&typeof activeScene!=='undefined'&&activeScene?.userData.type===selectedType.expansion&&!canvas.hidden}
 function show(d,choice){
   const furnished=activeScene.userData.type!=='102A1'||layoutMode==='B'
   d.stock.forEach(o=>o.visible=furnished&&!choice)
   d.door.forEach(o=>o.visible=furnished&&!choice)
   d.bar.visible=furnished&&choice===1
   for(const part of d.gameDoor||[])part.visible=furnished&&(choice===1||choice===2)
   if(choice===2 && !d.game && activeScene.userData.type==='102A1'){
     d.game=gamingRoom102()
     d.group.add(d.game)
   }
   if(d.game){d.game.visible=furnished&&choice===2;d.game.userData.sync()}

   drawModel()
 }
 function toggle(){
   selectRoom(button)
   if(!valid())return
   const d=activeScene.userData.pantryDemo
   const names=activeScene.userData.type==='102A1'?['팬트리','홈바','게임방']:['팬트리','홈바']
   window.roomChoices(button,names,d.game?.visible?2:Number(d.bar.visible),i=>show(d,i))
 }
 button.onclick=toggle
 const panel=document.createElement('div')
 const nav=button.parentNode
 nav.style.position='relative'
 document.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&panel.childElementCount){nav.querySelector('[aria-expanded=true]')?.focus({preventScroll:true});close()}
 })
 window.addEventListener('resize',()=>close())
 panel.id='roomChoices'
 panel.style.cssText='position:absolute;z-index:50;top:calc(100% + 5px);width:min(214px,100%);box-sizing:border-box;background:#fff;padding:5px;border-radius:12px;box-shadow:0 4px 18px #102b3940;justify-content:center;gap:6px;display:none'
 button.parentNode.append(panel)
 const close=()=>{
   panel.style.display='none'
   panel.replaceChildren()
   document.querySelectorAll('[aria-controls=roomChoices]').forEach(b=>b.setAttribute('aria-expanded','false'))
 }
 document.addEventListener('click',e=>{
   if(!panel.contains(e.target)&&!e.target.closest('[data-room=small2],[data-room=small1],[data-room=kitchen],[data-room=bedroom],[data-room=living],[data-room=pantry]'))close()
 },true)
 window.roomChoices=(owner,names,current,apply)=>{
   const open=owner.getAttribute('aria-expanded')==='true'
   close()
   if(open)return
   owner.setAttribute('aria-controls',panel.id)
   owner.setAttribute('aria-expanded','true')
   panel.style.width=names.length===3?'min(285px,100%)':'min(214px,100%)'
   panel.style.display='flex'
   panel.style.left=Math.max(0,Math.min(nav.clientWidth-panel.offsetWidth,owner.offsetLeft+(owner.offsetWidth-panel.offsetWidth)/2))+'px'
   names.forEach((name,i)=>{
     const b=document.createElement('button')
     b.type='button'
     b.style.cssText='flex:1;max-width:160px'
     b.textContent=name
     b.setAttribute('aria-pressed',String(current===i))
     b.onclick=async()=>{
       close()
       owner.focus({preventScroll:true})
       if(await apply(i)===false && valid() && owner.getAttribute('aria-pressed')==='true'&&!panel.childElementCount){
         window.roomChoices(owner,names,current,apply)
         panel.children[i].textContent=name+' 재시도'
       }
     }
     panel.append(b)
   })
 }
 window.resetPantry=()=>{
   close()
   if(typeof activeScene!=='undefined'&&activeScene?.userData.pantryDemo)show(activeScene.userData.pantryDemo,false)
   if(!valid()){button.textContent='알파룸';button.title=''}
 }
 document.addEventListener('click',e=>{
   if(valid()&&e.target.closest('.options84b button,.headline84b a,#plan84b')){
     window.resetPantry();button.textContent='알파룸';button.title='';selectRoom(null)
   }
 },true)
 window.bindPantry=()=>{
   let start=null
   canvas.addEventListener('pointerdown',e=>{start=e.isPrimary?[e.clientX,e.clientY]:null})
   canvas.addEventListener('pointermove',e=>{if(start&&Math.hypot(e.clientX-start[0],e.clientY-start[1])>5)start=null})
   canvas.addEventListener('pointercancel',()=>start=null)
   canvas.addEventListener('pointerup',e=>{
     if(!valid()||!start||Math.hypot(e.clientX-start[0],e.clientY-start[1])>5)return
     start=null
     const cam=activeScene.userData.view;if(!cam)return
     const a=canvas.getBoundingClientRect(),ray=new THREE.Raycaster();ray.setFromCamera({x:2*(e.clientX-a.left)/a.width-1,y:1-2*(e.clientY-a.top)/a.height},cam)
     const pt=ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),0),new THREE.Vector3())
     if(!pt)return
     const p=activeScene.userData.pantryDemo.group.worldToLocal(pt)
     if(activeScene.userData.type==="102A1" ? p.x>=265&&p.x<=351&&p.z>=12&&p.z<=101 : p.x>=277&&p.x<=345&&p.z>=53&&p.z<=109)toggle()
   })
 }
})();

function gamingRoom102(){
 const T=THREE, room=new T.Group()
 room.name='102A gaming room'
 const finish=(color,metalness=.05)=>new T.MeshStandardMaterial({color,metalness,roughness:.6,emissive:color,emissiveIntensity:.21})
 const lit=color=>new T.MeshBasicMaterial({color})
 const oak=finish(0xbb8960),ivory=finish(0xf4eee0),steel=finish(0x303743,.35),black=finish(0x151b24),fabric=finish(0x344252),mint=lit(0x69e4df),glow=lit(0xffdc99)
 function mesh(geo,m,x,y,z){
   const obj=new T.Mesh(geo,m);obj.position.set(x,y,z);room.add(obj);return obj
 }
 const box=(x,y,z,w,h,d,m)=>mesh(new T.BoxGeometry(w,h,d),m,x,y,z)
 const drum=(x,y,z,r,h,m)=>mesh(new T.CylinderGeometry(r,r,h,36),m,x,y,z)
 function round(x,y,z,w,h,d,r,m){
   const a=w/2,b=d/2,p=new T.Shape()
   p.moveTo(-a+r,-b);p.lineTo(a-r,-b);p.quadraticCurveTo(a,-b,a,-b+r)
   p.lineTo(a,b-r);p.quadraticCurveTo(a,b,a-r,b);p.lineTo(-a+r,b)
   p.quadraticCurveTo(-a,b,-a,b-r);p.lineTo(-a,-b+r);p.quadraticCurveTo(-a,-b,-a+r,-b)
   const o=mesh(new T.ExtrudeGeometry(p,{depth:h,bevelEnabled:false,curveSegments:6}),m,x,y-h/2,z)
   o.rotation.x=-Math.PI/2;return o
 }
 // Venetian blind above the low storage.
 box(308.5,58,14,50,2.6,3,ivory)
 for(let i=0;i<24;i++)box(308.5,55.9-i*1.68,14,49,.29,2.7,ivory).rotation.x=-.72
 for(const x of [290,327])box(x,36,15.1,.34,41,.26,fabric)
 box(308.5,16.2,14,49,.72,2.6,ivory)
 const first=room.children.length
 // Window sill is at 16. Keep the countertop below it.
 box(321,6.65,20,57,12.7,11,oak)
 for(let i=0;i<4;i++){
   const x=299.7+i*14.15
   box(x,6.8,25.72,13.9,12.15,.5,ivory)
   box(x,11.65,26.1,4,.3,.35,steel)
 }
 box(321,13.6,20.2,57.4,1.2,12,oak)
 function fit(start,ox,oz,sx,sy,sz,dx=0,dz=0){
   const unit=new T.Group()
   for(const part of room.children.slice(start)){
     part.position.x-=ox;part.position.z-=oz;unit.add(part)
   }
   unit.scale.set(sx,sy,sz);unit.position.set(ox+dx,0,oz+dz);room.add(unit)
 }
 fit(first,349.7,14.2,1.12,.85,1)
 const deskStart=room.children.length
 // Continuous desk with recessed pedestals and a dark desk mat.
 round(278.6,21,57,23.6,1.3,80,1.1,oak)
 for(const z of [23.5,90]){
   box(277.6,10.4,z,19,19.8,12,steel)
   for(let i=0;i<3;i++){
     box(287.3,3.9+i*6.35,z,.6,5.95,11.7,fabric)
     box(287.8,5.7+i*6.35,z,.5,.35,4,black)
   }
 }
 box(289.6,20.25,57,.4,.28,77,glow)
 round(282,21.8,57,13.3,.2,40,1.2,black)
 // Ultrawide monitor, facing the chair (+X).
 round(273.5,22.1,57,7,.5,13,1,steel)
 box(270.5,29,57,1.6,14,2,steel)
 box(272.2,36.5,57,1.7,22,49,black)
 const film=document.createElement('video')
 film.loop=film.muted=film.playsInline=true
 film.src='night-run102.mp4'
 const map=new T.TextureLoader().load('night-run102.jpg',()=>drawModel())
 map.colorSpace=T.SRGBColorSpace
 const videoMap=new T.VideoTexture(film);videoMap.colorSpace=T.SRGBColorSpace
 const showing=()=>room.visible&&!document.hidden&&!canvas.hidden&&activeScene?.userData.pantryDemo?.game===room
 function sync(){if(showing())film.play().catch(()=>{});else film.pause()}
 room.userData.sync=sync
 document.addEventListener('visibilitychange',sync)
 canvas.addEventListener('pointerdown',sync)
 film.onloadeddata=()=>{screen.material.map=videoMap;screen.material.needsUpdate=true;drawModel()}
 let pending=false
 function tick(){
   pending=false
   if(!showing()){film.pause();return}
   if(film.paused)return
   drawModel();pending=true
   if(film.requestVideoFrameCallback)film.requestVideoFrameCallback(tick)
   else setTimeout(tick,60)
 }
 film.onplaying=()=>{if(!pending)tick()}
 const screen=mesh(new T.PlaneGeometry(47.9,20.9),new T.MeshBasicMaterial({map}),273.08,36.5,57)
 screen.rotation.y=Math.PI/2;box(273.12,25.8,57,.1,.16,3,mint)
 for(const z of [28,86]){
   box(273.5,26.6,z,5.2,9.8,5.5,black)
   for(const y of [24.9,29]){
     drum(276.15,y,z,1.68,.23,steel).rotation.z=Math.PI/2
     drum(276.33,y,z,.85,.18,fabric).rotation.z=Math.PI/2
   }
 }
 round(282.4,22.25,54.5,5.5,.6,18,.6,steel)
 for(let r=0;r<4;r++)for(let i=0;i<12;i++)box(280.5+r*1.24,22.72,47.05+i*1.35,1,.35,1.11,(r===0&&i<4)?mint:ivory)
 round(283,22.52,42,4,1.24,2.6,1.25,ivory)
 // Desk top 11.69 versus kitchen worktop 13.5. Preserve the display aspect ratio.
 for(const o of room.children.slice(deskStart)){
   if(o.position.y>25 && o.position.z===57 && o.position.x>=272){
     o.scale.y*=.8/.54
     o.position.y=25+(o.position.y-25)*.8/.54
   }
 }
 fit(deskStart,266.8,57,.72,.54,.8)
 const chairStart=room.children.length
 // Swivelling upholstered chair on five casters.
 const x=305,z=58
 for(let i=0;i<5;i++){
   const a=i*Math.PI*2/5
   box(x+4*Math.cos(a),2.3,z+4*Math.sin(a),8,1.1,1.2,steel).rotation.y=-a
   drum(x+8*Math.cos(a),1,z+8*Math.sin(a),1,1.9,black)
 }
 drum(x,7.1,z,1.4,10,steel)
 round(x,13.6,z,16,3.2,17,4,fabric)
 for(const side of [-1,1]){
   box(x,16.7,z+side*8,.9,7,1.1,steel)
   round(x,20,z+side*8,9,1.2,1.9,.8,black)
 }
 round(313,23,z,3.5,21,16,1.65,fabric).rotation.z=-.1
 round(313.7,35,z,3.7,5,11,1.7,black)
 fit(chairStart,305,58,.76,.55,.76,-11,-1)
 return room
}
