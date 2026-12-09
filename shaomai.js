"use strict";
const Shaomai=(()=>{
  const white="#f2efe3",tabby="#8b7964",stripe="#473f37",patch="#65594d";
  function figure(stride,sitting=false){
    const m=new Campus.Model(),bob=.027*Math.abs(stride);
    // Local -Z faces the player's camera in the portrait. Fur colours follow
    // the surface of the mesh so the white bib and saddle read from either side.
    function oval(x,y,z,rx,ry,rz,color){
      const cols=14,rows=8;
      function point(i,j){
        const a=(i+.5)*Math.PI*2/cols,b=j*Math.PI/rows-Math.PI/2;
        return [x+rx*Math.cos(b)*Math.cos(a),y+ry*Math.sin(b),z+rz*Math.cos(b)*Math.sin(a)];
      }
      for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
        const a=(i+1)*Math.PI*2/cols,b=(j+.5)*Math.PI/rows-Math.PI/2;
        const nx=Math.cos(b)*Math.cos(a),ny=Math.sin(b),nz=Math.cos(b)*Math.sin(a);
        const fur=typeof color==="function"?color(nx,ny,nz):color;
        m.face([point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1)],fur,.92+.09*ny-.05*nx-.03*nz);
      }
    }
    function tube(a,b,r,end,c){
      const va=new THREE.Vector3(...a),vb=new THREE.Vector3(...b),axis=vb.clone().sub(va).normalize();
      const u=new THREE.Vector3(1,0,0).cross(axis).normalize(),v=axis.clone().cross(u);
      const ring=(p,r)=>Array.from({length:8},(_,i)=>p.clone().addScaledVector(u,r*Math.cos(i*Math.PI/4)).addScaledVector(v,r*Math.sin(i*Math.PI/4)).toArray());
      const lo=ring(va,r),hi=ring(vb,end);
      for(let i=0;i<8;i++){const j=(i+1)%8;m.face([lo[i],lo[j],hi[j],hi[i]],c,.93+.07*Math.sin(i*Math.PI/4));}m.face(hi,c);
    }
    m.cylinder(0,.17,0,.32,.63,.008,"#a5a28c",12);
    const hipZ=sitting?.26:.39,headZ=sitting?-.30:-.55,headY=(sitting?1.13:1.025)+bob;
    for(const s of [-1,1]){
      for(const rear of [false,true]){
        const z=rear?hipZ:headZ+.13,leg=s*stride*(rear?-1:1),paw=z-(sitting&&rear?.15:0)+leg*.16;
        const x=s*(rear?.163:.135),rootY=rear&&sitting?.55:.67+bob;
        tube([x,rootY,z],[x,.41,paw+.045],rear?.139:.091,.074,rear?patch:white);
        tube([x,.415,paw+.045],[x,.239,paw],.075,.066,white);
        oval(x,.236,paw-.047,.085,.068,.12,white);
      }
    }
    const coat=(nx,ny,nz)=>{
      if(ny<-.20||nz<-.62||ny<.30&&nx>.6&&nz<.18)return white;
      return Math.cos(14*nz+nx*.9)>.40?(ny>.6?stripe:patch):tabby;
    };
    oval(0,(sitting?.54:.68)+bob,.065,.267,sitting?.35:.275,sitting?.40:.56,coat);
    oval(0,(sitting?.78:.74)+bob,headZ+.11,.245,sitting?.38:.28,.23,white);
    const tail=sitting?[[0,.45,.39],[.15,.36,.59],[.32,.23,.56],[.38,.22,.34],[.34,.23,.12]]:
      [[0,.68+bob,.47],[.04,.78+bob,.72],[.075+.04*stride,.97,.86],[.095+.06*stride,1.16,.88],[.045+.08*stride,1.27,.80]];
    for(let i=0;i<tail.length-1;i++){
      const a=tail[i],b=tail[i+1],mid=a.map((n,j)=>n+(b[j]-n)*.52),r=.078-i*.01;
      tube(a,mid,r,r-.005,i===0?patch:tabby);tube(mid,b,r-.005,r-.01,stripe);
    }
    const h=headY,z=headZ;
    oval(0,h,z,.281,.245,.23,(nx,ny,nz)=>{
      if(ny<-.38||nz<-.55&&Math.abs(nx)<.21-.07*ny)return white;
      if(ny>.1&&Math.abs(nx)<.67&&Math.cos(nx*19+ny*2)>.27)return stripe;
      if(Math.abs(nx)>.55&&ny<.25&&Math.cos(ny*25)>.62)return patch;
      return tabby;
    });
    for(const s of [-1,1]){
      const outer=[s*.27,h+.12,z-.048],inner=[s*.072,h+.185,z-.069],tip=[s*.253,h+.38,z-.025],back=[s*.198,h+.14,z+.112];
      m.face([outer,inner,tip],tabby);m.face([tip,back,outer],stripe);m.face([inner,back,tip],patch);
      m.face([[s*.234,h+.167,z-.055],[s*.121,h+.193,z-.067],[s*.238,h+.307,z-.041]],"#b98d82");
      oval(s*.114,h+.027,z-.196,.066,.041,.033,"#504a3c");
      oval(s*.114,h+.029,z-.220,.052,.029,.016,"#adb483");
      oval(s*.113,h+.029,z-.233,.013,.026,.009,"#292f27");
      oval(s*.056,h-.079,z-.210,.084,.07,.067,white);
      for(let i=0;i<2;i++)m.face([[s*.13,h-.073+i*.017,z-.24],[s*.13,h-.067+i*.017,z-.24],[s*(.31+i*.026),h-.09+i*.049,z-.21]],"#d6cfbc");
    }
    m.face([[-.037,h-.044,z-.264],[.037,h-.044,z-.264],[0,h-.080,z-.274]],"#8e6a5d");
    return m.finish();
  }
  // The cat can loop around the Red House, head up the library walk, or
  // continue to the gate and the main avenue. It pauses briefly between walks.
  const points=[[391,340],[412,340],[481,345],[587,345],[615,345],[615,540],[615,239],[326,239],[225,239],[225,340],[587,249],[594,496],[413,312],[481,312],[416.4,342.5]];
  const paths=Walkways.network(points,[[0,1],[1,14],[14,2],[2,3],[3,4],[4,5],[4,6],[6,7],[7,8],[8,9],[3,10],[3,11],[1,12],[12,13],[13,2]]);
  let poses,seated;
  function create(){
    if(!poses){poses=[-1,-.5,0,.5,1].map(n=>figure(n));seated=figure(0,true);}
    const cat=paths.start();paths.advance(cat,Math.random()*1.5);
    let pause=0,nextRest=8+Math.random()*10;
    function update(dt){
      if(pause>0){pause-=dt;return;}
      paths.advance(cat,dt*1.48);nextRest-=dt;
      if(nextRest<=0){pause=1.4+Math.random()*2.2;nextRest=8+Math.random()*12;}
    }
    function item(){return {x:cat.x,z:cat.z,turn:cat.turn,data:pause>0?seated:poses[2+Math.round(2*Math.sin(cat.steps*6))]};}
    function portrait(canvas){
      const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
      AtlasRenderer.paint(canvas,AtlasRenderer.view(0,0,.83,Math.min(w/1.20,h/1.60),.12,.15),[{data:seated,turn:Math.PI+.49}],Math.min(devicePixelRatio||1,2));
    }
    return {cat,update,item,portrait};
  }
  return {create};
})();
