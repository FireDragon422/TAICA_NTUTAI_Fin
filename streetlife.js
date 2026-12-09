/* Moving scenery uses the same world coordinates and depth buffer as the campus. */
"use strict";
const StreetLife=(()=>{
  const P=CampusPlan;
  const outfits=[
    ["#6c8dae","#344957","#e0ac84","#40342e","pack"],
    ["#bb6c66","#555363","#c99168","#302e31","bob"],
    ["#e2b85d","#4a606c","#edbc95","#564033","cap"],
    ["#76a293","#474653","#af7958","#342c2b","pack"],
    ["#ede1ca","#716151","#d9a47c","#51403a","bob"],
    ["#9889ab","#384f61","#e4b492","#39383b","pack"],
    ["#596f81","#8c806a","#b98260","#3c342b","cap"]
  ];
  function pedestrian(outfit,stride){
    const [shirt,pants,skin,hair,style]=outfit,m=new Campus.Model();
    const bob=.035*Math.abs(stride);
    m.cylinder(0,.177,0,.45,.30,.012,"#a49e88",10);
    // A limb is a tapered segment in the walking plane. The model faces local -Z.
    function limb(x,y,z,endY,endZ,width,depth,color){
      const len=Math.hypot(endY-y,endZ-z),ny=(endZ-z)*depth/(2*len),nz=(y-endY)*depth/(2*len);
      const ring=(cy,cz,w)=>[[x-w,cy+ny,cz+nz],[x+w,cy+ny,cz+nz],[x+w,cy-ny,cz-nz],[x-w,cy-ny,cz-nz]];
      const a=ring(y,z,width/2),b=ring(endY,endZ,width*.44);
      for(let i=0;i<4;i++){const j=(i+1)%4;m.face([a[i],a[j],b[j],b[i]],color,[.91,.81,1,.88][i]);}
    }
    for(const s of [-1,1]){
      const step=s*stride,foot=step*.33,knee=foot*.55-.065,heel=Math.max(0,step)*.065;
      limb(s*.165,1+bob,0,.59,knee,.254,.26,pants);
      limb(s*.165,.60,knee,.24+heel,foot,.21,.22,pants);
      m.box(s*.165,.16+heel,foot-.067,.24,.12,.38,"#ece4cd");
      m.box(s*.165,.22+heel,foot-.055,.23,.13,.34,"#525858");
      limb(s*.38,1.50+bob,0,1.18+bob,-step*.14,.21,.22,shirt);
      limb(s*.39,1.19+bob,-step*.14,.94+bob,-step*.26-.04,.15,.15,skin);
    }
    m.box(0,.93+bob,0,.63,.65,.38,shirt);
    m.box(0,1.56+bob,0,.18,.14,.20,skin);
    m.box(0,1.67+bob,-.012,.44,.41,.39,skin);
    m.box(0,1.99+bob,.012,.47,.16,.42,hair);
    m.box(0,1.85+bob,.17,.45,.20,.10,hair);
    if(style==="bob"){
      for(const s of [-1,1])m.box(s*.206,1.73+bob,.055,.09,.32,.33,hair);
      m.box(-.28,.86+bob,.10,.22,.28,.26,"#9e7147");
    }else if(style==="cap"){
      m.box(0,2.07+bob,0,.50,.11,.46,shirt);m.box(0,2.065+bob,-.22,.46,.06,.25,shirt);
    }else{
      m.box(0,1.00+bob,.23,.49,.48,.22,pants);m.box(0,1.04+bob,.35,.34,.17,.07,"#a5a490");
      for(const s of [-1,1])m.box(s*.19,1.20+bob,-.197,.052,.35,.034,pants);
    }
    return m.finish();
  }

  function car(paint,type){
    const m=new Campus.Model(),van=type==="van",length=van?3.65:3.42,w=.73;
    // Cross sections run from the windscreen towards the rear window.
    const section=(y,front,rear,width)=>[[-width,y,front],[width,y,front],[width,y,rear],[-width,y,rear]];
    function skin(a,b,colors){
      for(let i=0;i<4;i++){const j=(i+1)%4;m.face([a[i],a[j],b[j],b[i]],colors[i]);}
    }
    const lower=section(.38,-length/2+.10,length/2-.10,w-.06),belt=section(.79,-length/2,length/2,w);
    const hood=section(.88,-length/2+.15,length/2-.12,w-.04);
    skin(lower,belt,[paint,paint,paint,paint]);skin(belt,hood,[paint,paint,paint,paint]);m.face(hood,paint,1.06);
    const glass=section(.895,van?-1.29:-.96,van?1.50:1.17,w-.105);
    const roof=section(van?1.63:1.43,van?-.93:-.46,van?1.36:.82,w-.21);
    skin(glass,roof,["#91b2b7","#58767d","#769398","#506d75"]);m.face(roof,paint,1.09);
    for(const s of [-1,1]){
      const post=(y,width,z)=>[s*(width+.005),y,z];
      m.face([post(.895,w-.105,.26),post(.895,w-.105,.34),post(roof[0][1],w-.21,.29),post(roof[0][1],w-.21,.19)],"#3d5052");
      for(const axle of [-length*.30,length*.30]){
        const hub=(x,r)=>Array.from({length:10},(_,i)=>[s*x,.44+r*Math.cos(i*Math.PI/5),axle+r*Math.sin(i*Math.PI/5)]);
        const a=hub(w-.10,.293),b=hub(w+.035,.293);
        for(let i=0;i<a.length;i++){const j=(i+1)%a.length;m.face([a[i],b[i],b[j],a[j]],"#394148");}
        m.face(b,"#303940");m.face(hub(w+.04,.154),"#bdc5bf");
      }
      m.box(s*.47,.62,-length/2,.32,.13,.075,"#fff0bc");
      m.box(s*.49,.62,length/2,.27,.14,.07,"#bb5349");
    }
    m.box(0,.52,-length/2,.36,.105,.066,"#deded4");
    if(type==="taxi")m.box(0,1.436,.10,.46,.18,.24,"#fff2bf");
    return m.finish();
  }

  // Parallel lanes follow a rounded centreline and join at the two ends.
  function circuit(points,lane,corner){
    const curved=[points[0]],mix=(a,b,t)=>a.map((v,k)=>v+(b[k]-v)*t);
    const unit=(a,b)=>{const x=b[0]-a[0],z=b[1]-a[1],len=Math.hypot(x,z);return [x/len,z/len];};
    for(let i=1;i<points.length-1;i++){
      const a=points[i-1],b=points[i],c=points[i+1],ab=Math.hypot(b[0]-a[0],b[1]-a[1]),bc=Math.hypot(c[0]-b[0],c[1]-b[1]);
      const r=Math.min(ab*.4,bc*.4,corner),start=mix(b,a,r/ab),end=mix(b,c,r/bc);
      for(let j=0;j<=8;j++){const t=j/8;curved.push(mix(mix(start,b,t),mix(b,end,t),t));}
    }
    curved.push(points[points.length-1]);
    const route=[];
    function side(line){
      for(let i=0;i<line.length;i++){
        const [x,z]=line[i],[dx,dz]=unit(line[Math.max(i-1,0)],line[Math.min(i+1,line.length-1)]);
        route.push([x-dz*lane,z+dx*lane]);
        if(i===line.length-1)for(let j=1;j<12;j++){
          const a=j*Math.PI/12;
          route.push([x+lane*(dx*Math.sin(a)-dz*Math.cos(a)),z+lane*(dz*Math.sin(a)+dx*Math.cos(a))]);
        }
      }
    }
    side(curved);side(curved.slice().reverse());
    let length=0;
    const segments=route.map(([x,z],i)=>{
      const [nx,nz]=route[(i+1)%route.length],dx=nx-x,dz=nz-z,d=Math.hypot(dx,dz);
      const start=length;length+=d;return {x,z,start,end:length,dx:dx/d,dz:dz/d};
    });
    return {length,segments};
  }
  function locate(route,dist){
    const d=dist%route.length,segments=route.segments;
    let lo=0,hi=segments.length-1;
    while(lo<hi){const mid=(lo+hi)>>1;if(d<segments[mid].end)hi=mid;else lo=mid+1;}
    const s=segments[lo],along=d-s.start;
    return {x:s.x+s.dx*along,z:s.z+s.dz*along,turn:Math.atan2(-s.dx,-s.dz)};
  }
  function create(){
    const poses=outfits.map(o=>[-1,-.5,0,.5,1].map(stride=>pedestrian(o,stride)));
    const vehicles=[car("#c99843","taxi"),car("#e3e2d4","sedan"),car("#6993a6","van"),car("#bd6b58","sedan"),car("#809485","van"),car("#536879","sedan")];
    const actors=[];
    function walk(line,count,lane,speed,offset){
      const route=circuit(P.ring(line),lane,1.8);
      for(let i=0;i<count;i++){
        const id=actors.length,dist=(i+offset)/count*route.length;
        actors.push({route,dist,speed,poses:poses[id%poses.length],phase:id*1.91});
      }
    }
    walk("615,587 615,320 615,241",10,.82,1.55,.04);
    walk("624,566 624,470",4,.30,1.23,.19);
    walk("86,239 597,239",8,.75,1.65,.30);
    walk("225,249 225,342 266,342",4,.41,1.43,.32);
    walk("585,252 587,350 594,506",5,.39,1.51,.27);
    walk("622,320 800,320",4,.58,1.47,.27);
    walk("859,351 981,333 1078,319",5,.40,1.62,.33);
    walk("984,346 1001,505 1010,548 1108,548",5,.38,1.61,.19);
    walk("139,517 145,529 540,580",8,.36,1.48,.08);
    // Follow the right-hand lanes of Bade, Xinsheng and Zhongxiao. These turns
    // meet at the intersections of the road centrelines traced in the campus plan.
    const traffic=circuit(P.ring("378,57 67,57 67,530.73 1128,668.44"),1.07,2.5);
    const fleet=Array.from({length:18},(_,i)=>({route:traffic,dist:(i+.42)*traffic.length/18,speed:6.4,mesh:vehicles[i%vehicles.length]}));
    function update(dt,player){
      for(const a of actors)a.dist=(a.dist+a.speed*dt)%a.route.length;
      const gaps=fleet.map((a,i)=>(fleet[(i+1)%fleet.length].dist-a.dist+traffic.length)%traffic.length);
      for(const [i,a] of fleet.entries()){
        const pos=locate(traffic,a.dist),dx=-Math.sin(pos.turn),dz=-Math.cos(pos.turn);
        const x=player.x-pos.x,z=player.z-pos.z,ahead=x*dx+z*dz,across=Math.abs(x*dz-z*dx);
        const room=Math.min(gaps[i]-4.25,across<1.16&&ahead>=0?ahead-2.5:Infinity);
        const speed=Math.max(0,Math.min(6.4,room*1.5,a.speed+dt*2.8));
        a.dist=(a.dist+speed*dt)%traffic.length;a.speed=speed;
      }
    }
    function visibleItems(view,w,h){
      const items=[];
      function add(a){
        const pos=locate(a.route,a.dist),[x,y]=AtlasRenderer.project(view,w,h,pos.x,1,pos.z),pad=view.scale*2.7;
        if(x < -pad||x>w+pad||y < -pad||y>h+pad)return;
        const data=a.mesh||a.poses[2+Math.round(Math.sin(a.dist*3.7+a.phase)*2)];
        items.push({...pos,data});
      }
      actors.forEach(add);fleet.forEach(add);return items;
    }
    return {update,visibleItems};
  }
  return {create};
})();
