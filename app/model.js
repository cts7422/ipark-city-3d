const stage = document.querySelector(".stage");
const canvas = document.createElement("canvas");
canvas.hidden = true;
stage.prepend(canvas);
const modelCache = new Map();
let softwareRender;
let renderer, activeScene, yaw, pitch, zoom, requestId = 0;
let offsetX=0, offsetY=0;
const parkFilm=document.createElement("video");
parkFilm.muted=true;
parkFilm.loop=true;
parkFilm.playsInline=true;
parkFilm.preload="none";
parkFilm.src="orbit147.mp4";
const tvScreen=new THREE.MeshBasicMaterial({map:new THREE.TextureLoader().load("orbit147.jpg",()=>drawModel()),toneMapped:false});
tvScreen.map.colorSpace=THREE.SRGBColorSpace;
const filmTexture=new THREE.VideoTexture(parkFilm);
filmTexture.colorSpace=THREE.SRGBColorSpace;
parkFilm.addEventListener("loadeddata",()=>{
  tvScreen.map=filmTexture;
  tvScreen.needsUpdate=true;
  drawModel();
});
let tvFrame;
function updateTV(){
  tvFrame=undefined;
  if(parkFilm.paused)return;
  drawModel();
  if(parkFilm.requestVideoFrameCallback)tvFrame=parkFilm.requestVideoFrameCallback(updateTV);
  else tvFrame=setTimeout(updateTV,67);
}
parkFilm.addEventListener("playing",()=>{if(tvFrame===undefined)updateTV()});
function playTV(){
  if(layoutMode==="B" && !softwareRender && activeScene && !document.hidden && parkFilm.paused)parkFilm.play().catch(()=>{});
}
canvas.addEventListener("pointerdown",playTV);
document.addEventListener("visibilitychange",()=>document.hidden?parkFilm.pause():playTV());
function addLivingTV(scene,name,w,h){
  const [x,z,angle]={
    "116":[320.2,242,-Math.PI/2],"84A1":[283.6,279,-Math.PI/2],"102A1":[281.8,260,-Math.PI/2],
    "84B":[77,137.8,0],"102B":[79,190.5,0]
  }[name];
  const tv=new THREE.Group(), unit=w/500;
  tv.name="거실 벽걸이 TV";
  tv.scale.set(unit*1.35,unit*1.35,unit);
  tv.rotation.y=angle;
  tv.position.set(x*unit-w/2,31*unit,z*unit-h/2);
  const body=new THREE.Mesh(new THREE.BoxGeometry(48,27.4,.85),new THREE.MeshStandardMaterial({color:0x212223}));
  const screen=new THREE.Mesh(new THREE.PlaneGeometry(47.2,26.55),tvScreen);
  screen.position.z=.44;
  tv.add(body,screen);
  scene.add(tv);
}
function resetCamera() {
  yaw = 0; pitch = 0; zoom = 1;
  offsetX=0; offsetY=0;
  drawModel();
}
let queuedDraw=null;
const viewport=new THREE.Vector2();
function drawModel(){
  if(queuedDraw===null && activeScene && !canvas.hidden)queuedDraw=requestAnimationFrame(renderLatest);
}
function renderLatest() {
  queuedDraw=null;
  if (!activeScene || canvas.hidden) return;
  const w = stage.clientWidth, h = stage.clientHeight;
  if (!w || !h) return;
  if (softwareRender) {
    const ratio=Math.min(Math.max(2,devicePixelRatio),3,Math.sqrt(9000000/(w*h)));
    const width=Math.round(w*ratio),height=Math.round(h*ratio);
    if(canvas.width!==width || canvas.height!==height){canvas.width=width;canvas.height=height}
  } else {
    renderer.getSize(viewport);
    if(viewport.x!==w || viewport.y!==h)renderer.setSize(w,h,false);
  }
  if(window.pantryCamera?.(w,h))return;const radius = activeScene.userData.radius;
  const size=activeScene.userData.size;
  const margin=['84A1','102A1'].includes(activeScene.userData.type) ? .63 : .51;
  const half=Math.max((size[0]+size[1]*.11)/(w/h),size[1]*.92+size[0]*.12)*margin/zoom;
  const camera = new THREE.OrthographicCamera(-half*w/h,half*w/h,half,-half,1,radius*10);
  camera.position.set(Math.sin(yaw)*Math.sin(pitch),Math.cos(pitch),Math.cos(yaw)*Math.sin(pitch)).multiplyScalar(radius*4);
  camera.up.set(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));
  camera.lookAt(0,0,0);
  const headroom=planWallHeight*size[0]/500*Math.sin(pitch)*h/(4*half);
  camera.setViewOffset(w,h,-offsetX,-offsetY-headroom,w,h);
  activeScene.userData.view=camera;
  renderPlan(activeScene,camera);
}
function renderPlan(scene,camera){
  camera.updateMatrixWorld();
  if(softwareRender){softwareRender(scene,camera);return;}
  const frustum=new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  for(const update of scene.userData.updateMirrors || []) update(renderer,scene,camera,frustum);
  renderer.render(scene,camera);
}
const buildRoomFurniture=makeFurnitureLibrary(THREE);
// Interior faces in the same 500-unit drawing coordinates as fittings.js.
const roomLayouts={
  '116':{nursery:[95.5,210,177,296],bedroom:[10.5,92,210],dining:[260,117]},
  '84A1':{nursery:[293.5,224,384,337],bedroom:[387,488,337.5],dining:[238,133]},
  '84B':{nursery:[291.5,173.5,390,259],bedroom:[393,483,174],dining:[166.5,211.5]},
  '102A1':{nursery:[291,204,375,312],bedroom:[398,487.5,209],dining:[224,132]},
  '102B':{nursery:[298,225.5,387,315],bedroom:[390,478.5,226],dining:[181,263.5]}
};
function addStraightStorage(suite,left,right,wall){
  const wood=new THREE.MeshLambertMaterial({color:0xc49d73});
  const ivory=new THREE.MeshLambertMaterial({color:0xf6eddd});
  const brass=new THREE.MeshLambertMaterial({color:0xaa854b});
  const width=right-left;
  function panel(x,y,z,w,h,d,material){
    const part=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
    part.position.set(left+x+w/2,y+h/2,wall+z+d/2);
    suite.add(part);
  }
  panel(.35,0,.2,width-.7,1.2,9.6,wood);
  panel(0,1.2,0,width,14.2,10,ivory);
  panel(0,15.4,0,width,1.3,10.6,wood);
  const bay=width/4;
  for(let i=0;i<4;i++){
    panel(i*bay+.12,1.35,10,bay-.24,13.9,.4,ivory);
    panel((i+.5)*bay-1.45,13.3,10.4,2.9,.33,.38,brass);
  }
}
async function furnishRooms(scene,name,w,h){
  const layout=roomLayouts[name];
  const unit=w/500;
  const scale=name==="116"?28*loose116Scale:name.startsWith('102')?30:33;
  const suite=new THREE.Group();
  suite.position.set(-w/2,.1,-h/2);
  suite.scale.setScalar(unit);
  const [left,top,right,bottom]=layout.nursery;
  const [inner,outer,deskStart]=layout.bedroom;
  const mid=(left+right)/2;
  const quarter=Math.PI/2;
  const movable=scale*1.07;
  const deskScale=movable*(name==='116'?1.2:name==='84A1'?1.08:1);
  const deskDepth=(name==="84A1" ? .3935 : .394)*deskScale;
  const deskWidth=1.168*deskScale;
  const deskZ=name==='116'?bottom-deskWidth/2-.35:name==='84A1'?deskStart-deskWidth/2-.4:deskStart+deskWidth/2;
  const bedScale=movable*1.12;
  const placements=name==='116' ? [
    ...[[inner,outer],[left,right]].flatMap(([west,east])=>[
      ['single',west+.535*bedScale,bottom-.975*bedScale,-quarter],
      ['desk',east-deskDepth,deskZ,quarter]
    ]),
    ['dining6',...layout.dining,0]
  ] : [
    ['nursery',name==='102A1'?325:mid,bottom-.295*movable,-quarter],
    name.endsWith('B')
      ? ['crib',name==='84B'?mid-7:mid-2,name==='84B'?213:268,0]
      : ['crib',name==='102A1'?331:mid,name==='102A1'?257:(top+bottom-.36*scale)/2,quarter],
    name==='102A1'
      ? ['single',outer-.975*bedScale,bottom-.535*bedScale,0]
      : ['single',outer-.535*bedScale,bottom-.975*bedScale,name==='84A1'?-quarter:quarter],
    name==='102A1'
      ? ['desk',outer-deskWidth/2-.3,top+deskDepth,Math.PI]
      : name.endsWith('B')
        ? ['desk',inner+deskWidth/2+1,bottom-deskDepth,0]
        : ['desk',inner+deskDepth,deskZ,-quarter],
    ['dining6',...layout.dining,name.endsWith('B')?quarter:0]
  ];
  if(name==='102A1'){
    const storage=new THREE.Group();
    addStraightStorage(storage,0,bottom-246,0);
    storage.rotation.y=-quarter;
    storage.scale.z=1.32;
    storage.position.set(right,0,246);
    storage.name='nursery-storage';suite.add(storage);
    const prints=new THREE.Group()
    storage.add(prints)
    prints.scale.z=1/1.32
    const maple=new THREE.MeshStandardMaterial({color:0xc59668,emissive:0x403225})
    for(let i=0;i<3;i++){
      const canvas=document.createElement('canvas')
      canvas.width=480;canvas.height=576
      const c=canvas.getContext('2d')
      c.scale(2,2)
      const bg=['#c9dfd6','#516980','#efd0bd'][i]
      c.fillStyle='#fffaf0';c.fillRect(0,0,240,288)
      c.fillStyle=bg;c.fillRect(12,12,216,264)
      function oval(x,y,a,b,col,r=0){
        c.fillStyle=col;c.beginPath();c.ellipse(x,y,a,b,r,0,2*Math.PI);c.fill()
      }
      function star(x,y,r){
        c.fillStyle='#fff1bd';c.beginPath()
        for(let j=0;j<8;j++){
          const a=j*Math.PI/4,d=j%2?r*.3:r
          c.lineTo(x+Math.cos(a)*d,y+Math.sin(a)*d*1.25)
        }
        c.fill()
      }
      star(44,57,10);star(192,81,8);star(169,41,5)
      if(i===1){
        oval(118,132,70,70,'#ffda87');oval(145,107,62,62,bg)
        star(152,116,22);star(124,78,8);star(54,180,6)
        for(const [x,y,r] of [[80,232,27],[117,219,41],[156,231,28]])oval(x,y,r,r*.68,'#fff5df')
      }else{
        const fur=i?'#fff9ea':'#bd835a',ink='#483633'
        for(const k of [-1,1]){
          const x=120+k*(i?30:51),y=i?99:126
          oval(x,y,i?19:25,i?57:25,fur,k*.19)
          oval(x,y,i?9:14,i?40:14,i?'#efb3a2':'#8a503a',k*.19)
        }
        oval(120,174,71,63,fur);oval(120,198,30,23,'#ffefd6')
        for(const k of [-1,1]){
          oval(120+k*29,165,5,6,ink);oval(120+k*43,185,11,6,'#efaa93')
          c.strokeStyle=ink;c.lineWidth=3;c.beginPath();c.arc(120+k*7,198,7,0,Math.PI);c.stroke()
        }
        oval(120,191,8,5,ink)
        for(const k of [-1,1])oval(120+k*13,240,15,10,'#be604b',k*-.4)
        oval(120,240,6,6,'#e79760')
      }
      const map=new THREE.CanvasTexture(canvas);map.colorSpace=THREE.SRGBColorSpace
      const frame=new THREE.Mesh(new THREE.BoxGeometry(16,19.2,1),maple)
      const art=new THREE.Mesh(new THREE.PlaneGeometry(14.8,18),new THREE.MeshBasicMaterial({map}))
      art.position.z=.52;frame.add(art);frame.position.set(15+i*18,39,.8);prints.add(frame)
    }
    for(const z of [255,303]) nurseryLamp(right-6.7,16.7,z,right-.15,z,-quarter);
  }else if(name!=='116'){
    placements.push(['nursery-storage',right-.61*scale,top+.793*scale,-quarter]);
  }
  if(name==='116')placements.push(['bear-art',121,210.5,Math.PI]);
  if(name==='84A1'){
    placements.push(['bear-art',354,top+.0135*scale+.03,Math.PI]);
    placements.push(['floor-lamp',276,326,0]);
  }else if(name==='102A1'){
    placements.push(['floor-lamp',275,303,0]);
  }
  // Wall anchors in plan coordinates: kitchen and bedroom return.
  const wallArt={
    '116':[[166,158.95,0,39],[327.5,221,quarter,37]],
    '84A1':[[346.5,146,-quarter,42],[114,184.55,0,44]],
    '102A1':[[350,131,-quarter,42],[108,166.95,0,44]],
    '84B':[null,[165,101,-quarter,42]],
    '102B':[null,[168,125.8,-quarter,47]]
  }[name];
  if(wallArt[0]) placements.push([name==='116'?'prince-art':'starry-art',...wallArt[0]]);
  placements.push([(name==='102B'||name==='116')?'starry-art':'prince-art',...wallArt[1]]);
  function warmGlow(parent,x,y,z,size,wall=false){
    const c=document.createElement('canvas');c.width=c.height=96;
    const ctx=c.getContext('2d'),g=ctx.createRadialGradient(48,48,0,48,48,48);
    g.addColorStop(0,'rgba(255,224,154,.78)');
    g.addColorStop(.44,'rgba(255,213,130,.34)');
    g.addColorStop(1,'rgba(255,205,115,0)');
    ctx.fillStyle=g;ctx.fillRect(0,0,96,96);
    const glow=new THREE.Mesh(new THREE.PlaneGeometry(size,size),new THREE.MeshBasicMaterial({
      map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false,toneMapped:false
    }));
    if(wall)glow.rotation.y=-quarter;else glow.rotation.x=-quarter;
    glow.position.set(x,y,z);parent.add(glow);
    return glow;
  }
  function nurseryLamp(x,y,z,wallX,wallZ,angle){
    const base=new THREE.Mesh(new THREE.CylinderGeometry(1.35,1.52,.72,24),
      new THREE.MeshStandardMaterial({color:0xc79e64,metalness:.3,roughness:.48}));
    base.position.set(x,y+.36,z);
    const bulb=new THREE.Mesh(new THREE.SphereGeometry(1.88,24,16),
      new THREE.MeshBasicMaterial({color:0xfff5ce,toneMapped:false}));
    bulb.name="아기방 수납장 조명";
    bulb.position.set(x,y+2.35,z);
    const lightStart=suite.children.length; suite.add(base,bulb);
    warmGlow(suite,x,y+.09,z,10);
    warmGlow(suite,wallX,y+3,wallZ,15,true).rotation.y=angle;
    for(const p of suite.children.slice(lightStart))p.userData.nurseryLight=true;
  }
  await Promise.all(placements.map(async ([kind,x,z,angle,artHeight])=>{
    const group=new THREE.Group();
    group.name=kind;
    if(name==='102A1' && kind==='nursery'){
      // Window run and return along the living room partition.
      group.position.set(291.8,0,311.15)
      const cloth=new THREE.MeshStandardMaterial({color:0xe8dfd1,roughness:.93,emissive:0x605a51})
      const seat=new THREE.MeshStandardMaterial({color:0xfaf4e9,roughness:.95,emissive:0x79756c})
      const foot=new THREE.MeshStandardMaterial({color:0x625747})
      function pad(u,v,w,d,y,h,m){
        const r=Math.min(1.1,w*.26,d*.26),path=new THREE.Shape()
        path.moveTo(r,0);path.lineTo(w-r,0);path.quadraticCurveTo(w,0,w,r)
        path.lineTo(w,d-r);path.quadraticCurveTo(w,d,w-r,d)
        path.lineTo(r,d);path.quadraticCurveTo(0,d,0,d-r)
        path.lineTo(0,r);path.quadraticCurveTo(0,0,r,0)
        const geo=new THREE.ExtrudeGeometry(path,{depth:h-.6,bevelThickness:.3,bevelSize:.28,bevelSegments:3,curveSegments:5})
        const o=new THREE.Mesh(geo,m);o.rotation.x=-Math.PI/2;o.position.set(u,y+.3,-v);group.add(o)
      }
      for(const [u,v,w,d] of [[0,0,42,15],[0,15.6,13,18.6]]){
        pad(u+1,v+1,w-2,d-2,.1,1.25,foot)
        pad(u,v,w,d,1.35,3.3,cloth)
      }
      for(let i=0;i<3;i++){
        pad(3.4+i*12,3.5,11.3,11.4,4.7,3,seat)
        pad(i*13.2,.2,12.55,2.6,4.7,8.5,cloth)
      }
      pad(.2,3.5,2.5,27.5,4.7,8.5,cloth)
      pad(3.4,15.6,9.4,15.4,4.7,3,seat)
      pad(39.6,.2,2.2,14.5,4.7,5.6,cloth)
      pad(.2,31.7,12.5,2.2,4.7,5.6,cloth)
      suite.add(group);return
    }
    const pieces=await buildRoomFurniture(kind);
    if(kind==='prince-art'||kind==='starry-art'){
      const landscape=kind==='starry-art';
      // Sample the illustration between the print's side mats.
      const print=pieces.find(p=>p.material.map).material.map;
      const inset=landscape?114:334, pixels=1200-2*inset;
      const height=artHeight, width=height*pixels/772;
      const frame=new THREE.Mesh(new THREE.BoxGeometry(width+1.1,height+1.1,.68),
        new THREE.MeshLambertMaterial({color:0x997957}));
      const face=new THREE.PlaneGeometry(width,height);
      const uv=face.attributes.uv;
      for(let i=0;i<uv.count;i++)uv.setX(i,(inset+uv.getX(i)*pixels)/1200);
      const picture=new THREE.Mesh(face,new THREE.MeshBasicMaterial({map:print,toneMapped:false}));
      picture.position.z=.36;
      group.rotation.y=angle;
      group.position.set(x,31,z);
      group.add(frame,picture);
      suite.add(group);
      return;
    }
    for(const piece of pieces){
      const surface=piece.material.clone();
      surface.emissive?.copy(surface.color).multiplyScalar(.46);
      piece.material=surface;
    }
    group.add(...pieces);
    if(['84A1','102A1'].includes(name) && kind==='desk'){
      const rack=pieces.find(p=>p.name.endsWith('벽면 오픈 선반'))
      if(rack){
        const width=new THREE.Box3().setFromObject(rack).getSize(new THREE.Vector3()).x
        for(const p of pieces.filter(p=>p===rack||p.name.endsWith('선반 책'))){
          const copy=p.clone()
          copy.position.x+=name==='102A1'?width:-width
          group.add(copy)
        }
        if(name==='102A1'){
          // The desk faces -Z. Reserve the doorway and a reveal at the jamb.
          const bank=new THREE.Group()
          bank.name='102A desk shelving'
          bank.add(...group.children.filter(p=>p.name===rack.name||p.name.endsWith('선반 책')))
          const bounds=new THREE.Box3().setFromObject(bank)
          const run=Math.min(57,(bounds.max.x-bounds.min.x)*deskScale)
          bank.scale.x=run/(deskScale*(bounds.max.x-bounds.min.x))
          bank.position.x=(x-487)/deskScale-bounds.min.x*bank.scale.x
          group.add(bank)
        }
      }
    }
    if(kind==='desk'){
      pieces[3].material.emissive.setHex(0xffcf87);
      warmGlow(group,.3795,.759,.0955,.42);
    }
    if(kind==='floor-lamp'){
      pieces[1].material.emissive.setHex(0xffda93);
      warmGlow(suite,name==='84A1'?283.84:282.84,1.31*scale,z,30,true);
      warmGlow(suite,x,.45,z,20);
    }
    group.rotation.y=angle;
    group.position.set(x,0,z);
    if(['84A1','102A1','84B','102B','116'].includes(name) && kind==='dining6'){
      scene.userData.dining84={group,x,z,angle,vertical:false,plan:name}
    }
    if(['84A1','102A1'].includes(name) && (kind==='single'||kind==='desk'))scene.userData.smallBed84.push(group)
    const footprint=kind==='single'?bedScale:kind==='crib'?scale*1.2:scale;
    const grow=kind==='desk'?deskScale/scale:['single','crib','dining6','nursery'].includes(kind)?1.07:1;
    const horizontal=kind==='single'?footprint:footprint*grow;
    const wallSofa=kind==='nursery' && name!=='84A1';
    group.scale.set(horizontal,scale*grow,wallSofa?footprint:horizontal);
    if(name==='84A1' && kind==='nursery') group.scale.z*=1.36;
    if(name.endsWith('B') && kind==='dining6') group.scale.z*=1.2;
    if(name==='102B' && kind==='dining6') group.scale.x*=1.14;
    if(name==='102B' && kind==='nursery-storage'){
      group.scale.z*=1.64;
      group.position.x=right-.61*group.scale.z;
    }
    if(name==='102B' && kind==='crib') group.scale.x*=1.17;
    if(kind==='nursery' && name.endsWith('B')) group.scale.z*=1.57;

    if(name==='102A1' && kind==='crib') group.scale.z*=1.17;
    if(kind==='nursery-storage'){
      group.updateMatrixWorld(true);
      // Only the two round ornaments are replaced. Keep the books and cabinet.
      for(const i of [7,8]){
        const p=new THREE.Box3().setFromObject(pieces[i]).getCenter(new THREE.Vector3());
        group.remove(pieces[i]);
        const bySide=i===8;
        nurseryLamp(p.x,.559*scale,p.z,bySide?right-.18:p.x,bySide?p.z:top+.18,bySide?-quarter:0);
      }
    }
    suite.add(group);
  }));
  if(name==='84B'&&scene.userData.smallRoom84B){
    scene.userData.smallRoom84B.furniture=suite.children.filter(p=>['single','desk','crib','nursery','nursery-storage'].includes(p.name)||p.userData.nurseryLight);
  }
  if(['84A1','102A1'].includes(name))createOffice84(scene,suite,warmGlow)
  scene.add(suite);
  scene.userData.furnished.push(suite);
}
async function makeModel(name) {
  const response = await planFetch("plans/"+name+".json"+"");
  if (!response.ok) throw Error("도면 로딩 실패");
  const data = await response.json();
  
  const [w,h] = data.size;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xffffff);
  scene.userData.radius = Math.hypot(w,h)/2;
  scene.userData.size = [w,h];
  scene.userData.type = name;

  scene.background.setHex(0xf1eee7);
  const slabShape = trace(new THREE.Shape(),data.footprint);
  const slabGeometry = new THREE.ExtrudeGeometry(slabShape,{depth:w*.008,bevelEnabled:false});
  const slab = new THREE.Mesh(slabGeometry,new THREE.MeshLambertMaterial({color:0xc5c0b4}));
  slab.rotation.x=-Math.PI/2;slab.position.y=-w*.008;scene.add(slab);
  if(bathroomFloorsByType[name]){
    const unit=w/500;
    for(const {floor:[x,z,r,b]} of bathroomFloorsByType[name]){
      const corners=[[x,z],[r,z],[r,b],[x,b]].map(([px,pz])=>[px*unit,pz*unit]);
      slabShape.holes.push(trace(new THREE.Path(),corners));
    }
  }
  const floorGeometry = new THREE.ShapeGeometry(slabShape);
  const pos=floorGeometry.attributes.position, uv=floorGeometry.attributes.uv;
  for(let i=0;i<pos.count;i++) uv.setXY(i,pos.getX(i)/w+.5,pos.getY(i)/h+.5);
  const floor=new THREE.Mesh(floorGeometry, marbleMaterial(w/h));
  floor.rotation.x=-Math.PI/2;floor.position.y=.05;scene.add(floor);
  const wallMaterials = [
    new THREE.MeshBasicMaterial({color:0x262724}),
    new THREE.MeshBasicMaterial({color:0xd6d4cd,vertexColors:true})
  ];
  addFittings(scene,name,w,h);
  if(['84A1','102A1'].includes(name))buildGym84(scene,w,h);
  scene.userData.floor=floor;
  const tvStart=scene.children.length;
  addLivingTV(scene,name,w,h);
  scene.userData.furnished.push(...scene.children.slice(tvStart));
  function trace(path,points) {
    points.forEach(([x,y],i)=>path[i ? "lineTo":"moveTo"](x-w/2,h/2-y));
    path.closePath();
    return path;
  }
  function makeWallMesh(outline,holes=[]){
    const shape = trace(new THREE.Shape(),outline);
    shape.holes = holes.map(points=>trace(new THREE.Path(),points));
    const geometry=new THREE.ExtrudeGeometry(shape,{depth:w*planWallHeight/500,bevelEnabled:false});
    const normals=geometry.attributes.normal;
    const shades=new Float32Array(normals.count*3);
    for(let i=0;i<normals.count;i++){
      const sun=Math.max(0,-normals.getX(i)*.35-normals.getY(i)*.39+normals.getZ(i)*.85);
      shades.fill(Math.pow(.90+.10*sun,2.2),i*3,i*3+3);
    }
    geometry.setAttribute("color",new THREE.BufferAttribute(shades,3));
    const mesh=new THREE.Mesh(geometry,wallMaterials);
    mesh.rotation.x = -Math.PI/2;
    return mesh;
  }
  for (const [index,[outline,holes]] of data.walls.entries()) {
    const mesh=makeWallMesh(outline,holes);
    scene.add(mesh);
    if(name==="84B"&&index===4&&outline[0][0]===591&&outline[0][1]===316){
      // Keep the original wall intact; the merged-room option replaces only this mesh.
      const replacement=new THREE.Group();
      replacement.visible=false;
      replacement.add(makeWallMesh(outline.slice(4,14)),makeWallMesh([[591,247],[591,321],[599,321],[599,247]]));
      const unit=w/500,height=56*unit,frameWidth=.8*unit;
      const doorGroup=new THREE.Group();
      doorGroup.position.set(539-w/2,0,318.5-h/2);
      doorGroup.rotation.y=Math.PI/2;replacement.add(doorGroup);
      const x=0,z0=0,z1=52,span=z1-z0,mid=(z0+z1)/2;
      const frame=new THREE.MeshStandardMaterial({color:0xf2efe6,roughness:.45});
      const glass=new THREE.MeshPhongMaterial({color:0xb0dae4,opacity:.29,transparent:true,depthWrite:false});
      const metal=new THREE.MeshStandardMaterial({color:0x73797a,metalness:.35});
      function door(px,y,z,a,b,c,material){
        const part=new THREE.Mesh(new THREE.BoxGeometry(a,b,c),material);
        part.position.set(px,y,z);doorGroup.add(part);return part;
      }
      door(x,height/2,mid,.25*unit,height-2*frameWidth,span-2*frameWidth,glass).name="84B small room glass door";
      for(const z of [z0+frameWidth/2,z1-frameWidth/2])door(x,height/2,z,1.25*unit,height,frameWidth,frame);
      for(const y of [frameWidth/2,height-frameWidth/2])door(x,y,mid,1.25*unit,frameWidth,span,frame);
      for(const side of [-1,1])door(x+side*unit,23*unit,z1-3*unit,.58*unit,7*unit,.65*unit,metal);
      scene.add(replacement);
      scene.userData.smallRoom84B={original:mesh,replacement};
    }
  }
  scene.add(new THREE.AmbientLight(0xffffff,.85));
  const sun = new THREE.DirectionalLight(0xfff6ed,.65);
  sun.position.set(-2,4,1); scene.add(sun);
  scene.updateMatrixWorld(true);
  for(const [i,{panels,mirror,east=false,gym,gymPanels=panels}] of (scene.userData.bathMirrors || []).entries()){
    const fullReflection=east || name.startsWith("102");
    const layer=1+i;
    const bounds=new THREE.Box3().setFromObject(panels[0]).union(new THREE.Box3().setFromObject(panels[1]));
    const center=bounds.getCenter(new THREE.Vector3());
    const unit=w/500;
    const normal=new THREE.Vector3(east?1:-1,0,0).transformDirection(panels[0].matrixWorld);
    scene.traverse(object=>{
      if(object.isLight){object.layers.enable(layer);return;}
      if(!object.isMesh || !object.parent.isGroup || panels.includes(object)) return;
      const pos=object.getWorldPosition(new THREE.Vector3());
      if(pos.distanceTo(center)<65*unit && pos.sub(center).dot(normal)>0) object.layers.enable(layer);
    });
    const target=new THREE.WebGLRenderTarget(east?1024:512,east?1024:512);
    const matrix=new THREE.Matrix4();
    const surface=new THREE.ShaderMaterial({
      uniforms:{matrixReflect:{value:matrix},colorReflect:{value:target.texture}},
      vertexShader:"uniform mat4 matrixReflect; varying vec4 uvReflect; void main(){vec4 p=modelMatrix*vec4(position,1.);uvReflect=matrixReflect*p;gl_Position=projectionMatrix*viewMatrix*p;}",
      fragmentShader:"uniform sampler2D colorReflect; varying vec4 uvReflect; void main(){gl_FragColor=vec4(mix(vec3(.78,.77,.73),texture2D(colorReflect,uvReflect.xy/uvReflect.w*.5+.5).rgb,.82),1.);}"
    });
    panels.forEach(p=>p.material=[east?surface:mirror,east?mirror:surface,mirror,mirror,mirror,mirror]);
    (scene.userData.updateMirrors ??= []).push((gl,world,camera,frustum)=>{
      if(gym&&!gym.visible)return;
      if(!frustum.intersectsBox(bounds))return;
      if(gl.getRenderTarget() || camera.position.clone().sub(center).dot(normal)<=0) return;
      const reflected=camera.clone(),direction=camera.getWorldDirection(new THREE.Vector3());
      reflected.position.sub(center).reflect(normal).add(center);direction.reflect(normal);
      reflected.up.copy(new THREE.Vector3(0,1,0).applyQuaternion(camera.quaternion));
      reflected.up.reflect(normal);reflected.lookAt(reflected.position.clone().add(direction));reflected.updateMatrixWorld();
      reflected.layers.set(layer);matrix.multiplyMatrices(reflected.projectionMatrix,reflected.matrixWorldInverse);
      const previousPlanes=gl.clippingPlanes;
      if(fullReflection){
        reflected.layers.set(0);
        gl.clippingPlanes=[new THREE.Plane(normal,-normal.dot(center)-unit*.15)];
        gymPanels.forEach(p=>p.visible=false);
      }
      try{
        gl.setRenderTarget(target);gl.render(world,reflected);
      }finally{
        gl.setRenderTarget(null);gl.clippingPlanes=previousPlanes;
        if(fullReflection)gymPanels.forEach(p=>p.visible=true);
      }
    });
  }
  await furnishRooms(scene,name,w,h);if(["84A1","102A1"].includes(name)){scene.userData.studyTv=scene.children[tvStart];loadLounge(scene,w,h)}
  // Fixed plan transforms only. Editable furniture is attached later.
  scene.updateMatrixWorld(true);
  scene.traverse(obj=>{if(obj!==scene)obj.matrixAutoUpdate=false});
  return scene;
}
function setSmallRoom84B(data,merged){
  const option=data.smallRoom84B;
  if(!option)return;
  option.original.visible=!merged;
  option.replacement.visible=merged;
  for(const p of option.furniture||[])p.visible=!merged;
  data.layoutDirty=true;
}
async function showModel(name) {
  const ticket = ++requestId;
  canvas.hidden = false;
  try {
    if (!renderer && !softwareRender) {
      try { renderer=new THREE.WebGLRenderer({canvas,antialias:true}); }
      catch { softwareRender=createPlanSoftwareRenderer(canvas); }
    }
    renderer?.setPixelRatio(Math.min(Math.max(2,devicePixelRatio),3));
    if (!modelCache.has(name)) modelCache.set(name,makeModel(name));
    const scene = await modelCache.get(name);
    if(scene.userData.lounge84 && layoutMode==='B')await scene.userData.loungeReady;
    if (ticket !== requestId || canvas.hidden) return;
    closeEditor();
    activeScene = scene;
    switchInterior(scene,editing);setSmallRoom84B(scene.userData,false);window.resetPantry?.();updateStudy84();
    if(!softwareRender && layoutMode==="B")playTV();else parkFilm.pause();
    resetCamera();
  } catch {
    modelCache.delete(name);
    if (ticket === requestId) { setMode(false); appNote("3D도면을 열 수 없습니다."); }
  }
}
function hideModel(){livingButton.textContent="거실";livingButton.title=""; closeEditor(); parkFilm.pause(); requestId++; canvas.hidden=true; activeScene=null; }
bindGestures(canvas,scaleModel,(dx,dy,event)=>{
  if(window.barRotate?.(dx,dy))return;yaw-=dx*.009;
  pitch=Math.max(0,Math.min(1.35,pitch+(event.pointerType==="mouse" ? -dy : dy)*.006));
  drawModel();
},(dx,dy)=>{offsetX+=dx;offsetY+=dy;drawModel()});
function scaleModel(factor){if(window.barZoom?.(factor))return;zoom=Math.max(.5,Math.min(10,zoom*factor));drawModel()}
canvas.onwheel=e=>{e.preventDefault();scaleModel(e.deltaY<0?1.1:1/1.1)};
new ResizeObserver(drawModel).observe(stage);

window.bindPantry?.();

