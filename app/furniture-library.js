const feelFurnitureNames={"wall-tv":"벽걸이 대형 TV","floor-lamp":"스탠드 조명","wall-lamp":"벽 조명","study-shelf":"발코니 서재 책장","study-shelf-long":"발코니 서재 긴 책장","prince-art":"\uc5b4\ub9b0 \uc655\uc790","starry-art":"\ubcc4\uc774 \ube5b\ub098\ub294 \ubc24","living-art":"거실 그림","balcony-art":"발코니 서재 그림","sofa1": "1인 소파", "sofa2": "2인 소파", "sofa3": "3인 소파", "dining": "4인용 식탁", "dining6": "6인용 식탁", "master": "안방 침대", "single": "작은방 침대", "desk": "책상·의자 세트", "crib": "아기침대", "nursery": "아기방 소파", "nursery-storage": "아기방 수납장", "round-s": "원탁 소", "round-m": "원탁 중", "round-l": "원탁 대", "balcony-chair": "발코니 의자", "balcony-table": "발코니 원탁"};
function feelLayoutKey(type){return "ipark34.layout.B.v1."+type}
function feelBasicPart(part){
  if(/^84[BＣC] 가구/.test(part.name))return /드레스룸 밝은 아이보리 수납장|안방문|팬트리 수납장|팬트리 유리문|시계함/.test(part.name);
  return !/^84C .*식탁|^84C 거실 원탁/.test(part.name);
}
const bookCoverPalette=[0xfff3d6,0xbfe5df,0xffd3ba,0xc8def7,0xf8e39f,0xf3d3df];
function makeFurnitureLibrary(T){
const cache=new Map(),materials=new Map();
function weave(kind){
  const c=document.createElement('canvas');c.width=c.height=128;
  const ctx=c.getContext('2d'),im=ctx.createImageData(128,128);
  for(let y=0;y<128;y++)for(let x=0;x<128;x++){
    const n=((x*23+y*37+x*y*13)%29)/29;
    const g=kind==='oak'?229+10*Math.sin(x*.32+2*Math.sin(y*.07))+4*n:237+5*Math.cos(x*Math.PI/2)+5*Math.sin(y*Math.PI/2)+5*n;
    im.data.set([g,g,g,255],(y*128+x)*4);
  }
  ctx.putImageData(im,0,0);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(4,4);t.colorSpace=T.SRGBColorSpace;return t;
}
const artworkMaps=new Map();
async function prepareArtwork(parts){
  await Promise.all(parts.filter(p=>p.artImage).map(async p=>{
    if(artworkMaps.has(p.artImage))return;
    const image=new Image();image.src=p.artImage.replace(/^[/]/,"");await image.decode();
    const pixels=document.createElement("canvas");pixels.width=image.naturalWidth;pixels.height=image.naturalHeight;
    pixels.getContext("2d").drawImage(image,0,0);
    const t=new T.CanvasTexture(pixels);t.colorSpace=T.SRGBColorSpace;artworkMaps.set(p.artImage,t);
  }));return parts;
}
async function jsonGz(url){
  const r=await (typeof planFetch==="function"?planFetch(url):fetch(url));if(!r.ok)throw Error(url);
  const bytes=await r.arrayBuffer();if(new Uint8Array(bytes)[0]!==31)return JSON.parse(new TextDecoder().decode(bytes));
  return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
}
function source(k){
  if(!cache.has(k))cache.set(k,(async()=>{
    return jsonGz('interior-room/'+k+'.model.gz').then(prepareArtwork);
  })().catch(e=>{cache.delete(k);cache.delete("suite");throw e}));return cache.get(k);
}
function arr(s,C){return new C(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer)}
function mesh(p){
  const g=new T.BufferGeometry(),attr=(s,C,n,div)=>new T.BufferAttribute(Float32Array.from(arr(s,C),v=>v/div),n);
  g.setAttribute('position',attr(p.position,Int16Array,3,1000));g.setAttribute('normal',attr(p.normal,Int8Array,3,127));g.setIndex(new T.BufferAttribute(arr(p.index,p.wide?Uint32Array:Uint16Array),1));
  if(p.detailUv)g.setAttribute('uv',attr(p.detailUv,Int16Array,2,512));
  if(p.lightFace){
    const light=new T.MeshStandardMaterial({color:0xffefd2,emissive:0xffcc83,emissiveIntensity:.7,roughness:.82});
    return new T.Mesh(g,light);
  }
  if(p.artImage){
    g.setAttribute("uv",new T.BufferAttribute(Float32Array.from(p.uv),2));
    const material=new T.MeshBasicMaterial({map:artworkMaps.get(p.artImage),side:T.DoubleSide,toneMapped:false});
    return new T.Mesh(g,material);
  }
  const kind=p.furnishingFinish,metal=/브라스|금속/.test(p.name),id=[p.rgba,kind,metal,!!p.detailUv].join('/');
  if(!materials.has(id)){const mat=new T.MeshStandardMaterial({color:new T.Color(...p.rgba.slice(0,3)),roughness:metal?.34:kind==='oak'?.55:.84,metalness:metal?.55:0});
    if(p.detailUv&&kind){mat.map=weave(kind);mat.bumpMap=mat.map;mat.bumpScale=kind==='oak'?.0012:.002}
    materials.set(id,mat);}
  const m=new T.Mesh(g,materials.get(id));m.castShadow=m.receiveShadow=true;return m;
}

return async function build(k){
const list=await source(k==='dining6'?'dining':k.startsWith('round-')?'round':k);
    const next=new T.Group();for(const [index,p] of list.entries()){
      const m=mesh(p);m.name=p.name;
      const study=k==='study-shelf'||k==='study-shelf-long';
      if((k==='desk' && /선반 책$/.test(p.name)) || (study && ((index>=3 && index<=36)||index>=40))){
        const number=study && index>=7 && index<=36?Math.floor((index-7)/6):index;
        const color=/속지/.test(p.name)?0xfffbef:/책등 띠/.test(p.name)?0xdcb67e:bookCoverPalette[number%bookCoverPalette.length];
        m.material=new T.MeshBasicMaterial({color});
      }
      if(k==='dining6'){
        const pos=m.geometry.attributes.position,center=(466.5-342)*.016;
        const chair=/의자 (\d)/.exec(p.name);m.geometry.computeBoundingBox();const x=m.geometry.boundingBox.getCenter(new T.Vector3()).x;
        if(chair){const side=Number(chair[1])<3?-1:1;m.position.x=side*.296;
          if(side<0){const middle=m.clone();middle.position.x=center-x;next.add(middle)}}
        else if(p.name.includes('상판')){for(let i=0;i<pos.count;i++)pos.setX(i,center+(pos.getX(i)-center)*1.5);m.geometry.computeBoundingBox()}
        else m.position.x=x<center?-.296:.296;
      }next.add(m);
    }
    const box=new T.Box3().setFromObject(next,true),ctr=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3());
    const factor={'wall-tv':1.3,'round-s':.75,'round-l':1.3}[k]||1;next.scale.setScalar(factor);next.position.set(-ctr.x*factor,((k.endsWith("-art")||k==="wall-tv"||k==="wall-lamp")?0:-box.min.y*factor)+.002,-ctr.z*factor);

next.updateMatrixWorld(true);
return next.children.map(m=>{
 const copy=new T.Mesh(m.geometry.clone().applyMatrix4(m.matrixWorld),m.material);copy.name=m.name;return copy;
}).map((copy,i,all)=>{if(i===all.length-1)for(const geometry of new Set(next.children.map(m=>m.geometry)))geometry.dispose();return copy});
};}
