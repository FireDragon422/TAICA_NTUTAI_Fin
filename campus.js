/* Campus coordinates run east along +x and south along +z. All dimensions are
   game units. Building footprints drive both the map and collision detection. */
"use strict";
const Campus = (() => {
  const mapSource = "https://www.ntut.edu.tw/p/404-1007-53400.php?Lang=zh-tw";
  const {places,spawn}=CampusPlan;
  const notes={
    gate:{en:"Main Gate",tag:"校園入口",tint:"#e3ecdb",text:"北科大的正門面向忠孝東路三段。從兩側石柱之間走進校園，沿著步道向北，就能前往教學區；向東則可往建國側門。"},
    red:{en:"Red House",tag:"歷史建築",tint:"#efe5d7",text:"這棟兩層紅磚建築落成於 1926 年，最初用來典藏書籍。當年臺北工業學校四個科別的師生共同參與建造，如今仍能從紅磚外牆讀到北科的校史。",source:"https://archive.ntut.edu.tw/p/404-1050-92391.php?Lang=zh-tw"},
    lib:{en:"University Library",tag:"學習空間",tint:"#e5eadf",text:"從忠孝正門進校後，圖書館位於左側教學區。這裡提供館藏查詢、借閱與閱讀空間，是找文獻、準備報告與課後自修的一站。",source:"https://lib.ntut.edu.tw/"},
    materials:{en:"Materials & Resources",tag:"教學研究",tint:"#e1eae3",text:"材資館是材料及資源工程系與資源工程研究所的教學研究據點。館內的礦物岩石標本室，也讓學生有機會從實物認識地質材料。",source:"https://imre.ntut.edu.tw/"},
    student:{en:"Student Activity Center",tag:"校園生活",tint:"#eae6d7",text:"學生活動中心位於主校區靠建國南路的一側。這裡是學生參與活動與運動的場所，五樓設有球場。",source:"https://pe.ntut.edu.tw/p/412-1020-2078.php?Lang=zh-tw"}
  };
  // Numbers are filenames in the university's labelled Campus Map gallery.
  const gallery={gate:"30",guang:"2",memorial:"1",civil:"3",materials:"4",design:"5",hongyu:"6+7",six:"6+7",
    one:"8",four:"9",bio:"10+21",alumni:"10+21",chemeng:"11",two:"12",three:"13",common:"14",molecular:"15",
    chem:"16",lib:"17",admin:"18",student:"19",complex:"20",red:"22",history:"23",pioneer:"24",dorm1:"26",
    dorm2:"26",tennis:"28",court:"28",track:"29",everlight:"32"};
  const features={
    gate:"從忠孝東路望進校園，入口西側是矮牆，東側是直立的校名柱。",
    red:"辨認紅樓，可以先找正面的灰色山牆。二樓三扇白框長窗下方，是兩根細柱支撐的小門廊。",
    materials:"沿入口坡道可以看見淺色柱架；各層窗下的磚紅色橫帶，讓這棟長條校舍容易辨認。",
    lib:"圖書館入口退入柱框之間，上方有水平露臺。沿外牆向南可到相鄰的行政大樓。",
    student:"從階梯看向活動中心，正面幾道狹長的窗一直延伸到深屋簷下方。",
    history:"校史館設於一大川堂。修復保留柱廊與屋頂太子樓，長條翼身沿校園中央轉折。",
    three:"建築圍繞中央挑高中庭，外側連續走廊及窗列形成水平線條。",
    four:"第四教學大樓呈南北狹長形，立面的格狀遮陽是辨認線索。"
  };
  for(const p of places){
    p.source=mapSource;Object.assign(p,notes[p.id]);p.feature=features[p.id];
    if(gallery[p.id])p.photo="https://www-en.ntut.edu.tw/var/file/6/1006/img/1776/Visit_Taipei_Tech_pic"+gallery[p.id]+".jpg";
  }
  Object.assign(places.find(p=>p.id==="metro"),{
    tag:"捷運出入口",tint:"#dceae6",sourceName:"臺北捷運車站資訊",source:"https://web.metro.taipei/pages2026/WebStation/089",
    mapUrl:"https://www.google.com/maps/search/?api=1&query="+encodeURIComponent("捷運忠孝新生站4號出口 台北市"),
    text:"忠孝新生站是板南線（BL14）與中和新蘆線（O07）的轉乘站。4 號出口在忠孝東路三段與新生南路一段交叉口，靠北科大這一側。從這裡沿忠孝東路往東走，就會到忠孝正門。"
  });
  const stamps=Object.keys(notes).map(id=>places.find(p=>p.id===id));
  const at=p=>p.entry;
  const savedColors = new Map();
  function color(hex, shade) {
    const k=hex+":"+shade;
    if (!savedColors.has(k)) {
      const n=parseInt(hex.slice(1),16);
      savedColors.set(k,[n>>16,(n>>8)&255,n&255].map(c=>Math.min(1,c*shade/255)));
    }
    return savedColors.get(k);
  }
  class Model {
    constructor(){this.triangles=[];}
    face(points,hex,shade=1){
      const c=color(hex,shade);
      for(let i=1;i<points.length-1;i++) for(const p of [points[0],points[i],points[i+1]]) this.triangles.push(...p,...c);
    }
    box(x,y,z,w,h,d,c){
      const a=x-w/2,b=x+w/2,l=z-d/2,r=z+d/2,t=y+h;
      this.face([[a,t,l],[a,t,r],[b,t,r],[b,t,l]],c,1.05);
      this.face([[a,y,r],[b,y,r],[b,t,r],[a,t,r]],c,.94);
      this.face([[b,y,r],[b,y,l],[b,t,l],[b,t,r]],c,.79);
      this.face([[b,y,l],[a,y,l],[a,t,l],[b,t,l]],c,.81);
      this.face([[a,y,l],[a,y,r],[a,t,r],[a,t,l]],c,.98);
    }
    tile(x,z,w,d,c,y=.08){
      this.face([[x-w/2,y,z-d/2],[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2]],c);
    }
    cylinder(x,y,z,rx,rz,h,c,n=10,top=1){
      const ring=(scale,yy)=>Array.from({length:n},(_,i)=>[x+rx*scale*Math.cos(i*2*Math.PI/n),yy,z+rz*scale*Math.sin(i*2*Math.PI/n)]);
      const a=ring(1,y),b=ring(top,y+h);
      for(let i=0;i<n;i++){const j=(i+1)%n;this.face([a[i],a[j],b[j],b[i]],c,.84-.13*Math.cos((i+.5)*2*Math.PI/n));}
      this.face(b,c,1.05);
    }
    finish(){const data=new Float32Array(this.triangles);this.triangles=null;return data;}
  }
  function crown(m,x,y,z,r,h,c,seed){
    const n=7, rings=[];
    for(const [layer,scale,offset] of [[0,.35,0],[.25,.94,.11],[.60,1,.27],[.91,.56,.16],[1,.13,.10]]){
      const ring=[];
      for(let i=0;i<n;i++){const a=i*2*Math.PI/n+seed+offset, s=scale*(1+.085*Math.sin(i*17+seed));ring.push([x+r*s*Math.cos(a),y+layer*h,z+r*s*Math.sin(a)]);}
      rings.push(ring);
    }
    for(let j=0;j<4;j++) for(let i=0;i<n;i++){
      const k=(i+1)%n,shade=.80+.05*j-.105*Math.cos(i*2*Math.PI/n+seed)+.032*Math.sin(i*4+j);
      m.face([rings[j][i],rings[j][k],rings[j+1][k],rings[j+1][i]],c,shade);
    }
    m.face(rings[4],c,1.05);
  }
  const greens=["#84a86b","#749d60","#a2b86a","#678e5c","#91ad75"];
  function tree(m,x,z,s=1,seed=0){
    const i=Math.abs(Math.floor(seed*7))%5;
    m.cylinder(x+.45*s,.14,z+.28*s,1.50*s,.86*s,.035,"#a4b78d",10);
    m.cylinder(x,.13,z,.22*s,.23*s,2.7*s,"#796447",7,.78);
    crown(m,x,1.8*s,z,1.57*s,3.65*s,greens[i],seed);
    crown(m,x-.72*s,2.13*s,z+.22*s,.92*s,1.95*s,greens[(i+1)%5],seed+.5);
  }
  function bench(m,x,z){
    m.box(x,.1,z,2.5,.42,.66,"#666f5f");m.box(x,.52,z,3,.17,.85,"#b38b56");m.box(x,.68,z-.34,3,.52,.13,"#af8455");
  }
  function lamp(m,x,z){
    m.cylinder(x,.11,z,.11,.11,3.3,"#677261",6);m.cylinder(x,3.35,z,.36,.36,.42,"#f4ddb0",6);
    m.cylinder(x,3.77,z,.45,.45,.22,"#566e60",6,.25);
  }
  return {Model,places,stamps,spawn,at,tree,bench,lamp,mapSource};
})();
