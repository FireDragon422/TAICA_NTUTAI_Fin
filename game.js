"use strict";
(() => {
  const $=s=>document.querySelector(s);
  const icon=id=>'<svg aria-hidden="true"><use href="#i-'+id+'"/></svg>';
  const {places,stamps,spawn,at}=Campus;
  const stampNumber=p=>stamps.indexOf(p)+1;
  const number=p=>String(stampNumber(p)).padStart(2,"0");
  const indexById=new Map(places.map(p=>[p.id,p]));
  const demo=Scenery.demo(), models=new Map(), keys=new Set();
  const world=$("#world"), game=$("#game"), dialog=$("#dialog"), body=$("#dialog-body");
  const player={...spawn,turn:0,distance:0,pose:2};
  const camera={x:spawn.x,z:spawn.z,angle:.34,tilt:.78,zoom:1};
  const runKey="ntut-campus-explorer.run.v1";
  let runId="";
  try{runId=localStorage.getItem(runKey)||"";}catch{}
  const scoped=key=>runId?key+"."+runId:key;
  const storeKey=()=>scoped("ntut-campus-explorer.stamps.v1");
  const endingKey=()=>scoped("ntut-campus-explorer.ending.v1");
  const fishKey=()=>scoped("ntut-campus-explorer.fishing.v1");
  const halls=HallChallenges.halls,hallIds=Object.keys(halls),badges=new Set(),lastPairs=new Map();
  const badgeKey=id=>scoped("ntut-campus-explorer.badge.v1."+id);
  const studyBadges=new Set();
  let fishState=Fishing.empty(),fishStorage=true,catLife=null,sideBusy=false;
  const catWorld=()=>catLife||(catLife=Shaomai.create());
  const pondPlace=indexById.get("pond");
  const catTarget={id:"shaomai",name:"校貓燒賣",get entry(){return catWorld().cat;}};
  let walkingGuide=null;
  let quiz=null,presidents=null,speaker=null,conversationStep=0,award=null;
  function readAward(){
    try{
      const a=JSON.parse(localStorage.getItem(endingKey()));
      if(a&&["current","former"].includes(a.role)&&typeof a.name==="string"&&/^\d{4}-\d\d-\d\d$/.test(a.date))award=a;
    }catch{}
  }
  readAward();
  function readBadges(){
    try{
      for(const id of hallIds)if(localStorage.getItem(badgeKey(id))==="1")studyBadges.add(id);
      const saved=fishStorage&&localStorage.getItem(fishKey());if(saved)fishState=Fishing.restore(JSON.parse(saved),hallIds);
    }catch{}
    badges.clear();for(const id of studyBadges)badges.add(id);
    for(const pair of fishState.trades)for(const id of pair)badges.add(id);
  }
  readBadges();
  let visited=new Set(),running=false,worldData=null,avatarData=null,streetLife=null,frame=0,last=0,dirty=true,lastPaint=0;
  let nearest=null,target=null,drag=null,modal="",modalPlace=null,returnTo="",toastTimer=0,resizeFrame=0,artPending=true;
  function readStamps(){
    try{const data=JSON.parse(localStorage.getItem(storeKey())||"[]");if(Array.isArray(data))for(const id of data)if(stamps.some(p=>p.id===id))visited.add(id);}catch{}
  }
  readStamps();
  const ready=()=>visited.size===stamps.length&&studyBadges.size===hallIds.length;
  const findMessage="手冊集滿了！打開全區地圖，從兩位師長中找到現任校長，請他頒獎。";
  function specimen(p){if(!models.has(p.id))models.set(p.id,Scenery.specimen(p));return models.get(p.id);}
  function drawSpecimen(canvas,p){
    const item=specimen(p),w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
    const scale=Math.min(w/(item.size*1.43),h/(item.size*.48+p.h*.88+3));
    AtlasRenderer.paint(canvas,AtlasRenderer.view(p.x,p.z,p.h*.42,scale,p.id==="student"?-.92:p.id==="red"?1.02:p.id==="lib"?1.07:.57,.49),[{data:item.data}],Math.min(devicePixelRatio||1,2));
  }
  function pin(ctx,x,y,r){
    ctx.save();ctx.translate(x,y);ctx.lineWidth=r*.20;ctx.strokeStyle="#fff8e5";ctx.fillStyle="#dc773c";
    ctx.beginPath();ctx.moveTo(0,0);ctx.bezierCurveTo(-r*.35,-r*.66,-r,-r,-r,-r*1.65);ctx.arc(0,-r*1.65,r,Math.PI,0);
    ctx.bezierCurveTo(r,-r,r*.35,-r*.66,0,0);ctx.fill();ctx.stroke();
    ctx.beginPath();ctx.arc(0,-r*1.65,r*.31,0,Math.PI*2);ctx.fillStyle="#fff9e8";ctx.fill();ctx.restore();
  }
  function overviewCamera(w,h){
    const angle=.30,tilt=.76,base=AtlasRenderer.view(0,0,0,1,angle,tilt);
    // Frame actual model bounds. The same meshes appear in the walking scene.
    const corners=CampusPlan.zones.flatMap(s=>s.ring.map(([x,z])=>[x,0,z]));
    for(const p of places)for(const [x,z] of p.ring)corners.push([x,p.h+1,z]);
    for(const r of CampusPlan.roads)for(const [x,z] of r.line)corners.push([x,0,z]);
    const projected=corners.map(p=>AtlasRenderer.project(base,0,0,...p));
    const xs=projected.map(p=>p[0]),ys=projected.map(p=>p[1]);
    const l=Math.min(...xs),r=Math.max(...xs),t=Math.min(...ys),b=Math.max(...ys);
    const side=(r+l)/2,deep=(b+t)/2/Math.sin(tilt);
    return AtlasRenderer.view(side*Math.cos(angle)+deep*Math.sin(angle),-side*Math.sin(angle)+deep*Math.cos(angle),0,Math.min(w*.94/(r-l),h*.78/(b-t)),angle,tilt);
  }
  function drawHome(){
    if(running){artPending=true;return;}artPending=false;
    const canvas=$("#hero-art"),w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
    const ratio=Math.min(devicePixelRatio||1,2),v=overviewCamera(w,h);
    const ctx=AtlasRenderer.paint(canvas,v,demo.items,ratio);
    for(const pos of demo.pins){const [x,y]=AtlasRenderer.project(v,w,h,...pos);pin(ctx,x*ratio,y*ratio,Math.max(4.3,w*.0092)*ratio);}
    for(const p of stamps)drawSpecimen(document.getElementById("art-"+p.id),p);
  }
  function updateCount(){
    $("#play-label").textContent=award?"查看本局獎狀":"開始探索";
    document.querySelectorAll(".count").forEach(el=>el.textContent=visited.size+" / "+stamps.length);
    for(const p of stamps){const card=document.getElementById("card-"+p.id);card.classList.toggle("stamped",visited.has(p.id));
      card.querySelector(".card-no").textContent=(visited.has(p.id)?"✓ ":"")+number(p);}
  }
  for(const p of stamps){
    const card=document.createElement("button");card.className="card";card.id="card-"+p.id;
    card.style.setProperty("--tint",p.tint);card.innerHTML='<div class="card-art"><canvas id="art-'+p.id+'" aria-hidden="true"></canvas><span class="card-no"></span></div><div class="card-body"><h3>'+p.name+'</h3><small lang="en">'+p.en+'</small>'+icon("arrow")+'</div>';
    card.addEventListener("click",()=>showPlace(p,"preview",""));$("#cards").append(card);
  }
  updateCount();
  function notify(text){const el=$("#toast");el.textContent=text;el.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.hidden=true,3000);}
  function openDialog(type,kicker,title,content){
    keys.clear();drag=null;modal=type;dialog.classList.toggle("map-dialog",type==="map");
    $("#dialog-kicker").textContent=kicker;$("#dialog-title").textContent=title;body.innerHTML=content;
    if(!dialog.open)dialog.showModal();$("#dismiss").focus({preventScroll:true});dialog.scrollTop=0;
  }
  function closeDialog(){if(dialog.open)dialog.close();}
  dialog.addEventListener("close",()=>{if(dialog.open)return;modal="";modalPlace=null;speaker=null;keys.clear();dirty=true;if(running)world.focus({preventScroll:true});});
  $("#dismiss").addEventListener("click",closeDialog);
  dialog.addEventListener("click",e=>{if(e.target===dialog){const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)closeDialog();}});
  function help(){
    openDialog("help","FIELD MANUAL","操作指南",
      '<div class="help-row"><strong>前後左右移動</strong><b><kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> 或方向鍵</b></div>'+
      '<div class="help-row"><strong>轉動視角</strong><b>按住畫面拖曳，或 <kbd>Q</kbd> <kbd>R</kbd></b></div>'+
      '<div class="help-row"><strong>拉近／拉遠</strong><b>滑鼠滾輪或畫面 ＋／−</b></div>'+
      '<div class="help-row"><strong>查看地點、打卡</strong><b><kbd>E</kbd> 或 <kbd>Space</kbd></b></div>'+
      '<div class="help-row"><strong>全區地圖／快走</strong><b><kbd>M</kbd> ／ 按住 <kbd>Shift</kbd></b></div>'+
      '<p>在手機上，按住左下角方向鍵移動，拖曳場景轉動視角。走近地標的互動位置，點選畫面上的地點名稱即可互動。</p><div class="dialog-actions"><button class="primary" data-action="dismiss">知道了</button></div>');
  }
  function findButtons(){
    if(award)return "";
    return '<div class="find-buttons"><button data-action="find-pond">'+icon("pin")+'找魚池</button><button data-action="find-cat">'+icon("compass")+'找燒賣</button></div>';
  }
  function journal(){
    readBadges();
    const finished=visited.size===stamps.length;
    openDialog("journal","EXPLORER JOURNAL","探索手冊",
      '<div class="final-task"><strong>'+ (award?'本局已結束':ready()?'最終任務・尋找校長':'最終任務・頒獎')+'</strong><p>'+
      (award?'你的本局獎狀已保存。':ready()?findMessage:'完成全部地標打卡與科館挑戰，即可尋找現任校長。已通過 '+studyBadges.size+' / '+hallIds.length+' 館挑戰。')+'</p>'+
      (ready()&&!award?'<p>若請到前任校長，就會領到肄業獎狀，這一局也會結束。</p><details class="identity-clue"><summary>看一個外觀提示</summary><p>留意西裝外套裡的灰色 V 領背心。</p></details>':'')+
      (award?'<button class="outline" data-action="award">查看本局獎狀</button>':ready()?'<button class="outline" data-action="map">查看師長位置</button>':'')+'</div>'+
      '<section class="fish-journal"><h3>燒賣的魚簍</h3>'+fishTotals()+'<p>紅樓後方可以釣魚。帶三隻魚找燒賣，即可隨機換兩枚還沒取得的科館徽章。</p>'+findButtons()+'</section>'+
      '<p><strong>'+(finished?'成就解鎖・北科校園探索者':'校園打卡任務')+'</strong><br>已收集 '+visited.size+' / '+stamps.length+' 枚地標印記。'+(finished?'你已走訪全部打卡點。':'走到地標附近，查看介紹即可蓋章。')+'</p>'+
      '<div class="progress-bar"><div style="width:'+visited.size/stamps.length*100+'%"></div></div>'+
      stamps.map(p=>'<button class="journal-row" data-place="'+p.id+'"><span>'+number(p)+'</span><strong>'+p.name+'</strong><em class="'+(visited.has(p.id)?'done':'')+'">'+(visited.has(p.id)?'✓ 已打卡':'尚未打卡')+' ›</em></button>').join("")+
      '<section class="badge-collection"><h3>科館徽章 <small>'+badges.size+' / '+hallIds.length+'</small></h3><p>'+
      (badges.size===hallIds.length?'已集滿所有科館徽章！':'選一枚徽章查看館舍。走到館外按 E 挑戰，兩題全對即可取得。')+'</p><div class="badge-grid">'+
      hallIds.map(id=>'<button class="hall-badge '+(badges.has(id)?'earned':'')+'" data-place="'+id+'"><b aria-hidden="true">'+halls[id].mark+'</b><span>'+indexById.get(id).name+'<small>'+(studyBadges.has(id)?(fishState.trades.some(pair=>pair.includes(id))?'燒賣贈章・挑戰完成':'✓ 挑戰完成'):badges.has(id)?'燒賣贈章・待挑戰':'待挑戰')+'</small></span></button>').join("")+'</div></section>'+
      '<div class="dialog-actions"><button class="outline" data-action="map">'+icon("map")+'全區地圖</button></div>');
  }
  function startQuiz(){
    const p=modalPlace;
    if(!running||!p||nearest!==p||!halls[p.id])return;
    const questions=HallChallenges.draw(p.id,lastPairs.get(p.id));
    lastPairs.set(p.id,questions.map(q=>q.number));quiz={p,questions,answers:[]};
    quizPage();
  }
  function quizPage(){
    const {p,questions,answers}=quiz,group=halls[p.id],q=questions[answers.length];
    openDialog("quiz","科館挑戰　·　第 "+(answers.length+1)+" / 2 題",p.name,
      '<span class="tag">'+group.subject+'</span><h3 class="quiz-question">'+q.prompt+'</h3><div class="quiz-choices">'+
      q.choices.map((c,i)=>'<button data-choice="'+i+'"><b>'+String.fromCharCode(65+i)+'</b>'+c+'</button>').join("")+'</div>'+
      '<p class="quiz-source">改編自原卷第 '+q.number+' 題 <a class="source" href="'+group.url+'" target="_blank" rel="noopener">查看考古題 ↗</a></p>');
    body.querySelector("[data-choice]").focus({preventScroll:true});
  }
  function answerQuiz(index){
    if(modal!=="quiz"||!quiz)return;
    const {p,questions,answers}=quiz,q=questions[answers.length];
    if(!q||!Number.isInteger(index)||index<0||index>=q.choices.length)return;
    answers.push(q.choices[index]);
    if(answers.length<questions.length){quizPage();return;}
    const score=questions.filter((q,i)=>answers[i]===q.answer).length,passed=score===2;
    const wasReady=ready();
    if(passed){studyBadges.add(p.id);try{localStorage.setItem(badgeKey(p.id),"1");}catch{}}
    readBadges();
    const group=halls[p.id],complete=badges.size===hallIds.length;
    openDialog("quiz-result","科館挑戰　·　答對 "+score+" / 2 題",passed?p.name+"挑戰成功":"再試一次",
      (passed?'<div class="quiz-award"><b class="award-mark">'+group.mark+'</b><div><strong>'+p.name+'徽章</strong><small>'+
        (complete?'已集滿全部 '+hallIds.length+' 枚徽章！':'已收集 '+badges.size+' / '+hallIds.length+' 枚')+'</small></div></div>':'<p>兩題全對即可取得'+p.name+'徽章。可以查看解析，再抽一組題目。</p>')+
      (!wasReady&&ready()?'<p class="final-task">'+findMessage+'</p>':'')+
      questions.map((q,i)=>'<div class="quiz-review"><strong>'+(answers[i]===q.answer?'✓ 答對':'✕ 答錯')+'　'+q.prompt+'</strong><p>'+
        (answers[i]!==q.answer?'你的答案：'+answers[i]+'<br>':'')+'正解：'+q.answer+'<br>'+q.why+'</p></div>').join("")+
      '<div class="dialog-actions">'+(passed?'<button class="primary" data-action="journal">查看徽章</button>':'<button class="primary" data-action="quiz">重新抽題</button>')+
      '<button class="outline" data-action="dismiss">繼續探索</button></div>');
  }
  function genericText(p){
    if(p.kind==="track")return "跑道和中央草地都能自由行走。往北可以到球場與宿舍，從西側穿過建國通道即可返回主校區。";
    if(p.kind==="court")return "這座球場位於東校區。走上球場，或沿著旁邊的步道繼續探索運動場與學生宿舍。";
    if(p.id==="pioneer")return "先鋒國際研發大樓位於忠孝東路三段、北科大正門對面。從遊戲中的行人穿越道可走到大樓前方。";
    const area=p.area;
    return p.name+"位於"+area+"。你可以沿著館舍外側的步道繞行，或打開全區地圖尋找附近的校園地標。";
  }
  function showPlace(p,mode,from){
    const isStamp=stampNumber(p)>0,visiting=mode==="visit";
    if(p.kind==="pond"&&visiting){if(target===p)target=null;sideDialog("pond");return;}
    let justStamped=false;
    if(visiting&&isStamp&&!visited.has(p.id)){
      visited.add(p.id);justStamped=true;updateCount();
      readStamps();try{localStorage.setItem(storeKey(),JSON.stringify([...visited]));}catch{}
    }
    if(visiting&&target===p)target=null;
    returnTo=from;modalPlace=p;
    openDialog("place",isStamp?"LANDMARK  /  "+number(p):"CAMPUS GUIDE",p.name,
      ('<canvas class="dialog-art" style="--tint:'+(p.tint||'#e5eadb')+'" aria-hidden="true"></canvas>')+
      '<span class="tag">'+(p.tag||'校園地點')+'</span> '+(isStamp&&visited.has(p.id)?'<span class="tag">✓ '+(justStamped?"已取得印記":"已打卡")+'</span>':'')+
      (justStamped&&visited.size===stamps.length?'<p><strong>成就解鎖・北科校園探索者</strong></p>':'')+
      (justStamped&&ready()?'<p class="final-task">'+findMessage+'</p>':'')+
      '<p>'+(p.text||genericText(p))+'</p>'+(p.feature?'<p>'+p.feature+'</p>':'')+(p.kind!=="pond"?'<a class="source" href="'+p.source+'" target="_blank" rel="noopener">'+(p.sourceName||'北科大官方資料')+' ↗</a>':'')+(p.photo?'　<a class="source" href="'+p.photo+'" target="_blank" rel="noopener">校方外觀照片 ↗</a>':'')+
      (p.id==="red"&&!award?'<div class="red-directions"><p>沿紅樓外牆向西繞到後方，魚池就在紅樓與第二教學大樓之間的庭院。</p>'+findButtons()+'</div>':'')+
      (p.mapUrl?'　<a class="source" href="'+p.mapUrl+'" target="_blank" rel="noopener">Google 地圖 ↗</a>':'')+
      (halls[p.id]?'<div class="hall-invite"><b>'+halls[p.id].mark+'</b><span><strong>科館挑戰'+(badges.has(p.id)?'　✓ 已取得徽章':'')+'</strong><small>'+halls[p.id].subject+' · '+(visiting?'隨機兩題':'到館後可挑戰')+'</small></span></div>':'')+
      '<div class="dialog-actions">'+(visiting&&halls[p.id]?'<button class="primary" data-action="quiz">'+(studyBadges.has(p.id)?'再次挑戰':'開始科館挑戰')+'</button>':'')+
      (visiting?'<button class="'+(halls[p.id]?'outline':'primary')+'" data-action="dismiss">繼續探索 '+icon("arrow")+'</button>':award?'<button class="primary" data-action="award">查看本局獎狀</button>':'<button class="primary" data-action="track">'+icon("flag")+'設為探索目標</button>')+
      (from?'<button class="outline" data-action="back">返回'+(from==="map"?'地圖':'手冊')+'</button>':'')+'</div>');
    drawSpecimen(body.querySelector("canvas"),p);
  }
  // Map coordinates and the walking view share the same footprints and bounds.
