/* Shared orthographic projection for the field guide, play view and map labels.
   Three.js can render the same vertex-coloured meshes as the offline renderer. */
"use strict";
const AtlasRenderer=(() => {
  let three=null;
  const meshCache=new WeakMap();
  const view=(x,z,y,scale,angle=.60,tilt=.55)=>({x,z,y,scale,angle,tilt});
  function axes(v){
    const a=Math.sin(v.angle),b=Math.cos(v.angle),s=Math.sin(v.tilt),c=Math.cos(v.tilt);
    return [[b,0,-a],[-a*s,c,-b*s],[a*c,s,b*c]];
  }
  function project(v,w,h,x,y,z){
    const [r,u]=axes(v),dx=x-v.x,dy=y-v.y,dz=z-v.z;
    return [w/2+(r[0]*dx+r[2]*dz)*v.scale,h/2-(u[0]*dx+u[1]*dy+u[2]*dz)*v.scale];
  }
  function useThree(){
    if(!window.THREE||three)return;
    try{
      const T=window.THREE, renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
      if("outputColorSpace" in renderer)renderer.outputColorSpace=T.LinearSRGBColorSpace;
      renderer.autoClear=false;renderer.setClearColor(0,0);
      const material=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false});
      three={T,renderer,camera:new T.OrthographicCamera(-1,1,1,-1,.1,800),scene:new T.Scene(),material};
    }catch(e){console.warn("Three.js 初始化",e.message);}
  }
  function threeDraw(w,h,v,items){
    const {T,renderer,camera,scene,material}=three;
    if(renderer.domElement.width!==w||renderer.domElement.height!==h)renderer.setSize(w,h,false);
    camera.left=-w/(2*v.scale);camera.right=-camera.left;camera.top=h/(2*v.scale);camera.bottom=-camera.top;
    const dir=axes(v)[2];camera.position.set(v.x+dir[0]*350,v.y+dir[1]*350,v.z+dir[2]*350);
    camera.lookAt(v.x,v.y,v.z);camera.updateProjectionMatrix();renderer.clear();
    for(const item of items){
      let mesh=meshCache.get(item.data);
      if(!mesh){
        const geometry=new T.BufferGeometry(),inter=new T.InterleavedBuffer(item.data,6);
        geometry.setAttribute("position",new T.InterleavedBufferAttribute(inter,3,0));
        geometry.setAttribute("color",new T.InterleavedBufferAttribute(inter,3,3));
        mesh=new T.Mesh(geometry,material);mesh.frustumCulled=false;meshCache.set(item.data,mesh);
      }
      mesh.position.set(item.x||0,item.y||0,item.z||0);mesh.rotation.y=item.turn||0;
      if(item.overlay)renderer.clearDepth();
      scene.add(mesh);renderer.render(scene,camera);scene.remove(mesh);
    }
    return renderer.domElement;
  }
  // Triangle rasterizer for browsers without hardware or software WebGL.
  // A depth buffer keeps windows, roof lines and overlapping buildings in order.
  function rasterize(w,h,v,items,pixels,depth){
    const [right,up,forward]=axes(v),px=new Float64Array(3),py=new Float64Array(3),pz=new Float64Array(3);
    for(const {data,x=0,y=0,z=0,turn=0,overlay} of items){
      if(overlay)depth.fill(-Infinity);
      const co=Math.cos(turn),si=Math.sin(turn);
      for(let n=0;n<data.length;n+=18){
        for(let i=0;i<3;i++){
          const j=n+i*6,dx=data[j]*co+data[j+2]*si+x-v.x,dy=data[j+1]+y-v.y,dz=-data[j]*si+data[j+2]*co+z-v.z;
          px[i]=w/2+(right[0]*dx+right[2]*dz)*v.scale;py[i]=h/2-(up[0]*dx+up[1]*dy+up[2]*dz)*v.scale;
          pz[i]=forward[0]*dx+forward[1]*dy+forward[2]*dz;
        }
        const x0=Math.max(0,Math.ceil(Math.min(...px)-.5)),x1=Math.min(w-1,Math.floor(Math.max(...px)-.5));
        const y0=Math.max(0,Math.ceil(Math.min(...py)-.5)),y1=Math.min(h-1,Math.floor(Math.max(...py)-.5));
        if(x0>x1||y0>y1)continue;
        const ax=px[1]-px[0],ay=py[1]-py[0],bx=px[2]-px[0],by=py[2]-py[0],det=ax*by-ay*bx;
        if(Math.abs(det)<1e-6)continue;
        const rgba=(255<<24)|(Math.round(data[n+5]*255)<<16)|(Math.round(data[n+4]*255)<<8)|Math.round(data[n+3]*255);
        for(let yy=y0;yy<=y1;yy++){
          const dy=yy+.5-py[0];
          for(let xx=x0;xx<=x1;xx++){
            const dx=xx+.5-px[0],a=(dx*by-dy*bx)/det,b=(ax*dy-ay*dx)/det;
            if(a<-.00001||b<-.00001||a+b>1.00001)continue;
            const zz=pz[0]+a*(pz[1]-pz[0])+b*(pz[2]-pz[0]),idx=yy*w+xx;
            if(zz>=depth[idx]){depth[idx]=zz;pixels[idx]=rgba;}
          }
        }
      }
    }
  }
  const backdrops=new WeakMap();
  function software(ctx,w,h,v,items,moving){
    if(!moving){
      const img=ctx.createImageData(w,h),depth=new Float32Array(w*h);
      depth.fill(-Infinity);rasterize(w,h,v,items,new Uint32Array(img.data.buffer),depth);ctx.putImageData(img,0,0);return;
    }
    // Reuse the static colour AND depth when the player is watching people pass.
    let cache=backdrops.get(ctx);
    if(!cache||cache.image.width!==w||cache.image.height!==h){
      const image=ctx.createImageData(w,h);
      cache={image,pixels:new Uint32Array(image.data.buffer),base:new Uint32Array(w*h),
        depth:new Float32Array(w*h),baseDepth:new Float32Array(w*h),meshes:[]};backdrops.set(ctx,cache);
    }
    const viewKey=[v.x,v.y,v.z,v.scale,v.angle,v.tilt].join(",");
    if(cache.viewKey!==viewKey||items.length!==cache.meshes.length||items.some((item,i)=>cache.meshes[i]!==item.data)){
      cache.base.fill(0);cache.baseDepth.fill(-Infinity);
      rasterize(w,h,v,items,cache.base,cache.baseDepth);
      cache.viewKey=viewKey;cache.meshes=items.map(item=>item.data);
    }
    cache.pixels.set(cache.base);cache.depth.set(cache.baseDepth);
    rasterize(w,h,v,moving,cache.pixels,cache.depth);ctx.putImageData(cache.image,0,0);
  }
  function paint(canvas,v,items,ratio=1,moving=null){
    const w=Math.max(1,Math.round(canvas.clientWidth*ratio)),h=Math.max(1,Math.round(canvas.clientHeight*ratio));
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
    const ctx=canvas.getContext("2d");ctx.clearRect(0,0,w,h);
    const pv={...v,scale:v.scale*ratio};
    if(three){ctx.drawImage(threeDraw(w,h,pv,moving?items.concat(moving):items),0,0);}
    else software(ctx,w,h,pv,items,moving);
    return ctx;
  }
  useThree();
  return {view,project,paint,get accelerated(){return Boolean(three);}};
})();

