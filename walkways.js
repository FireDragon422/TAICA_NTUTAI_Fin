"use strict";
// Plan junctions define walkable segments. Distance carries over through turns.
const Walkways=(()=>{
  function network(points,links){
    const nodes=points.map(([u,v])=>({pos:CampusPlan.point(u,v),links:[]}));
    for(const [a,b] of links){nodes[a].links.push(b);nodes[b].links.push(a);}
    const pick=list=>list[Math.floor(Math.random()*list.length)];
    function start(farFrom){
      const candidates=nodes.map((_,i)=>i).filter(i=>!farFrom||Math.hypot(nodes[i].pos[0]-farFrom.x,nodes[i].pos[1]-farFrom.z)>32);
      const from=pick(candidates),[x,z]=nodes[from].pos;
      return {from,to:pick(nodes[from].links),progress:0,steps:0,x,z,turn:0};
    }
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
    return {start,advance};
  }
  return {network};
})();
