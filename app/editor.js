function setupFurnitureControls({T,canvas,camera,model,active,draw,controls,type}) {
  const floorFaces=[];
  const items=new Map(), solids=[], pickable=[], owner=new Map();
  const ray=new T.Raycaster(), point=new T.Vector2(), plane=new T.Plane(new T.Vector3(0,1,0),0);
  const floorPoint=new T.Vector3();
  const buttons=document.createElement("span");
  buttons.style.cssText="display:none;align-items:center;gap:4px";
  controls.prepend(buttons);
  let selected=null,drag=null;
  function rect(x,z,w,d,a=0){return {x,z,w,d,a}}
  function overlaps(p,q){
    const dx=q.x-p.x,dz=q.z-p.z;
    for(const a of [p.a,p.a+Math.PI/2,q.a,q.a+Math.PI/2]){
      const reach=r=>Math.abs(Math.cos(a-r.a))*r.w+Math.abs(Math.sin(a-r.a))*r.d;
      if(Math.abs(dx*Math.cos(a)+dz*Math.sin(a))>=reach(p)+reach(q)-.007)return false;
    }
    return true;
  }
  function shape(box){
    return rect((box.min.x+box.max.x)/2,(box.min.z+box.max.z)/2,(box.max.x-box.min.x)/2,(box.max.z-box.min.z)/2);
  }
  const scene=model.parent, scale=model.scale.x;
  scene.updateMatrixWorld(true);
  scene.traverseVisible(mesh=>{
    if(!mesh.isMesh || mesh.parent===model)return;
    const floor=mesh===scene.userData.floor;
    const box=new T.Box3().setFromObject(mesh);
    if(!floor && (box.max.y<scale*.06 || box.min.y>scale*1.65))return;
    if(mesh.parent!==scene){
      const r=shape(box);
      solids.push(rect(r.x/scale,r.z/scale,r.w/scale,r.d/scale));
      return;
    }
    const geo=mesh.geometry,idx=geo.index,pos=geo.attributes.position;
    const vertex=new T.Vector3();
    for(let i=0;i<(idx?idx.count:pos.count);i+=3){
      const tri=[0,1,2].map(j=>{
        vertex.fromBufferAttribute(pos,idx?idx.getX(i+j):i+j).applyMatrix4(mesh.matrixWorld).divideScalar(scale);
        return [vertex.x,vertex.z,vertex.y];
      });
      if(floor){floorFaces.push(tri);continue}
      if(!tri.some(v=>v[2]>.06) || !tri.some(v=>v[2]<1.65))continue;
      const xs=tri.map(v=>v[0]),zs=tri.map(v=>v[1]);
      const x=Math.min(...xs),z=Math.min(...zs),w=Math.max(...xs)-x,d=Math.max(...zs)-z;
      solids.push(rect(x+w/2,z+d/2,Math.max(.002,w/2),Math.max(.002,d/2)));
    }
  });
  // Collapse identical triangle bounds and index fixed furniture and walls by floor cell.
  const grid=new Map(),unique=new Set(),cell=.45;
  function cells(r,fn){
    const w=Math.abs(Math.cos(r.a))*r.w+Math.abs(Math.sin(r.a))*r.d;
    const d=Math.abs(Math.sin(r.a))*r.w+Math.abs(Math.cos(r.a))*r.d;
    for(let x=Math.floor((r.x-w)/cell);x<=Math.floor((r.x+w)/cell);x++)
      for(let z=Math.floor((r.z-d)/cell);z<=Math.floor((r.z+d)/cell);z++)fn(x+","+z);
  }
  for(const r of solids){
    const k=[r.x,r.z,r.w,r.d].map(n=>Math.round(n*1000)).join(",");
    if(unique.has(k))continue;unique.add(k);cells(r,k=>{if(!grid.has(k))grid.set(k,[]);grid.get(k).push(r)});
  }
  function shapes(it,dx=it.dx,dz=it.dz,a=it.angle){
    const c=Math.cos(a),s=Math.sin(a);
    return it.base.map(r=>rect(it.cx+dx+c*(r.x-it.cx)-s*(r.z-it.cz),it.cz+dz+s*(r.x-it.cx)+c*(r.z-it.cz),r.w,r.d,a));
  }
  function allowed(it,dx,dz,a){
    const others=[...items.values()].filter(i=>i!==it).flatMap(i=>shapes(i));
    for(const r of shapes(it,dx,dz,a)){
      const c=Math.cos(a),s=Math.sin(a);
      for(const u of [-r.w,r.w])for(const v of [-r.d,r.d]){
        const x=r.x+c*u-s*v,z=r.z+s*u+c*v;
        if(!floorFaces.some(tri=>{
          const signs=tri.map(([ax,az],i)=>{const [bx,bz]=tri[(i+1)%3];return (bx-ax)*(z-az)-(bz-az)*(x-ax)});
          return signs.every(k=>k>=-.00001)||signs.every(k=>k<=.00001);
        }))return false;
      }
      const near=new Set();cells(r,k=>{for(const b of grid.get(k)||[])near.add(b)});
      if(others.some(b=>overlaps(r,b))||[...near].some(b=>overlaps(r,b)))return false;
    }return true;
  }
  function move(it,dx,dz,angle){
    const n=Math.max(1,Math.ceil(Math.max(Math.hypot(dx,dz)/.035,Math.abs(angle)/.02)));
    for(let i=0;i<n;i++){
      const x=it.dx+dx/n,z=it.dz+dz/n,a=it.angle+angle/n;
      if(!allowed(it,x,z,a))break;
      it.dx=x;it.dz=z;it.angle=a;
    }
    applyPose(it);save();
  }
  function applyPose(it){
    const c=Math.cos(it.angle),s=Math.sin(it.angle);
    for(const mesh of it.meshes){
      mesh.rotation.y=-it.angle;
      mesh.position.set(it.cx+it.dx-c*it.cx+s*it.cz,0,it.cz+it.dz-s*it.cx-c*it.cz);
      mesh.updateMatrixWorld(true);
    }
    draw();
  }
  for(const [label,sign] of [["↶",-1],["↷",1]]){
    const b=document.createElement("button");b.type="button";b.textContent=label;b.setAttribute("aria-label",sign<0?"선택 가구 왼쪽 회전":"선택 가구 오른쪽 회전");
    b.onclick=()=>{if(selected&&active())move(selected,0,0,sign*Math.PI/12)};buttons.append(b);
  }
  const palette=document.createElement("div");
  palette.className="furniture-palette";palette.hidden=true;
  palette.style.cssText="position:absolute;left:8px;top:8px;z-index:4;background:#fff;padding:6px;border-radius:8px;max-width:90%";
  const select=document.createElement("select");
  select.setAttribute("aria-label","만들 가구");
  for(const [key,name] of Object.entries(feelFurnitureNames)){
    const option=document.createElement("option");option.value=key;option.textContent=name;select.append(option);
  }
  const create=document.createElement("button");create.type="button";create.textContent="가구 배치";
  const remove=document.createElement("button");remove.type="button";remove.textContent="선택 가구 삭제";
  const hint=document.createElement("span");hint.setAttribute("role","status");
  palette.append(select,create,hint);buttons.append(remove);controls.parentElement.append(palette);
  const build=makeFurnitureLibrary(T),storageKey=feelLayoutKey(type);
  let pending=false,busy=false,restoring=true,locked=false;
  function save(){
    if(restoring||locked)return;
    try{localStorage.setItem(storageKey,JSON.stringify([...items.values()].filter(i=>i.kind).map(i=>({
      id:i.id,kind:i.kind,x:i.cx+i.dx,z:i.cz+i.dz,angle:i.angle
    }))));hint.textContent="이 브라우저에 저장됨"}catch{hint.textContent="브라우저 저장 공간을 확인해 주세요."}
  }
  remove.onclick=()=>{
    if(!selected?.kind||!active())return;
    for(const m of selected.meshes){model.remove(m);pickable.splice(pickable.indexOf(m),1);owner.delete(m);m.geometry.dispose()}
    items.delete(selected.id);selected=null;buttons.style.display="none";draw();save();
  };
  create.onclick=()=>{if(restoring||busy||locked)return;pending=!pending;hint.textContent=pending?" 배치할 바닥을 누르세요.":""};
  function showPalette(on){palette.hidden=!on;controls.hidden=!on;pending=false;drag=null;if(!on){buttons.style.display="none";selected=null}}
  async function addFurniture(kind,x,z,record=null){
    if(!Object.hasOwn(feelFurnitureNames,kind)||![x,z].every(Number.isFinite))throw Error("가구 정보 오류");
    const meshes=await build(kind),bounds=new T.Box3();
    for(const mesh of meshes){mesh.geometry.translate(x,0,z);mesh.geometry.computeBoundingBox();bounds.union(mesh.geometry.boundingBox)}
    const item={id:record?.id||crypto.randomUUID(),kind,meshes,base:[shape(bounds)],cx:x,cz:z,dx:0,dz:0,angle:record?.angle||0};
    if(kind==="nursery-storage"){
      // Leave the inside of the L free for other furniture.
      const full=shape(bounds);
      item.base=[rect(x,bounds.min.z+.115,full.w,.115),rect(bounds.min.x+.115,z,.115,full.d)];
    }
    if(!record&&!allowed(item,0,0,0)){for(const m of meshes)m.geometry.dispose();hint.textContent=" 가구를 놓을 빈 곳을 눌러 주세요.";return}
    for(const mesh of meshes){model.add(mesh);pickable.push(mesh);owner.set(mesh,item)}
    items.set(item.id,item);applyPose(item);
    if(!record){selected=item;buttons.style.display=active()?"inline-flex":"none";pending=false;save()}
    return item;
  }
  const ready=(async()=>{
    try{const records=JSON.parse(localStorage.getItem(storageKey)||"[]");
      for(const r of records){if(!Number.isFinite(r.angle))throw Error();await addFurniture(r.kind,r.x,r.z,r)}
    }catch{locked=true;hint.textContent="저장한 배치를 열지 못했습니다. 새로고침해 주세요."}
    finally{restoring=false;}
  })();
  function aim(e){
    const b=canvas.getBoundingClientRect();point.set(2*(e.clientX-b.left)/b.width-1,1-2*(e.clientY-b.top)/b.height);
    ray.setFromCamera(point,scene.userData.view);
  }
  function down(e){
    if(restoring||locked||busy||!active()||e.button!==0||!e.isPrimary)return;
    aim(e);if(pending){
      if(ray.ray.intersectPlane(plane,floorPoint)){
        busy=true;addFurniture(select.value,floorPoint.x/scale,floorPoint.z/scale).catch(()=>{hint.textContent="가구를 불러오지 못했습니다. 다시 눌러 주세요."}).finally(()=>{busy=false});
      }
      e.preventDefault();e.stopImmediatePropagation();return;
    }
    const hit=ray.intersectObjects(pickable,false)[0];selected=hit?owner.get(hit.object):null;
    buttons.style.display=selected?"inline-flex":"none";
    if(!selected||!ray.ray.intersectPlane(plane,floorPoint))return;
    const centerX=selected.cx+selected.dx,centerZ=selected.cz+selected.dz;
    const rx=hit.point.x/scale-centerX,rz=hit.point.z/scale-centerZ;
    const c=Math.cos(selected.angle),s=Math.sin(selected.angle),bounds=selected.kind==="nursery-storage"?{w:selected.base[0].w,d:selected.base[1].d}:selected.base[0];
    const lx=c*rx+s*rz,lz=-s*rx+c*rz;
    const edge=selected.kind==="nursery-storage" ? lx>.7*bounds.w || lz>.7*bounds.d : (bounds.w>.03&&Math.abs(lx)>.74*bounds.w)||(bounds.d>.03&&Math.abs(lz)>.74*bounds.d);
    const rotationPlane=new T.Plane(new T.Vector3(0,1,0),-hit.point.y);
    drag={id:e.pointerId,x:floorPoint.x,z:floorPoint.z,edge,rotationPlane,bearing:Math.atan2(rz,rx)};canvas.setPointerCapture(e.pointerId);e.preventDefault();e.stopImmediatePropagation();
  }
  function motion(e){
    if(!drag||e.pointerId!==drag.id)return;
    aim(e);
    if(drag.edge){
      if(ray.ray.intersectPlane(drag.rotationPlane,floorPoint)){
        const x=floorPoint.x/scale-selected.cx-selected.dx,z=floorPoint.z/scale-selected.cz-selected.dz;
        if(Math.hypot(x,z)>.025){
          const bearing=Math.atan2(z,x),delta=bearing-drag.bearing;
          move(selected,0,0,Math.atan2(Math.sin(delta),Math.cos(delta)));drag.bearing=bearing;
        }
      }
    }else if(ray.ray.intersectPlane(plane,floorPoint)){move(selected,(floorPoint.x-drag.x)/scale,(floorPoint.z-drag.z)/scale,0);drag.x=floorPoint.x;drag.z=floorPoint.z}
    e.preventDefault();e.stopImmediatePropagation();
  }
  canvas.addEventListener("pointerdown",down,true);canvas.addEventListener("pointermove",motion,true);
  for(const name of ["pointerup","pointercancel","lostpointercapture"])canvas.addEventListener(name,e=>{if(drag?.id===e.pointerId){drag=null;e.stopImmediatePropagation()}},true);
  return {showPalette,ready};
}

function closeEditor(){
  activeScene?.userData.editor?.showPalette(false);
}
function switchInterior(scene,on){
  const data=scene.userData;
  data.layoutDirty=true;
  for(const part of data.balconyDoor116||[])part.visible=layoutMode!=="B";
  for(const part of data.furnished)part.visible=layoutMode==="B";
  if(!data.editor && on){
    const model=new THREE.Group();
    model.scale.setScalar(data.size[0]/500 * (data.type==="116"?28:data.type.startsWith("102")?30:33));
    model.position.y=.08;
    scene.add(model);
    data.layout=model;
    const controls=document.createElement("div");
    controls.className="editor-tools";
    stage.append(controls);
    const active=()=>activeScene===scene && editing && !canvas.hidden;
    data.editor=setupFurnitureControls({
      T:THREE,canvas,model,active,controls,type:selectedType.name,
      draw:()=>{data.layoutDirty=true;if(active())drawModel()}
    });
  }
  if(data.layout)data.layout.visible=on;
  data.editor?.showPalette(on);
}
