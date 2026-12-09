"use strict";
const Certificate=(()=>{
  const source="https://sec.ntut.edu.tw/p/412-1027-7783.php?Lang=zh-tw";
  const serif='"DFKai-SB","BiauKai","Noto Serif TC","PMingLiU",serif';
  const sans='"Microsoft JhengHei","PingFang TC",sans-serif';
  function title(award){return award.role==="current"?"校園探索獎狀":"肄業獎狀";}
  function dateText(value){
    const [y,m,d]=value.split("-").map(Number);
    return "中華民國 "+(y-1911)+" 年 "+m+" 月 "+d+" 日";
  }
  function today(){
    const parts=new Intl.DateTimeFormat("en",{timeZone:"Asia/Taipei",year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(new Date());
    const part=k=>parts.find(p=>p.type===k).value;
    return [part("year"),part("month"),part("day")].join("-");
  }
  function draw(canvas,award,stampCount,badgeCount){
    // Reference sheet: 213 × 296 mm, bright white stock, orange/brown edge bands.
    const w=639,h=888;canvas.width=2130;canvas.height=2960;
    const g=canvas.getContext("2d");g.scale(canvas.width/w,canvas.height/h);
    const rect=(x,y,width,height,c)=>{g.fillStyle=c;g.fillRect(x,y,width,height);};
    function poly(points,c){g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=c;g.fill();}
    function text(str,x,y,size,font,color,weight=400,align="center",max=w-86){
      g.textAlign=align;g.textBaseline="middle";g.font=weight+" "+size+"px "+font;g.fillStyle=color;g.fillText(str,x,y,max);
    }
    function rule(y){
      rect(w/2-96,y,86,.7,"#c4b09e");rect(w/2+10,y,86,.7,"#c4b09e");
      poly([[w/2,y-3],[w/2+3,y],[w/2,y+3],[w/2-3,y]],"#ae6c46");
    }
    rect(0,0,w,h,"#fffefa");
    for(const y of [3,h-18]){
      rect(12,y,w-24,15,"#b7471e");rect(12,y+1,w-24,3,"#e37628");
      rect(12,y+12,w-24,.8,"#ec9b4d");rect(12,y+14,w-24,.8,"#873d26");
    }
    // An original compass watermark belongs to the game journal.
    g.save();g.translate(w/2,454);g.strokeStyle="#f1efe7";g.lineWidth=2;
    for(const r of [109,116,130]){g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.stroke();}
    for(let i=0;i<24;i++){g.save();g.rotate(i*Math.PI/12);g.beginPath();g.moveTo(0,-117);g.lineTo(0,i%3?-121:-127);g.stroke();g.restore();}
    poly([[0,-80],[21,-12],[62,0],[18,14],[0,80],[-18,14],[-62,0],[-21,-12]],"#f3f1e9");
    poly([[0,-80],[0,0],[-21,-12]],"#eceae1");poly([[0,80],[0,0],[18,14]],"#eceae1");g.restore();
    text("北 科 探 索 誌",w/2,97,16,sans,"#755941",650);
    text("國立臺北科技大學校園探索遊戲",w/2,125,13,serif,"#756a60");
    text(award.role==="current"?"獎　狀":"肄 業 獎 狀",w/2,221,58,serif,"#352b25",650);
    text(award.role==="current"?"CERTIFICATE OF COMPLETION":"CERTIFICATE OF ATTENDANCE",w/2,275,13,"Georgia,serif","#805539");
    rule(304);
    text("茲　頒　予",w/2,356,17,serif,"#5e5148");
    text(award.name,w/2,407,36,serif,"#2e332e",650,"center",w-132);
    const win=award.role==="current";
    const lines=["走訪北科校園，集齊 "+stampCount+" 枚地標印記，","通過 "+badgeCount+" 館學科挑戰，收齊全館徽章。",
      win?"經現任校長核閱探索手冊，完成本次校園探索。":"本次手冊交由前任校長核閱，頒予肄業獎狀。"];
    lines.forEach((s,i)=>text(s,w/2,478+i*33,18,serif,"#413d37"));
    text(win?"特頒此狀，以資紀念。":"期待你再次出發，找到現任校長。",w/2,608,20,serif,"#534237");
    text("遊戲頒發人　"+(win?"現任校長":"前任校長"),w/2,689,17,serif,"#493c32");
    text(dateText(award.date),w/2,728,15,serif,"#62554a");
    // A grey frieze of the campus gate, teaching blocks, and gabled Red House.
    const ground=844,sil="#bcbbb3",light="#f9f8f2";
    function wing(x,width,height,cols,rows){
      rect(x,ground-height,width,height,sil);
      for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)rect(x+3+i*(width-4)/cols,ground-height+4+j*(height-5)/rows,(width-5)/cols*.49,2,light);
    }
    wing(27,41,13,7,2);wing(66,24,29,4,4);wing(88,37,20,6,3);wing(122,20,33,3,5);
    poly([[150,ground-16],[171,ground-31],[190,ground-16]],sil);wing(147,46,16,6,2);
    wing(192,42,12,7,2);wing(230,31,22,5,3);wing(259,46,11,7,1);
    for(const [x,ht] of [[322,14],[334,20],[347,13],[357,15]]){
      rect(x-1,ground-ht,2,ht,sil);g.beginPath();g.ellipse(x,ground-ht,6,8,0,0,2*Math.PI);g.fillStyle=sil;g.fill();
    }
    rect(23,ground,350,1,sil);
    text("北科探索誌",w-29,825,16,serif,"#895132",650,"right");
    text("NTUT CAMPUS EXPLORER  ·  遊戲紀念",w-29,845,8,sans,"#766b5d",550,"right");
  }
  function download(canvas,award){
    canvas.toBlob(blob=>{
      if(!blob)return;
      const url=URL.createObjectURL(blob),a=document.createElement("a");
      a.href=url;a.download="北科探索誌-"+title(award)+"-"+award.date+".png";
      document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
    },"image/png");
  }
  return {source,title,today,draw,download};
})();
