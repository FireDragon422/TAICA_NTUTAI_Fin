"use strict";
const Scenery=(()=>{
  const {Model,tree,bench,lamp}=Campus;
  const P=CampusPlan,A=Architecture;
  let cache;
  function roadSurface(m){
    for(const z of P.zones)A.shell(m,z.ring,-1.02,.03,"#aba183",z.fill);
    for(const road of P.roads){
      for(let i=1;i<road.line.length;i++){
        const a=road.line[i-1],b=road.line[i];
        A.slab(m,P.ribbon(a,b,road.w+2.9),.08,"#d5cfb8");
        A.slab(m,road.polys[i-1],.10,"#939992");
        const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
        for(let s=0;s<len-2;s+=6.5){
          const u=s/len,v=(s+2.4)/len;
          A.slab(m,P.ribbon([a[0]+dx*u,a[1]+dz*u],[a[0]+dx*v,a[1]+dz*v],.11),.112,"#dacfaa");
        }
      }
    }
    for(const path of P.paths)for(const quad of path.polys)A.slab(m,quad,.145,"#ded3b9");
    // Paving at the approach to the gate and across the lane between campuses.
    for(const [u,v,theta] of [[616,600,.13],[834,337,1.41]]){
      const [x,z]=P.point(u,v),dx=Math.cos(theta),dz=Math.sin(theta);
      for(let k=-3;k<=3;k++){
        const cx=x-dz*k*.61,cz=z+dx*k*.61;
        A.slab(m,P.ribbon([cx-dx*1.32,cz-dz*1.32],[cx+dx*1.32,cz+dz*1.32],.30),.17,"#f1e9d5");
      }
    }
  }
  function landscape(m){
    // Trees line the two principal avenues and the historic courtyard.
    const rows=[
      [104,220,583,220,17],[105,256,580,256,16],[599,259,599,555,11],
      [636,345,636,559,9],[76,280,76,502,8],[94,517,574,578,18],
      [281,337,402,337,4],[485,324,535,326,2],[319,379,317,440,3],
      [847,342,1095,310,8],[996,375,1011,533,6],[966,623,1108,644,5],
      [452,584,575,601,5],[218,274,218,417,6],[462,207,566,209,4]
    ];
    P.trees.length=0;
    for(const [a,b,c,d,count] of rows){
      for(let i=0;i<count;i++){
        const t=(i+.5)/count,[x,z]=P.point(a+(c-a)*t,b+(d-b)*t);
        if(!P.outdoors(x,z)||P.blocked(x,z,1.35)||P.places.some(p=>Math.hypot(x-p.entry.x,z-p.entry.z)<2.1))continue;
        const size=.77+.2*(1+Math.sin((x+z)*3.4));
        tree(m,x,z,size,i*.71);P.trees.push({x,z,radius:.18*size});
      }
    }
    for(const [u,v] of [[598,529],[598,488],[598,348],[581,224],[368,223],[179,224],[860,375],[976,545]]){
      const [x,z]=P.point(u,v);if(!P.blocked(x,z,.45))lamp(m,x,z);
    }
    for(const [u,v] of [[490,354],[506,350],[368,380],[196,255],[1015,526]]){
      const [x,z]=P.point(u,v);if(!P.blocked(x,z,1.65))bench(m,x,z);
    }
  }
  function pond(m,p){
    const {x,z,w,d,l,r,n,s}=p,stone="#919f97",water="#418c85";
    m.box(x,.08,z,w,.19,d,"#6d7972");
    m.box(x,.27,z,w-.36,.07,d-.36,water);
    for(const edge of [l+.14,r-.14])m.box(edge,.24,z,.28,.23,d,stone);
    for(const edge of [n+.14,s-.14])m.box(x,.24,edge,w-.54,.23,.28,stone);
    // The long stone coping is divided into slabs; the landing is at the south bank.
    for(let i=0;i<10;i++)for(const edge of [n+.14,s-.14]){
      m.box(l+(i+.5)*w/10,.47,edge,w/10-.025,.055,.33,i%3?"#c3c6b9":"#b4bcaf");
    }
    for(const edge of [l+.14,r-.14])m.box(edge,.47,z,.33,.055,d-.54,"#bbc2b7");
    m.box(p.entry.x,.15,s+.55,2.25,.055,.95,"#c4c6b7");
    for(const [u,v] of [[.24,.28],[.33,.37],[.65,.70],[.79,.48]]){
      const cx=l+w*u,cz=n+d*v;
      m.tile(cx,cz,.64,.035,"#a1c4ae",.352);
      m.tile(cx+.25,cz+.10,.32,.027,"#a1c4ae",.352);
    }
    for(const [u,v,c] of [[.36,.54,"#be8553"],[.63,.42,"#b19a6c"],[.68,.53,"#c68e65"]]){
      const cx=l+w*u,cz=n+d*v;
      m.face([[cx-.23,.355,cz],[cx,.355,cz-.077],[cx+.23,.355,cz],[cx,.355,cz+.077]],c);
      m.face([[cx+.16,.355,cz],[cx+.32,.355,cz-.09],[cx+.32,.355,cz+.09]],c);
    }
    for(let i=0;i<7;i++){
      const cx=l+.6+(i%3)*.22,cz=n+.48+Math.floor(i/3)*.21;
      m.face([[cx-.03,.34,cz],[cx+.04,.34,cz],[cx+.12*Math.sin(i),.78+(i%3)*.14,cz+.10]],"#638058");
    }
  }
  function full(){
    if(cache)return cache;
    const ground=new Model(),structures=[];
    roadSurface(ground);
    for(const p of P.places){
      if(p.kind==="gate"){A.gate(ground);continue;}
      if(p.kind==="pond"){pond(ground,p);continue;}
      if(p.kind==="track"||p.kind==="court"){A.field(ground,p);continue;}
      const solid=new Model(),base=new Model();
      A.build(solid,p);
      A.shell(base,p.ring,.13,.51,"#b9b8a6","#c9cbb7");
      structures.push({place:p,data:solid.finish(),base:base.finish()});
    }
    landscape(ground);cache={ground:ground.finish(),structures};
    return cache;
  }
  function demo(){
    const world=full();
    return {items:[{data:world.ground},...world.structures.map(s=>({data:s.data}))],
      pins:Campus.stamps.map(p=>[p.x,p.h+(p.id==="red"?1.5:.9),p.z])};
  }
  function specimen(p){
    const m=new Model(),pad=1.45;
    const base=[[p.l-pad,p.n-pad],[p.r+pad,p.n-pad],[p.r+pad,p.s+pad+1.5],[p.l-pad,p.s+pad+1.5]];
    A.shell(m,base,-.9,.03,"#b6a487","#c2cdb2");
    if(p.kind==="gate")A.gate(m);
    else if(p.kind==="pond")pond(m,p);
    else if(p.kind==="track"||p.kind==="court")A.field(m,p);
    else A.build(m,p);
    return {data:m.finish(),size:Math.max(p.w+2*pad,p.d+2*pad+1.5),height:p.h};
  }
  function avatar(stride=0){
    const m=new Model();
    m.cylinder(0,.12,0,.69,.48,.04,"#778b6d",12);
    for(const s of [-1,1]){
      const swing=s*stride*.22;
      m.box(s*.205,.17,.04+swing,.29,.62,.35,"#445e62");m.box(s*.205,.16,-.045+swing,.35,.18,.53,"#35483f");
      m.box(s*.50,.88,-swing*.65,.25,.43,.33,"#c67542");m.box(s*.51,.68,-.01-swing,.22,.25,.25,"#d6a17a");
    }
    m.box(0,.77,0,.82,.73,.46,"#db8948");m.box(0,1.48,0,.23,.16,.23,"#cc936c");
    m.box(0,1.60,0,.57,.52,.53,"#e4b18b");m.box(0,2.05,.01,.64,.18,.59,"#413c31");
    m.box(0,2.19,0,.65,.12,.61,"#68805c");m.box(0,2.16,-.28,.68,.08,.33,"#4d6c51");
    m.box(0,.87,.29,.63,.63,.28,"#466b57");m.box(0,.95,.44,.44,.25,.08,"#759475");
    return m.finish();
  }
  return {demo,specimen,full,avatar};
})();

