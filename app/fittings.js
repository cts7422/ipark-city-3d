const loose116Scale=.85;
const planWallHeight=60; // In plan units at reference width 500.
// Coordinates are measured on each user's plan at a common reference width of 500.
const fittings = {
  "84A1": {
    windows:[[31,10,63,10],[104,10,143,10],[193,10,231,10],[287,50,319,50],[72,347,131,347],[160,345,267,345,"living"],[312,343,365,343],[411,343,463,343]],
    counters:[[173,17,265,42],[241,42,265,80.5],[205,80.5,265,102.5]],
    tubs:[[435,136,481,166]], basins:[[124,140],[475,178]], toilets:[[122,164],[472,202]],
    storage:[]
  },
  "84B": {
    windows:[[13,72,13,125],[14,158,14,254,"living"],[53,282,107,282],[170,335,206,335],[250,338,287,338],[316,263,364,263],[414,263,462,263]],
    counters:[[140,245,194,267],[140,267,157,311],[140,311,224,331]],
    tubs:[[388,84,412,128]],basins:[[204.5,122.8],[375,87.7]],toilets:[[182,122],[353,88.4]],
    storage:[[213,20,268,31],[260,30,271,68],[268,212,286,244]]
  },
  "102A": {
    windows:[[30,11,61,11],[99,10,136,10],[183,10,227,10],[284,10,333,10],[68,324,123,324],[162,319,259,319,"living"],[309,318,356,318],[418,318,466,318]],
    counters:[[163,19,258,38],[238,38,258,81],[192,81,258,102]],
    tubs:[[441,126,483,152]],basins:[[115,133.5],[476,166]],toilets:[[115,154],[474,185]],
    storage:[[17,19,28,117],[61,19,73,117],[310,112,343,121],[340,119,349,159]]
  },
  "102B": {
    windows:[[20,26,20,54],[16,130,16,177],[18,213,18,313,"living"],[49,342,102,342],[177,386,211,386],[258,389,293,389],[318,322,365,322],[412,322,457,322]],
    counters:[[145,300,208,322],[145,322,162,363],[145,363,237,384]],
    tubs:[[376,138,399,180]],basins:[[208,106],[362,145]],toilets:[[207,86],[341,148]],
    storage:[[27,18,131,29],[26,56,130,66],[420,139,431,180],[431,140,467,150],[466,143,477,183]]
  }
};

// The 102A expansion removes the original pantry enclosure and its cabinetry.
fittings["102A1"] = {
  ...fittings["102A"],
  storage: [[17,19,28,117],[61,19,73,117],[362,87,380,147]]
};

// These finish zones follow the utility, bathroom and balcony boundaries in the plans.
const balconyFloorsByType={
  "84A1":[[12,302,68,347],[74,302,136,347],[87,14,164,75]],
  "84B":[[15,16,54,66],[15,73,55,128],[231,281,302,334]],
  "102A":[[82,13,153,69],[14,279,61,317],[70,280,129,320]],
  "102B":[[18,78,55,124],[18,132,55,178],[246,327,302,383]]
};
balconyFloorsByType["102A1"]=balconyFloorsByType["102A"];


const bathrooms84A = [
  { floor:[83,97.5,136,177.5], threshold:[78,153,83,177.5] },
  { floor:[433.5,136,486,216.5], threshold:[429,192,433.5,216.5] }
];

const bathroomFloors102A=[{floor:[79,91,124,161]},{floor:[438,126,486,198]}];
const bathroomFloorsByType={
  "84A1":bathrooms84A, "84B":[{floor:[169.4,79.5,244,130]},{floor:[340.4,80,415,130]}], "102A":bathroomFloors102A, "102A1":bathroomFloors102A,
  "102B":[{floor:[175,66,219,127]},{floor:[335,137,403,179]}]
};

function marbleMaterial(aspect){
  return new THREE.ShaderMaterial({
    uniforms:{aspect:{value:aspect}},
    vertexShader:`varying vec2 floorUV;
      void main(){floorUV=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader:`varying vec2 floorUV;
      uniform float aspect;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float cloud(vec2 p){
        vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                   mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);
      }
      void main(){
        vec2 p=floorUV*vec2(aspect,1.)*8.;
        vec2 slab=p/vec2(1.8,1.1),cell=floor(slab);
        vec2 stone=p+vec2(hash(cell),hash(cell+13.))*7.;
        float warp=cloud(stone*.9)+.30*cloud(stone*2.8)+.09*cloud(stone*8.);
        float vein=abs(sin(stone.x*2.1+stone.y*2.8+warp*3.8));
        float pigment=(1.-smoothstep(.015,.16,vein))*(.18+.65*cloud(stone*1.2));
        vec2 edge=min(fract(slab),1.-fract(slab))/max(fwidth(slab),vec2(.0001));
        float joint=1.-smoothstep(.0,.8,min(edge.x,edge.y));
        vec3 base=vec3(.84,.80,.73)+.045*(cloud(stone*2.)-.5);
        gl_FragColor=vec4(base-pigment*vec3(.15,.14,.12)-joint*.045,1.);
        #include <colorspace_fragment>
      }`
  });
}

function plankMaterial(aspect){
  return new THREE.ShaderMaterial({
    uniforms:{aspect:{value:aspect}},
    vertexShader:`varying vec2 positionUV;
      void main(){positionUV=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader:`varying vec2 positionUV;
      uniform float aspect;
      float noise(vec2 p){return fract(sin(dot(p,vec2(41.2,127.1)))*31329.413);}
      void main(){
        vec2 p=vec2(positionUV.x*aspect*9.0, positionUV.y*64.0);
        float row=floor(p.y);
        p.x+=noise(vec2(row,2.0))*2.0;
        vec2 f=fract(p);
        float seam=1.0-smoothstep(0.003,0.024,min(min(f.x,1.0-f.x),min(f.y,1.0-f.y)));
        float grain=sin(f.y*140.0+sin(p.x*7.0+row)*1.4)*0.004;
        vec3 color=vec3(0.705,0.666,0.574)+(noise(floor(p))-.5)*.059+grain-seam*.023;
        gl_FragColor=vec4(color,1.0);
        #include <colorspace_fragment>
      }`
  });
}