const mapBox={left:40,top:16,width:1110,height:685};
  const onMap=(x,z)=>{const [u,v]=CampusPlan.toPlan(x,z);return [u-mapBox.left,v-mapBox.top];};
  function paintMap(){
    const canvas=$("#full-map");if(!canvas)return;
    const P=CampusPlan,g=canvas.getContext("2d"),ratio=1.5;
    canvas.width=mapBox.width*ratio;canvas.height=Math.round(mapBox.height*ratio);g.scale(ratio,ratio);
    function polygon(points,fill,stroke){
      g.beginPath();points.forEach(([x,z],i)=>{const [px,py]=onMap(x,z);i?g.lineTo(px,py):g.moveTo(px,py);});
      g.closePath();g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=1.35;g.stroke();}
    }
    function textAt(txt,x,z,size,color,rot=0,outline=false){
      const [px,py]=onMap(x,z);g.save();g.translate(px,py);g.rotate(rot);
      g.font="650 "+size+"px 'Microsoft JhengHei',sans-serif";g.textAlign="center";g.textBaseline="middle";
      if(outline){g.strokeStyle="#f8faef";g.lineWidth=3.0;g.strokeText(txt,0,0);}
      g.fillStyle=color;g.fillText(txt,0,0);g.restore();
    }
    function dot(x,z,r,color){const [px,py]=onMap(x,z);g.beginPath();g.arc(px,py,r,0,Math.PI*2);g.fillStyle=color;g.fill();g.strokeStyle="#fffaf0";g.lineWidth=1.9;g.stroke();}
    g.fillStyle="#fafaf2";g.fillRect(0,0,mapBox.width,mapBox.height);
    for(const zone of P.zones)polygon(zone.ring,"#e3e9ce","#c0c9a9");
    for(const road of P.roads)for(const poly of road.polys)polygon(poly,"#d2b28b");
    for(const path of P.paths)for(const poly of path.polys)polygon(poly,"#fffcf2");
    const paint={red:"#be8067",library:"#d5bbaa",admin:"#cfb4a7",materials:"#b5c3a5",history:"#c5c9a9",
      student:"#d3c9ae",complex:"#a3bab0",dorm:"#c3b2c0",pioneer:"#c1c4a8",gate:"#bfaf96",research:"#b7c3cb",metro:"#71a9a7"};
    for(const p of places){
      if(p.kind==="gate")for(const post of P.posts)polygon(post.ring,"#b8a485","#8e826e");
      else polygon(p.ring,paint[p.style]||(p.kind==="pond"?"#78a89a":p.kind==="track"?"#c58e77":p.kind==="court"?"#c7ae88":"#cbd0bf"),"#798775");
      if(p.kind==="track")polygon(P.capsule(P.radius-2.12),"#adbf96","#b9a181");
      if(p.atrium)polygon(p.atrium,"#e5e5cc","#aaa991");
    }
    const labels={
      gate:["忠孝正門",616,562],materials:["材資館",146,383],red:["紅樓",446,328],pond:["魚池",388,324],lib:["圖書館",526,401],
      guang:["光華館",145,126],memorial:["國父百年紀念館",146,193],hongyu:["宏裕科技\n研究大樓",270,112],six:["第六教學大樓",270,179],
      alumni:["校友會館",364,96],bio:["生物科技館",384,132],chemeng:["化學工程館",386,177],molecular:["分子科學工程館",518,179],
      one:["第一教",275,281],two:["第二教學大樓",405,282],chem:["化學館",540,282],four:["第四教學大樓",249,400,1.571],
      history:["校史館",345,358],three:["第三教學大樓",410,419],admin:["行政大樓",540,466],art:["藝文中心",544,505],
      common:["共同科館",403,516],design:["設計館",167,479],student:["學生活動中心",713,263],complex:["綜合科館",747,487],
      dorm1:["學生宿舍",896,228,-.13],dorm2:["學生宿舍",1024,207,-.13],tennis:["網球場",888,294],court:["籃球場",954,286],
      track:["運動場",935,517,1.45],everlight:["億光大樓",1062,600],pioneer:["先鋒國際研發大樓",505,631,.13],metro:["捷運忠孝新生站 ④",154,554]
    };
    for(const p of places){
      const L=labels[p.id],label=L?L[0]:p.name,pos=L?P.point(L[1],L[2]):[p.x,p.z];
      label.split("\n").forEach((line,i,lines)=>textAt(line,pos[0],pos[1]+(i-(lines.length-1)/2)*3.4,p.id==="art"||p.id==="alumni"?11.7:13,"#344b3a",L&&L[3]||0));
      if(stampNumber(p)){const a=p.entry;dot(a.x,a.z,8,visited.has(p.id)?"#285d46":"#af623d");textAt(String(stampNumber(p)),a.x,a.z,10,"#fff");}
      if(p.style==="metro"){const a=p.entry;dot(a.x,a.z,8,"#28637d");textAt("4",a.x,a.z,11,"#fff");}
    }
    for(const [str,u,v,rot] of [["八德路二段",224,55,0],["新生南路一段",62,344,-Math.PI/2],["建國南路一段",854,454,1.42],["忠孝東路三段",710,616,.13]]){
      textAt(str,...P.point(u,v),14,"#6a563e",rot,true);
    }
    for(const [name,u,v] of P.gates){
      const [x,z]=P.point(u,v);dot(x,z,3.2,"#b76743");textAt(name,x+(u<100?7.4:u>820?9:-7),z-.3,11.5,"#5c654a",0,true);
    }
    if(target){const a=at(target),[px,py]=onMap(a.x,a.z);g.strokeStyle="#995a29";g.lineWidth=2;g.beginPath();g.arc(px,py,12,0,Math.PI*2);g.stroke();}
    if(running)dot(player.x,player.z,6.5,"#255e86");
    if(!award){
      const cat=catWorld().cat,[px,py]=onMap(cat.x,cat.z);
      dot(cat.x,cat.z,9,"#fff6e6");g.fillStyle="#795b43";
      for(const [ox,oy,rx,ry,tilt] of [[0,2.3,4,2.9,0],[-4,-1,1.4,2,-.45],[-1.4,-3.4,1.5,2,-.14],[1.8,-3.3,1.5,2,.18],[4.4,-.8,1.4,2,.46]]){
        g.beginPath();g.ellipse(px+ox,py+oy,rx,ry,tilt,0,2*Math.PI);g.fill();
      }
      textAt("燒賣",cat.x,cat.z-3.7,14,"#714d30",0,true);
    }
    if(ready()&&!award){
      for(const person of roaming().people){dot(person.x,person.z,8,"#765a3e");textAt("?",person.x,person.z,12,"#fff");}
    }
    textAt("N ↑",...P.point(1103,100),16,"#466448");
    canvas.onclick=e=>{
      const b=canvas.getBoundingClientRect(),[x,z]=P.point(mapBox.left+(e.clientX-b.left)/b.width*mapBox.width,mapBox.top+(e.clientY-b.top)/b.height*mapBox.height);
      if(!award){
        const cat=catWorld().cat;
        if(Math.hypot(x-cat.x,z-cat.z)<2.3){track(catTarget);return;}
      }
      const p=places.find(p=>P.inside(x,z,p.ring))||places.find(p=>(stampNumber(p)||p.style==="metro")&&Math.hypot(x-p.entry.x,z-p.entry.z)<2.3);
      if(p)showPlace(p,"preview","map");
    };
  }
  function mapDialog(){
    openDialog("map","CAMPUS ATLAS","全區地圖",
      findButtons()+'<div class="map-layout"><div class="map-scroll" tabindex="0" aria-label="可捲動校園地圖"><canvas id="full-map" width="1110" height="685" aria-label="北朝上。建國南路西側為主校區，東側為運動場與宿舍。"></canvas></div><div class="map-list"><button id="map-zoom" aria-pressed="false">＋ 放大平面圖</button><h3>打卡地標</h3>'+
      stamps.map(p=>'<button data-place="'+p.id+'"><b>'+number(p)+'</b>'+p.name+'</button>').join("")+
      '<h3>其他校園地點</h3><select id="place-select" aria-label="選擇校園地點"><option value="">選擇地點…</option>'+
      '<optgroup label="科館挑戰">'+hallIds.map(id=>'<option value="'+id+'">'+indexById.get(id).name+(studyBadges.has(id)?' ✓':'')+'</option>').join("")+'</optgroup>'+
      '<optgroup label="其他地點">'+places.filter(p=>!stampNumber(p)&&!halls[p.id]).map(p=>'<option value="'+p.id+'">'+p.name+'</option>').join("")+'</optgroup></select></div></div>'+
      '<p class="map-note">'+(running?'藍點為你的位置。':'')+(!award?'腳印是校貓燒賣目前的位置。':'')+(ready()&&!award?'兩個棕色問號是師長目前的位置。':'')+'點選地點可設定探索目標。平面依校園配置圖描繪，樓高與立面細節為近似。 <a class="source" href="'+Campus.mapSource+'" target="_blank" rel="noopener">官方校園地圖 ↗</a></p>');
    paintMap();$("#map-zoom").onclick=e=>{const large=body.querySelector(".map-scroll").classList.toggle("magnified");e.currentTarget.setAttribute("aria-pressed",String(large));e.currentTarget.textContent=large?"− 全區範圍":"＋ 放大平面圖";};$("#place-select").onchange=e=>{if(e.target.value)showPlace(indexById.get(e.target.value),"preview","map");};
  }
  function roaming(){if(!presidents)presidents=Presidents.create();return presidents;}
  function fishTotals(){
    return '<div class="fish-totals"><span>魚簍 <b>'+Fishing.basket(fishState)+' 隻</b></span><span>累計釣獲 <b>'+fishState.caught+' / '+Fishing.limit+'</b></span><span>已兌換 <b>'+fishState.trades.length+' / '+Fishing.tradeLimit+'</b></span></div>';
  }
  function sideDialog(type){
    const pond=type==="pond";
    readBadges();modalPlace=pond?indexById.get("pond"):null;
    openDialog(type,pond?"紅樓庭院":"校園際遇",pond?"紅樓後方魚池":"校貓・燒賣",
      '<div class="side-scene '+(pond?'pond-scene':'cat-scene')+'"><canvas aria-label="'+(pond?'石岸環繞的綠水魚池':'白胸、白腳的虎斑校貓燒賣')+'"></canvas>'+(pond?'<i class="bobber" aria-hidden="true"></i>':'')+'</div>'+
      '<p>'+(pond?'每竿有 5% 釣到一隻，0.2% 釣到三隻，94.8% 空竿。每局最多帶走六隻。':'燒賣抬起頭，嗅了嗅你的魚簍。每帶來三隻魚，牠就送你兩枚隨機的科館徽章。')+'</p>'+
      '<div id="fish-totals"></div><p class="fish-result" role="status" aria-live="polite"></p>'+
      '<div class="dialog-actions"><button class="primary" data-action="'+(pond?'cast':'trade')+'">'+(pond?'拋竿釣魚':'用 3 隻魚換 2 枚徽章')+'</button>'+(pond?'<button class="outline" data-action="find-cat">找燒賣</button>':'<button class="outline" data-action="find-pond">找魚池</button>')+'<button class="outline" data-action="dismiss">繼續探索</button></div>');
    const canvas=body.querySelector("canvas");
    if(pond)drawSpecimen(canvas,modalPlace);else catWorld().portrait(canvas);
    updateSide();
  }
  function updateSide(message){
    if(!dialog.open||(modal!=="pond"&&modal!=="cat"))return;
    const pond=modal==="pond",missing=hallIds.filter(id=>!badges.has(id));
    const reason=pond?(fishState.caught>=Fishing.limit?"本局已釣滿六隻。":""):Fishing.tradeReason(fishState,missing);
    $("#fish-totals").innerHTML=fishTotals();
    const button=body.querySelector(pond?'[data-action="cast"]':'[data-action="trade"]');
    button.disabled=sideBusy||Boolean(reason);
    body.querySelector(".fish-result").textContent=[message,reason].filter(Boolean).join(" ");
  }
  async function sideAction(type){
    if(sideBusy||modal!==type||!dialog.open||!running||award)return;
    const pond=type==="pond",lock=fishKey(),scene=body.querySelector(".side-scene");
    if(pond?nearest?.kind!=="pond":!catNear())return;
    sideBusy=true;updateSide();
    let message="";
    function commit(){
      if(lock!==fishKey()||body.querySelector(".side-scene")!==scene||!dialog.open||modal!==type)return;
      readBadges();readAward();if(award)return;
      const before=fishState;
      if(pond){
        if(before.caught>=Fishing.limit)return;
        const result=Fishing.cast(before);fishState=result.state;
        message=result.hooked===0?"浮標晃了一下，這一竿沒有魚上鉤。":result.kept===result.hooked?"釣到了 "+result.kept+" 隻魚！":
          "三隻上鉤！收進魚簍 "+result.kept+" 隻，其餘放回池中。";
      }else{
        fishState=Fishing.trade(before,hallIds.filter(id=>!badges.has(id)));
        if(fishState===before)return;
        const pair=fishState.trades[fishState.trades.length-1];
        pair.forEach(id=>badges.add(id));
        message="燒賣收下三隻魚，送你「"+indexById.get(pair[0]).name+"」和「"+indexById.get(pair[1]).name+"」徽章。";
      }
      if(fishState!==before&&fishStorage){try{localStorage.setItem(lock,JSON.stringify(fishState));}catch{fishStorage=false;}}
    }
    try{
      // Re-read the ledger inside the same lock as the draw and debit. Both
      // exchanged badges and their cost live in one durable write.
      if(location.protocol!=="file:"&&navigator.locks){
        try{await navigator.locks.request(lock,commit);}
        catch(error){if(error.name!=="SecurityError")throw error;commit();}
      }else commit();
      if(pond&&message&&scene.isConnected){
        scene.classList.add("casting");
        body.querySelector(".fish-result").textContent="收線中…";
        await new Promise(resolve=>setTimeout(resolve,360));
      }
    }finally{
      sideBusy=false;scene.classList.remove("casting");
      updateSide(scene.isConnected?message:"");dirty=true;
    }
  }
  function conversation(person){
    speaker=person;conversationStep=0;
    dialoguePage();
  }
  function dialoguePage(){
    const eligible=ready(),second=conversationStep===1;
    const speech=!eligible?"「我在校園裡散步。等你走遍五處地標、通過各館挑戰，再帶手冊來找我吧。」":
      !second?"「跑了這麼多館，辛苦了。可以讓我看看你一路收集的探索手冊嗎？」":
      "「五處地標、十二館挑戰，都完成了。獎狀上要寫什麼名字呢？」";
    openDialog("conversation","校園際遇","路上的師長",
      '<div class="encounter"><canvas class="speaker-portrait" aria-label="'+(speaker.role==="former"?'白髮、圓框眼鏡、深色西裝配酒紅領帶':'深灰短髮、細框眼鏡、藍色西裝內搭灰背心')+'"></canvas>'+
      '<div><p>'+speech+'</p>'+(eligible?'':'<small>地標 '+visited.size+' / '+stamps.length+'　·　科館挑戰 '+studyBadges.size+' / '+hallIds.length+'</small>')+'</div></div>'+
      (second?'<label class="recipient">獎狀署名<input id="recipient" maxlength="24" autocomplete="off" placeholder="校園探索者"></label><p>選定頒獎人後，本局即結束。前任校長會頒發肄業獎狀。</p>':'')+
      '<div class="dialog-actions">'+(eligible?'<button class="primary" data-action="'+(second?'accept-award':'talk-next')+'">'+(second?'請這位師長頒獎':'翻開探索手冊')+'</button>':'')+
      '<button class="outline" data-action="dismiss">'+(eligible?'先告辭':'繼續探索')+'</button></div>');
    Presidents.portrait(body.querySelector("canvas"),speaker.role);
  }
  function finishConversation(){
    if(modal!=="conversation"||conversationStep!==1||!speaker||!ready()||!running)return;
    readAward();
    if(!award){
      const name=Array.from($("#recipient").value.trim()).slice(0,24).join("")||"校園探索者";
      award={role:speaker.role,name,date:Certificate.today()};
      try{localStorage.setItem(endingKey(),JSON.stringify(award));}catch{}
    }
    showAward();
  }
  function showAward(){
    if(!award)return;
    if(running)home();
    updateCount();
    const win=award.role==="current",title=Certificate.title(award);
    openDialog("ending",win?"探索完成":"本局結束",title,
      '<p class="ending-message">'+(win?'現任校長接過手冊，頒給你校園探索獎狀。恭喜通關！':'接過手冊的是前任校長。他頒給你肄業獎狀，邀你下一局再來找現任校長。')+'</p>'+
      '<canvas class="certificate-sheet" id="certificate" role="img"></canvas>'+
      '<div class="dialog-actions"><button class="primary" data-action="download-award">下載獎狀 PNG</button>'+
      '<button class="outline" data-action="replay">從正門重玩</button></div>'+
      '<small class="ending-note">重玩會從零開始收集。 <a class="source" href="'+Certificate.source+'" target="_blank" rel="noopener">獎狀版式參考 ↗</a></small>');
    const canvas=$("#certificate");canvas.setAttribute("aria-label",award.name+"的"+title+"，"+award.date);
    Certificate.draw(canvas,award,stamps.length,hallIds.length);
  }
  function replay(){
    if(modal!=="ending"||!award)return;
    // Switch the active run first. Reloading midway through cleanup still starts
    // a clean run, and saves from an older tab cannot repopulate its progress.
    const oldKeys=[storeKey(),endingKey(),fishKey(),...hallIds.map(badgeKey)];
    runId=Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,9);
    try{localStorage.setItem(runKey,runId);for(const k of oldKeys)localStorage.removeItem(k);}catch{}
    award=null;visited.clear();badges.clear();studyBadges.clear();fishState=Fishing.empty();fishStorage=true;catLife=null;lastPairs.clear();target=null;nearest=null;quiz=null;speaker=null;presidents=null;
    Object.assign(player,spawn,{turn:0,distance:0,pose:2});
    Object.assign(camera,{x:spawn.x,z:spawn.z,angle:.34,tilt:.78,zoom:1});lastPaint=0;
    updateCount();start();
  }
  function canStand(x,z){
    return CampusPlan.outdoors(x,z)&&!CampusPlan.blocked(x,z);
  }
  function start(){
    if(award){showAward();return;}
    closeDialog();if(running)return;
    if(!worldData){worldData=Scenery.full();avatarData=[-1,-.5,0,.5,1].map(Scenery.avatar);streetLife=StreetLife.create();}
    roaming();catWorld();running=true;game.hidden=false;document.body.classList.add("playing");world.focus({preventScroll:true});
    dirty=true;last=0;frame=requestAnimationFrame(loop);
  }
  function home(){
    closeDialog();running=false;keys.clear();cancelAnimationFrame(frame);game.hidden=true;document.body.classList.remove("playing");
    if(artPending)drawHome();document.querySelector('[data-action="play"]').focus({preventScroll:true});
  }
  function step(dt){
    const held=(...names)=>Number(names.some(n=>keys.has(n)));
    const side=held("KeyD","ArrowRight")-held("KeyA","ArrowLeft"),front=held("KeyS","ArrowDown")-held("KeyW","ArrowUp");
    const spin=held("KeyR")-held("KeyQ");
    if(spin){camera.angle+=spin*1.6*dt;dirty=true;}
    if(side||front){
      const oldX=player.x,oldZ=player.z;
      const a=camera.angle,len=Math.hypot(side,front),dx=(Math.cos(a)*side+Math.sin(a)*front)/len,dz=(-Math.sin(a)*side+Math.cos(a)*front)/len;
      const dist=dt*(held("ShiftLeft","ShiftRight")?15:8.4),steps=Math.max(1,Math.ceil(dist/.3));
      for(let i=0;i<steps;i++){const x=player.x+dx*dist/steps,z=player.z+dz*dist/steps;if(canStand(x,player.z))player.x=x;if(canStand(player.x,z))player.z=z;}
      const moved=Math.hypot(player.x-oldX,player.z-oldZ);
      player.distance+=moved;player.pose=moved>.001?2+Math.round(Math.sin(player.distance*2.7)*2):2;
      player.turn=Math.atan2(-dx,-dz);dirty=true;
    }else if(player.pose!==2){player.pose=2;dirty=true;}
    const gap=Math.hypot(camera.x-player.x,camera.z-player.z);
    if(gap>.011){const mix=1-Math.exp(-11*dt);camera.x+=(player.x-camera.x)*mix;camera.z+=(player.z-camera.z)*mix;dirty=true;}
  }
  function distances(){
    let close=null,dist=Infinity,area="",footDist=Infinity;
    for(const p of places){
      const fd=CampusPlan.distance(player.x,player.z,p);
      const a=at(p),d=p.kind==="pond"?fd+2.2:Math.hypot(a.x-player.x,a.z-player.z);
      if(d<dist){dist=d;close=p;}
      if(fd<footDist){footDist=fd;area=p.name;}
    }
    nearest=dist<4.6?close:null;
    if(footDist>4){
      const road=CampusPlan.roads.find(r=>r.polys.some(s=>CampusPlan.inside(player.x,player.z,s)));
      const zone=CampusPlan.zones.find(s=>CampusPlan.inside(player.x,player.z,s.ring));
      area=road?.name||(zone?zone.name+"步道":"校園周邊步道");
    }
    $("#location").textContent=area;
    return area;
  }
  function talkTarget(){
    if(!presidents||(!ready()&&nearest))return null;
    return presidents.nearby(player);
  }
  function catNear(){return catLife&&Math.hypot(player.x-catLife.cat.x,player.z-catLife.cat.z)<2.1;}
  function interactionHint(){
    const teacher=talkTarget(),cat=catNear(),prompt=$("#interact");
    prompt.hidden=!teacher&&!cat&&!nearest;if(prompt.hidden)return;
    const label=target===pondPlace&&nearest===pondPlace?"到魚池釣魚":target===catTarget&&cat?"找燒賣・換徽章":teacher?"與師長交談":cat?"找燒賣・換徽章":nearest.kind==="pond"?"到魚池釣魚":(halls[nearest.id]&&!studyBadges.has(nearest.id)?"挑戰・":stampNumber(nearest)&&!visited.has(nearest.id)?"打卡・":"查看・")+nearest.name;
    const span=prompt.querySelector("span");if(span.textContent!==label)span.textContent=label;
  }
  // Cut away a foreground structure when the segment from the player to the
  // camera intersects its footprint below the roof. Keep its base and collision.
  function blocksView(p,v,focus=player){
    const dx=Math.sin(v.angle),dz=Math.cos(v.angle),reach=(p.h+1.6)/Math.tan(v.tilt);
    if(Math.abs(focus.x-p.x)>p.w/2+reach+1||Math.abs(focus.z-p.z)>p.d/2+reach+1)return false;
    // Test the sight line against the traced edges, including recessed wings.
    for(let i=0;i<p.ring.length;i++){
      const a=p.ring[i],b=p.ring[(i+1)%p.ring.length],ex=b[0]-a[0],ez=b[1]-a[1];
      const det=dx*ez-dz*ex;if(Math.abs(det)<1e-8)continue;
      const ax=a[0]-focus.x,az=a[1]-focus.z;
      const t=(ax*ez-az*ex)/det,u=(ax*dz-az*dx)/det;
      if(t>=0&&t<=reach&&u>=0&&u<=1)return true;
    }
    return false;
  }
  function placeLabel(id,name,x,y,kind){
    let el=document.getElementById("lbl-"+id);
    if(!el){el=document.createElement("span");el.id="lbl-"+id;el.className="world-label";$("#worldLabels").append(el);}
    el.dataset.kind=kind||"";el.textContent=name;el.style.left=x+"px";el.style.top=y+"px";
    return el;
  }
  function paintWorld(updateHud){
    const w=world.clientWidth,h=world.clientHeight;if(!w||!h)return;
    const scale=Math.max(7,Math.min(w/47,h/34))*camera.zoom;
    const v=AtlasRenderer.view(camera.x,camera.z,1.4,scale,camera.angle,camera.tilt);
    const ratio=AtlasRenderer.accelerated?Math.min(devicePixelRatio||1,1.5):.68;
    const items=[{data:worldData.ground}], cutaways=new Set();
    const focus=target===catTarget?catLife.cat:target===pondPlace?pondPlace:null;
    const reveal=focus&&Math.hypot(focus.x-player.x,focus.z-player.z)<20;
    for(const s of worldData.structures){
      const p=s.place;
      const [x,y]=AtlasRenderer.project(v,w,h,p.x,p.h/2,p.z);
      const margin=scale*(Math.hypot(p.w,p.d)*.56+p.h*.65+3);
      if(x < -margin||x>w+margin||y < -margin||y>h+margin)continue;
      const cut=blocksView(p,v)||(reveal&&blocksView(p,v,focus));
      if(cut)cutaways.add(p.id);
      items.push({data:cut?s.base:s.data});
    }
    const moving=streetLife.visibleItems(v,w,h);
    moving.push(...presidents.items(v,w,h));
    const [catX,catY]=AtlasRenderer.project(v,w,h,catLife.cat.x,.8,catLife.cat.z),catMargin=scale*1.7;
    if(catX>=-catMargin&&catX<=w+catMargin&&catY>=-catMargin&&catY<=h+catMargin)moving.push(catLife.item());
    moving.push({data:avatarData[player.pose],x:player.x,z:player.z,turn:player.turn,overlay:true});
    AtlasRenderer.paint(world,v,items,ratio,moving);
    if(updateHud)distances();
    interactionHint();
    const catTag=document.getElementById("lbl-shaomai");
    const [tagX,tagY]=AtlasRenderer.project(v,w,h,catLife.cat.x,1.8,catLife.cat.z);
    if(tagX>42&&tagX<w-42&&tagY>83&&tagY<h-42){
      placeLabel("shaomai","燒賣",tagX,tagY,"cat");
    }else if(catTag)catTag.remove();
    if(target===catTarget||updateHud)navigation();
    if(!updateHud)return;
    const labels=$("#worldLabels"),active=new Set();
    for(const p of places){
      const d=Math.hypot(p.x-player.x,p.z-player.z);
      if(d>(stampNumber(p)||p===pondPlace?38:21)&&p!==target)continue;
      const elevation=cutaways.has(p.id)?.9:p.style==="red"?p.h+1.9:p.h+2.0;
      const [x,y]=AtlasRenderer.project(v,w,h,p.x,elevation,p.z);
      if(x<44||x>w-44||y<85||y>h-42)continue;
      active.add(p.id);
      placeLabel(p.id,(p===target?"⚑ ":stampNumber(p)?number(p)+" · ":"")+p.name,x,y,p.kind);
    }
    for(const el of [...labels.children])if(el.id!=="lbl-shaomai"&&!active.has(el.id.slice(4)))el.remove();
  }
  function navigation(){
    let indicator=$("#navigation");
    const red=indexById.get("red");
    const nearRed=Math.hypot(player.x-red.x,player.z-red.z)<25;
    if(!target&&!nearRed){if(indicator)indicator.hidden=true;return;}
    if(!indicator){indicator=document.createElement("button");indicator.id="navigation";game.append(indicator);}
    indicator.hidden=false;
    if(target){
      indicator.dataset.action="map";
      const a=at(target),way=walkingGuide?walkingGuide(player,a):null,next=way?way.next:a;
      const dx=next.x-player.x,dz=next.z-player.z,angle=camera.angle;
      const right=dx*Math.cos(angle)-dz*Math.sin(angle),down=dx*Math.sin(angle)+dz*Math.cos(angle);
      const arrows=["↑","↗","→","↘","↓","↙","←","↖"];
      const arrow=arrows[(8+Math.round(Math.atan2(right,-down)/(Math.PI/4)))%8];
      const arrived=target===catTarget?catNear():target===pondPlace&&nearest===pondPlace;
      indicator.textContent=arrived?target.name+"　·　按 E 互動":arrow+"　"+target.name+"　·　"+Math.round(Math.hypot(a.x-player.x,a.z-player.z))+" 步";
    }else{
      indicator.dataset.action="find-pond";indicator.textContent="紅樓後方有魚池　查看方向 ›";
    }
  }
  function loop(time){
    if(!running)return;
    const dt=last?Math.min((time-last)/1000,.065):.016;last=time;
    if(!dialog.open&&!document.hidden){
      step(dt);
      streetLife.update(dt,player);presidents.update(dt);catLife.update(dt);
      const interval=AtlasRenderer.accelerated?(dirty?0:32):(dirty?42:65);
      if(time-lastPaint>=interval){paintWorld(dirty);dirty=false;lastPaint=time;}
    }
    frame=requestAnimationFrame(loop);
  }
  function interact(){
    if(!running||dialog.open||award)return;distances();const person=talkTarget();
    if(target===pondPlace&&nearest===pondPlace){showPlace(pondPlace,"visit","");return;}
    if(target===catTarget&&catNear()){target=null;dirty=true;sideDialog("cat");return;}
    if(person)conversation(person);else if(catNear())sideDialog("cat");else if(nearest)showPlace(nearest,"visit","");
  }
  function zoom(factor){camera.zoom=Math.max(.62,Math.min(1.8,camera.zoom*factor));dirty=true;}
  function track(place){
    if(award||!place)return;
    target=place;walkingGuide=(place===pondPlace||place===catTarget)?CampusDirections.guide():null;
    dirty=true;start();notify("跟著畫面上方的箭頭找"+place.name);
  }
  function action(name){
    switch(name){
      case "play":start();break;case "home":home();break;case "journal":journal();break;case "help":help();break;case "map":mapDialog();break;
      case "plus":zoom(1.15);break;case "minus":zoom(1/1.15);break;case "dismiss":closeDialog();break;case "quiz":startQuiz();break;
      case "talk-next":if(modal==="conversation"&&speaker&&ready()&&conversationStep===0){conversationStep=1;dialoguePage();}break;
      case "accept-award":finishConversation();break;case "award":showAward();break;case "replay":replay();break;
      case "download-award":if(modal==="ending"&&award)Certificate.download($("#certificate"),award);break;
      case "cast":sideAction("pond");break;case "trade":sideAction("cat");break;
      case "back":if(returnTo==="map")mapDialog();else journal();break;
      case "find-pond":track(pondPlace);break;
      case "find-cat":track(catTarget);break;
      case "track":track(modalPlace);break;
    }
  }
  document.addEventListener("click",e=>{
    const el=e.target.closest("button");if(!el)return;
    if(el.dataset.action)action(el.dataset.action);
    else if(el.hasAttribute("data-choice")){if(e.detail<2)answerQuiz(Number(el.dataset.choice));}
    else if(el.dataset.place)showPlace(indexById.get(el.dataset.place),"preview",modal);
  });
  $("#interact").addEventListener("click",interact);
  const moveKeys=new Set(["KeyW","KeyA","KeyS","KeyD","ArrowUp","ArrowDown","ArrowLeft","ArrowRight","KeyQ","KeyR","ShiftLeft","ShiftRight"]);
  window.addEventListener("keydown",e=>{
    if(!running||e.altKey||e.ctrlKey||e.metaKey)return;
    if(dialog.open){if(e.code==="KeyM"&&modal==="map"&&!e.repeat){e.preventDefault();closeDialog();}return;}
    if(moveKeys.has(e.code)){keys.add(e.code);e.preventDefault();}
    else if(["KeyE","Space","KeyM","Escape"].includes(e.code)){
      if(e.code==="Space"&&document.activeElement?.tagName==="BUTTON")return;
      e.preventDefault();if(e.repeat)return;if(e.code==="KeyM")mapDialog();else if(e.code==="Escape")help();else interact();
    }
  });
  window.addEventListener("keyup",e=>keys.delete(e.code));
  window.addEventListener("blur",()=>{keys.clear();drag=null;});
  window.addEventListener("storage",e=>{
    if(e.key===runKey&&e.newValue!==runId){location.reload();return;}
    if(e.key===endingKey()&&e.newValue){readAward();if(award)showAward();return;}
    if(e.key===storeKey()||e.key===fishKey()||(e.key&&hallIds.some(id=>badgeKey(id)===e.key))){
      readStamps();readBadges();updateCount();dirty=true;
      if(modal==="journal")journal();else if(modal==="map")paintMap();else updateSide();
    }
  });
  document.addEventListener("visibilitychange",()=>{keys.clear();last=0;});
  world.addEventListener("pointerdown",e=>{world.focus();drag={x:e.clientX,y:e.clientY,id:e.pointerId};world.setPointerCapture(e.pointerId);});
  world.addEventListener("pointermove",e=>{
    if(!drag||drag.id!==e.pointerId)return;
    camera.angle-=(e.clientX-drag.x)*.008;camera.tilt=Math.max(.42,Math.min(1.23,camera.tilt+(e.clientY-drag.y)*.0035));
    drag.x=e.clientX;drag.y=e.clientY;dirty=true;
  });
  world.addEventListener("lostpointercapture",()=>drag=null);
  world.addEventListener("wheel",e=>{e.preventDefault();zoom(Math.exp(-.0015*e.deltaY));},{passive:false});
  for(const el of document.querySelectorAll("[data-move]")){
    el.addEventListener("pointerdown",e=>{e.preventDefault();keys.add(el.dataset.move);el.setPointerCapture(e.pointerId);});
    el.addEventListener("lostpointercapture",()=>keys.delete(el.dataset.move));
  }
  window.addEventListener("resize",()=>{dirty=true;cancelAnimationFrame(resizeFrame);resizeFrame=requestAnimationFrame(()=>{
    drawHome();if(dialog.open&&modal==="place"&&modalPlace)drawSpecimen(body.querySelector("canvas"),modalPlace);
    if(dialog.open&&modal==="conversation"&&speaker)Presidents.portrait(body.querySelector("canvas"),speaker.role);
    if(dialog.open&&modal==="cat")catWorld().portrait(body.querySelector("canvas"));
    if(dialog.open&&modal==="pond")drawSpecimen(body.querySelector("canvas"),modalPlace);
  });});
  function selectSection(){
    const index=document.querySelector("#landmarks").getBoundingClientRect().top<innerHeight*.48;
    document.querySelectorAll("nav a").forEach((a,i)=>a.classList.toggle("selected",Boolean(i)===index));
  }
  window.addEventListener("scroll",selectSection,{passive:true});
  drawHome();
})();
