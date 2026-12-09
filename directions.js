"use strict";
// Route the two optional walking guides over the same outdoor space and
// obstacles that the player uses. Cache grid edges between route requests.
const CampusDirections=(()=>{
  const spacing=1.2,[left,top]=CampusPlan.point(40,10),[right,bottom]=CampusPlan.point(1155,706);
  const cols=Math.ceil((right-left)/spacing)+1,rows=Math.ceil((bottom-top)/spacing)+1;
  const edges=new Uint8Array(cols*rows),checked=new Uint8Array(cols*rows);
  const dirs=[[1,0],[0,1],[-1,0],[0,-1],[1,1],[-1,1],[-1,-1],[1,-1]];
  const pos=id=>({x:left+id%cols*spacing,z:top+Math.floor(id/cols)*spacing});
  const length=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z);
  function clear(a,b){
    const n=Math.max(1,Math.ceil(length(a,b)/.32));
    for(let i=1;i<=n;i++){
      const x=a.x+(b.x-a.x)*i/n,z=a.z+(b.z-a.z)*i/n;
      if(!CampusPlan.outdoors(x,z)||CampusPlan.blocked(x,z,.39))return false;
    }
    return true;
  }
  function anchor(p){
    const cx=Math.round((p.x-left)/spacing),cz=Math.round((p.z-top)/spacing),near=[];
    for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){
      const x=cx+dx,z=cz+dz;
      if(x>=0&&x<cols&&z>=0&&z<rows)near.push(z*cols+x);
    }
    return near.sort((a,b)=>length(p,pos(a))-length(p,pos(b))).find(id=>clear(p,pos(id)));
  }
  function plan(start,goal){
    const first=anchor(start),last=anchor(goal);
    if(first===undefined||last===undefined)return [];
    const seen=new Int32Array(cols*rows).fill(-1),queue=new Int32Array(cols*rows);
    let head=0,tail=1;queue[0]=first;seen[first]=first;
    while(head<tail&&seen[last]===-1){
      const id=queue[head++],x=id%cols,z=Math.floor(id/cols);
      for(let j=0;j<dirs.length;j++){
        const nx=x+dirs[j][0],nz=z+dirs[j][1],next=nz*cols+nx,mask=1<<j;
        if(nx<0||nx>=cols||nz<0||nz>=rows||seen[next]!==-1)continue;
        if(!(checked[id]&mask)){
          checked[id]|=mask;
          if(clear(pos(id),pos(next)))edges[id]|=mask;
        }
        if(edges[id]&mask){seen[next]=id;queue[tail++]=next;}
      }
    }
    if(seen[last]===-1)return [];
    const path=[{x:goal.x,z:goal.z}];
    for(let id=last;id!==first;id=seen[id])path.push(pos(id));
    path.push(pos(first));return path.reverse();
  }
  function guide(){
    let path=[],end=null,previous=null,index=0,result=null;
    return (start,goal)=>{
      if(previous&&length(previous,start)<.18&&length(end,goal)<.22)return result;
      const moved=!end||length(end,goal)>1.4;
      previous={x:start.x,z:start.z};
      if(clear(start,goal)){end={x:goal.x,z:goal.z};path=[];index=0;return result={next:goal,routed:true};}
      if(moved||!path.length||!clear(start,path[index])){
        path=plan(start,goal);index=0;end={x:goal.x,z:goal.z};
      }
      if(!path.length)return result={next:goal,routed:false};
      while(index+1<path.length&&clear(start,path[index+1]))index++;
      return result={next:path[index],routed:true};
    };
  }
  return {guide};
})();