// Each pose maps an approved fitting to its footprint on the type-specific drawing.
const typeFitouts={
  "84B":{logo:[395,66],entry:[270,101,.9,.63],fridge:[239.54,216.99,.88,86.58/78,180],wardrobe:[241.6,47.35,.948,.536,90],vanity:[187.9,25.65,.96,.93,-90],shower:[230.9,103.1,1,1.04,-90],angle:[-90,90]},
  "102A1":{logo:[467,101.5],entry:[367,130,1.2,.90],fridge:[148.2,125.75,.90,.94],wardrobe:[45.5,67,.985,.862],vanity:[22,141,.85,1.05],shower:[101,106,.87,.9],pantry:[310,51,1.12,1.54],angle:[0,0]},
  "102B":{logo:[357,121],entry:[257,153,1.45,.77],fridge:[251,264,.9,.98,180],wardrobe:[77,41.5,.85,1.035,90],vanity:[215.8,50.2,.94,.79,180],shower:[196,128,.89,.67,180],angle:[0,90]}
};
// IPARK City 3/4, 116.8234 square metres. See plan_116_img02.jpg.
fittings["116"]={
 windows:[[163,13,190,13],[240.5,13,281.5,13],[348,11,381.5,11],[427,13,470.5,13],[27,301,75.5,301],[111.5,301,160.5,301],[206.5,301,299,301,"living"],[348.5,303,414.5,303]],
 counters:[[200.5,17.5,321,37.5],[229,67,293,88]]
};
balconyFloorsByType["116"]=[[327,267,488.5,299.5],[327,14.5,402.5,63],[84,87.5,131,155.5]];
bathroomFloorsByType["116"]=[{floor:[10.5,121,54.5,186.5]},{floor:[364,71.5,435,157.5]}];
let fittingLibrary;
function addFittings(scene,name,w,h,library){
  const spec=fittings[name], unit=w/500;
  const group=new THREE.Group();
  group.scale.setScalar(unit);
  group.position.set(-w/2,0,-h/2);
  scene.add(group);
  const material=color=>new THREE.MeshLambertMaterial({color});
  const ceilingHeight=37; // Joinery drawing datum; ceiling-aligned edges are raised in box().
  const wallRise=planWallHeight-ceilingHeight;
  const applianceRise=4;
  // Fill the new headroom with evenly spaced shelves below the top board.
  const upperShelves=[36.1,41.9,47.7,53.5];
  const bright84A=name==="84A1";
  const is102=name.startsWith("102");
  const cabinetIvory=new THREE.MeshLambertMaterial({color:0xe9dfcf,emissive:0x6e665b});
  const cabinetEdge=new THREE.MeshBasicMaterial({color:0xc8b9a5});
  const wood=cabinetIvory;
  const trim=new THREE.MeshBasicMaterial({color:0xeeebe4});
  const stone=new THREE.MeshBasicMaterial({color:0xfcfaf5});
  const porcelain=material(0xf7f6f0), inside=material(0xd8ddda);
  const glass=new THREE.MeshPhongMaterial({color:0xddd9d0,transparent:true,opacity:.28,depthWrite:false});
  function pantryDoors(alongZ,face,start,end,split,top,sign){
    const count=Math.max(1,Math.round((end-start)/16));
    const span=(end-start)/count;
    function panel(at,width,y,height,depth,mat,out=0){
      const cross=face+sign*out-(sign<0?depth:0);
      return alongZ?box(cross,at,depth,width,y,height,mat,false):box(at,cross,width,depth,y,height,mat,false);
    }
    for(let i=0;i<count;i++){
      const at=start+i*span+.12,w=span-.24;
      panel(at,w,.9,split-1.05,.38,cabinetIvory).name="pantry lower door";
      panel(at+.37,w-.74,split+.38,top-split-.76,.18,glass).name="pantry upper glass";
      for(const y of [split,top-.38])panel(at,w,y,.38,.32,cabinetEdge);
      for(const pos of [at,at+w-.37])panel(pos,.37,split+.38,top-split-.76,.32,cabinetEdge);
      for(const y of [split-1.7,split+1.2])panel(at+w*.67,2.1,y,.25,.28,bronze,.38);
    }
  }
  // Local Z runs along the rail. Each bay stays inside its existing side panels.
  function hangingBay(cx,cz,span,depth,across=false){
    const bay=new THREE.Group();
    bay.name="긴옷 수납칸";
    bay.position.set(cx,-5.5,cz);
    if(across)bay.rotation.y=Math.PI/2;
    const metal=new THREE.MeshStandardMaterial({color:0x847766,metalness:.32,roughness:.36});
    const timber=new THREE.MeshBasicMaterial({color:0xab7546});
    const bar=new THREE.Mesh(new THREE.CylinderGeometry(.37,.37,span,16),metal);
    bar.rotation.x=Math.PI/2;bar.position.y=44;bar.name="옷봉";bay.add(bar);
    for(const side of [-1,1]){
      const socket=new THREE.Mesh(new THREE.CylinderGeometry(.81,.81,.55,16),metal);
      socket.rotation.x=Math.PI/2;socket.position.set(0,44,side*(span-.55)/2);bay.add(socket);
    }
    const w=depth*.39, outline=new THREE.Shape();
    outline.moveTo(0,0);outline.lineTo(w,-2.25);outline.lineTo(w,-2.95);
    outline.lineTo(-w,-2.95);outline.lineTo(-w,-2.25);outline.closePath();
    const gap=new THREE.Path();gap.moveTo(0,-.65);gap.lineTo(-w*.69,-2.5);gap.lineTo(w*.69,-2.5);gap.closePath();outline.holes.push(gap);
    const body=new THREE.ExtrudeGeometry(outline,{depth:.34,bevelEnabled:false});
    const hook=new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0,-.1],[0,.8],[-.6,1.55],[-.48,2.22],[.18,2.43],[.61,1.91]].map(([x,y])=>new THREE.Vector3(x,y,0))),14,.12,6,false);
    for(const offset of [-.33,-.12,.09,.32]){
      const hanger=new THREE.Group();hanger.name="원목 옷걸이";
      const arm=new THREE.Mesh(body,timber);arm.position.z=-.17;
      hanger.add(arm,new THREE.Mesh(hook,metal));hanger.position.set(0,42.2,offset*span);
      hanger.rotation.y=.58;bay.add(hanger);
    }
    group.add(bay);
  }
  function box(x,z,sx,sz,y,height,mat,fitCeiling=true){
    if(upperShelves.includes(y) && height<=.75)fitCeiling=false;
    // Shift ceiling rails and extend full-height panels from their original base.
    if(fitCeiling && y>=35)y+=wallRise;
    else if(fitCeiling && y+height>=36.0)height+=wallRise;
    const obj=new THREE.Mesh(new THREE.BoxGeometry(sx,height,sz),mat);
    obj.position.set(x+sx/2,y+height/2,z+sz/2);group.add(obj);return obj;
  }
  {
    const balconyTile=new THREE.MeshBasicMaterial({color:0xe9e7df});
    const balconyGrout=new THREE.MeshBasicMaterial({color:0xd5d2c9});
    for(const [x,z,r,b] of balconyFloorsByType[name]){
      box(x,z,r-x,b-z,.055/unit,.020/unit,balconyGrout);
      const cols=Math.round((r-x)/8), rows=Math.round((b-z)/7.5), dx=(r-x)/cols,dz=(b-z)/rows;
      for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
        box(x+col*dx+.08,z+row*dz+.08,dx-.16,dz-.16,.075/unit,.025/unit,balconyTile);
      }
    }
  }
  if(bathroomFloorsByType[name]){
    const bathTile=new THREE.MeshBasicMaterial({color:new THREE.Color(.83,.80,.74)});
    const bathGrout=new THREE.MeshBasicMaterial({color:new THREE.Color(.60,.58,.54)});
    const threshold=new THREE.MeshBasicMaterial({color:0xd5cec0});
    for(const {floor:[x,z,r,b],threshold:doorway} of bathroomFloorsByType[name]){
      const columns=Math.ceil((r-x)/10),rows=Math.ceil((b-z)/10);
      const dx=(r-x)/columns,dz=(b-z)/rows;
      box(x,z,r-x,b-z,.001,.018/unit,bathGrout);
      for(let row=0;row<rows;row++)for(let col=0;col<columns;col++){
        box(x+col*dx+.045,z+row*dz+.08,dx-.16,dz-.16,.018/unit,.014/unit,bathTile);
      }
      if(doorway){
        const [tx,tz,tr,tb]=doorway;
        box(tx,tz,tr-tx,tb-tz,.03/unit,.13/unit,threshold);
      }
    }
  }
  const bronze=material(0xb09463), steel=material(0x9dacab), dark=material(0x43494a);
  const joint=material(0xc2b9a9);
  const toe=material(0xcfc5b0);
  const kitchenFront=name==="84B" || name==="102B"
    ? new THREE.MeshLambertMaterial({color:0xf0e6d6,emissive:0x837a6d})
    : wood;
  function cabinet(x,z,r,b,height,top,north=false,sinkBay=false){
    const sx=r-x,sz=b-z;
    const alongX=sx>=sz, length=alongX?sx:sz;
    const panels=Math.max(1,Math.round(length/12));
    const panel=length/panels;
    box(x+.7,z+.7,sx-1.4,sz-1.4,0,1.2,toe);
    if(sinkBay){
      box(x,z,sx,sz,1.2,1,joint);
      for(const side of [x,r-.45])box(side,z,.45,sz,2.2,height-2.2,joint);
      for(const side of [z,b-.45])box(x,side,sx,.45,2.2,height-2.2,joint);
    }else box(x,z,sx,sz,1.2,height-1.2,joint);
    for(let i=0;i<panels;i++){
      const position=i*panel+.2;
      {
        const brass=new THREE.MeshBasicMaterial({color:0x997844});
        const west=sinkOnFirst && !alongX;
        const face=alongX?(north?z:b):(west?x:r),start=(alongX?x:z)+position+panel*.24;
        const length=panel*.5,y=height-2.1;
        for(const offset of [.16,length-.42]){
          if(alongX)box(start+offset,face+(north?-.73:.18),.26,.55,y,.30,brass);
          else box(west?face-.73:face+.18,start+offset,.55,.26,y,.30,brass);
        }
        if(alongX)box(start,face+(north?-.96:.68),length,.28,y,.30,brass);
        else box(west?face-.96:face+.68,start,.28,length,y,.30,brass);
      }
      if(alongX){
        box(x+position,north?z-.2:z+sz-.27,panel-.4,.47,1.3,height-1.6,kitchenFront);
      }else{
        box(sinkOnFirst?x-.2:r-.27,z+position,.47,panel-.4,1.3,height-1.6,kitchenFront);
      }
    }
    // Finish the reverse elevation too. At a counter junction only clad the exposed span.
    const rear=alongX?(north?b:z):(sinkOnFirst?r:x);
    const outward=alongX?(north?1:-1):(sinkOnFirst?1:-1);
    const low=alongX?x:z, high=alongX?r:b;
    let spans=[[low,high]];
    for(const [ax,az,ar,ab] of spec.counters){
      const contact=alongX?(outward>0?az:ab):(outward>0?ax:ar);
      if(contact!==rear)continue;
      const cutStart=alongX?ax:az,cutEnd=alongX?ar:ab;
      spans=spans.flatMap(([l,h])=>[[l,Math.min(h,cutStart)],[Math.max(l,cutEnd),h]].filter(([a,b])=>b>a));
    }
    for(const [l,h] of spans){
      const count=Math.max(1,Math.round((h-l)/12)),step=(h-l)/count;
      for(let j=0;j<count;j++){
        const at=l+j*step+.16,face=rear+(outward>0?-.15:-.25);
        const panel=alongX?box(at,face,step-.32,.4,1.3,height-1.6,kitchenFront):box(face,at,.4,step-.32,1.3,height-1.6,kitchenFront);
        panel.name="kitchen rear finish";
        // The peninsula opens to the working aisle on both B plans.
        if(!sinkOnFirst && z===spec.counters[0][1] && alongX){
          const pull=step*.48,start=at+(step-pull)/2;
          for(const off of [.16,pull-.42])box(start+off,rear+.18,.26,.55,height-2.1,.3,bronze);
          box(start,rear+.68,pull,.28,height-2.1,.3,bronze);
        }
      }
    }
    if(top) box(x-.3,z-.3,sx+.6,sz+.6,height,1.1,stone);
  }
    function tallCabinet(x,z,r,b,front){
      const width=r-x,depth=b-z,alongX=front==="south";
      const length=alongX?width:depth,panels=Math.round(length/13);
      box(x,z,width,depth,0,37,cabinetEdge);
      for(let i=0;i<panels;i++){
        const step=length/panels, offset=i*step+.26;
        const door=step-.52;
        if(alongX){
          box(x+offset,b-.15,door,.42,.6,36,cabinetIvory);
          box(x+offset+door*.78,b+.27,.31,.35,13.4,3.7,bronze);
        }else{
          const face=front==="east"?r-.15:x-.27;
          box(face,z+offset,.42,door,.6,36,cabinetIvory);
          box(front==="east"?r+.27:x-.62,z+offset+door*.78,.35,.31,13.4,3.7,bronze);
        }
      }
    }
    function openShelves(x,z,r,b,split=false,fullHeight=false){
      const width=r-x,depth=b-z;
      const levels=split ? [1.5,7.1,12.7,18.3,23.9] : [1.5,9,17,24];
      if(fullHeight)levels.push(30.3,...upperShelves,ceilingHeight-.73);
      const uprightHeight=fullHeight?ceilingHeight-.73-1.5:23;
      const finish=split ? new THREE.MeshBasicMaterial({color:0xeee2c7}) : cabinetIvory;
      for(const y of levels) box(x,z,width,depth,y,.73,finish);
      if(split){
        box(x,z,width,.5,1.5,26.2,new THREE.MeshBasicMaterial({color:0xd8cbb5}));
        box((x+r)/2-.35,z,.70,depth+.75,1.5,26.2,finish);
        box(x,z,width,depth,27,.72,finish);
        for(const y of levels) box(x,b-.2,width,.26,y,.30,new THREE.MeshBasicMaterial({color:0xd6c4a5}));
      }
      if(width>=depth){
        for(const at of [x,r-.58])box(at,z,.58,depth,1.5,uprightHeight,cabinetIvory);
      }else{
        for(const at of [z,b-.58])box(x,at,width,.58,1.5,uprightHeight,cabinetIvory);
      }
    }
 function installBar(start){
 const stock=group.children.slice(start),bar=new THREE.Group();build74BHomebar(bar)
 const bounds=new THREE.Box3().setFromObject(bar),sz=bounds.getSize(new THREE.Vector3())
 const k=Math.min(65/sz.x,50/sz.z);bar.scale.setScalar(k);bar.position.set(311-(bounds.min.x+bounds.max.x)*k/2,.35,56.5-bounds.min.z*k)
 bar.traverse(o=>{if(o.isPointLight)o.distance*=k})
 const display=bar.getObjectByName('c-pantry-slim-display')
 const wallArt=bar.getObjectByName('74-B-homebar-wall-art')
 const lamps=bar.getObjectByName('74-B-homebar-wall-sconces')
 const leftBound=new THREE.Box3().setFromObject(display)
 const rightBound=new THREE.Box3().setFromObject(wallArt)
 const toX=x=>(x-bar.position.x)/k
 display.position.x+=toX(278.2)-leftBound.min.x
 const shift=toX(343.8)-rightBound.max.x
 wallArt.position.x+=shift;lamps.position.x+=shift
 const island=bar.getObjectByName('c-pantry-independent-island')
 const mid=toX(312.5), delta=mid-island.position.x
 island.position.x=mid
 for(const obj of island.parent.children)if(obj.name==='c-pantry-round-bar-stool'){
   obj.position.x+=delta+(obj.children[0].position.x<7.13?-.17:.17)
 }
 // Keep bottles and glassware at their original size. Extend only the joinery.
 const top=leftBound.max.y, ceiling=(planWallHeight-.35)/k
 const walnut=new THREE.MeshLambertMaterial({color:0x574033})
 const trim=new THREE.MeshLambertMaterial({color:0x88684e})
 function panel(x,y,z,w,h,l,m){
   const part=new THREE.Mesh(new THREE.BoxGeometry(w,h,l),m)
   part.position.set(x,y,z);display.add(part)
 }
 const gap=ceiling-top
 if(gap>.04){
   panel(5.902,top+gap/2,3.2,.018,gap,2.12,walnut)
   for(const z of [2.14,4.26])panel(6.003,top+gap/2,z,.22,gap,.022,walnut)
   display.populateUpper(top,ceiling);delete display.populateUpper;
   panel(6.003,ceiling-.012,3.2,.235,.024,2.14,walnut)
 }
 // Align the artwork and both sconces to the upper third of the wall.
 wallArt.position.y=(planWallHeight*.70-.35)/k-1.08
 lamps.position.y=wallArt.position.y
 wallArt.position.z=lamps.position.z=-.10
 for(const o of lamps.children)o.position.z+=o.position.z<3.2?-.145:.145
 // Increase cabinet depth around its back edge and keep the top flush.
 display.scale.x=1.32
 display.position.x-=5.893*.32
 island.scale.x*=1.28
 island.scale.z*=1.15
 island.scale.y=1.15
 const low=bar.getObjectByName('c-pantry-window-low-storage')
 const decor=bar.getObjectByName('c-pantry-window-speakers-decor')
 const old=new THREE.Box3().setFromObject(low)
 const lo=toX(286),hi=toX(342.5)
 const szLow=old.getSize(new THREE.Vector3())
 const sxLow=(hi-lo)/szLow.x,syLow=(12.9-.35)/(k*old.max.y),szFront=9/(k*szLow.z)
 low.position.x=lo+(low.position.x-old.min.x)*sxLow
 low.position.z=(57-bar.position.z)/k+(low.position.z-old.min.z)*szFront
 low.scale.x*=sxLow;low.scale.y*=syLow;low.scale.z*=szFront
 for(const o of decor.children){
   o.position.x=lo+(o.position.x-old.min.x)*sxLow
   o.position.z=(57-bar.position.z)/k+(o.position.z-old.min.z)*szFront
   o.position.y+=old.max.y*(syLow-1)
 }
 // Extend along the wall, retaining the original doorway setback.
 const spanZ=(leftBound.max.z-leftBound.min.z)*k
 const stretch=1+(bar.position.z+leftBound.min.z*k-55.65)/spanZ
 display.scale.z=stretch
 display.position.z+=(1-stretch)*leftBound.max.z
 wallArt.scale.set(1,1.46,1.30)
 wallArt.position.y-=1.08*.46
 wallArt.position.z-=3.20*.30
 for(const part of lamps.children)part.position.z+=part.position.z<3.2?-.11:.11
 if(name==="102A1"){
   const mount=new THREE.Group()
   mount.scale.set(1.24,1,1.35)
   mount.position.set(266-278.2*1.24,0,13-55.65*1.35)
   mount.add(bar)
   mount.updateMatrixWorld(true)
   const cabinet=new THREE.Box3().setFromObject(display)
   const factor=(98.5-cabinet.min.z)/(cabinet.max.z-cabinet.min.z)
   display.position.z+=(1-factor)*display.scale.z*2.13
   display.scale.z*=factor
   const rows=new Map()
   for(const item of display.children){
     if(!item.name.startsWith('bottle-'))continue
     const y=item.position.y
     if(!rows.has(y))rows.set(y,[])
     rows.get(y).push(item)
   }
   for(const row of rows.values()){
     row.sort((a,b)=>a.position.z-b.position.z)
     const count=Math.round(row.length*factor)
     const step=(2.12-.26/factor)/(count-1)
     for(let i=0;i<count;i++){
       const item=row[i]||row[i%row.length].clone()
       if(i>=row.length)display.add(item)
       else item.scale.z/=factor
       item.position.z=3.2+(i-(count-1)/2)*step
       item.rotation.y=(3.2-item.position.z)*.09
     }
   }
   group.add(mount)
 }else group.add(bar);
 bar.visible=false;scene.userData.pantryDemo={stock,bar,group,door:[]}
 }

  function refrigerator(library){
    // At the kitchen end of the tall unit, reserve a distinct full-height refrigerator bay.
    const cabinetGlass=new THREE.MeshPhongMaterial({
      color:0xe7eee9,transparent:true,opacity:.20,depthWrite:false,shininess:75
    });
    const glassFrame=new THREE.MeshBasicMaterial({color:0xc6ba9e});
    const shelfOak=new THREE.MeshBasicMaterial({color:0xd6bf9b});
    const bayStart=146,bayDepth=(177-bayStart)/2;
    for(let i=0;i<2;i++){
      const z=bayStart+i*bayDepth;
      const back=box(145,z,.65,bayDepth,0,31+applianceRise,cabinetEdge);
      back.name="84A glass storage "+(i+1);
      box(145,z,25,.50,0,31+applianceRise,cabinetIvory);
      box(145,z+bayDepth-.50,25,.50,0,31+applianceRise,cabinetIvory);
      box(145,z,25,bayDepth,30.4+applianceRise,.60,cabinetIvory);
      for(const y of [1,8,15,22]) box(145.65,z+.50,23.75,bayDepth-1,y,.55,shelfOak);
      const doorZ=z+.38,doorWidth=bayDepth-.76;
      box(169.9,doorZ,.38,doorWidth,.62,7.3,cabinetIvory).name="fridge cabinet lower door";
      box(170.28,doorZ+doorWidth-4, .28,2.6,6.6,.3,bronze);
      const glassDoor=box(169.9,doorZ+.48,.18,doorWidth-.96,8.48,21.63+applianceRise,cabinetGlass);
      glassDoor.name="84A glass cabinet door";
      for(const y of [8,30.12+applianceRise]) box(169.7,doorZ,.55,doorWidth,y,.48,glassFrame);
      for(const edge of [doorZ,doorZ+doorWidth-.48]) box(169.7,edge,.55,.48,8.48,21.64+applianceRise,glassFrame);
      box(170.25,doorZ+doorWidth-1.45,.33,.32,13,3.15,glassFrame);
    }
    const upperStart=library?37+applianceRise:44,fridgeRise=upperStart-31-(library?6:0);
    const appliance=new THREE.MeshBasicMaterial({color:library?0xf2f0e6:0xffffff});
    const gasket=new THREE.MeshBasicMaterial({color:0xa6a297});
    const frame=box(145,99,25,bayStart-99,0,31+fridgeRise,new THREE.MeshBasicMaterial({color:0xd9d4c7}),false);
    frame.name="84A refrigerator housing";
    const fridgeWidth=(bayStart-99)/3;
    const pull=new THREE.MeshBasicMaterial({color:0xb8b4a9});
    for(let i=0;i<3;i++){
      const z=99+i*fridgeWidth;
      box(169.9,z+.14,1.25,fridgeWidth-.28,.8,29.4+fridgeRise,gasket,false);
      for(const [y,height,label] of [[11.5,18.25+fridgeRise,"refrigerator"],[1.2,9.85,"freezer"]]){
        const width=fridgeWidth-.78;
        const face=new THREE.Shape();
        face.moveTo(0,.26);face.quadraticCurveTo(0,0,.26,0);face.lineTo(width-.26,0);face.quadraticCurveTo(width,0,width,.26);
        face.lineTo(width,height-.26);face.quadraticCurveTo(width,height,width-.26,height);face.lineTo(.26,height);
        face.quadraticCurveTo(0,height,0,height-.26);face.closePath();
        const geometry=new THREE.ExtrudeGeometry(face,{depth:.47,bevelEnabled:true,bevelThickness:.10,bevelSize:.10,bevelSegments:3,curveSegments:5});
        const door=new THREE.Mesh(geometry,[appliance,new THREE.MeshBasicMaterial({color:0xdedbd0})]);
        door.rotation.y=Math.PI/2;door.position.set(171.2,y,z+fridgeWidth-.39);
        door.name="84A "+label+" door";group.add(door);
      }
      box(171.18,z+.65,.30,fridgeWidth-1.3,11.08,.33,gasket);
      for(const y of [13,18])box(171.6,z+1.4,.7,.4,y,.35,pull);
      box(172.1,z+1.4,.35,.4,13,5.35,pull);
    }
    // Closed overhead storage spans the appliance bank and the adjacent display cases.
    box(145,99,25,bayStart-99,31+fridgeRise,planWallHeight-31-fridgeRise,cabinetEdge,false);
    box(145,bayStart,25,177-bayStart,31+applianceRise,planWallHeight-31-applianceRise,cabinetEdge,false);
    for(const [start,span,count] of [[99,bayStart-99,3],[bayStart,177-bayStart,2]]){
      const width=span/count;
      for(let i=0;i<count;i++){
        const z=start+i*width;
        const offset=applianceRise;

        box(170,z+.18,1.65,width-.36,upperStart+.15,planWallHeight-upperStart-.15,cabinetIvory,false);
        box(171.65,z+width*.35,.23,width*.3,upperStart+.85,.25,bronze,false);
        if(!library && start===99)continue;
        box(170,z+.18,1.65,width-.36,31.16+offset,upperStart-31.16-offset,cabinetIvory,false);
        box(171.65,z+width*.35,.23,width*.3,31.78+offset,.25,bronze,false);
      }
    }
  }
    function watchCase(){
      const gold=new THREE.MeshStandardMaterial({color:0xd4ab66,metalness:.32,roughness:.3})
      const velvet=material(0x55453f),ink=material(0x202930),sand=material(0xc3a787)
      const pane=new THREE.MeshPhongMaterial({color:0xc1eff4,opacity:.19,transparent:true,depthWrite:false,shininess:100})
      box(31,17,35,14,0,1.2,velvet)
      box(30.6,16.5,35.8,14.8,1.2,19,cabinetEdge)
      for(let j=0;j<3;j++){
        box(30.8,31.3,35.4,.52,1.35+6.28*j,6.05,cabinetIvory)
        box(44.5,31.82,8,.42,5.75+6.28*j,.32,gold)
      }
      box(30.6,16.5,35.8,15.2,20.2,.25,velvet)
      for(let j=0;j<=4;j++)box(30.6+j*8.85,16.5,.4,15.2,20.45,2.6,cabinetEdge)
      for(let j=0;j<=2;j++)box(30.6,16.5+j*7.4,35.8,.4,20.45,2.6,cabinetEdge)
      for(let j=0;j<8;j++){
        const x=35.225+(j%4)*8.85,z=20.4+7.4*Math.floor(j/4)
        box(x-3.8,z-3,7.6,6,20.45,.33,sand)
        if(j<4){
          box(x-.75,z-2.9,1.5,5.8,20.79,.44,[ink,gold,velvet,steel][j])
          for(const [r,y,m] of [[1.58,21.43,j%2?steel:gold],[1.29,21.65,j%2?ink:trim]]){
            const dial=new THREE.Mesh(new THREE.CylinderGeometry(r,r,.32,28),m)
            dial.position.set(x,y,z);group.add(dial)
          }
          box(x-.07,z-.91,.14,1,21.83,.05,gold)
          box(x,z-.07,.76,.14,21.83,.05,gold)
        }else{
          const ring=new THREE.Mesh(new THREE.TorusGeometry(j%2?2.03:1.35,.23,10,36),j%2?gold:steel)
          ring.rotation.x=Math.PI/2;ring.position.set(x,21.06,z);group.add(ring)
          const gem=new THREE.Mesh(new THREE.OctahedronGeometry(.59),[trim,ink,trim,glass][j-4])
          gem.position.set(x,21.4,z+(j%2?2.03:1.35));group.add(gem)
        }
      }
      box(30.6,16.5,35.8,15.2,23.05,.23,pane)
      for(const z of [16.5,31.46])box(30.6,z,35.8,.24,23.05,.25,gold)
    }

  if(name==="84A1"){
    let start=group.children.length;
    const closetStart=group.children.length
    tallCabinet(428,224,487,245,"south");
    scene.userData.smallCloset84=group.children.slice(closetStart)
    tallCabinet(414,120.5,429,180.5,"west");
    if(library) library.builtins=group.children.slice(start);
    start=group.children.length;
    // Entry pantry opens east into the vestibule. Keep all fittings inside its existing footprint.
    // IPARK wordmark contours from the official Cheonan IPARK City site masthead.
    const logoLetters=[[[[145,4],[147,8],[147,40],[155,40],[155,27],[159,23],[160,23],[162,25],[162,26],[167,32],[172,40],[181,40],[177,33],[174,30],[174,29],[166,18],[166,17],[179,4],[171,4],[157,18],[155,17],[155,4]]],[[[104,4],[104,7],[105,8],[105,40],[113,40],[113,28],[115,26],[120,26],[124,30],[126,34],[131,40],[140,40],[130,26],[130,25],[134,22],[135,18],[136,17],[135,10],[131,6],[129,5],[125,5],[124,4]],[[113,10],[114,9],[124,9],[126,10],[128,12],[128,18],[125,21],[114,21],[113,20]]],[[[72,4],[73,6],[73,9],[71,12],[71,14],[67,21],[67,23],[64,28],[64,30],[59,40],[66,40],[70,31],[85,31],[87,33],[88,37],[90,40],[98,40],[97,36],[94,31],[94,29],[91,24],[91,22],[88,17],[88,15],[84,8],[83,4]],[[78,14],[82,21],[83,25],[82,26],[73,26],[72,25],[75,20],[76,16]]],[[[54,5],[50,5],[49,4],[29,4],[28,5],[30,8],[30,40],[38,40],[38,27],[39,26],[53,26],[57,24],[59,22],[60,20],[60,11],[59,9]],[[38,10],[39,9],[49,9],[53,13],[53,18],[50,21],[39,21],[38,20]]],[[[5,4],[4,5],[6,9],[6,40],[14,40],[14,4]]]];
    const logoFace=new THREE.MeshBasicMaterial({color:0xd71920});
    const logoEdge=new THREE.MeshBasicMaterial({color:0xa51118});
    for(const rings of logoLetters){
      const [outline,...holes]=rings.map(points=>points.map(([u,v])=>new THREE.Vector2(u*.235,-v*.235)));
      const shape=new THREE.Shape(outline);shape.holes=holes.map(points=>new THREE.Path(points));
      const letter=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth:.68,bevelEnabled:true,bevelThickness:.08,bevelSize:.06,bevelSegments:2}),[logoFace,logoEdge]);
      letter.rotation.y=Math.PI;letter.position.set(477,library?23:44,109.42);group.add(letter);
    }
    if(library) library.logo=group.children.slice(start);
    start=group.children.length;
    const entryOak=cabinetIvory;
    const entryEdge=cabinetIvory;
    const entryBack=cabinetEdge;
    // Inside faces of the entry pantry walls, in reference-plan coordinates.
    const outerX=349.5,innerX=357.75,endX=371.5,nearZ=121,farZ=167;
    const nearFront=127.3,farFront=158;
    box(outerX,nearZ,.5,farZ-nearZ,.8,36.2,entryBack);
    for(const [z,depth] of [[nearZ,.45],[farZ-.45,.45]])
      box(outerX+.5,z,endX-outerX-.5,depth,.8,36.2,entryBack);
    for(const z of [nearFront,(nearFront+farFront)/2,farFront-.5])
      box(outerX+.5,z,innerX-outerX-.5,.5,.8,36.2,entryEdge);
    for(const [z,depth] of [[nearZ,nearFront-nearZ],[farFront,farZ-farFront]])
      box(endX-.45,z,.45,depth,.8,36.2,entryEdge);
    for(const y of [1,6.9,12.8,18.7,24.6,30.5,...upperShelves,36.4]){
      box(outerX+.5,nearFront,innerX-outerX-.5,farFront-nearFront,y,.60,entryOak);
      box(outerX+.5,nearZ+.45,endX-outerX-.95,nearFront-nearZ-.45,y,.60,entryOak);
      box(outerX+.5,farFront,endX-outerX-.95,farZ-farFront-.45,y,.60,entryOak);
    }
    if(library) library.entry=group.children.slice(start);
    start=group.children.length;
    refrigerator(!!library)
    if(library) library.fridge=group.children.slice(start);
    start=group.children.length;
    const wardrobeStart=group.children.length;
    for(const [x,right,facesEast] of [[17,30,true],[67,77,false]]){
      const depth=right-x,back=facesEast?x:right-.58,mid=(x+right)/2;
      const edge=new THREE.MeshBasicMaterial({color:0xcaba9e});
      const end=128;
      box(back,20,.58,end-20,.6,ceilingHeight-.6,cabinetEdge);
      for(const z of [20,47,74,101,127.4])box(x,z,depth,.60,.6,ceilingHeight-.6,cabinetIvory);
      for(const y of [.6,upperShelves[2],upperShelves[3]])box(x,20,depth,end-20,y,.72,cabinetIvory,false);
      for(let bay=0;bay<4;bay++){
        const z=20.6+bay*27;
        if(bay===1 || bay===2){
          hangingBay(mid,z+13.2,26.4,depth);
          continue;
        }
        for(const y of [24.2,30.3,...upperShelves.slice(0,2)])box(x,z,depth,26.4,y,.72,cabinetIvory,false);
        if(bay===(facesEast?3:0)){
          for(const y of [8.6,14.0,19.4])box(x,z,depth,26.4,y,.62,cabinetIvory);
          for(const y of [1.5,4.9]){
            const face=facesEast?right-.4:x;
            box(face,z+.25,.4,25.9,y,3.18,cabinetIvory);
            box(facesEast?right:x-.3,z+10,.3,6,y+1.9,.28,bronze);
          }
          for(const y of [9.3,10.0,14.7,15.4])box(mid-depth*.30,z+4,depth*.6,11,y,.62,edge);
        }else{
          const rod=new THREE.Mesh(new THREE.CylinderGeometry(.23,.23,26.45,12),steel);
          rod.rotation.x=Math.PI/2;rod.position.set(mid,21.7,z+13.2);group.add(rod);
          for(const offset of [5,10,16,21]){
            const at=z+offset;
            const profile=new THREE.Shape();
            profile.moveTo(-.25,20.8);profile.lineTo(-depth*.34,18.9);profile.lineTo(-depth*.33,18.55);
            profile.lineTo(0,20.2);profile.lineTo(depth*.33,18.55);profile.lineTo(depth*.34,18.9);profile.lineTo(.25,20.8);profile.closePath();
            const hanger=new THREE.Mesh(new THREE.ExtrudeGeometry(profile,{depth:.25,bevelEnabled:false}),edge);
            hanger.position.set(mid,0,at);group.add(hanger);
            box(mid-.12,at,.24,.25,20.7,1.05,steel);
          }

        }
      }
      box(x,20,depth,end-20,ceilingHeight-.72,.72,cabinetIvory).name="84A wardrobe top";
    }
    // Extend both runs along their side walls without narrowing the central aisle.
    const wardrobeRun=(133-17)/108;
    for(const part of group.children.slice(wardrobeStart)){
      part.position.z=17+(part.position.z-20)*wardrobeRun;
      // Hanging rods lie along z after their local cylinder axis rotates.
      if(part.geometry?.type==="CylinderGeometry")part.scale.y*=wardrobeRun;
      else part.scale.z*=wardrobeRun;
    }
    if(library) library.wardrobe=group.children.slice(start);
    if(!library)watchCase()
    start=group.children.length;
    // Vanity in the recessed west wall, facing the entry from the bedroom.
    const vanityStart=group.children.length;
    const lift=library?0:14;
    const vanityOak=new THREE.MeshBasicMaterial({color:0xd6c4ab});
    const vanityMirror=new THREE.MeshBasicMaterial({color:0xe1dfd8});
    box(16,143,14,29,12,.85,stone);
    box(16.3,143.3,13.25,28.4,9.9,2.1,vanityOak);
    box(16.4,143.4,13.1,8.1,1.2,8.7,cabinetEdge);
    for(const y of [1.4,5.65]) {
      box(29.5,143.6,.42,7.7,y,4,wood);
      box(29.92,145.8,.42,3.2,y+2.9,.30,bronze);
    }
    box(16.4,171,13.1,.8,1.2,8.7,vanityOak);
    box(16,144,.72,27,14.8,16.2+lift,new THREE.MeshBasicMaterial({color:0xb6ada0}),false);
    const mirrorPanels=[box(16.73,144.4,.13,13.05,15.2,15.4+lift,vanityMirror,false),
      box(16.73,157.48,.13,13.1,15.2,15.4+lift,vanityMirror,false)];
    (scene.userData.bathMirrors ??= []).push({panels:mirrorPanels,mirror:vanityMirror,east:true});
    box(16,144,2.15,27,32.2+lift,4.8+wallRise-lift,cabinetEdge,false);
    for(const z of [144.15,157.65])box(18.15,z,.35,13.2,32.35+lift,4.65+wallRise-lift,cabinetIvory,false);
    for(const z of [149,166])box(16.3,z,1.4,.4,31.25+lift,.42,bronze,false);
    box(17.3,147,.85,21,31.15+lift,.68,bronze,false);
    box(17.45,147.25,.60,20.5,31.03+lift,.13,new THREE.MeshBasicMaterial({color:0xffebbc}),false);
    // Fit the assembly between the dressing-room threshold and the bedroom return wall.
    const vanityWidth=(179-137)/29;
    for(const part of group.children.slice(vanityStart)){
      part.position.z=137+(part.position.z-143)*vanityWidth;
      part.scale.z*=vanityWidth;
    }
    // Continue the existing drawer stack across the full knee opening.
    const baseStart=137+(143.4+8.1-143)*vanityWidth;
    const baseEnd=137+(171-143)*vanityWidth;
    const leaf=(baseEnd-baseStart)/2;
    box(16.4,baseStart,13.1,baseEnd-baseStart,0,9.9,cabinetEdge);
    for(let i=0;i<2;i++){
      const z=baseStart+i*leaf;
      box(29.5,z+.14,.42,leaf-.28,.65,8.95,cabinetIvory);
      box(29.92,z+leaf/2-1.8,.38,3.6,8.1,.32,bronze);
    }
    if(library) library.vanity=group.children.slice(start);
    start=group.children.length;
    // The window glazing starts at y=6. Keep its entire width clear above the sill.
    const pantryFinish=cabinetIvory;
    const pantryEdge=cabinetEdge;
    // Raise the pantry sill with the low cabinet; the right-hand tower clears the jamb.
    box(288,57,31.5,9,0,12.45,pantryEdge);
    for(const x of [288.15,303.90]){
      box(x,65.95,15.43,.4,.9,11.1,pantryFinish);
      box(x+5.6,66.35,4,.36,10.55,.3,bronze);
    }
    box(288,57,31.5,9.65,12.45,.55,pantryFinish);
    box(319.5,57,15.5,.5,0,36.4,pantryEdge);
    for(const side of [319.5,334.5])box(side,57,.5,9,0,36.4,pantryFinish);
    for(const y of [1,6.8,12.6,18.4,24,30.2,...upperShelves,36.4])box(319.5,57,15.5,9,y,.6,pantryFinish);
    pantryDoors(false,66,319.5,335,6.8,36.4+wallRise,1);
    for(const [x,end,zEnd,facingEast] of [[278,286.5,97,true],[335,344,107,false]]){
      pantryDoors(true,facingEast?end:x,58,zEnd,6.8,36.4+wallRise,facingEast?1:-1);
      const back=facingEast?x:end-.5,depth=end-x;
      box(back,58,.5,zEnd-58,1,36,pantryEdge);
      for(const z of [58,(58+zEnd)/2,zEnd-.6])box(x,z,depth,.6,1,36,pantryFinish);
      for(const y of [1,6.8,12.6,18.4,24,30.2,...upperShelves,36.4]){
        box(x,58,depth,zEnd-58,y,.6,pantryFinish);
        box(facingEast?end-.15:x,58,.15,zEnd-58,y,.26,pantryEdge);
      }
    }
    if(library) library.pantry=group.children.slice(start);
 if(!library)installBar(start)
    start=group.children.length;
    const rail=material(0x999d98);
    for(const [start,end,z] of [[74,136,350],[160,267,348]]){
      const width=end-start;
      box(start,z,width,.67,1,.55,rail);
      box(start,z,width,.85,13,.65,rail);
      const divisions=Math.round(width/3.5);
      for(let i=0;i<=divisions;i++) box(start+i*width/divisions,z,.38,.48,1.3,12,rail);
    }
  }
  // The sink and hob are separate meshes placed on the verified counter runs.
  const sinkOnFirst=name!=="84B" && name!=="102B";
  const sinkIndex=sinkOnFirst?0:2;
  const [left,back,right,frontEdge]=spec.counters[sinkIndex];
  const cx=name==="116"?259:bright84A?211.5:name==="84B"?189:(left+right)/2,cz=(back+frontEdge)/2;
  function basinLoop(width,depth,radius){
    width*=1.48;
    depth*=1.18;
    const points=[];
    for(let corner=0;corner<4;corner++){
      const x=cx+(corner===0||corner===3?1:-1)*(width-radius);
      const z=cz+(corner<2?1:-1)*(depth-radius);
      for(let i=0;i<=8;i++){
        const angle=(corner+i/8)*Math.PI/2;
        points.push([x+radius*Math.cos(angle),z+radius*Math.sin(angle)]);
      }
    }
    return points;
  }
  const counterRise=5;
  for(const [i,[x,z,r,b]] of spec.counters.entries()){
    cabinet(x,z,r,b,12.4+counterRise,false,!sinkOnFirst && i!==1,i===sinkIndex);
    const counterPartsStart=group.children.length;
    if(i===0){
      const [a,m,c]=spec.counters;
      const outline=name==="116"?[[x,z],[r,z],[r,b],[x,b]]:sinkOnFirst?
        [[a[0],a[1]],[a[2],a[1]],[c[2],c[3]],[c[0],c[3]],[c[0],c[1]],[m[0],m[3]],[m[0],m[1]],[a[0],a[3]]]:
        [[a[0],a[1]],[a[2],a[1]],[a[2],a[3]],[m[2],m[1]],[m[2],m[3]],[c[2],c[1]],[c[2],c[3]],[c[0],c[3]]];
      const shape=new THREE.Shape();
      outline.forEach(([px,pz],k)=>shape[k?"lineTo":"moveTo"](px,-pz));
      shape.closePath();
      const opening=new THREE.Path();
      basinLoop(8.12,4.78,1.25).forEach(([x,z],i)=>opening[i?"lineTo":"moveTo"](x,-z));
      opening.closePath();shape.holes.push(opening);
      const mesh=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth:1.1,bevelEnabled:false}),stone);
      mesh.rotation.x=-Math.PI/2;mesh.position.y=12.4;mesh.name="kitchen worktop";group.add(mesh);
    }
    if(i===sinkIndex){
      const front=sinkOnFirst?1:-1;
      const stainless=new THREE.MeshPhongMaterial({color:0xaab7bb,specular:0xf3f6f5,shininess:75});
      const rings=[[8.5,5.1,1.3,13.55],[7.95,4.63,1.18,13.63],[7.7,4.4,1.14,13.32],[7.1,3.82,1.05,10.25],[6.75,3.48,1,9.98]];
      const vertices=[],indices=[];
      const count=basinLoop(...rings[0]).length;
      rings.forEach(([w,d,r,y],layer)=>{
        basinLoop(w,d,r).forEach(([x,z],i)=>{
          vertices.push(x,y,z);
          if(layer){
            const a=(layer-1)*count+i,b=(layer-1)*count+(i+1)%count;
            indices.push(a,a+count,b,b,a+count,b+count);
          }
        });
      });
      const center=vertices.length/3,last=center-count;
      vertices.push(cx+3,9.85,cz);
      for(let i=0;i<count;i++)indices.push(last+i,center,last+(i+1)%count);
      const bowl=new THREE.BufferGeometry();
      bowl.setAttribute("position",new THREE.Float32BufferAttribute(vertices,3));
      bowl.setIndex(indices);bowl.computeVertexNormals();
      stainless.side=THREE.DoubleSide;group.add(new THREE.Mesh(bowl,stainless));
      oval(cx+3,cz,.8,.8,9.9,.10,steel);
      oval(cx+3,cz,.43,.43,10,.04,dark);
      const path=new THREE.CatmullRomCurve3([[0,13.84,-6.2],[0,20.6,-6.2],[0,22.2,-5.1],[0,22.2,-2.3],[0,20.7,-1.65]].map(([dx,y,dz])=>new THREE.Vector3(cx+dx,y,cz+front*(dz-.95))));
      group.add(new THREE.Mesh(new THREE.TubeGeometry(path,28,.57,12,false),stainless));
      box(cx+.52,cz-front*7.15-.28,1.95,.56,15.5,.52,stainless);
    }
    if(name==="116" && i===1)box(x,z,r-x,b-z,12.4,1.1,stone);
    if(name==="116"?i===0:i===1){
      const cx=name==="116"?306:(x+r)/2,cz=(z+b)/2;
      const width=Math.min((r-x)*.78,16),depth=name==="116"?14:width*1.2;
      box(cx-width/2,cz-depth/2,width,depth,13.51,.2,dark);
      for(const dx of [-width*.235,width*.235])for(const dz of [-depth*.235,depth*.235]){
        const ring=new THREE.Mesh(new THREE.RingGeometry(width*.186,width*.204,32),steel);
        ring.rotation.x=-Math.PI/2;ring.position.set(cx+dx,13.73,cz+dz);group.add(ring);
      }
    }
    for(const part of group.children.slice(counterPartsStart))part.position.y+=counterRise;
  }
  function oval(x,z,a,b,y,height,mat){
    const mesh=new THREE.Mesh(new THREE.SphereGeometry(1,20,12),mat);
    mesh.scale.set(a,height,b);mesh.position.set(x,y,z);group.add(mesh);
  }
  if(name==="84A1"){
    function cylinder(x,z,y,radius,height,mat){
      const mesh=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,height,20),mat);
      mesh.position.set(x,y,z);group.add(mesh);return mesh;
    }
    function drain(x,z,y){
      cylinder(x,z,y,.95,.09,steel);
      for(const dx of [-.43,0,.43]) box(x+dx-.06,z-.46,.12,.92,y+.045,.025,dark);
    }
    const glazed=new THREE.MeshBasicMaterial({color:0xf7f4eb});
    const bowlGlaze=new THREE.MeshBasicMaterial({color:0xeeeadf});
    const seatTrim=new THREE.MeshBasicMaterial({color:0xddd9cd});
    const vanity=new THREE.MeshBasicMaterial({color:0xeeeae0});
    function roundedPath(path,rx,rz,radius){
      path.moveTo(-rx+radius,-rz);
      path.lineTo(rx-radius,-rz);path.quadraticCurveTo(rx,-rz,rx,-rz+radius);
      path.lineTo(rx,rz-radius);path.quadraticCurveTo(rx,rz,rx-radius,rz);
      path.lineTo(-rx+radius,rz);path.quadraticCurveTo(-rx,rz,-rx,rz-radius);
      path.lineTo(-rx,-rz+radius);path.quadraticCurveTo(-rx,-rz,-rx+radius,-rz);
      return path;
    }
    function rim(x,z,y,rx,rz,width,height,mat,roundness=.57){
      const outer=roundedPath(new THREE.Shape(),rx,rz,Math.min(rx,rz)*roundness);
      const hole=roundedPath(new THREE.Path(),rx-width,rz-width,Math.min(rx-width,rz-width)*roundness);
      outer.holes.push(hole);
      const mesh=new THREE.Mesh(new THREE.ExtrudeGeometry(outer,{depth:height,bevelEnabled:false,curveSegments:10}),mat);
      mesh.rotation.x=-Math.PI/2;mesh.position.set(x,y,z);group.add(mesh);
      return mesh;
    }
    // Recessed ceramic wells with sloping sides and a flat glazed floor.
    function well(x,z,rx,rz,y,base,inset,corner){
      const contours=[[rx,rz,y],[rx-.35,rz-.35,y-.54],[rx-inset,rz-inset,base]];
      const points=[],indices=[];
      for(const [a,b,level] of contours){
        const ring=roundedPath(new THREE.Path(),a,b,corner).getPoints(8);
        ring.pop();
        for(const pt of ring) points.push(pt.x,level,pt.y);
      }
      const count=points.length/9;
      for(let j=0;j<2;j++) for(let i=0;i<count;i++){
        const a=j*count+i,b=j*count+(i+1)%count;
        indices.push(a,b,a+count,b,b+count,a+count);
      }
      const geometry=new THREE.BufferGeometry();
      geometry.setAttribute("position",new THREE.Float32BufferAttribute(points,3));
      geometry.setIndex(indices);geometry.computeVertexNormals();
      const ceramic=new THREE.MeshPhongMaterial({color:0xf2eee6,emissive:0x8d8980,side:THREE.DoubleSide,shininess:45});
      const shell=new THREE.Mesh(geometry,ceramic);shell.position.set(x,0,z);group.add(shell);
      box(x-rx+inset,z-rz+inset,2*(rx-inset),2*(rz-inset),base-.25,.25,bowlGlaze);
    }
    function tap(x,z,y){
      cylinder(x,z,y+1.15,.34,2.3,steel);
      box(x-1.6,z-.27,1.65,.54,y+2.06,.46,steel);
      box(x-1.65,z-.27,.40,.54,y+1.7,.42,steel);
      box(x-.16,z,.32,1,y+2.35,.18,steel);
    }
    let start=group.children.length;
    // Both fixtures mount on each bath's right wall and project toward its door.
    for(const [x,z] of spec.basins){
      start=group.children.length;
      const back=x+6.9,center=x-.4;
      box(back-1,z-6.5,1.65,13,7.8,3.4,vanity);
      box(center-6.3,z-7.2,12.6,14.4,8.7,.55,vanity);
      rim(center,z,9.15,6.3,7.2,.90,1.75,glazed,.09).name="84A vanity basin";
      well(center,z,5.41,6.31,10.86,9.31,1.05,.52);
      tap(center+5.6,z,10.87);drain(center-.9,z,9.38);
      if(library)library.basin=group.children.slice(start);
      else {
        const basin=new THREE.Group();
        basin.position.set(back+.65,0,z);
        for(const part of group.children.slice(start)){part.position.sub(basin.position);basin.add(part)}
        basin.scale.set(1.16,1.1,1.16);group.add(basin);
      }
    }
    for(const [x,z] of spec.toilets){
      start=group.children.length;
      oval(x+.7,z,4.7,3.3,2.25,2.35,glazed);
      oval(x,z,6,4.05,4.5,2.1,bowlGlaze);
      box(x+3.4,z-4.3,4.9,8.6,4.2,6.7,vanity);
      box(x+3.22,z-4.42,5.14,8.84,10.85,.48,glazed);
      cylinder(x+5.8,z,11.36,.46,.08,steel);
      rim(x-.8,z,6.22,5.6,3.9,.88,.52,seatTrim).name="84A bidet seat";
      oval(x-1.1,z,5.08,3.61,6.65,.78,new THREE.MeshBasicMaterial({color:0xfffdf6}));
      box(x+1.0,z+3.27,3.25,1.05,6.32,.45,glazed);
      for(const dx of [0,1.0,1.9]) cylinder(x+1.5+dx,z+3.80,6.80,.13,.06,steel);
      const fixture=new THREE.Group();
      fixture.name="wall-mounted bidet assembly";
      fixture.position.set(x+8.36,0,z);
      for(const part of group.children.slice(start)){
        part.position.sub(fixture.position);
        fixture.add(part);
      }
      fixture.scale.set(1.18,1.12,1.18);if(!library)fixture.scale.multiplyScalar(1.15);
      group.add(fixture);
      if(library)library.bidet=[fixture];
    }
    start=group.children.length;
    const [left,top,right,bottom]=spec.tubs[0];
    const tubX=(left+right)/2,tubZ=(top+bottom)/2;
    box(left,top,right-left,bottom-top,0,2.8,glazed);
    box(left,top,1.2,bottom-top,2.8,5.8,glazed);
    box(right-1.2,top,1.2,bottom-top,2.8,5.8,glazed);
    box(left,top,right-left,1.2,2.8,5.8,glazed);
    box(left,bottom-1.2,right-left,1.2,2.8,5.8,glazed);
    rim(tubX,tubZ,7.8,(right-left)/2,(bottom-top)/2,2.2,1.2,glazed,.13).name="84A ivory bathtub";
    well(tubX,tubZ,(right-left)/2-2.18,(bottom-top)/2-2.18,8.96,4.55,2.4,1.5);
    tap(right-3.2,tubZ,8.5);
    drain(right-6,tubZ,4.66);
    if(library)library.tub=group.children.slice(start);
    // The two panels and their ledge span the basin and bidet together.
    for(const [x,z] of [[131.0,151.5],[481.4,190]]){
      start=group.children.length;
      const length=37.8;
      box(x-1.6,z-length/2,2,length,16.5,library?18:33,vanity,false);
      const mirror=new THREE.MeshBasicMaterial({color:0xf0eeea});
      const panels=[];
      for(const start of [-length/2+.32,.11]){
        const panel=box(x-1.78,z+start,.20,length/2-.43,16.8,library?17.35:32.35,mirror,false);
        panel.name="84A mirror cabinet panel";panels.push(panel);
      }
      box(x-3.15,z-length/2,3.6,length,15.82,.66,seatTrim);
      (scene.userData.bathMirrors ??= []).push({panels,mirror});
      if(library)library.mirror=group.children.slice(start);
    }
    start=group.children.length;
    drain(92,107,.10);
    const showerGlass=new THREE.MeshPhongMaterial({color:0xd6e3df,transparent:true,opacity:.25,depthWrite:false});
    const topRailBase=ceilingHeight-.58;
    const clearHeight=topRailBase-.8;
    const jambs=[84,107.1,130.35];
    for(let i=0;i<2;i++){
      const start=jambs[i]+.6,end=jambs[i+1];
      box(start,126,end-start,.27,.8,clearHeight,showerGlass).name="shower glass";
    }
    for(const x of jambs)box(x,125.84,.6,.60,.8,clearHeight,trim);
    for(const y of [.22,topRailBase])box(84,125.84,46.95,.60,y,.58,trim);
    for(const y of [10.8,13.6])box(109.2,126.27,.4,.70,y,.34,steel);
    box(109.2,126.88,.4,.4,10.8,3.14,steel);
    cylinder(125,100,15,.23,19,steel);
    box(124.8,100,.4,4.5,24.2,.42,steel);
    cylinder(125,104,24.0,1.6,.35,steel);
    function handShower(x,z){
      const chrome=new THREE.MeshPhongMaterial({color:0xc3ccca,emissive:0x535958,shininess:90});
      box(x-.5,z-1.9,1.1,3.8,12.0,.85,chrome);
      cylinder(x-.8,z+1,17.7,.18,10,chrome);
      box(x-1.6,z+.75,1.25,.5,20,.55,chrome);
      const wand=cylinder(x-1.6,z+1,20.9,.34,2.8,chrome);
      wand.rotation.z=.24;
      const head=cylinder(x-2,z+1,22.4,.90,.44,chrome);
      head.rotation.z=1.03;
      const hose=new THREE.CatmullRomCurve3([
        new THREE.Vector3(x-.6,12,z-1.1),new THREE.Vector3(x-1.4,8,z-1.3),
        new THREE.Vector3(x-2.3,7.6,z+.8),new THREE.Vector3(x-2,12.5,z+1.7),
        new THREE.Vector3(x-1.3,19.6,z+1)]);
      group.add(new THREE.Mesh(new THREE.TubeGeometry(hose,32,.15,8,false),chrome));
    }
    if(library)library.shower=group.children.slice(start);
    start=group.children.length;
    handShower(right-.9,tubZ);
    if(library)library.sprayer=group.children.slice(start);
    handShower(130,111);
    drain(444,206,.10);
  }
  if(!bright84A){
    if(!fittingLibrary){
      fittingLibrary={};
      const template=new THREE.Scene();
      addFittings(template,"84A1",500,357,fittingLibrary);
      fittingLibrary.mirrors=template.userData.bathMirrors;
    }
    function place(key,anchor,pose){
      const [x,z,sx=1,sz=1,degrees=0]=pose;
      const mount=new THREE.Group(),copies=new Map();
      mount.position.set(x,0,z);mount.rotation.y=degrees*Math.PI/180;mount.scale.set(sx,1,sz);group.add(mount);
      for(const original of fittingLibrary[key]){
        const part=original.clone();
        part.position.x-=anchor[0];part.position.z-=anchor[1];
        if(is102 && (key==="basin" || key==="bidet")){
          const factor=key==="basin"?1.15:1.13;
          const back=key==="basin"?7.55:8.36;
          part.position.x=back+(part.position.x-back)*factor;
          part.position.z*=factor;
          part.position.y*=1.1;
          part.scale.multiply(new THREE.Vector3(factor,1.1,factor));
        }
        if((is102 || name==="84B" || name==="116") && key==="mirror" && part.position.y>20){
          part.position.y+=7.5;
          part.scale.y*=1+15/part.geometry.parameters.height;
        }
        mount.add(part);copies.set(original,part);
      }
      for(const source of fittingLibrary.mirrors){
        if(source.panels.every(panel=>copies.has(panel))){
          (scene.userData.bathMirrors??=[]).push({...source,panels:source.panels.map(panel=>copies.get(panel))});
        }
      }
    }
    if(name!=="116"){
    const layout=typeFitouts[name];
    const shoeCases={"84B":[324,76.8,336.6,133.7],"102A1":[421,85,434,162.5],"102B":[312,131,325.7,185.2]};
    tallCabinet(...shoeCases[name],"west");
    if(name==="84B"){
      // A continuous shelving run along the shared pantry backing wall.
      const left=256.49,right=287.88,top=173.7,bottom=260.28,depth=9;
      pantryDoors(true,left+depth,top,bottom-depth,9,planWallHeight,1);
      pantryDoors(false,bottom-depth,left+depth,right,9,planWallHeight,-1);
      openShelves(left,top,left+depth,bottom,false,true);
      openShelves(left+depth,bottom-depth,right,bottom,false,true);
    }
    if(name==="102A1"){
      tallCabinet(375,204,393,244.5,"west");
      tallCabinet(379,248.5,397.5,312,"east");scene.userData.smallCloset84=[]
    }
    if(name==="84B" || name==="102B"){
      // Fit the shared glazed partition to the opening beside each vanity.
      const [jambX,near,far]=name==="84B"?[208.88,18.9,62.77]:[136.15,28.5,54.4];
      const frame=material(0xb9b4a9);
      const clearPane=new THREE.MeshPhongMaterial({color:0xcbdedc,transparent:true,opacity:.32,depthWrite:false,shininess:85});
      box(jambX-.17,near+.5,.34,far-near-1,.45,ceilingHeight-1.1,clearPane).name=name+" dressing glass door";
      for(const z of [near,far-.5])box(jambX-.42,z,.84,.5,0,ceilingHeight,frame);
      box(jambX-.48,near,.96,far-near,ceilingHeight-.65,.65,frame);
      box(jambX-.48,near,.96,far-near,0,.45,frame);
      for(const y of [13,17])box(jambX,far-3,1.1,.42,y,.42,frame);
      box(jambX+.95,far-3,.4,.42,13,4.42,frame);
    }
    if(name==="102B"){
      // Full-width dressing shelves end at the right wall, ahead of the vanity.
      const runLeft=137.5,runRight=222.95,runBack=16.08,runFront=33.5;
      const runWidth=runRight-runLeft,runDepth=runFront-runBack;
      box(runLeft,runBack,runWidth,.55,0,planWallHeight,cabinetEdge,false);
      box(runLeft,runBack+.55,runWidth,runDepth-.85,0,1.5,cabinetEdge,false);
      for(let i=0;i<=8;i++){
        const y=1.5+i*(planWallHeight-2.23)/8;
        if(i===0 || i>=6)box(runLeft,runBack+.55,runWidth,runDepth-.55,y,.73,cabinetIvory,false);
        else for(const index of [0,3])box(runLeft+index*(runWidth-.6)/4,runBack+.55,(runWidth-.6)/4,runDepth-.55,y,.73,cabinetIvory,false);
      }
      for(let i=0;i<=4;i++)
        box(runLeft+i*(runWidth-.6)/4,runBack+.55,.6,runDepth-.55,1.5,planWallHeight-2.23,cabinetIvory,false);
      const pitch=(runWidth-.6)/4;
      for(const i of [1,2])hangingBay(runLeft+.3+(i+.5)*pitch,(runBack+runFront)/2,pitch-.6,runDepth,true);
      openShelves(172,159,230,168,false,true);
      openShelves(172,168,181,184,false,true);
      openShelves(221,168,230,184,false,true);
      // The scanned wall steps from x=510 to x=516. Scribe a filler behind
      // one straight cabinet back so the step cannot show through the shelves.
      const planUnit=500/964;
      const wallX=510*planUnit, cabinetX=516*planUnit;
      const near=434*planUnit, step=474*planUnit, far=611*planUnit;
      box(wallX-.18,near,cabinetX-wallX+.24,step-near,.05,ceilingHeight-.05,cabinetEdge);
      box(cabinetX-.12,near,.65,far-near,.05,ceilingHeight-.05,cabinetEdge);
      pantryDoors(true,278,near,306,9,planWallHeight,1);
      pantryDoors(false,306,278,569*planUnit,9,planWallHeight,-1);
      openShelves(cabinetX,near,278,far,false,true);
      openShelves(278,306,569*planUnit,far,false,true);
      openShelves(417.5,131.2,428.5,185.2,false,true);
      // Three open bays share the primary wardrobe's ivory shelf finish.
      const left=428.5,right=468,back=131.2,depth=10;
      const width=right-left;
      for(const y of [1.5,upperShelves[2],upperShelves[3],planWallHeight-.73])
        box(left,back,width,depth,y,.73,cabinetIvory,false);
      for(const y of [23.9,...upperShelves.slice(0,2)])for(const x of [left,left+2*width/3])
        box(x,back,width/3,depth,y,.73,cabinetIvory,false);
      hangingBay(left+width/2,back+depth/2,width/3-.58,depth,true);
      for(const x of [left,left+width/3-.29,left+2*width/3-.29,right-.58])
        box(x,back,.58,depth,2.23,ceilingHeight-2.96,cabinetIvory);
      box(left,back,width,.58,2.23,ceilingHeight-2.96,cabinetEdge);
      openShelves(468,131.2,478.7,185.2,false,true);
      // Single glazed leaf between the two returns at the small bedroom.
      const jamb=840*planUnit, span=49*planUnit, threshold=360*planUnit;
      const trim=material(0x948b80);
      const pane=new THREE.MeshPhongMaterial({color:0xc3d6d6,transparent:true,opacity:.41,depthWrite:false,shininess:90});
      box(jamb+.55,threshold-.17,span-1.1,.34,.45,ceilingHeight-1.15,pane).name="102B small bedroom dressing door";
      for(const x of [jamb,jamb+span-.55])box(x,threshold-.44,.55,.88,0,ceilingHeight,trim);
      for(const [y,h] of [[0,.45],[ceilingHeight-.7,.7]])
        box(jamb+.55,threshold-.44,span-1.1,.88,y,h,trim);
      for(const y of [16,23])box(jamb+2.4,threshold,.48,1.42,y,.48,trim);
      box(jamb+2.4,threshold+1.18,.48,.48,16,7.48,trim);
    }
    place("logo",[455,109.42],layout.logo);
    if(name==="102A1")group.children.at(-1).position.y+=21;
    {
      // Wall faces on each entry plan; the east side opens into the vestibule.
      const [left,back,right,front]=name==="84B"?[261.4,78.5,285,116.3]:name==="102A1"?[353.5,84.5,382.5,150.5]:[236,131.2,274.2,173.8];
      const depth=7.5, side=.52, height=37;
      const runs=[[left,back,left+depth,front],[left+depth,back,right,back+depth],[left+depth,front-depth,right,front]];
      for(const [x,z,r,b] of runs){
        for(const y of [.9,6.8,12.7,18.6,24.5,30.4,...upperShelves,36.3])
          box(x,z,r-x,b-z,y,.65,cabinetIvory);
      }
      box(left,back,side,front-back,.65,height-.65,cabinetEdge);
      for(const z of [back,(back+front)/2,front-side])
        box(left,z,depth,side,.65,height-.65,cabinetIvory);
      for(const z of [back,front-depth]){
        box(right-side,z,side,depth,.65,height-.65,cabinetIvory);
        box((right+left+depth)/2,z,side,depth,.65,height-.65,cabinetIvory);
      }
    }
    function fitted(fn,x,z,sx,sz){
      const n=group.children.length;fn()
      const mount=new THREE.Group()
      mount.add(...group.children.slice(n));mount.position.set(x,0,z);mount.scale.set(sx,1,sz);group.add(mount)
    }
    if(name==="102A1"){
      fitted(()=>refrigerator(false),148.2-157.5*.90,125.75-138*.94,.90,.94)
      fitted(watchCase,45.5-47*.985,67-75*.862,.985,.862)
    }else place("fridge",[157.5,138],layout.fridge);
    place("wardrobe",[47,75],layout.wardrobe);
    if(name==="84B"){
      // End return connects the two wardrobe runs against the east wall.
      const left=260.4,right=272.7,back=28.3,front=63;
      box(right-.6,back,.6,front-back,.6,36.4,cabinetEdge);
      for(const y of [.6,8,15,22,29,36.3])box(left,back,right-left,front-back,y,.7,cabinetIvory);
    }
    place("vanity",[23,158],layout.vanity);
    if(is102){
      const vanityMount=group.children[group.children.length-1];
      const reflection=scene.userData.bathMirrors.find(item=>item.east && item.panels[0].parent===vanityMount);
      if(reflection){
        for(const panel of reflection.panels){
          const bounds=new THREE.Box3().setFromObject(panel.clone());
          const size=bounds.getSize(new THREE.Vector3());
          const metal=new THREE.MeshBasicMaterial({color:0x9a968c});
          for(const sign of [-1,1]){
            const rim=new THREE.Mesh(new THREE.BoxGeometry(.21,.28,size.z),metal);
            rim.position.copy(panel.position);rim.position.y+=sign*size.y/2;vanityMount.add(rim);
          }
        }
      }
    }
    if(name==="102A1"){
      const pantryStart=group.children.length
      // Keep the shelf ends flush with the jambs and the low cabinet below the glass.
      const left=265.5,right=350.5,back=12,front=100.35,depth=17;
      const clear=new THREE.MeshPhongMaterial({color:0xb4d6df,transparent:true,opacity:.26,depthWrite:false,shininess:95,specular:0xffffff})
      const rim=material(0x877665)
      function glazed(side,face,start,length,count,top,bottom=.83){
        const sign=side?Math.sign(308-face):1
        function strip(pos,w,y,h,t,m,out=0){
          const v=face+sign*out-(sign<0?t:0)
          return side?box(v,pos,t,w,y,h,m,false):box(pos,v,w,t,y,h,m,false)
        }
        for(let j=0;j<count;j++){
          const at=start+j*length/count+.09,w=length/count-.18
          strip(at+.33,w-.66,bottom+.36,top-bottom-.72,.15,clear,.08).name='102A pantry glass door'
          for(const u of [at,at+w-.33])strip(u,.33,bottom,top-bottom,.38,rim)
          for(const y of [bottom,top-.36])strip(at,w,y,.36,.38,rim)
          const handle=at+(j%2?1:w-1.3),y=side?22:6
          strip(handle,.3,y,side?5:3,.36,bronze,.4)
          for(const v of [y,y+(side?4.7:2.7)])strip(handle,.3,v,.3,.45,bronze)
        }
      }
      for(const x of [left,right-depth]){
        const east=x===left
        glazed(true,east?x+depth:x,back+depth+.5,front-back-depth-.5,4,59.4)
        box(east?x:x+depth-.5,back,.5,front-back,.6,59,cabinetEdge,false)
        for(const z of [back,back+depth,54,front-.6])box(x,z,depth,.6,.6,59,cabinetIvory,false)
        for(const y of [.3,7,13,19,25,31,...upperShelves,59.35])
          box(x,back,depth,front-back,y,.65,cabinetIvory,false)
        glazed(true,east?x+depth:x,back,depth+.5,1,59.4,13.65)
      }
      const x=left+depth+.45,width=right-left-2*depth-.9
      box(x,back,width,.5,0,12.4,cabinetEdge,false)
      for(const y of [.25,6.2])box(x,back,width,depth,y,.55,cabinetIvory,false)
      for(let i=0;i<=3;i++)box(x+i*(width-.45)/3,back,.45,depth,0,12.4,cabinetIvory,false)
      glazed(false,back+depth,x,width,3,12.4)
      box(x,back,width,depth+.45,12.4,.6,stone);installBar(pantryStart)
    }
    place("shower",[107,112],layout.shower);
    for(let i=0;i<2;i++){
      const angle=layout.angle[i],rad=angle*Math.PI/180;
      const basin=spec.basins[i],toilet=spec.toilets[i];
      place("basin",[475,178],[...basin,.95,.95,angle]);
      place("bidet",[472,202],[...toilet,.95,.95,angle]);
      let mirrorX=(basin[0]+toilet[0])/2+7*Math.cos(rad);
      let mirrorZ=name==="84B"?(i===0?129.5:80.3):(basin[1]+toilet[1])/2-7*Math.sin(rad);
      let mirrorScale=.94;
      if(name==="102A1"){
        // Keep the whole assembly, including its ledge, over the dry fixtures.
        const front=bathroomFloorsByType[name][i].floor[3];
        const wetEnd=i===0 ? layout.shower[1]+(126.6-112)*layout.shower[3] : spec.tubs[0][3];
        if(i===0){
          const start=wetEnd+.8,end=front-1;
          mirrorZ=(start+end)/2;
          mirrorScale=(end-start)/37.8;
        }else{
          // Extend only the marked end by the bidet, keeping the tub-side edge.
          const start=mirrorZ-37.8*mirrorScale/2,end=front-1;
          mirrorZ=(start+end)/2;
          mirrorScale=(end-start)/37.8;
        }
      }
      if(name==="102B" && i===0){
        // Ensuite off the primary bedroom: extend the dry-side edge to the return wall.
        const start=70.55,end=mirrorZ+37.8*mirrorScale/2;
        mirrorX=219.92-.4;
        mirrorZ=(start+end)/2;
        mirrorScale=(end-start)/37.8;
      }
      place("mirror",[481.4,190],[mirrorX,mirrorZ,1,mirrorScale,angle]);
    }
    const [x,z,r,b]=spec.tubs[0],vertical=b-z>r-x;
    const pose=[(x+r)/2,(z+b)/2,(vertical?b-z:r-x)/46,(vertical?r-x:b-z)/30,vertical?90:0];
    place("tub",[458,151],pose);place("sprayer",[458,151],pose);
    }else{
      tallCabinet(10.5,193,58,210,"south");
      tallCabinet(95.5,193,143,210,"south");
      tallCabinet(84,88,95,155,"east");
      tallCabinet(475,103,488.5,188.5,"west");
      tallCabinet(184.5,87,200.5,155.5,"east");
      tallCabinet(439,71.5,450,99.5,"east");
      openShelves(420,56.5,437,67.5,false,true);
      openShelves(477.5,67.5,488.5,103,false,true);
      place("fridge",[157.5,138],[332,120,1,0.90,180]);
      for(const [l,t,r,b] of [[133.5,103.5,181,155.5],[155.5,17.5,197.5,81.5]]){
        for(const edge of (l===133.5?[t,b-9]:[b-9])){
          openShelves(l,edge,l===133.5?r-9:r,edge+9,false,true);
          pantryDoors(false,edge===t?t+9:b-9,l===133.5?l:l+9,l===133.5?r-9:r,7,59.5,edge===t?1:-1);
        }
        const right=l===133.5;
        if(!right){
          // Keep the east opening clear in pantry 2.
          openShelves(l,t,l+9,b-9,false,true);
          cabinet(l+9,t,190,t+9,12,true);
          openShelves(190,t,r,t+9,false,true);
          pantryDoors(false,t+9,190,r,7,59.5,1);
          for(const [a,end] of [[t+9,42.5],[67.5,b-9]]){
            openShelves(r-7.5,a,r,end,false,true);
            pantryDoors(true,r-7.5,a,end,7,59.5,-1);
          }
          pantryDoors(true,l+9,t,b-9,7,59.5,1);
        }else{
          openShelves(r-9,t,r,b,false,true);
          pantryDoors(true,r-9,t,b,7,59.5,-1);
        }
      }
      for(const [l,t,r,b] of [[409,17.5,488.5,67.5],[439.5,192,488.5,259.5]]){

        for(const x of [l,r-11]){
          box(x===l?x:x+10.5,t,.5,b-t,0,37,wood);
          for(const z of [t,(t+b)/2-.25,b-.5])box(x,z,11,.5,0,37,wood);
          for(const y of [1,8,51,59.3])box(x,t,11,b-t,y,.65,wood,false);
          box(x,t,11,b-t,43,.65,wood,false);
          for(const center of [(3*t+b)/4,(t+3*b)/4])hangingBay(x+5.5,center,(b-t)/2-1,11);
        }
        if(t===17.5)cabinet(l+11,t,r-11,t+9,12,true);
        else openShelves(l+11,b-9,r-11,b,false,true);
      }
      for(const [x,z,angle] of [[18.2,155,180],[413,149.7,-90]])place("basin",[475,178],[x,z,1,1,angle]);
      for(const [x,z,angle] of [[19,176,180],[377,149,-90]])place("bidet",[472,202],[x,z,1,1,angle]);
      place("mirror",[481.4,190],[11,165,1,1.05,180]);
      place("mirror",[481.4,190],[414,157,1,1.05,-90]);
      for(const [x,z] of [[33,132.5],[415,82]]){
        const pose=[x,z,.87,.68,0];
        place("tub",[458,151],pose);place("sprayer",[458,151],pose);
      }
      box(364,113,26,.3,0,37,glass);
      box(390,94,.3,40,0,37,glass);
      box(376,72,1,.8,20,30,steel,false);
      box(376,72,1,7,49,1,steel,false);
      box(373,78,7,4,48,.7,steel,false);
      {
        const x=348.5,z=263,length=65.5,startDoor=group.children.length;
        for(const a of [0,length/2])box(x+a,z,length/2,.32,.5,36,glass);
        for(const a of [0,length/2,length-.5])box(x+a,z,.5,.6,0,37,trim);
        scene.userData.balconyDoor116=group.children.slice(startDoor);
      }
    }
  }
  if(name==="84A1" || name==="102A1"){
    // Inside faces of the jambs at the vanity-to-dressing-room threshold.
    const [left,right,z]=name==="84A1"?[16.5,65.5,134.75]:[16,60.5,120.5];
    const mid=(left+right)/2;
    const frame=material(0x948b80);
    const glass=new THREE.MeshPhongMaterial({color:0xc3d6d6,transparent:true,opacity:.41,depthWrite:false,shininess:90});
    for(const [start,end] of [[left+.7,mid-.28],[mid+.28,right-.7]])
      box(start,z-.17,end-start,.34,.55,ceilingHeight-1.4,glass).name=name+" dressing door pane";
    for(const x of [left,mid-.28,right-.7])box(x,z-.5,.7,1,0,ceilingHeight,frame);
    for(const y of [0,ceilingHeight-.8])box(left,z-.55,right-left,1.1,y,.8,frame);
    for(const handleX of [mid-2.5,mid+2]){
      for(const y of [14,19])box(handleX,z,.48,1.35,y,.48,frame);
      box(handleX,z+1,.48,.48,14,5.48,frame);
    }
  }
  if(name==="84A1" || name==="102A1"){
    const compact=name==="84A1";
    function entrance(left,right,z,full){
    const doorStart=group.children.length;

    const mid=(left+right)/2,frame=material(0x948b80);
    const pane=new THREE.MeshPhongMaterial({color:0xbad7db,transparent:true,opacity:.36,depthWrite:false,shininess:90});
    const H=planWallHeight;
    function door(x,y,depth,w,h,d,m){
      return box(x,depth,w,d,y,h,m,false);
    }
    // The left jamb stops short of the right cabinet on 84A.
    if(compact){
      door(left+.26,.7,102.5,.3,H-1.4,z-102.5,pane);
      for(const y of [0,H-.7])door(left,y,102.5,.82,.7,z-102.5,frame);
      door(left,0,102.44,.82,H,.52,frame);
    }
    const posts=!full?[left+.4,mid,right-.4]:[left+.4,left+19,mid,right-19,right-.4];
    for(const x of posts)door(x-.4,0,z-.48,.8,H,.96,frame);
    for(const y of [0,H-.75])door(left,y,z-.55,right-left,.75,1.1,frame);
    for(let i=1;i<posts.length;i++){
      door(posts[i-1]+.4,.75,z-.16,posts[i]-posts[i-1]-.8,H-1.5,.32,pane).name="pantry entrance glass";
    }
    for(const x of [mid-2.65,mid+2.1]){
      for(const y of [17,25])door(x,y,z,.55,.55,1.55,frame);
      door(x,17,z+1.3,.55,8.55,.52,frame);
    }
    const parts=group.children.slice(doorStart)
    if(full){
      const graphite=new THREE.MeshStandardMaterial({color:0x40464a,metalness:.24,roughness:.6,emissive:0x40464a,emissiveIntensity:.21})
      const smoked=new THREE.MeshPhongMaterial({color:0x384b56,opacity:.67,transparent:true,depthWrite:false,shininess:95,specular:0xa5becc})
      const dark=new THREE.MeshPhongMaterial({color:0x182731,opacity:.87,transparent:true,depthWrite:false,shininess:95,specular:0xa5becc})
      const panes=parts.filter(part=>part.material===pane)
      for(const part of parts)part.material=part.material===pane?(part===panes[0]||part===panes[panes.length-1]?dark:smoked):graphite
    }
    return parts
    }
    const entry=compact?entrance(284,346.5,108.4,false):entrance(282.5,333.5,100.4,false)
    const demo=scene.userData.pantryDemo
    if(demo){
      demo.door=entry
      if(!compact){
        demo.gameDoor=entrance(265.9,350.5,101,true)
        for(const part of demo.gameDoor)part.visible=false
      }
    }
  }
  if(name==="116"){
    const panel=new THREE.MeshPhongMaterial({color:0xc6dcdc,transparent:true,opacity:.4,depthWrite:false});
    for(const [x,z,end] of [[323.7,38,63],[442.5,267,289],[391.8,94.5,134]]){
      const h=ceilingHeight;
      box(x,z,.44,end-z,.3,h-.9,panel);
      for(const t of [z,end-.6])box(x-.27,t,.98,.6,0,h,trim);
      for(const y of [0,h-.65])box(x-.27,z,.98,end-z,y,.65,trim);
      box(x-.77,end-3,1.8,.6,h*.39,4,cabinetEdge);
    }
  }
  if(name==="84B" || name==="102B"){
    const [x,start,end]=name==="84B"?[59,70.9,124.5]:[60.7,128.1,176.3];
    const door=new THREE.Group(),width=(end-start)/2;
    door.visible=false;group.add(door);
    const frame=new THREE.MeshStandardMaterial({color:0xf2efe6,roughness:.45});
    const metal=new THREE.MeshStandardMaterial({color:0x73797a,metalness:.35});
    const pane=new THREE.MeshPhongMaterial({color:0xb0dae4,opacity:.29,transparent:true,depthWrite:false});
    function part(px,y,z,w,h,d,mat){
      const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
      mesh.position.set(px,y,z);door.add(mesh);
    }
    for(const y of [.5,55.5])part(x,y,(start+end)/2,3.5,1,end-start,frame);
    for(let i=0;i<2;i++){
      const px=x+(i? .75:-.75),z=start+(i+.5)*width;
      part(px,28,z,.25,52,width-.95,pane);
      for(const side of [-1,1])part(px,28,z+side*(width/2-.475),1.25,54,.95,frame);
      for(const y of [1.6,54.4])part(px,y,z,1.25,1.2,width,frame);
      part(px-.8,23,z+(i?-1:1)*(width/2-2),.65,7,.58,metal);
    }
    scene.userData.masterOptionA=door;
  }
  const beforeMovable=group.children.length;
  if(["84A1","102A1","84B","102B","116"].includes(name)){
    const start=group.children.length;
    const head=name==="84A1"?16.5:16, center=name==="84A1"?251:231;
    const linen=material(0xffffff), upholstery=material(0xf3f3f1), oak=material(0xc6a47c);
    linen.emissive.setHex(0xb0b0b0);
    upholstery.emissive.setHex(0x999998);
    const pillowCloth=material(0xfffdf9), seam=material(0xe5e2dc);
    pillowCloth.emissive.setHex(0x92918e);
    seam.emissive.setHex(0x83817e);
    function cushion(x,z,length,width,y,height,radius,finish){
      const outline=new THREE.Shape();
      const a=length/2,b=width/2,r=radius;
      outline.moveTo(-a+r,-b);outline.lineTo(a-r,-b);outline.quadraticCurveTo(a,-b,a,-b+r);
      outline.lineTo(a,b-r);outline.quadraticCurveTo(a,b,a-r,b);outline.lineTo(-a+r,b);
      outline.quadraticCurveTo(-a,b,-a,b-r);outline.lineTo(-a,-b+r);outline.quadraticCurveTo(-a,-b,-a+r,-b);
      const bevel=Math.min(.48,height/4);
      const mesh=new THREE.Mesh(new THREE.ExtrudeGeometry(outline,{depth:height-2*bevel,bevelThickness:bevel,bevelSize:bevel,bevelSegments:3}),finish);
      mesh.rotation.x=-Math.PI/2;mesh.position.set(head+x,y+bevel,center+z);group.add(mesh);
    }
    cushion(31,0,58,42,.5,2,2,upholstery);
    cushion(31,0,59,43,2.5,4.2,2,upholstery);
    cushion(32,0,57,42,6.7,4.4,2,linen);
    cushion(2.6,0,4.2,43.4,1,17,1.4,upholstery);
    for(const z of [-16,-8,0,8,16])cushion(5.1,z,3.2,7.4,7,9.8,1.4,pillowCloth);
    cushion(37,0,43,42,11,1.5,1.5,linen);
    cushion(49,0,10,42.3,12.5,.8,.6,upholstery);
    for(const side of [-1,1]){
      cushion(11,side*10,10.8,17.3,11.0,1.1,3.4,seam);
      oval(head+11,center+side*10,5.9,9.1,12.5,2.4,pillowCloth);
      oval(head+9,center+side*10,3.65,6.25,14.9,1.8,linen);
    }
    const bedFactor=name==="84A1"?1.08:1;
    const standsStart=group.children.length;
    for(const side of [-1,1]){
      const z=center+side*(29+21.7*(bedFactor-1))-5.8;
      box(head+.4,z,11.5,11.6,.55,8.7,oak);
      box(head+11.9,z+.45,.36,10.7,1.4,6.7,material(0xc9bcaa));
      box(head+12.26,z+4.1,.4,3.4,5.9,.4,cabinetEdge);
    }
    // Enlarge the movable set about the headboard, leaving the fixture on the wall.
    const bedSet=new THREE.Group();
    bedSet.position.set(head,0,center);
    const mattressGroup=new THREE.Group();
    for(const part of group.children.slice(start,standsStart)){
      part.position.sub(bedSet.position);
      mattressGroup.add(part);
    }
    mattressGroup.scale.set(bedFactor,1,bedFactor);
    for(const part of group.children.slice(start)){
      part.position.sub(bedSet.position);
      bedSet.add(part);
    }
    bedSet.add(mattressGroup);
    bedSet.scale.setScalar(1.07*(name==="116"?loose116Scale:1));
    group.add(bedSet);

    const lightY=38;
    if(name!=="84A1" && name!=="102A1"){
    const shade=new THREE.Mesh(new THREE.CylinderGeometry(2.15,2.15,.8,40),new THREE.MeshBasicMaterial({color:0xfff2cf}));
    shade.rotation.z=-Math.PI/2;shade.position.set(head+1.05,lightY,center);
    shade.name="master bed centre wall light";group.add(shade);
    const rim=new THREE.Mesh(new THREE.CylinderGeometry(2.35,2.35,.65,40),material(0xb7a68c));
    rim.rotation.z=-Math.PI/2;rim.position.set(head+.55,lightY,center);group.add(rim);
    }
    const glowCanvas=document.createElement("canvas");glowCanvas.width=glowCanvas.height=96;
    const ctx=glowCanvas.getContext("2d"), glow=ctx.createRadialGradient(48,48,0,48,48,48);
    glow.addColorStop(0,"rgba(255,232,180,.72)");glow.addColorStop(.4,"rgba(255,232,180,.32)");glow.addColorStop(1,"rgba(255,232,180,0)");
    ctx.fillStyle=glow;ctx.fillRect(0,0,96,96);
    const halo=new THREE.Mesh(new THREE.PlaneGeometry(19,19),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(glowCanvas),transparent:true,depthWrite:false}));
    halo.rotation.y=Math.PI/2;halo.position.set(head+.20,lightY,center);
    if(name!=="84A1" && name!=="102A1")group.add(halo);
    else for(const side of [-1,1]){
      const z=center+side*(29+21.7*(bedFactor-1))*bedSet.scale.z;
      const lamp=new THREE.Group();
      lamp.position.set(6.15,9.25,(z-center)/bedSet.scale.z);
      bedSet.add(lamp);
      const brass=material(0x967447);
      function turn(top,base,h,y,finish){
        const mesh=new THREE.Mesh(new THREE.CylinderGeometry(top,base,h,40),finish);
        mesh.position.y=y;lamp.add(mesh);
      }
      turn(2.45,2.65,.55,.275,brass);
      turn(.35,.45,5.6,3.35,brass);
      turn(2.65,3.65,4.8,8.25,new THREE.MeshBasicMaterial({color:0xffedc2}));
      turn(2.57,2.57,.08,10.68,new THREE.MeshBasicMaterial({color:0xfff9df}));
      const glow=halo.clone();glow.position.set(head+.20,18.7,z);group.add(glow);
    }
    if(name==="116" || name==="84B" || name==="102B"){
      const mount=new THREE.Group();
      mount.rotation.y=-Math.PI/2;
      if(name==="116"){mount.rotation.y=Math.PI;mount.position.set(435.94,0,221);mount.name="master116";}else if(name==="84B")mount.position.set(108,0,19);
      else mount.position.set(124/unit+34.8*bedSet.scale.x+.04,0,134/unit+.04);
      for(const piece of group.children.slice(start)){
        piece.position.x-=head;piece.position.z-=center;mount.add(piece);
      }
      group.add(mount);
    }
  }
  const tabletop=material(0xf4eee3);
  tabletop.emissive.setHex(0x696459);
  const balconyStudy={
    "116":[327,283,Math.PI/2],"84A1":[136.5,324,-Math.PI/2],"102A1":[131,301,-Math.PI/2],
    "84B":[35,129.85,Math.PI],"102B":[38,182.05,Math.PI]
  }[name];
  if(balconyStudy){
    const first=group.children.length, oak=material(0xc69f72), fabric=material(0xf2e8d8);
    oak.emissive.setHex(0x54412b);fabric.emissive.setHex(0x625b50);
    const rows=6,step=6.3,topShelf=.5+rows*step;
    box(-14,.1,28,.55,0,topShelf+.4,oak,false);
    for(let i=0;i<=rows;i++)box(-14,.1,28,7,.5+i*step,.65,oak,false);
    for(const x of [-14,-5,4,13.4])box(x,.1,.6,7,.5,topShelf-.5,oak,false);
    const covers=bookCoverPalette.map(color=>new THREE.MeshBasicMaterial({color}));
    for(let row=0;row<rows;row++)for(let bay=0;bay<3;bay++){
      const count=3+(row+bay*2)%3;
      for(let j=0;j<count;j++){
        const height=3.8+((bay+j+row)%3)*.65;
        box(-12.8+bay*9+j*1.28,2.6,1.06,3.8,1.15+row*step,height,covers[(bay+j+row)%covers.length],false);
      }
    }
    for(let j=0;j<3;j++)box(4+j*.25,1.3,6,4,topShelf+.65+j*.55,.55,covers[j],false);
    const bookcase=new THREE.Group();
    for(const part of group.children.slice(first))bookcase.add(part);
    const shelfWidth={"116":30,"84A1":42,"102A1":37,"84B":38,"102B":37}[name];
    bookcase.scale.set(shelfWidth/28,1.05,1.24);bookcase.position.z=-.124;group.add(bookcase);
    const paint=color=>new THREE.MeshBasicMaterial({color});
    const cornerX=shelfWidth/2-3.6;
    const lightY=planWallHeight-8;
    box(cornerX-1.05,.08,2.1,.85,lightY-2.4,4.8,paint(0xc1af92),false);
    box(cornerX-.73,.93,1.46,.32,lightY-2,4,paint(0xffebc5),false).name="balcony window corner light";
    const haloCanvas=document.createElement("canvas");haloCanvas.width=haloCanvas.height=64;
    const gc=haloCanvas.getContext("2d"),gradient=gc.createRadialGradient(32,32,0,32,32,32);
    gradient.addColorStop(0,"rgba(255,230,169,.75)");gradient.addColorStop(1,"rgba(255,230,169,0)");
    gc.fillStyle=gradient;gc.fillRect(0,0,64,64);
    const glowPanel=new THREE.Mesh(new THREE.PlaneGeometry(11,6),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(haloCanvas),transparent:true,depthWrite:false}));
    glowPanel.scale.x=.70;glowPanel.position.set(cornerX,lightY,.15);group.add(glowPanel);
    const chairStart=group.children.length;
    // A compact lounge chair on the room side of the balcony.
    for(const x of [.4,10.2])for(const z of [20,29])box(x,z,.85,.85,.1,5.5,oak);
    oval(5.7,25,6.5,6.2,6.0,2.0,fabric);
    oval(5.7,30,6.3,2.0,9.0,4.4,fabric);
    for(const x of [0,11.4])oval(x,25.8,1.6,4.2,8.3,2.1,fabric);
    const chair=new THREE.Group();
    for(const part of group.children.slice(chairStart)){
      part.position.x-=5.7;part.position.z-=25;chair.add(part);
    }
    // Relative to the bookcase, +x points toward the window on all four plans.
    const tableX=4,chairX=name==="116"?0:-12;
    const tableZ={"116":35,"84A1":28,"102A1":27,"84B":25,"102B":22}[name];
    const chairZ=name==="116"?62:tableZ+(name==="102A1"?18:15);
    chair.position.set(chairX,0,chairZ);
    chair.rotation.y=Math.atan2(chairX-tableX,chairZ-tableZ);
    chair.scale.setScalar(name==="116"?1.35*loose116Scale:1.53);group.add(chair);
    const tableScale=name==="84A1" || name==="102A1"?1.25:1;
    for(const [radius,height,y] of [[5.35,.85,.5],[1.12,7.1,4.45],[8.45,.85,8.35]]){
      const disk=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,height,48),tabletop);
      disk.scale.set(tableScale*1.06,1.06,tableScale*1.06);
      disk.position.set(tableX,y*1.06,tableZ);if(name==="116"){disk.scale.multiplyScalar(loose116Scale);disk.position.y*=loose116Scale;}group.add(disk);
    }
    const mount=new THREE.Group();
    mount.position.set(balconyStudy[0],0,balconyStudy[1]);mount.rotation.y=balconyStudy[2];
    for(const part of group.children.slice(first))mount.add(part);
    group.add(mount);if(bright84A||name==="102A1"||name==="84B"||name==="102B")scene.userData.masterBalcony=mount;
  }
  if(!library){
    const firstLivingPart=group.children.length;
    // Local u runs along the window and v runs away from it, towards the kitchen.
    const x=name==="116"?185:name==="84A1"?146:name==="102A1"?138.6:140, z=name==="116"?295:name==="84A1"?340:name==="102A1"?311.35:314;
    const isBType=name.endsWith("B");
    const span=isBType?51:69, length=name==="116"?(z-190.5)/loose116Scale:isBType?110:(name==="84A1"?120:name==="102A1"?112:115), depth=22.5;
    const fabric=material(0xf5f2eb), cushionFabric=material(0xfbf9f3);
    fabric.emissive.setHex(0x898680);
    cushionFabric.emissive.setHex(0x929089);
    function sofaPart(points,y,height,radius,finish){
      const shape=new THREE.Shape();
      for(let i=0;i<points.length;i++){
        const [u,v]=points[i],prev=points[(i+points.length-1)%points.length],next=points[(i+1)%points.length];
        const a=[u+Math.sign(prev[0]-u)*radius,v+Math.sign(prev[1]-v)*radius];
        const b=[u+Math.sign(next[0]-u)*radius,v+Math.sign(next[1]-v)*radius];
        if(i===0)shape.moveTo(...a);else shape.lineTo(...a);
        shape.quadraticCurveTo(u,v,...b);
      }
      shape.closePath();
      const mesh=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth:height,bevelEnabled:true,bevelThickness:.42,bevelSize:.42,bevelSegments:3}),finish);
      mesh.rotation.x=-Math.PI/2;mesh.position.set(x,y,z);group.add(mesh);
      mesh.name="거실 ㄱ자 소파";
    }
    const outline=[[0,0],[span,0],[span,depth],[depth,depth],[depth,length],[0,length]];
    function paddedRect(u,v,width,depth,y,height,radius,finish){
      sofaPart([[u,v],[u+width,v],[u+width,v+depth],[u,v+depth]],y,height,radius,finish);
    }
    const plinth=material(0x393733), backFabric=material(0xf0ede5);
    backFabric.emissive.setHex(0x827f78);
    sofaPart([[1,1],[span-1,1],[span-1,depth-1],[depth-1,depth-1],[depth-1,length-1],[1,length-1]],.65,1.45,2,plinth);
    sofaPart(outline,2.35,3.65,2.4,fabric);
    // Each cushion has its own bevel and a narrow reveal between modules.
    const corner=23.5, arm=4.3, gap=1.2, back=4.5;
    const longCount=name==="116"?5:isBType?3:4;
    const shortBay=(span-arm-corner)/2, longBay=(length-arm-corner)/longCount;
    paddedRect(back+.6,back+.6,corner-back-gap,corner-back-gap,6.55,3.55,2,cushionFabric);
    for(let i=0;i<2;i++)
      paddedRect(corner+i*shortBay+gap/2,back+.6,shortBay-gap,depth-back-.8,6.55,3.55,2,cushionFabric);
    for(let i=0;i<longCount;i++)
      paddedRect(back+.6,corner+i*longBay+gap/2,depth-back-.8,longBay-gap,6.55,3.55,2,cushionFabric);
    for(const [start,end] of [[0,corner],[corner,corner+shortBay],[corner+shortBay,span-arm]])
      paddedRect(start+.52,.35,end-start-1.04,back,6.35,10.25,1.2,backFabric);
    for(const [start,end] of [[back+.9,corner],...Array.from({length:longCount},(_,i)=>[corner+i*longBay,corner+(i+1)*longBay])])
      paddedRect(.35,start+.52,back,end-start-1.04,6.35,10.25,1.2,backFabric);
    paddedRect(span-arm,0,arm,depth,6.35,7.15,1.4,fabric);
    paddedRect(0,length-arm,depth,arm,6.35,7.15,1.4,fabric);
    if(name==="116"){
      // Keep the sectional against both walls while shrinking the cushions and frame together.
      for(const part of group.children.slice(firstLivingPart))part.scale.multiplyScalar(loose116Scale);
    }
    const cx=x+51,cz=z-53;
    for(const [radius,y,height] of [[8,.42,1.2],[5,1.62,7],[16,8.62,1.1]]){
      const piece=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,height,64),tabletop);
      piece.scale.setScalar(1.07);piece.position.set(cx,(y+height/2)*1.07,cz);if(name==="116"){piece.scale.multiplyScalar(loose116Scale);piece.position.y*=loose116Scale;}piece.name="거실 원탁";group.add(piece);
    }
    if(name==="84B" || name==="102B"){
      // The B living room has its window on the west and TV on the north wall.
      const seating=new THREE.Group();
      for(const part of group.children.slice(firstLivingPart)){
        part.position.x-=x;
        part.position.z-=z;
        seating.add(part);
      }
      seating.scale.z=-1;
      seating.rotation.y=Math.PI/2;
      seating.position.set(name==="84B"?24:28,0,name==="84B"?273:335);
      group.add(seating);
    }
    const [wallX,wallZ]={
      "116":[193,295.7],"84A1":[152,337.05],"102A1":[149,312.05],"84B":[135.9,262],"102B":[139.6,323]
    }[name];
    const lamp=new THREE.Group();
    lamp.name="거실 벽등";
    lamp.position.set(wallX,30,wallZ);
    lamp.rotation.y=isBType?-Math.PI/2:Math.PI;
    group.add(lamp);
    const brass=new THREE.Mesh(new THREE.CylinderGeometry(2.55,2.55,.68,48),material(0xbfaa87));
    brass.rotation.x=Math.PI/2;brass.position.z=.37;lamp.add(brass);
    const diffuser=new THREE.Mesh(new THREE.SphereGeometry(2.31,40,20),new THREE.MeshBasicMaterial({color:0xfff0cd}));
    diffuser.scale.z=.42;diffuser.position.z=.72;lamp.add(diffuser);
    const tile=document.createElement("canvas");tile.width=tile.height=128;
    const paint=tile.getContext("2d"),wash=paint.createRadialGradient(64,64,0,64,64,64);
    wash.addColorStop(0,"rgba(255,223,154,.82)");
    wash.addColorStop(.32,"rgba(255,224,161,.48)");
    wash.addColorStop(.68,"rgba(255,231,181,.16)");
    wash.addColorStop(1,"rgba(255,236,197,0)");
    paint.fillStyle=wash;paint.fillRect(0,0,128,128);
    const halo=new THREE.Mesh(new THREE.PlaneGeometry(20,19),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(tile),transparent:true,depthWrite:false}));
    if(name==="84A1")halo.scale.x=.74;
    halo.position.z=.16;halo.name="거실 벽면 빛 번짐";lamp.add(halo);
  }
  scene.userData.furnished=group.children.slice(beforeMovable);
  if((bright84A||name==="102A1")&&!library){
    const utilityStart=group.children.length
    const shell=material(0xf2f0ea), graphite=material(0x292f34)
    const nickel=new THREE.MeshStandardMaterial({color:0xa5abb0,metalness:.45,roughness:.32})
    const smoked=new THREE.MeshPhongMaterial({color:0x152e3c,specular:0xb5d4ed,shininess:65})
    const led=new THREE.MeshBasicMaterial({color:0xb0e3f5})
    function slab(x,z,w,d,y,h,m){return box(x,z,w,d,y,h,m,false)}
    function disc(x,y,z,r,depth,m){
      const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,depth,48),m)
      o.rotation.z=Math.PI/2;o.position.set(x,y,z);group.add(o)
    }
    // Stacked front loaders face the open aisle.
    for(let i=0;i<2;i++){
      const base=.42+i*24.65
      slab(87,48,23.8,23.8,base,24.35,shell).name=i?'Dryer':'Washer'
      slab(110.81,48.25,.24,23.3,base+20,3.8,graphite)
      disc(111.21,base+21.9,59.9,1.43,.6,nickel)
      disc(111.55,base+21.9,59.9,1.14,.12,graphite)
      for(let k=0;k<4;k++)slab(111.07,51+k*.84,.1,.47,base+21.6,.7,led)
      disc(111.05,base+10.7,59.9,8.55,.55,nickel)
      disc(111.43,base+10.7,59.9,8.13,.5,graphite)
      disc(111.72,base+10.7,59.9,6.62,.18,smoked)
      const glint=new THREE.Mesh(new THREE.TorusGeometry(5.85,.12,6,28,1.25),nickel)
      glint.rotation.y=Math.PI/2;glint.position.set(111.85,base+10.7,59.9);group.add(glint)
      slab(110.87,65,.15,4,base+1.5,2.5,trim)
    }
    slab(87.1,48.1,23.6,23.6,24.78,.28,graphite)
    const height=planWallHeight-.1
    // Flush end units on the window wall only.
    for(const x of [86.5,145.15]){
      slab(x,13.7,17.15,12,.2,height-.2,cabinetEdge)
      for(const [y,h] of [[.55,39],[39.75,19.95]]){
        slab(x+.1,25.7,16.95,.4,y,h,cabinetIvory)
        slab(x+7,26.1,3,.33,y+(y<1?36:2),.3,bronze)
      }
    }
    // The worktop stops just under the window sill.
    slab(103.8,16.55,41.25,9,.2,14.6,cabinetEdge)
    for(let j=0;j<4;j++){
      const x=103.9+j*10.27
      slab(x,25.55,10.1,.43,.75,13.95,cabinetIvory)
      slab(x+3.6,26,3,.33,13.45,.3,bronze)
    }
    slab(103.8,16.55,41.25,9.95,14.8,.9,stone)
    if(name==="102A1"){const m=new THREE.Group();m.add(...group.children.slice(utilityStart));m.scale.set(.92,1,.92);m.position.set(3,0,1);group.add(m);m.name="102A laundry";scene.userData.furnished.push(m)}
  }
  const windowPane=new THREE.MeshPhongMaterial({color:0xe3eff2,emissive:0xb1bec2,specular:0xe8f4f8,shininess:75,transparent:true,opacity:.68,depthWrite:false});
  const rear84Walls=bright84A||name==="102A1"?new THREE.MeshBasicMaterial({color:new THREE.Color(0xd6d4cd).multiplyScalar(.90**2.2)}):null
  const rear84Spans={31:[30,64.5],104:[104,145],193:[192,233],287:[286,320.5]}
  for(const [x,z,r,b,room] of spec.windows){
    const [windowLeft,windowRight]=bright84A&&rear84Spans[x]||[x,r]
    const horizontal=z===b, len=horizontal?windowRight-windowLeft:b-z;
    function rail(offset,length,y,height,thickness,mat){
      box(horizontal?windowLeft+offset:x-thickness/2,horizontal?z-thickness/2:z+offset,horizontal?length:thickness,horizontal?thickness:length,y,height,mat);
    }
    const raisedSill=(name==="116" && [163,240.5,427].includes(x))||(bright84A && x===287 && z===50)||(name==="102A1" && x===284 && z===10);
    const solidBase=name==="102A1"&&z===10||bright84A&&rear84Spans[x]&&(z===10||z===50)
    const sill=solidBase?(x===31?17:16):raisedSill?13:5;
    if(solidBase){
      const [left,right]=name==="102A1"?[x,r]:rear84Spans[x]
      box(left,z===50?44.5:6.5,right-left,10,0,sill,rear84Walls,false)
    }else rail(0,len,0,sill,4,stone)
    rail(0,len,sill,1,2.7,trim);
    const top=ceilingHeight;
    const paneBase=sill+1,paneHeight=top-1-paneBase;
    const divisions=room==="living"?[.28,.72]:[.5];
    const posts=[0,...divisions.map(fraction=>len*fraction-.5),len-1];
    for(let i=1;i<posts.length;i++){
      const start=posts[i-1]+1;
      rail(start,posts[i]-start,paneBase,paneHeight,.36,windowPane);
    }
    rail(0,len,top-1,1,2.7,trim);
    for(const offset of posts)rail(offset,1,paneBase,paneHeight,2.4,trim);
  }
}






