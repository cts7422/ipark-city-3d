// Orthographic software rasterizer for PCs that cannot create a WebGL context.
function createPlanSoftwareRenderer(canvas) {
  const context = canvas.getContext("2d", {alpha:false});
  if (!context) throw Error("Canvas 2D unavailable");
  const cache = new WeakMap();
  let pixels, depth;
  // Bake the floor shader once in plan coordinates so veins stay fixed during rotation.
  const marbleSize=1024;
  let marble;
  function marbleTexture(){
    if(marble)return marble;
    marble=new Uint32Array(marbleSize*marbleSize);
    const fract=x=>x-Math.floor(x);
    const hash=(x,y)=>fract(Math.sin(x*127.1+y*311.7)*43758.5453);
    function cloud(x,y){
      const i=Math.floor(x),j=Math.floor(y),fx=fract(x),fy=fract(y);
      const u=fx*fx*(3-2*fx),v=fy*fy*(3-2*fy);
      return (hash(i,j)*(1-u)+hash(i+1,j)*u)*(1-v)+(hash(i,j+1)*(1-u)+hash(i+1,j+1)*u)*v;
    }
    for(let j=0;j<marbleSize;j++)for(let i=0;i<marbleSize;i++){
      const x=i/marbleSize*8,y=j/marbleSize*8,a=Math.floor(x/1.8),b=Math.floor(y/1.1);
      const sx=x+7*hash(a,b),sy=y+7*hash(a+13,b+13);
      const warp=cloud(sx*.9,sy*.9)+.30*cloud(sx*2.8,sy*2.8)+.09*cloud(sx*8,sy*8);
      const vein=Math.max(0,1-Math.abs(Math.sin(sx*2.1+sy*2.8+warp*3.8))/.16);
      const shade=Math.round(vein*10+3*(.5-cloud(sx*2,sy*2))+(fract(x/1.8)<.004||fract(y/1.1)<.006?4:0));
      marble[j*marbleSize+i]=(0xff000000|((223-shade)<<16)|((231-shade)<<8)|(236-shade));
    }
    return marble;
  }
  function collect(scene) {
    scene.updateMatrixWorld(true);
    const objects = [];
    const sun = new THREE.Vector3(-2,4,1).normalize();
    scene.traverseVisible(mesh => {
      if (!mesh.isMesh) return;
      const geometry=mesh.geometry, pos=geometry.attributes.position;
      const world=new Float32Array(pos.count*3), v=new THREE.Vector3();
      for(let i=0;i<pos.count;i++) v.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld).toArray(world,i*3);
      const indices=geometry.index?.array, faces=[];
      const groups=Array.isArray(mesh.material)?geometry.groups:[{start:0,count:indices?.length??pos.count}];
      const normal=new THREE.Vector3(), edge=new THREE.Vector3(), origin=new THREE.Vector3();
      for(const group of groups){
        const material=Array.isArray(mesh.material)?mesh.material[group.materialIndex]:mesh.material;
        if(!material || !material.visible || material.opacity<.12)continue;
        const tint=material.color || new THREE.Color(0xc3cbca);
        for(let j=group.start;j<group.start+group.count;j+=3){
          const a=(indices?indices[j]:j)*3,b=(indices?indices[j+1]:j+1)*3,c=(indices?indices[j+2]:j+2)*3;
          origin.fromArray(world,a);normal.fromArray(world,b).sub(origin).cross(edge.fromArray(world,c).sub(origin)).normalize();
          const light=material.isMeshBasicMaterial?1:.74+.32*Math.max(0,normal.dot(sun));
          const color=tint.clone().multiplyScalar(light);
          if(material.vertexColors && geometry.attributes.color)color.multiply(new THREE.Color().fromBufferAttribute(geometry.attributes.color,a/3));
          if(material.transparent)color.lerp(new THREE.Color(0xe6eff0),.55);
          faces.push([a,b,c,color.getHex(),material.side===THREE.DoubleSide]);
        }
      }
      const isFloor=!!mesh.material?.uniforms?.aspect;
      const uv=isFloor?geometry.attributes.uv:null;
      objects.push({world,screen:new Float32Array(world.length),faces,uv,aspect:mesh.material?.uniforms?.aspect?.value});
    });
    cache.set(scene,objects);return objects;
  }
  return function render(scene,camera){
    if(scene.userData.layoutDirty){cache.delete(scene);scene.userData.layoutDirty=false}
    const w=canvas.width,h=canvas.height;
    if(!pixels || pixels.width!==w || pixels.height!==h){pixels=context.createImageData(w,h);depth=new Float32Array(w*h)}
    const out=new Uint32Array(pixels.data.buffer);
    out.fill(0xffe7eef1);depth.fill(Infinity);
    const m=new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).elements;
    for(const {world,screen,faces,uv,aspect} of cache.get(scene)||collect(scene)){
      for(let i=0;i<world.length;i+=3){
        const x=world[i],y=world[i+1],z=world[i+2];
        screen[i]=(1+m[0]*x+m[4]*y+m[8]*z+m[12])*w/2;
        screen[i+1]=(1-m[1]*x-m[5]*y-m[9]*z-m[13])*h/2;
        screen[i+2]=m[2]*x+m[6]*y+m[10]*z+m[14];
      }
      for(const [a,b,c,rgb,doubleSide] of faces){
        const x=screen[a],y=screen[a+1],bx=screen[b]-x,by=screen[b+1]-y,cx=screen[c]-x,cy=screen[c+1]-y;
        const area=bx*cy-by*cx;
        if(Math.abs(area)<.01 || (!doubleSide && area>0))continue;
        const left=Math.max(0,Math.floor(Math.min(x,x+bx,x+cx))),right=Math.min(w-1,Math.ceil(Math.max(x,x+bx,x+cx)));
        const top=Math.max(0,Math.floor(Math.min(y,y+by,y+cy))),bottom=Math.min(h-1,Math.ceil(Math.max(y,y+by,y+cy)));
        const color=0xff000000|((rgb&255)<<16)|(rgb&65280)|(rgb>>16);
        const tex=uv?marbleTexture():null;
        const ax=uv?uv.getX(a/3)*aspect:0,ay=uv?uv.getY(a/3):0;
        const du=uv?uv.getX(b/3)*aspect-ax:0,dv=uv?uv.getX(c/3)*aspect-ax:0;
        const eu=uv?uv.getY(b/3)-ay:0,ev=uv?uv.getY(c/3)-ay:0;
        for(let row=top;row<=bottom;row++){
          let u=((left+.5-x)*cy-(row+.5-y)*cx)/area,v=(bx*(row+.5-y)-by*(left+.5-x))/area;
          for(let col=left;col<=right;col++,u+=cy/area,v-=by/area){
            if(u<0 || v<0 || u+v>1)continue;
            const z=screen[a+2]+u*(screen[b+2]-screen[a+2])+v*(screen[c+2]-screen[a+2]),k=row*w+col;
            if(z<=depth[k]){depth[k]=z;
              out[k]=tex?tex[((Math.floor((ay+u*eu+v*ev)*marbleSize)&1023)*marbleSize)+(Math.floor((ax+u*du+v*dv)*marbleSize)&1023)]:color}
          }
        }
      }
    }
    context.putImageData(pixels,0,0);
  };
}
