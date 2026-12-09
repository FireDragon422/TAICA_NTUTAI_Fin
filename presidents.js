"use strict";
const Presidents=(()=>{
  const models=new Map();
  // Figures face local -Z. Each pose shares the same tailoring and facial details.
  function figure(role,stride){
    const m=new Campus.Model(),former=role==="former",bob=.033*Math.abs(stride);
    const coat=former?"#39373c":"#34435b",lapel=former?"#504c52":"#46566e";
    const pants=former?"#353339":"#303947",hair=former?"#e0ded4":"#424750";
    const skin=former?"#d6ac8d":"#dfb199",white="#f0ece1",tie=former?"#993f54":"#556779";
    function face(points,color,shade=1){m.face(points.map(([x,y,z])=>[x,y+bob,z]),color,shade);}
    function box(x,y,z,w,h,d,color){m.box(x,y+bob,z,w,h,d,color);}
    function levels(sections,color){
      const rings=sections.map(([y,w,d,z=0])=>[[-w*.69,y,z-d],[w*.69,y,z-d],[w,y,z-d*.56],[w,y,z+d*.63],[w*.70,y,z+d],[-w*.70,y,z+d],[-w,y,z+d*.63],[-w,y,z-d*.56]]);
      for(let k=1;k<rings.length;k++)for(let i=0;i<8;i++){
        const j=(i+1)%8;
        face([rings[k-1][i],rings[k-1][j],rings[k][j],rings[k][i]],color,[1,.96,.84,.80,.82,.90,.95,1.02][i]);
      }
      face(rings[rings.length-1],color,1.06);
    }
    function sleeve(a,b,radius,color){
      const v=new THREE.Vector3(...b).sub(new THREE.Vector3(...a)).normalize();
      const u=new THREE.Vector3(0,0,1).cross(v).normalize(),w=v.clone().cross(u);
      const ring=(p,r)=>Array.from({length:8},(_,i)=>{
        const t=i*Math.PI/4;return new THREE.Vector3(...p).addScaledVector(u,r*Math.cos(t)).addScaledVector(w,r*Math.sin(t)).toArray();
      });
      const lo=ring(a,radius),hi=ring(b,radius*.88);
      for(let i=0;i<8;i++){const j=(i+1)%8;face([lo[i],lo[j],hi[j],hi[i]],color,.89+.09*Math.cos(i*Math.PI/4));}
      face(hi,color);
    }
    m.cylinder(0,.179,0,.55,.34,.012,"#a39e88",12);
    for(const side of [-1,1]){
      const step=side*stride,foot=.30*step,heel=.05*Math.max(0,step);
      sleeve([side*.158,.99,0],[side*.157,.57,.48*foot-.05],.148,pants);
      sleeve([side*.157,.59,.48*foot-.05],[side*.16,.215+heel,foot],.127,pants);
      m.box(side*.16,.16+heel,foot-.075,.25,.125,.40,"#333336");
    }
    levels([[.91,.326,.206],[1.13,.344,.224],[1.53,.402,.222],[1.65,.326,.17]],coat);
    // Raised front panels keep the tie, waistcoat and lapel notches legible.
    const bib=(pts,c,z)=>face(pts.map(([x,y])=>[x,y,z]),c);
    bib([[-.21,1.61],[.21,1.61],[.06,1.23],[-.065,1.23]],white,-.225);
    bib([[-.042,1.58],[.044,1.58],[.028,1.52],[.054,1.28],[0,1.22],[-.047,1.28],[-.024,1.52]],tie,-.235);
    if(former){
      for(let i=0;i<4;i++)bib([[-.015,1.32+i*.053],[.005,1.34+i*.053],[.018,1.324+i*.053],[-.001,1.305+i*.053]],"#d68b95",-.237);
    }else{
      bib([[-.23,1.55],[0,1.34],[.23,1.55],[.15,1.03],[-.15,1.03]],"#909ca8",-.238);
      bib([[-.21,1.55],[0,1.37],[.21,1.55],[0,1.315]],"#667581",-.241);
    }
    for(const side of [-1,1])bib([[side*.29,1.60],[side*.15,1.62],[0,former?1.23:1.08],[side*.245,1.45],[side*.187,1.48]],lapel,-.247);
    box(.23,1.40,-.221,.13,.012,.02,lapel);
    box(0,1.59,0,.19,.16,.19,skin);
    levels([[1.68,.186,.157,-.012],[1.77,.25,.206,-.012],[2.01,.284,.216],[2.18,.253,.194],[2.23,.19,.16]],skin);
    for(const s of [-1,1])box(s*.276,1.88,-.003,.065,.116,.105,skin);
    levels([[2.094,.279,.205,.017],[2.20,.271,.199,.014],[former?2.27:2.31,.19,.154,.023]],hair);
    box(0,1.99,.145,.46,.16,.105,hair);
    for(const s of [-1,1])box(s*.261,1.985,.027,.045,.16,.23,former?"#cdcdc4":"#76797c");
    if(!former)bib([[-.20,2.12],[-.04,2.224],[.16,2.208],[.22,2.15],[.03,2.15],[-.13,2.096]],hair,-.202);
    const frame=former?"#69564b":"#43464b";
    for(const s of [-1,1]){
      const cx=s*.121,cy=1.997;
      const ring=(rx,ry)=>Array.from({length:former?14:8},(_,i)=>{
        const k=former?i*Math.PI/7:i*Math.PI/4+Math.PI/8;
        return [cx+rx*Math.cos(k),cy+ry*Math.sin(k),-.233];
      });
      const outer=ring(.105,former?.076:.055),inner=ring(.092,former?.064:.044);
      for(let i=0;i<outer.length;i++){const j=(i+1)%outer.length;face([outer[i],outer[j],inner[j],inner[i]],frame);}
      box(cx,1.987,-.219,.030,.019,.015,"#393633");
      box(s*.228,1.995,-.146,.080,.013,.135,frame);
    }
    box(0,2.001,-.232,.054,.012,.020,frame);
    box(0,1.913,-.220,.057,.070,.056,skin);
    bib([[-.071,1.836],[0,1.825],[.073,1.84],[.045,1.818],[-.023,1.812]],"#a87564",-.221);
    for(const s of [-1,1]){
      const across=former||s===1;
      const elbow=[s*.44,1.17,across?-.16:.04-stride*.11];
      const cuff=across?[s*(former?-.06:.15),former?(s===1?1.29:1.22):1.21,former?(s===1?-.31:-.37):-.30]:[s*.43,.94,.02-stride*.21];
      sleeve([s*.348,1.52,0],elbow,.133,coat);sleeve(elbow,cuff,.118,coat);
      box(cuff[0]-(across?s*.055:0),cuff[1]-.056,cuff[2],.125,.107,.12,skin);
    }
    return m.finish();
  }
  function poses(role){
    if(!models.has(role))models.set(role,[-1,-.5,0,.5,1].map(s=>figure(role,s)));
    return models.get(role);
  }
  // Junctions mirror connected campus paths. A walker chooses a new branch
  // on arrival, so a player can follow them without any jumps between routes.
  const points=[[615,558],[615,320],[615,239],[587,239],[326,239],[225,239],[92,239],[225,340],[225,431],[148,431],[587,345],[594,496],[802,320],[850,352],[980,333],[1068,320],[1001,500]];
  const links=[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[5,7],[7,8],[8,9],[3,10],[10,11],[1,12],[12,13],[13,14],[14,15],[14,16]];
  const nodes=points.map(([u,v])=>({pos:CampusPlan.point(u,v),links:[]}));
  for(const [a,b] of links){nodes[a].links.push(b);nodes[b].links.push(a);}
  function pick(list){return list[Math.floor(Math.random()*list.length)];}
  function create(){
    const starts=nodes.map((_,i)=>i),first=pick(starts);
    const second=pick(starts.filter(i=>Math.hypot(nodes[i].pos[0]-nodes[first].pos[0],nodes[i].pos[1]-nodes[first].pos[1])>32));
    function walker(role,from){
      return {role,from,to:pick(nodes[from].links),progress:0,speed:1.18+Math.random()*.34,steps:0,x:nodes[from].pos[0],z:nodes[from].pos[1],turn:0,poses:poses(role)};
    }
    const people=[walker("former",first),walker("current",second)];
    function advance(a,distance){
      a.steps+=distance;
      while(true){
        const [x,z]=nodes[a.from].pos,[u,v]=nodes[a.to].pos,dx=u-x,dz=v-z,len=Math.hypot(dx,dz);
        if(a.progress+distance<len){
          a.progress+=distance;a.x=x+dx*a.progress/len;a.z=z+dz*a.progress/len;a.turn=Math.atan2(-dx,-dz);return;
        }
        distance-=len-a.progress;const previous=a.from;a.from=a.to;
        const next=nodes[a.from].links.filter(n=>n!==previous);a.to=next.length?pick(next):previous;a.progress=0;
      }
    }
    for(const p of people)advance(p,Math.random()*4);
    function nearby(player){
      let closest=null,distance=2.65;
      for(const a of people){const d=Math.hypot(a.x-player.x,a.z-player.z);if(d<distance){distance=d;closest=a;}}
      return closest;
    }
    function items(view,w,h){
      return people.filter(a=>{const [x,y]=AtlasRenderer.project(view,w,h,a.x,1.2,a.z),pad=view.scale*2;
        return x>=-pad&&x<=w+pad&&y>=-pad&&y<=h+pad;
      }).map(a=>({x:a.x,z:a.z,turn:a.turn,data:a.poses[2+Math.round(Math.sin(a.steps*3.65)*2)]}));
    }
    return {people,nearby,items,update:dt=>{for(const p of people)advance(p,p.speed*dt);}};
  }
  function portrait(canvas,role){
    const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
    AtlasRenderer.paint(canvas,AtlasRenderer.view(0,0,1.49,Math.min(w/1.58,h/1.86),.07,.1),[{data:poses(role)[2],turn:Math.PI+.23}],Math.min(devicePixelRatio||1,2));
  }
  return {create,portrait};
})();
