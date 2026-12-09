"use strict";
const Architecture=(()=>{
  const plan=CampusPlan;
  // ShapeUtils uses earcut so a concave wing, notch, or atrium stays open.
  function slab(m,outer,y,c,holes=[]){
    const vec=loop=>loop.map(([x,z])=>new THREE.Vector2(x,z));
    const triangles=THREE.ShapeUtils.triangulateShape(vec(outer),holes.map(vec)),points=outer.concat(...holes);
    for(const t of triangles)m.face(t.map(i=>[points[i][0],y,points[i][1]]),c);
  }
  function edges(ring){
    const sign=Math.sign(ring.reduce((s,a,i)=>{const b=ring[(i+1)%ring.length];return s+a[0]*b[1]-b[0]*a[1];},0));
    return ring.map((a,i)=>{
      const b=ring[(i+1)%ring.length],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
      return {x:a[0],z:a[1],ux:dx/len,uz:dz/len,nx:sign*dz/len,nz:-sign*dx/len,len};
    });
  }
  function vertex(e,s,y,out=0){return [e.x+e.ux*s+e.nx*out,y,e.z+e.uz*s+e.nz*out];}
  function panel(m,e,s,y,w,h,c,out=.02){
    if(w<=0||h<=0)return;
    m.face([vertex(e,s,y,out),vertex(e,s+w,y,out),vertex(e,s+w,y+h,out),vertex(e,s,y+h,out)],c, .89+.075*e.nz-.085*e.nx);
  }
  function ledge(m,e,s,y,w,h,depth,c,back=0){
    panel(m,e,s,y,w,h,c,depth);
    m.face([vertex(e,s,y+h,back),vertex(e,s+w,y+h,back),vertex(e,s+w,y+h,depth),vertex(e,s,y+h,depth)],c,1.05);
    for(const end of [s,s+w])m.face([vertex(e,end,y,back),vertex(e,end,y,depth),vertex(e,end,y+h,depth),vertex(e,end,y+h,back)],c,.78);
  }
  function shell(m,loop,bottom,top,wall,roof,holes=[]){
    for(const r of [loop,...holes])for(const e of edges(r))panel(m,e,0,bottom,e.len,top-bottom,wall,0);
    slab(m,loop,top,roof,holes);
  }
  function topBand(m,loop,h,depth=.22){
    for(const e of edges(loop))ledge(m,e,0,h-.19,e.len,.21,depth,"#c0bbac");
  }
  function pane(m,e,x,y,w,h,mullion=false){
    panel(m,e,x,y,w,h,"#a8a99f",.042);
    panel(m,e,x+.08,y+.09,w-.16,h-.18,"#566969",.056);
    if(mullion)panel(m,e,x+w/2-.031,y+.08,.062,h-.15,"#bfbbb0",.07);
  }
  // Turn the inscription into small faces so it is legible in both renderers,
  // including from file:// without a texture loader or an external font.
  function inscription(m,e,s,y,w,h,words,color,out,vertical=false){
    if(typeof document==="undefined")return;
    const c=document.createElement("canvas"),px=18;
    c.width=vertical?px:px*words.length;c.height=vertical?px*words.length:px;
    const g=c.getContext("2d");g.fillStyle="#000";g.font="bold 16px 'Microsoft JhengHei',sans-serif";
    g.textAlign="center";g.textBaseline="middle";
    [...words].forEach((letter,i)=>g.fillText(letter,vertical?px/2:(i+.5)*px,vertical?(i+.5)*px:px/2));
    const mask=g.getImageData(0,0,c.width,c.height).data;
    for(let row=0;row<c.height;row++){
      let start=-1;
      for(let col=0;col<=c.width;col++){
        const on=col<c.width&&mask[4*(row*c.width+col)+3]>105;
        if(on&&start<0)start=col;
        if(!on&&start>=0){
          panel(m,e,s+w*(1-col/c.width),y+h*(1-(row+1)/c.height),w*(col-start)/c.width,h/c.height,color,out);
          start=-1;
        }
      }
    }
  }
  const profiles={
    fins:["#aaab9f","#898978"],materials:["#efebe0","#a46046"],concrete:["#d3cfc0","#a9a594"],
    tile:["#c1a371","#a48553"],ochre:["#c9b98e","#ae9b6c"],tan:["#cebc99","#ae9877"],
    research:["#c8c8c1","#999d98"],bands:["#ccd0bd","#a5ac91"],screen:["#c8b78d","#e4dfd0"],
    third:["#c5b88d","#a2977e"],library:["#c8c8bd","#c3a57c"],admin:["#c5c6bd","#c9a774"],
    complex:["#cfcec4","#ccac7c"],dorm:["#c9cbc6","#b89378"],everlight:["#d1d0c7","#acb5ae"],
    pioneer:["#c4c6c0","#b1b2ad"],student:["#e3ddcb","#9b6952"]
  };
  function facade(m,e,base,top,levels,style){
    if(e.len<1.4)return;
    const [wall,accent]=profiles[style],story=(top-base)/levels;
    if(style==="student"){
      panel(m,e,0,base,e.len,2.15,"#a67860",.022);
      if(e.len>4.5){
        const n=Math.max(2,Math.round(e.len/3.3)),bay=e.len/n;
        for(let i=0;i<n;i++){
          const u=(i+.42)*bay;panel(m,e,u,3.45,bay*.20,top-4.45,"#838582",.03);
          ledge(m,e,u-.16,3.25,.18,top-4.12,.26,wall);
          for(let y=3.9;y<top-1;y+=1.1)panel(m,e,u,y,bay*.2,.075,"#d3cbb9",.05);
        }
      }
      return;
    }
    const cadence=style==="fins"?1.52:style==="pioneer"?2:style==="dorm"?2.5:3.05;
    const count=Math.max(1,Math.round(e.len/cadence)),bay=e.len/count;
    for(let f=0;f<levels;f++){
      const y=base+f*story;
      if(["bands","research","everlight","third","dorm"].includes(style))
        ledge(m,e,0,y+.13,e.len,.22,style==="everlight"?.31:.18,wall);
      if(style==="materials")panel(m,e,.12,y+.23,e.len-.24,story*.23,accent,.025);
      for(let i=0;i<count;i++){
        const s=i*bay;
        const width=bay*(style==="fins"?.66:style==="library"?.30:style==="student"?.22:style==="pioneer"?.53:.73);
        pane(m,e,s+(bay-width)/2,y+story*.32,width,story*(style==="fins"?.57:.50),width>1.2);
        if(style==="pioneer"){
          const shade=(i+f)%3===0?.52:.33;
          ledge(m,e,s+bay*.16,y+story*.78,width+.18,.16,shade,wall);
          ledge(m,e,s+bay*.16,y+story*.29,.12,story*.5,shade,wall);
        }
        if(style==="library")panel(m,e,s+bay*.03,y+story*.26,bay*.27,story*.60,accent,.03);
        if(style==="dorm"&&f>0)ledge(m,e,s+.1,y+.19,bay-.2,.36,.35,accent);
        if(style==="screen"){
          const size=bay/6;
          for(let j=0;j<6;j++)for(let k=0;k<2;k++){
            const u=s+(j+.50)*size,v=y+story*.65+k*size*.7;
            m.face([vertex(e,u-size*.42,v,.11),vertex(e,u,v+size*.42,.11),vertex(e,u+size*.42,v,.11),vertex(e,u,v-size*.42,.11)],"#deddd0");
          }
        }
      }
    }
    if(["materials","fins","tile","ochre","complex","admin","dorm"].includes(style)){
      const step=style==="fins"?1:style==="complex"||style==="admin"?2:1;
      for(let i=0;i<=count;i+=step){
        const s=Math.max(0,Math.min(e.len-.22,i*bay-.11));
        ledge(m,e,s,base,.22,top-base,style==="fins"?.36:.16,style==="materials"?"#eeebdf":wall);
      }
    }
  }
  function stairs(m,e,s,width,top,reach){
    for(let i=0;i<5;i++)ledge(m,e,s,.13,width,top*(i+1)/5,reach*(5-i)/5,"#beb9a9");
  }
  function doorway(m,p,e,style){
    const u=(p.front.x-e.x)*e.ux+(p.front.z-e.z)*e.uz;
    const w=Math.min(style==="student"?8:style==="materials"?8.6:style==="library"?7:3.6,e.len*.8);
    const s=Math.max(.05,Math.min(e.len-w-.05,u-w*.5)),rise=style==="student"?1.65:.55;
    stairs(m,e,s,w,rise,style==="student"?3.15:1.5);
    panel(m,e,s+.15,rise+.1,w-.3,2.08,"#404f4e",.11);
    for(let i=1;i<4;i++)panel(m,e,s+w*i/4,rise+.1,.09,2.08,"#c1c0b2",.14);
    if(style==="student")return;
    if(style==="library"){
      ledge(m,e,s-.05,3.62,w+.1,.76,1.1,"#b7b7ac");
      for(const side of [s,s+w-.47])ledge(m,e,side,.15,.47,4.22,1.09,"#b8b9ae");
      for(let i=0;i<=13;i++)panel(m,e,s+i*w/14,4.38,.055,.43,"#817b65",1.03);
      panel(m,e,s,4.78,w,.08,"#a69d81",1.04);
    }else{
      const canopy=style==="materials"?1.65:.70;
      ledge(m,e,s,2.67,w,.25,canopy,style==="materials"?"#e4dfcc":"#c3bbab");
      if(style==="materials"){
        for(const f of [.05,.38,.70,.96]){const a=vertex(e,s+f*w,.50,canopy-.22);m.cylinder(a[0],a[1],a[2],.20,.20,2.17,"#d8d4c4",8);}
        // Low approach ramp alongside the steps; railings follow its incline.
        const a=s+.15,b=s+w*.72,near=.25,far=2.3;
        m.face([vertex(e,a,.20,far),vertex(e,b,.69,far),vertex(e,b,.69,near),vertex(e,a,.20,near)],"#b6b7ac");
        for(let j=0;j<4;j++){
          const pos=(i)=>vertex(e,a+(b-a)*i,.38+.49*i+j*.13,far);
          const l=pos(0),r=pos(1);m.face([l,r,[r[0],r[1]+.04,r[2]],[l[0],l[1]+.04,l[2]]],"#919c99");
        }
      }
    }
  }
  function pitched(m,loop,h,rise,roof="#686c64"){
    const {l,r,n,s}=plan.bounds(loop),z=(n+s)/2,corners=[[l,h,n],[r,h,n],[r,h,s],[l,h,s]],a=[l,h+rise,z],b=[r,h+rise,z];
    m.face([corners[0],corners[1],b,a],roof,.90);m.face([corners[3],corners[2],b,a],roof,1.05);
    return {l,r,n,s,z};
  }
  function redHouse(m,p){
    const h=p.h,all=edges(p.ring);
    shell(m,p.ring,.14,h,"#a75b43","#a35c43");
    const {l,r,n,s,z}=pitched(m,p.ring,h,.88,"#62645d");
    for(const end of [l,r])m.face([[end,h-.18,n],[end,h-.18,s],[end,h+1.03,z]],"#89877c");
    for(let i=0;i<all.length;i++){
      const e=all[i],gable=i===1||i===3,nw=gable?3:5;
      panel(m,e,0,.14,e.len,.46,"#796e5d",.03);
      for(let row=0;row<24;row++){
        for(let col=0;col<Math.ceil(e.len/.65);col++){
          if((row*7+col*13)%6!==0)continue;
          const u=col*.65+(row%2)*.29;
          if(u+.47<e.len)panel(m,e,u,.66+row*.205,.47,.14,(row+col)%2?"#b86b51":"#914f3c",.014);
        }
      }
      for(let j=0;j<=nw;j++)ledge(m,e,Math.min(e.len-.12,j*e.len/nw),.60,.12,h-.6,.12,"#9b533d");
      for(let f=0;f<2;f++)for(let j=0;j<nw;j++){
        if(f===0&&i===p.front.i&&j===1)continue;
        const w=(e.len/nw)*.52,x=(j+.5)*e.len/nw-w*.5,y=f===0?.88:3.26,wh=1.64;
        panel(m,e,x-.065,y-.09,w+.13,wh+.19,"#e0d9c7",.075);panel(m,e,x,y,w,wh,"#52615b",.085);
        panel(m,e,x+w*.47,y,.045,wh,"#ddd9c9",.095);
        panel(m,e,x,y+wh*.54,w,.06,"#ddd9c9",.095);
        ledge(m,e,x-.09,y-.12,w+.18,.09,.105,"#d8cbb1");
      }
      if(gable){for(let j=0;j<12;j++)ledge(m,e,j*e.len/12,h-.40,e.len/12*.59,.18,.07,"#a7a294");}
    }
    const e=all[p.front.i],w=e.len*.56,u=(e.len-w)/2;
    panel(m,e,e.len*.39,.48,e.len*.22,1.95,"#d8d5c7",.08);
    ledge(m,e,u,2.35,w,.19,1.08,"#735b4b");
    for(const f of [.10,.90]){const a=vertex(e,u+w*f,.18,.94);m.cylinder(a[0],a[1],a[2],.10,.10,2.19,"#d7d3be",10);}
    const high=vertex(e,e.len/2,2.96,0),low=vertex(e,e.len/2,2.74,1.18);
    m.face([vertex(e,u-.10,2.53,0),high,low,vertex(e,u-.10,2.48,1.18)],"#70594d");
    m.face([high,vertex(e,u+w+.10,2.53,0),vertex(e,u+w+.10,2.48,1.18),low],"#64534a");
    const c=vertex(e,e.len*.5,h+.30,.065);m.face([[c[0],c[1]+.24,c[2]],vertex(e,e.len*.5+.46,h+.29,.065),[c[0],c[1]-.1,c[2]],vertex(e,e.len*.5-.46,h+.29,.065)],"#c3bfb0");
  }
  function history(m,p){
    shell(m,p.ring,.14,p.h,"#c9bd9f","#8a9380");
    for(const e of edges(p.ring)){
      if(e.len<4)continue;
      for(let i=0,N=Math.floor(e.len/2.65);i<N;i++){
        const u=i*e.len/N;panel(m,e,u+.17,.23,e.len/N-.31,2.48,"#6e7667",.02);
        const v=vertex(e,u+.10,.15,.16);m.cylinder(v[0],v[1],v[2],.17,.17,2.9,"#d0c4a4",8);
      }
      ledge(m,e,0,2.98,e.len,.24,.4,"#d5cbb0");
    }
    const ridge=plan.rect(287,351,406,363);shell(m,ridge,p.h,p.h+.5,"#a0987d","#828578");pitched(m,ridge,p.h+.5,.67);
    for(const x of [312,370]){const [xx,zz]=plan.point(x,357);m.cylinder(xx,p.h+1.11,zz,.29,.29,.39,"#9b8167",12);}
  }
  function metroEntrance(m,p){
    const [a,b,,d]=p.ring;
    const xyz=(u,y,v)=>[a[0]+(b[0]-a[0])*u+(d[0]-a[0])*v,y,a[1]+(b[1]-a[1])*u+(d[1]-a[1])*v];
    function block(u,v,end,side,y,top,color,cap=color){
      const poly=[[u,v],[end,v],[end,side],[u,side]].map(([s,t])=>{const [x,,z]=xyz(s,0,t);return [x,z];});
      shell(m,poly,y,top,color,cap);
    }
    block(0,0,1,1,.13,.23,"#a6aaa2","#9da8a6");
    block(.02,.03,.12,.97,.23,2.65,"#80918c");
    for(const v of [.03,.90]){
      block(.09,v,.99,v+.07,.23,.85,"#82958f","#ced3c9");
      for(const u of [.15,.44,.73,.90])block(u,v,u+.026,v+.07,.85,2.69,"#829590");
    }
    // The landing looks down two escalator runs. Treads rise towards the street.
    for(let i=0;i<12;i++){
      const u=.21+i*.062;
      block(u,.13,u+.062,.87,.23,.25+i*.035,"#515d5e","#808b88");
    }
    for(const v of [.11,.49,.86]){
      const rail=[xyz(.19,.48,v),xyz(.98,1.02,v),xyz(.98,1.10,v),xyz(.19,.56,v)];
      m.face(rail,"#394b4a");
    }
    // Faceted translucent-looking canopy with visible metal ribs.
    const profile=[[0,2.56],[.16,2.85],[.50,3.00],[.84,2.85],[1,2.56]];
    for(let j=1;j<profile.length;j++){
      const [v,y]=profile[j-1],[w,h]=profile[j];
      const strip=(u,end,lift,c)=>m.face([xyz(u,y+lift,v),xyz(end,y+lift,v),xyz(end,h+lift,w),xyz(u,h+lift,w)],c);
      strip(.01,.91,0,["#89b5b3","#b4d6ce","#a3c8c1","#77aaa9"][j-1]);
      for(const u of [.01,.16,.31,.46,.61,.76,.90])strip(u,u+.014,.012,"#e0e2d5");
    }
    block(.88,.02,.92,.98,2.08,2.6,"#284456");
    const front=edges(p.ring)[1];
    inscription(m,front,front.len*.09,2.14,front.len*.82,.37,"忠孝新生","#f9f8ed",-.075*(p.w));
    // A roadside exit marker carries the two line colours and a large exit number.
    block(.72,.89,.86,.99,.84,3.8,"#233e50");
    const side=edges(p.ring)[2],s=side.len*.14,w=side.len*.14;
    panel(m,side,s,3.24,w,.49,"#edc755",.01);
    inscription(m,side,s+w*.24,3.25,w*.52,.45,"4","#263d49",.022);
    panel(m,side,s,3.03,w*.5,.14,"#297cbe",.012);
    panel(m,side,s+w*.5,3.03,w*.5,.14,"#ee9a3e",.012);
  }
  function build(m,p){
    if(p.style==="metro"){metroEntrance(m,p);return;}
    if(p.style==="red"){redHouse(m,p);return;}
    if(p.style==="history"){history(m,p);return;}
    const style=p.style,[wall,accent]=profiles[style],isTower=style==="admin"||style==="complex";
    const h=isTower?(style==="admin"?6.1:8.4):p.h,levels=isTower?3:p.levels;
    shell(m,p.ring,.13,h,wall,"#bab9ab",p.atrium?[p.atrium]:[]);
    const all=edges(p.ring);
    for(const e of all)facade(m,e,.26,h-.21,levels,style);
    topBand(m,p.ring,h);
    if(style==="third"){
      const well=p.atrium;for(const e of edges(well))panel(m,e,0,5.65,e.len,h-5.65,"#cfc5aa",0);
      slab(m,well,5.66,"#a3aca3");
      const b=plan.bounds(well);for(let x=b.l+.4;x<b.r;x+=2.5)m.box(x,h-.25,b.z,.12,.12,b.d,"#b0b09f");
    }
    if(isTower){
      const core=style==="admin"?plan.rect(504,438,575,491):plan.ring("684,417 786,417 786,443 803,443 803,546 711,546 711,532 684,532");
      shell(m,core,h,p.h,accent,"#bebcad");
      for(const e of edges(core)){
        facade(m,e,h+.05,p.h-.20,p.levels-3,style);
        if(e.len<8)continue;
        const w=e.len*.26,s=e.len*.37;panel(m,e,s,h+.14,w,p.h-h-.40,"#7a776b",.37);
        for(let i=0;i<=5;i++)panel(m,e,s+w*i/5-.045,h+.14,.09,p.h-h-.40,"#d2caba",.39);
        for(let y=h+.32;y<p.h-.35;y+=.59)panel(m,e,s,y,w,.095,"#cfc8b9",.40);
      }
      topBand(m,core,p.h);
    }
    if(style==="student"){
      const e=all[p.front.i];
      // Photo 19: largely solid cream front, recessed tall window strips,
      // a deep roof edge and a broad stair above the reddish base.
      panel(m,e,0,.2,e.len,2.5,"#945d48",.11);
      panel(m,e,0,2.7,e.len,h-2.7,"#ded7c3",.13);
      for(const f of [.29,.49,.69]){
        const w=e.len*.087,s=e.len*f;panel(m,e,s,4.1,w,h-4.9,"#7f8180",.15);
        for(let y=4.5;y<h-.8;y+=1.2)panel(m,e,s,y,w,.075,"#c8c3b9",.17);
        ledge(m,e,s-.18,3.8,.22,h-4.15,.42,"#e9e1ce");
      }
      ledge(m,e,0,h-.69,e.len,.72,.6,"#d5cbbb");
      ledge(m,e,0,3.85,e.len,.54,1.35,"#d3c8ad");
      inscription(m,e,e.len*.18,3.91,e.len*.64,.35,"中正紀念館","#8e5e38",1.37);
    }
    doorway(m,p,all[p.front.i],style);
  }
  function gate(m){
    for(const [i,p] of plan.posts.entries()){
      if(i===0){shell(m,p.ring,.13,1.15,"#bba994","#c9b9a7");continue;}
      shell(m,p.ring,.14,5.90,"#b7a18b","#c7b8a3");
      const e=edges(p.ring)[2],u=e.len*.5;
      inscription(m,e,u-.23,.74,.46,4.15,"國立臺北科技大學","#594d43",.055,true);
      panel(m,e,u-.21,5.10,.42,.32,"#465f6f",.05);
    }
  }
  function field(m,p){
    if(p.kind==="track"){
      const r=plan.radius;
      slab(m,plan.ring("871,410 891,407 918,620 895,624"),.19,"#b87860");
      slab(m,p.ring,.21,"#b77561");
      for(let k=1;k<6;k++){slab(m,plan.capsule(r-k*.34),.211+k*.009,"#e9ceb7");slab(m,plan.capsule(r-k*.34-.048),.215+k*.009,"#b77561");}
      slab(m,plan.capsule(r-2.12),.28,"#91b27b");return;
    }
    const [a,b,,d]=p.ring;
    const pt=(u,v)=>[a[0]+(b[0]-a[0])*u+(d[0]-a[0])*v,a[1]+(b[1]-a[1])*u+(d[1]-a[1])*v];
    const line=(u,v,s,t)=>slab(m,plan.ribbon(pt(u,v),pt(s,t),.075),.24,"#f6e9d3");
    slab(m,p.ring,.2,p.id==="court"?"#b6856a":"#8aa68b");
    for(const f of [.06,.94]){line(f,.07,f,.93);line(.06,f,.94,f);}
    line(.5,.07,.5,.93);
    if(p.id==="tennis"){for(const f of [.17,.83])line(.06,f,.94,f);line(.25,.5,.75,.5);for(const f of [.25,.75])line(f,.17,f,.83);}
    else for(const f of [.23,.77])line(f,.33,f,.67);
  }
  return {slab,shell,build,gate,field};
})();

