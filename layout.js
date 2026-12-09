/* Plan coordinates are manually read from the supplied 1171 × 718 campus
   diagram. The diagram supplies relative positions, not survey distances.
   Store silhouettes here once for architecture, atlas, picking and collisions. */
"use strict";
const CampusPlan=(()=>{
  const scale=.24;
  const point=(u,v)=>[(u-615)*scale,(v-380)*scale];
  const toPlan=(x,z)=>[x/scale+615,z/scale+380];
  const ring=s=>s.trim().split(/\s+/).map(pair=>point(...pair.split(",").map(Number)));
  const rect=(a,b,c,d)=>[point(a,b),point(c,b),point(c,d),point(a,d)];
  const bounds=poly=>{const xs=poly.map(v=>v[0]),zs=poly.map(v=>v[1]);
    const l=Math.min(...xs),r=Math.max(...xs),n=Math.min(...zs),s=Math.max(...zs);
    return {l,r,n,s,x:(l+r)/2,z:(n+s)/2,w:r-l,d:s-n};};
  function inside(x,z,poly){
    let hit=false;
    for(let i=0,j=poly.length-1;i<poly.length;j=i++){
      const [ax,az]=poly[i],[bx,bz]=poly[j];
      if((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax)hit=!hit;
    }
    return hit;
  }
  function edgeDistance(x,z,poly){
    let min=Infinity;
    for(let i=0;i<poly.length;i++){
      const [ax,az]=poly[i],[bx,bz]=poly[(i+1)%poly.length],dx=bx-ax,dz=bz-az;
      const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)));
      min=Math.min(min,(x-ax-t*dx)**2+(z-az-t*dz)**2);
    }
    return Math.sqrt(min);
  }
  function distance(x,z,p){return inside(x,z,p.ring)?0:edgeDistance(x,z,p.ring);}
  const places=[];
  // Each point of interest has an outdoor approach on the indicated edge.
  // Frontage, massing and palette are keyed separately from the plan geometry.
  function site(id,name,shape,entrance,h,levels,style,options={}){
    const poly=typeof shape==="string"?ring(shape):shape;
    const b=bounds(poly),area=entrance[0]>825?"東校區":"主校區";
    const [ex,ez]=point(...entrance);
    let nearest=Infinity,front;
    for(let i=0;i<poly.length;i++){
      const a=poly[i],b=poly[(i+1)%poly.length],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
      const t=Math.max(0,Math.min(1,((ex-a[0])*dx+(ez-a[1])*dz)/(len*len)));
      const cx=a[0]+dx*t,cz=a[1]+dz*t,d=Math.hypot(ex-cx,ez-cz);
      if(d<nearest){nearest=d;front={i,x:cx,z:cz,ux:dx/len,uz:dz/len,nx:dz/len,nz:-dx/len,length:len};}
    }
    const p={id,name,ring:poly,...b,h,levels,style,area,front,entry:{x:ex,z:ez},kind:"building",...options};
    places.push(p);return p;
  }
  site("gate","忠孝正門",rect(576,573,641,585),[616,590],5.5,1,"gate",{kind:"gate"});
  site("guang","光華館",rect(82,79,209,171),[217,125],10.6,5,"fins");
  site("memorial","國父百年紀念館","82,174 209,174 209,211 166,211 166,215 132,215 132,211 82,211",[155,222],9.5,4,"fins");
  site("hongyu","宏裕科技研究大樓",rect(223,79,318,153),[326,112],22,9,"research");
  site("six","第六教學大樓",rect(223,153,318,212),[269,220],15,6,"research");
  site("alumni","校友會館", "333,79 379,79 379,94 394,94 394,112 333,112",[326,98],9,4,"tan");
  site("bio","生物科技館（第五教學大樓）","333,112 394,112 394,118 443,118 443,145 372,145 372,152 333,152",[450,130],9,4,"tan");
  site("chemeng","化學工程館",rect(333,159,443,195),[389,205],9.2,4,"bands");
  site("molecular","分子科學與工程館","455,159 582,159 582,204 562,204 562,195 455,195",[509,204],10.4,5,"bands");
  site("civil","土木館",rect(86,287,206,332),[148,340],10.3,4,"concrete");
  site("materials","材資館",rect(86,361,206,408),[150,419],10.5,4,"materials");
  site("one","第一教學大樓","235,269 315,269 315,295 263,295 263,330 235,330",[284,303],7.6,3,"tile");
  site("two","第二教學大樓","329,270 399,270 399,265 408,265 408,270 480,270 480,295 422,295 422,306 388,306 388,295 329,295",[405,313],8.5,3,"ochre");
  site("chem","化學館","503,270 577,270 577,333 550,333 550,296 503,296",[526,304],7.5,3,"tan");
  site("red","紅樓",rect(418,316,474,340),[484,328],5.8,2,"red");
  site("pond","紅樓後方魚池",rect(372,314,405,333),[391,338],.65,1,"pond",{kind:"pond",tag:"釣魚點",tint:"#dcebe0",text:"在北朝上的全區地圖上，魚池位於紅樓西側、第二教學大樓南側。走到石岸就能下竿，魚可以帶去找校貓燒賣換科館徽章。"});
  site("four","第四教學大樓",rect(235,350,262,450),[226,400],9,4,"screen");
  site("history","校史館（一大川堂）","278,343 413,343 413,372 304,372 304,426 313,426 313,454 278,454",[354,379],3.7,1,"history");
  site("three","第三教學大樓","335,383 483,383 483,453 433,453 433,465 372,465 372,453 335,453",[405,469],9.5,4,"third",{atrium:rect(352,403,467,435)});
  site("lib","圖書館","452,373 478,373 478,358 518,358 518,376 569,376 569,414 584,414 584,436 483,436 483,383 452,383",[578,399],8.9,3,"library");
  site("admin","行政大樓","483,436 584,436 584,493 518,493 518,517 501,517 501,445 483,445",[593,465],20.4,9,"admin");
  site("art","藝文中心",rect(518,494,569,517),[549,525],3.9,1,"tan");
  site("design","設計館","101,465 110,465 110,452 229,452 229,485 287,485 287,502 278,502 278,515 270,515 270,520 204,520 204,511 142,511 142,506 114,506 101,493",[173,445],10,4,"concrete");
  site("common","共同科館","339,473 400,473 400,480 436,480 436,489 471,489 471,520 491,520 491,543 511,543 511,557 416,557 416,540 337,540 337,526 324,526 324,503 339,503",[370,548],13,6,"concrete");
  site("student","學生活動中心","634,249 648,249 648,233 698,233 698,223 735,223 735,234 785,234 785,295 735,295 735,306 699,306 699,295 648,295 648,281 634,281",[625,264],14.6,5,"student");
  site("complex","綜合科館","660,365 669,365 669,354 697,354 697,346 719,346 719,337 797,337 797,420 815,420 815,532 831,532 831,593 720,593 720,568 699,568 699,557 660,557 660,512 669,512 669,470 649,470 649,440 669,440 669,402 660,402",[641,458],19.4,9,"complex");
  site("dorm1","學生宿舍（西棟）","831,211 879,202 882,218 901,214 899,199 949,191 955,230 939,233 941,248 855,259 852,245 838,247",[897,262],24,11,"dorm");
  site("dorm2","學生宿舍（東棟）","961,191 1008,182 1010,197 1030,194 1028,179 1078,171 1085,210 1068,213 1070,227 982,239 979,225 967,227",[1006,243],24,11,"dorm");
  site("tennis","網球場","856,268 914,258 922,325 864,331",[887,298],.15,1,"court",{kind:"court"});
  site("court","籃球場","918,257 983,249 991,314 927,324",[952,288],.15,1,"court",{kind:"court"});
  // The eastern arc of the oval leans east at its south end, parallel to Jianguo Rd.
  const trackNorth=point(929,467),trackSouth=point(941,571),radius=41*.24;
  function capsule(r){
    const dx=trackSouth[0]-trackNorth[0],dz=trackSouth[1]-trackNorth[1],angle=Math.atan2(dz,dx);
    const pts=[];
    for(const [c,start] of [[trackNorth,angle+Math.PI/2],[trackSouth,angle-Math.PI/2]]){
      for(let j=0;j<=20;j++){const a=start+j*Math.PI/20;pts.push([c[0]+r*Math.cos(a),c[1]+r*Math.sin(a)]);}
    }return pts;
  }
  site("track","東校區運動場",capsule(radius),[936,518],.15,1,"track",{kind:"track"});
  site("everlight","億光大樓",rect(1003,563,1121,637),[1060,553],25.5,13,"everlight");
  site("pioneer","先鋒國際研發大樓","438,593 582,611 571,673 428,654",[515,593],27.5,13,"pioneer",{area:"忠孝東路南側"});
  site("metro","捷運忠孝新生站 4 號出口","94,505 132,510 131,521 93,516",[139,517],3.8,1,"metro",{area:"忠孝新生路口"});
  const zones=[
    {name:"主校區",fill:"#bdcba7",ring:ring("76,68 357,68 793,193 861,619 76,521")},
    {name:"東校區",fill:"#b7cba2",ring:ring("821,195 1088,159 1136,659 887,627")},
    {name:"先鋒大樓前庭",fill:"#d3d5bb",ring:ring("420,581 609,605 597,685 413,660")}
  ];
  const roads=[
    {name:"忠孝東路三段",line:ring("46,528 1140,670"),w:4.9},
    {name:"建國南路一段",line:ring("779,20 891,691"),w:5.6},
    {name:"新生南路一段",line:ring("67,53 67,546"),w:4.2},
    {name:"八德路二段",line:ring("50,57 394,57"),w:3.5}
  ];
  function path(s,w){return {line:ring(s),w};}
  const paths=[
    path("75,239 615,239 615,585",6.1),path("615,320 810,320 850,352",4.3),
    path("77,431 222,431 222,247",3.6),path("221,242 221,349 320,349",2.4),
    path("326,249 326,464 329,473",2.1),path("221,342 411,342 481,345 593,345",1.7),
    path("587,246 587,350 594,515 603,540",2.25),path("308,378 474,378",1.6),
    path("221,447 221,436 271,436",1.45),path("220,444 267,459 319,462 331,470 475,470 490,479 493,526 613,542",1.7),
    path("75,518 589,580 617,583",1.45),path("850,353 984,333 1084,318",2.15),
    path("982,334 1001,505 1010,550 1117,548",2.1),path("848,351 877,390 888,450 905,619 996,633",1.6),
    path("614,585 611,606 582,602 520,594",1.8),
    path("82,431 82,500 86,518",1.8),path("139,517 145,526",1.8)
  ];
  const gates=[["新生校門",80,239],["新生側門",80,431],["建國側門",807,320],["東校區建國側門",850,353]];
  function ribbon(a,b,w){
    const dx=b[0]-a[0],dz=b[1]-a[1],f=w/(2*Math.hypot(dx,dz)),nx=-dz*f,nz=dx*f;
    return [[a[0]+nx,a[1]+nz],[a[0]-nx,a[1]-nz],[b[0]-nx,b[1]-nz],[b[0]+nx,b[1]+nz]];
  }
  for(const line of [...roads,...paths])line.polys=line.line.slice(1).map((b,i)=>ribbon(line.line[i],b,line.w));
  // Include the forecourt and the official four road edges. Small side margins
  // represent sidewalks and close the seam between street and campus polygons.
  const walkPolys=[...zones.map(s=>s.ring),...roads.flatMap(r=>r.line.slice(1).map((b,i)=>ribbon(r.line[i],b,r.w+3.9))),...paths.flatMap(p=>p.polys)];
  const walkBounds=walkPolys.map(p=>({poly:p,...bounds(p)}));
  function outdoors(x,z){return walkBounds.some(p=>x>=p.l&&x<=p.r&&z>=p.n&&z<=p.s&&inside(x,z,p.poly));}
  const structures=places.filter(p=>p.kind==="building");
  const barriers=places.filter(p=>p.kind==="building"||p.kind==="pond");
  const posts=[],trees=[];
  function blocked(x,z,r=.37){
    for(const p of barriers){
      if(x<p.l-r||x>p.r+r||z<p.n-r||z>p.s+r)continue;
      // Covered atrium is part of the indoor building.
      if(distance(x,z,p)<r)return true;
    }
    return posts.some(p=>x>=p.l-r&&x<=p.r+r&&z>=p.n-r&&z<=p.s+r&&distance(x,z,p)<r)||
      trees.some(p=>(x-p.x)**2+(z-p.z)**2<(p.radius+r)**2);
  }
  function addPost(poly){posts.push({ring:poly,...bounds(poly)});}
  addPost(rect(577,577,603,583));addPost(rect(629,573,637,584));
  const [sx,sz]=point(616,590);
  return {places,structures,point,toPlan,ring,rect,bounds,inside,edgeDistance,distance,capsule,radius,zones,roads,paths,gates,posts,trees,ribbon,outdoors,blocked,spawn:{x:sx,z:sz}};
})();

