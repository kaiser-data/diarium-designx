/* ---------- state ---------- */
const S={mode:"road",day:0,rec:false,busy:false,run:0,sundayDay:"wed",hung:null,undo:null};
let uid=0;
const dateStr=d=>`${d.wd}, Jun ${d.n}`;
const html=(e,s)=>{e.innerHTML=s;return e;};
const ICON={
 sun:'<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="16" cy="16" r="5.5"/><path d="M16 3.5v3.5M16 25v3.5M3.5 16H7M25 16h3.5M7.2 7.2l2.4 2.4M22.4 22.4l2.4 2.4M7.2 24.8l2.4-2.4M22.4 9.6l2.4-2.4"/></svg>',
 cloud:'<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 24h14a5 5 0 0 0 .6-10A7.5 7.5 0 0 0 9.4 13 5.5 5.5 0 0 0 9 24z"/></svg>',
 cas:'<svg viewBox="0 0 30 20" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="1" y="1" width="28" height="18" rx="2"/><circle cx="10" cy="10" r="3"/><circle cx="20" cy="10" r="3"/><path d="M7 19l2-4h12l2 4"/></svg>'
};
const KINDNAME={city:"City",lake:"Lake",hike:"Hiking",sea:"Sea",train:"Train"};
const KINDCOL={city:"#c98a5a",lake:"#5aa0a8",hike:"#7fa36a",sea:"#4f86c6",train:"#b08ccf"};

/* ---------- items: photos and stickers you can move, add and remove ---------- */
function addItem(d,o){const it=Object.assign({id:"i"+(++uid)},o);d.items.push(it);return it;}
DAYS.forEach(d=>{d.done=!!d.pre;d.items=[];
  if(d.pre){addItem(d,{kind:"photo",src:IMG[d.photos[0]],key:d.photos[0],x:44,y:128,w:330,r:-2.2});
    if(d.photos[1]&&(d.kind==="sea"||d.kind==="lake"))addItem(d,{kind:"photo",src:IMG[d.photos[1]],key:d.photos[1],x:250,y:400,w:200,r:4});
    if(d.stk)addItem(d,{kind:"sticker",src:IMG[d.stk.k],x:d.stk.x,y:d.stk.y,w:d.stk.w,r:d.stk.r});}});
const dayPhoto=d=>{const p=d.items.find(i=>i.kind==="photo");return p?p.src:null;};
const scale=()=>{const f=$("#fit");return f.getBoundingClientRect().width/1000||1;};

function itemEl(d,it,anim){
  const e=el(it.kind==="photo"?"figure":"div","it "+it.kind+(anim?" drop":""));e.dataset.id=it.id;e.tabIndex=0;
  e.style.cssText=`left:${it.x}px;top:${it.y}px;width:${it.w}px;--r:${it.r}deg`;
  e.setAttribute("aria-label",(it.kind==="photo"?"Photo":"Sticker")+". Drag to move, Delete to remove.");
  if(it.kind==="photo")e.append(el("span","tape"));
  const im=el("img");im.src=it.src;im.alt="";e.append(im);
  const x=el("button","x","×");x.setAttribute("aria-label","Remove");x.addEventListener("pointerdown",ev=>ev.stopPropagation());
  x.addEventListener("click",ev=>{ev.stopPropagation();removeItem(d,it.id);});e.append(x);
  e.addEventListener("pointerdown",ev=>dragItem(ev,d,it,e));
  e.addEventListener("keydown",ev=>{
    if(ev.key==="Delete"||ev.key==="Backspace"){ev.preventDefault();removeItem(d,it.id);}
    const mv={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[ev.key];
    if(mv){ev.preventDefault();ev.stopPropagation();const st=ev.shiftKey?20:4;it.x+=mv[0]*st;it.y+=mv[1]*st;e.style.left=it.x+"px";e.style.top=it.y+"px";}
  });
  return e;
}
function renderItems(anim){const d=DAYS[S.day];const lay=$("#items");if(!lay)return;lay.replaceChildren(...d.items.map(it=>itemEl(d,it,anim===it.id)));
  const slot=$("#slot");if(slot)slot.hidden=d.items.some(i=>i.kind==="photo"&&i.x<460);}
function dragItem(ev,d,it,e){
  if(ev.button!==0)return;ev.preventDefault();e.focus({preventScroll:true});
  const s=scale(),sx=ev.clientX,sy=ev.clientY,ox=it.x,oy=it.y;let moved=false;
  d.items.splice(d.items.indexOf(it),1);d.items.push(it);e.parentNode.append(e); // bring to front
  e.setPointerCapture(ev.pointerId);
  const mv=m=>{const dx=(m.clientX-sx)/s,dy=(m.clientY-sy)/s;if(!moved&&Math.hypot(dx,dy)>3){moved=true;e.classList.add("dragging");}
    if(moved){it.x=ox+dx;it.y=oy+dy;e.style.left=it.x+"px";e.style.top=it.y+"px";}};
  const up=u=>{e.removeEventListener("pointermove",mv);e.removeEventListener("pointerup",up);e.classList.remove("dragging");
    if(!moved)return;const r=$("#spread").getBoundingClientRect();const out=u.clientX<r.left-30||u.clientX>r.right+30||u.clientY<r.top-30||u.clientY>r.bottom+30;
    if(out)removeItem(d,it.id);else{play("sticker",{gain:.25,rate:1.6});renderSlot();}};
  e.addEventListener("pointermove",mv);e.addEventListener("pointerup",up);
}
function renderSlot(){const d=DAYS[S.day];const slot=$("#slot");if(slot)slot.hidden=d.items.some(i=>i.kind==="photo");}
function removeItem(d,id){
  const idx=d.items.findIndex(i=>i.id===id);if(idx<0)return;const it=d.items[idx];
  const e=document.querySelector(`.it[data-id="${id}"]`);d.items.splice(idx,1);S.undo={d,it,idx};
  const done=()=>{renderItems();renderSide();renderLine();};
  if(e){e.classList.add("poof");setTimeout(done,260);}else done();
  play("close",{gain:.25,rate:1.8});
  toast(it.src,it.kind==="photo"?"Photo removed":"Sticker removed","From "+dateStr(d),true);
}
function undoRemove(){const u=S.undo;if(!u)return;u.d.items.splice(u.idx,0,u.it);S.undo=null;if(DAYS[S.day]===u.d)renderItems(u.it.id);renderSide();renderLine();$("#toast").classList.remove("on");}
function dropNew(d,o,cx,cy){
  const r=$("#spread").getBoundingClientRect();const s=scale();
  const it=addItem(d,Object.assign({x:(cx-r.left)/s-o.w/2,y:(cy-r.top)/s-o.w/2,r:Math.round((Math.random()*8-4)*10)/10},o));
  renderItems(it.id);renderSide();renderLine();play("sticker",{gain:.6,rate:o.kind==="photo"?1.3:1});
  if(o.kind==="photo"&&!d.done&&!S.rec)toast(o.src,"Taped into "+dateStr(d),"Now say one thing about it");
  return it;
}
function overSpread(x,y){const r=$("#spread").getBoundingClientRect();return x>r.left&&x<r.right&&y>r.top&&y<r.bottom;}
/* drag from the desk (camera roll or sticker tray) into the book */
function dragFromDesk(ev,o,ghostCls){
  if(ev.button!==0)return;ev.preventDefault();const d=DAYS[S.day];const sx=ev.clientX,sy=ev.clientY;let g=null;
  const mv=m=>{if(!g&&Math.hypot(m.clientX-sx,m.clientY-sy)>4){g=el("div","ghostdrag"+(ghostCls?" "+ghostCls:""));const i=el("img");i.src=o.src;i.alt="";g.append(i);document.body.append(g);}
    if(g){g.style.left=(m.clientX-(ghostCls?55:75))+"px";g.style.top=(m.clientY-(ghostCls?55:80))+"px";$("#spread").classList.toggle("drop-ok",overSpread(m.clientX,m.clientY));}};
  const up=u=>{removeEventListener("pointermove",mv);removeEventListener("pointerup",up);$("#spread").classList.remove("drop-ok");
    if(g){g.remove();if(overSpread(u.clientX,u.clientY))dropNew(d,o,u.clientX,u.clientY);}
    else{const r=$("#spread").getBoundingClientRect(),s=scale();const free=!d.items.some(i=>i.kind==="photo");
      const px=o.kind==="photo"?(free?44:250):330,py=o.kind==="photo"?(free?128:400):440;dropNew(d,o,r.left+(px+o.w/2)*s,r.top+(py+o.w/2)*s);}};
  addEventListener("pointermove",mv);addEventListener("pointerup",up);
}
/* your own photos from Finder */
function readFiles(files,cx,cy){const d=DAYS[S.day];[...files].filter(f=>/^image\/(jpeg|png|webp|gif)$/.test(f.type)).slice(0,6).forEach((f,i)=>{
  const fr=new FileReader();fr.onload=()=>{const r=$("#spread").getBoundingClientRect();
    dropNew(d,{kind:"photo",src:fr.result,w:240},cx??r.left+r.width*.25+i*30,cy??r.top+r.height*.4+i*30);};fr.readAsDataURL(f);});}
addEventListener("dragover",e=>{if([...e.dataTransfer.types].includes("Files")){e.preventDefault();$("#spread").classList.toggle("drop-ok",overSpread(e.clientX,e.clientY));}});
addEventListener("dragleave",e=>{if(!e.relatedTarget)$("#spread").classList.remove("drop-ok");});
addEventListener("drop",e=>{if(!e.dataTransfer.files.length)return;e.preventDefault();$("#spread").classList.remove("drop-ok");if(S.mode==="recap")setMode("road");readFiles(e.dataTransfer.files,e.clientX,e.clientY);});

/* ---------- the line on the wall: the week ---------- */
function renderLine(){
  const box=$("#line");box.replaceChildren();const big=S.mode==="recap";
  const W=box.clientWidth||1400,H=box.clientHeight||190,y0=big?34:16,sag=big?46:26;
  const cord=document.createElementNS("http://www.w3.org/2000/svg","svg");cord.setAttribute("class","cord");cord.setAttribute("viewBox",`0 0 ${W} ${H}`);cord.setAttribute("preserveAspectRatio","none");
  cord.innerHTML=`<path d="M0 ${y0} Q ${W/2} ${y0+sag*2} ${W} ${y0}" fill="none" stroke="#6b5338" stroke-width="2"/><path d="M0 ${y0+4} Q ${W/2} ${y0+sag*2+4} ${W} ${y0+4}" fill="none" stroke="rgba(60,40,20,.16)" stroke-width="2"/>`;
  box.append(cord);
  const cw=big?Math.min(170,W/8.2):112;
  DAYS.forEach((d,i)=>{const t=(i+.5)/DAYS.length;const y=y0+sag*4*t*(1-t);
    const c=el("figure","dc"+(i===S.day&&!big?" cur":"")+(S.hung===d.id?" new":""));c.style.setProperty("--cw",cw+"px");c.style.left=`calc(${t*100}% - ${cw/2}px)`;c.style.top=(y+4)+"px";
    c.style.setProperty("--r",[-4,3,-2,4,-3,2,-1][i]+"deg");c.style.animationDelay=S.hung===d.id?"0s,.9s":(-i*.8)+"s";
    const b=el("button");b.setAttribute("aria-label",dateStr(d)+", "+d.place+(d.done?"":", nothing yet"));b.setAttribute("aria-current",i===S.day&&!big);
    const ph=el("div","ph");const src=dayPhoto(d);if(src){const im=el("img");im.src=src;im.alt="";ph.append(im);}else ph.append(el("div","blank","not yet"));
    ph.append(el("span",null,d.wd+" · "+d.place.split(" ")[0]));b.append(ph);
    b.addEventListener("click",()=>{if(S.mode==="recap")setMode("road");goDay(i);});
    c.append(el("span","peg"),b);if(d.done)c.append(el("p","nt",d.expanded?d.longHl:d.hl));box.append(c);});
  S.hung=null;
}

/* ---------- the book ---------- */
function leftPage(d){
  const p=el("div","pg l");p.append(el("div","date",dateStr(d)),el("div","kind",KINDNAME[d.kind].toUpperCase()+" · "+d.place.toUpperCase()));
  const wx=el("div","wx");html(wx,ICON[d.wx]);const wt=el("div");wt.append(el("div",null,d.temp),el("div",null,"Italy"));wx.append(wt);p.append(wx);
  const slot=el("div","slot","Drag one picture from the desk onto the page. Just the interesting one.");slot.id="slot";slot.hidden=d.items.some(i=>i.kind==="photo");p.append(slot);
  const ft=el("div","foot");ft.append(el("span",null,String(160+DAYS.indexOf(d)*2)),el("span"));p.append(ft);return p;
}
function rightPage(d){
  const p=el("div","pg r");const meta=el("div","meta");const cas=el("span","cas");html(cas,ICON.cas);cas.append(document.createTextNode(d.done?"voice note "+d.dur:"no voice note yet"));meta.append(cas);
  if(d.done){const ep=el("button","ep");ep.setAttribute("aria-label","Play this day as a clip");const film=el("span","film");const im=el("img");im.src=dayPhoto(d)||IMG[d.photos[0]];im.alt="";film.append(im);ep.append(film,document.createTextNode("E"+(158+d.n)+" · 0:08"));ep.addEventListener("click",()=>playFilm([d]));meta.append(ep);}
  p.append(meta);const ty=el("div","typed"+(d.expanded?" long":""));ty.id="typed";p.append(ty);
  if(d.done){ty.textContent=d.expanded?d.longText:d.text;const h=el("p","hl");h.append(el("mark",null,d.expanded?d.longHl:d.hl));p.append(h);}
  else p.append(el("p","empty-note",S.mode==="road"?"Busy day? Press REC and say one thing about it.":"Nothing written. That's fine."));
  const ft=el("div","foot");ft.append(el("span"),el("span",null,String(161+DAYS.indexOf(d)*2)));p.append(ft);return p;
}
function renderSpread(){const sp=$("#spread");const d=DAYS[S.day];[...sp.children].forEach(c=>{if(!c.classList.contains("leaf"))c.remove();});
  const lay=el("div","items");lay.id="items";sp.append(leftPage(d),rightPage(d),lay);renderItems();}
async function goDay(i,quiet){
  if(S.rec||S.busy)return;if(i===S.day&&$("#spread .pg")){renderLine();markStep();return;}
  const dir=i>S.day?1:-1;const sp=$("#spread");
  if($("#spread .pg")&&!quiet){const old=sp.querySelectorAll(".pg")[dir>0?1:0].cloneNode(true);const leaf=el("div","leaf"+(dir<0?" back":""));old.style.cssText="position:absolute;inset:0;backface-visibility:hidden";leaf.append(old);sp.append(leaf);play("page",{gain:.6});setTimeout(()=>leaf.remove(),760);}
  S.day=i;renderSpread();renderLine();renderSide();markStep();
}

/* ---------- tools on the desk ---------- */
function recorderEl(onRec,label){
  const r=el("div","recorder"+(S.rec?" on":""));r.id="recorder";
  const w=el("div","win");w.append(el("i","reel"),el("i","reel"));const vu=el("div","vu");vu.id="meter";for(let i=0;i<18;i++)vu.append(el("i"));
  const t=el("span","rtime","0:00");t.id="rtimer";const lb=el("span","label","DIARIUM · TAPE 24");
  const keys=el("div","keys");const rec=el("button","key rec",S.rec?"■ Stop":"● REC");rec.id="recbtn";rec.setAttribute("aria-pressed",S.rec);rec.setAttribute("aria-label",S.rec?"Stop recording":label);
  rec.addEventListener("click",onRec);const play_=el("button","key","▶ Play");play_.addEventListener("click",()=>{const d=DAYS[S.day];if(d.done)playFilm([d]);});
  keys.append(rec,play_);r.append(w,vu,t,lb,keys);return r;
}
function renderSide(){
  const p=$("#side");if(!p)return;p.replaceChildren();const d=DAYS[S.day];
  if(S.mode==="road"){
    const h=el("div");h.append(el("h3",null,"Today's camera roll"),el("p","sub",dateStr(d)+" · "+d.place+". Drag one picture into the book."));p.append(h);
    const roll=el("div","roll");d.photos.forEach((k,i)=>{const used=d.items.some(it=>it.key===k);const c=el("div","rp"+(used?" used":""));c.style.left=(i*120+(d.photos.length===1?60:0))+"px";c.style.setProperty("--r",[-5,4,-2][i]+"deg");c.style.transform=`rotate(${[-5,4,-2][i]}deg)`;
      c.tabIndex=0;c.setAttribute("role","button");c.setAttribute("aria-label","Photo "+(i+1)+(used?", already on the page":", drag or press Enter to add"));
      const im=el("img");im.src=IMG[k];im.alt="";c.append(im,el("span",null,["8:41","13:05","19:30"][i]));
      c.addEventListener("pointerdown",ev=>dragFromDesk(ev,{kind:"photo",src:IMG[k],key:k,w:300}));
      c.addEventListener("keydown",ev=>{if(ev.key==="Enter"||ev.key===" "){ev.preventDefault();const r=$("#spread").getBoundingClientRect(),s=scale();dropNew(d,{kind:"photo",src:IMG[k],key:k,w:300},r.left+194*s,r.top+278*s);}});
      roll.append(c);});p.append(roll);
    const row=el("div","stk-row");[["firsttime",96],["ticket",120],["tape",110],["moon",80],["lantern",70]].forEach(([k,w])=>{const s=el("div","sk");s.tabIndex=0;s.setAttribute("role","button");s.setAttribute("aria-label","Sticker "+k);const im=el("img");im.src=IMG[k];im.alt="";s.append(im);
      s.addEventListener("pointerdown",ev=>dragFromDesk(ev,{kind:"sticker",src:IMG[k],w},"st"));row.append(s);});
    const add=el("label","add");add.append(document.createTextNode("+ Your photo"));const fi=el("input");fi.type="file";fi.accept="image/*";fi.multiple=true;fi.addEventListener("change",()=>{readFiles(fi.files);fi.value="";});add.append(fi);row.append(add);p.append(row);
    p.append(el("p","hintline","Drag stickers too. Drag anything off the page to remove it, or use ×."));
    const rc=el("div","receipt");rc.id="lyrics";rc.append(el("span","hint",VOICE.live?"Live: your words print here while you speak, then type onto the page.":"Demo voice: a scripted voice note plays. Open diarium-61d.pages.dev for your own voice."));p.append(rc);
    p.append(recorderEl(()=>S.rec?stopRec():startRec(),"Record a voice note"));
    const er=el("p","err");er.id="err";p.append(er);
  }else if(S.mode==="sunday"){
    const h=el("div");h.append(el("h3",null,"Sunday. Time to write."),el("p","sub","Seven hours on the train. The week's quick notes are your prompts."));p.append(h);
    const ul=el("ul","prompts");DAYS.filter(x=>x.done&&x.id!=="sun").forEach(x=>{const li=el("li");const b=el("button");b.setAttribute("aria-pressed",S.sundayDay===x.id);
      b.append(el("b",null,dateStr(x)+" · "+x.place),el("span",null,x.expanded?x.longHl:x.text));b.addEventListener("click",()=>{S.sundayDay=x.id;goDay(DAYS.indexOf(x));});li.append(b);ul.append(li);});p.append(ul);
    const ta=el("textarea");ta.placeholder="…or type here. It goes straight onto the page.";ta.addEventListener("input",()=>{const d2=DAYS.find(x=>x.id===S.sundayDay);if(DAYS[S.day]!==d2)return;d2.expanded=true;d2.longText=(d2.text+"\n\n"+ta.value).trim();d2.longHl=d2.longHl||d2.hl;const t=$("#typed");if(t){t.textContent=d2.longText;t.classList.add("long");}});
    p.append(ta);const tgt=DAYS.find(x=>x.id===S.sundayDay);p.append(recorderEl(()=>expandDay(tgt),"Dictate more about "+tgt.wd));const sv=el("p","saved");sv.id="saved";p.append(sv);
  }
}

/* ---------- recording: the page types itself ---------- */
let rs=null,timerI=null;
function meterOn(t0,getL){const bars=[...document.querySelectorAll("#meter i")];clearInterval(timerI);
  timerI=setInterval(()=>{const s=Math.floor((Date.now()-t0)/1000);const t=$("#rtimer");if(t)t.textContent=Math.floor(s/60)+":"+String(s%60).padStart(2,"0");const l=getL();bars.forEach(b=>b.style.height=(3+Math.min(22,l*240*(.4+Math.random())))+"px");},90);}
async function startRec(){
  if(S.rec||S.busy)return;await initAudio();const d=DAYS[S.day];const run=++S.run;
  if(!d.items.some(i=>i.kind==="photo")){const r=$("#spread").getBoundingClientRect(),s=scale();dropNew(d,{kind:"photo",src:IMG[d.photos[0]],key:d.photos[0],w:330},r.left+209*s,r.top+293*s);}
  S.rec=true;d.done=false;renderSpread();renderSide();play("cass",{gain:.6});
  const pg=$("#spread .pg.r");pg.querySelector(".empty-note")?.remove();
  const tw=makeTypewriter($("#typed"));const ly=$("#lyrics");ly.replaceChildren();const cm=el("span","c");const pa=el("span","p");ly.append(cm,pa);
  let lvl=0;const t0=Date.now();meterOn(t0,()=>lvl);
  const ev={onPartial:t=>{pa.textContent=" "+t;tw.partial(t);},onCommitted:t=>{cm.textContent+=(cm.textContent?" ":"")+t;pa.textContent="";tw.type(tw.text?t:t.charAt(0).toUpperCase()+t.slice(1));},onLevel:v=>{lvl=v;},
    onError:e=>{const er=$("#err");if(er)er.textContent="Live voice stopped: "+e.message+". Switched to the demo voice.";VOICE.live=false;setStatus(false,"Demo voice (live failed)");stopRec(true);}};
  rs={tw,run,d,t0,live:VOICE.live,stream:VOICE.live?openLiveStream(ev):openDemoStream(d.script||[d.text],ev)};
  if(!rs.live)rs.stream.done.then(()=>{if(rs&&rs.run===run)stopRec();});
}
async function stopRec(failed){
  if(!rs)return;const {tw,d,stream,t0,run,live}=rs;rs=null;clearInterval(timerI);
  const committed=await stream.stop();
  if(failed&&!committed.length){S.rec=false;VOICE.live=false;renderSide();return startRec();}
  await tw.done();if(run!==S.run)return;S.rec=false;play("ding",{gain:.6});
  const secs=Math.max(1,Math.round((Date.now()-t0)/1000));d.dur=Math.floor(secs/60)+":"+String(secs%60).padStart(2,"0");
  d.text=tw.text.trim()||(d.script||[]).join(" ");
  if(live||!d.script){const sents=d.text.split(/(?<=[.!?])\s+/).filter(Boolean);const best=sents.slice().sort((a,b)=>Math.abs(a.length-38)-Math.abs(b.length-38))[0]||d.text;d.hl=best.length>60?best.slice(0,58).replace(/\s\S*$/,"")+"…":best;}
  d.done=true;renderSide();const h=el("p","hl pop");h.append(el("mark",null,d.hl));$("#spread .pg.r").append(h);
  S.hung=d.id;renderLine();setTimeout(()=>play("pin",{gain:.6}),300);
  toast(dayPhoto(d),"Hung on the line: "+dateStr(d),"1 photo · voice "+d.dur+" · it typed itself");
}
addEventListener("keydown",e=>{const inField=e.target.closest("textarea,input,.it,.rp,.sk,button");
  if(e.code==="Space"&&S.mode==="road"&&!e.repeat&&!inField){e.preventDefault();if(!S.rec)startRec();}
  if(!inField&&S.mode!=="recap"&&(e.key==="ArrowRight"||e.key==="ArrowDown")&&S.day<6){e.preventDefault();goDay(S.day+1);}
  if(!inField&&S.mode!=="recap"&&(e.key==="ArrowLeft"||e.key==="ArrowUp")&&S.day>0){e.preventDefault();goDay(S.day-1);}
  if(e.key==="Escape"){closeFilm();$("#share").classList.remove("on");$("#years")?.classList.remove("on");}
  if((e.metaKey||e.ctrlKey)&&e.key==="z"&&S.undo){e.preventDefault();undoRemove();}});
addEventListener("keyup",e=>{if(e.code==="Space"&&S.mode==="road"&&S.rec&&rs&&rs.live){e.preventDefault();stopRec();}});

/* ---------- Sunday: a six-word day becomes a page ---------- */
async function expandDay(d){
  if(S.rec||S.busy)return;await initAudio();
  if(DAYS[S.day]!==d)await goDay(DAYS.indexOf(d),true);
  S.busy=true;const run=++S.run;d.expanded=true;d.longText=d.text;d.longHl=d.longHl||d.hl;renderSpread();
  if(d.photos[1]&&!d.items.some(i=>i.key===d.photos[1])){const r=$("#spread").getBoundingClientRect(),s=scale();dropNew(d,{kind:"photo",src:IMG[d.photos[1]],key:d.photos[1],w:200},r.left+350*s,r.top+500*s);}
  $("#spread .pg.r .hl")?.remove();const box=$("#typed");box.classList.add("long");const tw=makeTypewriter(box);tw.type(d.text);
  const rec=$("#recbtn");if(rec){rec.setAttribute("aria-pressed","true");rec.textContent="■ Stop";}$("#recorder")?.classList.add("on");play("cass",{gain:.5});
  let lvl=0;meterOn(Date.now(),()=>lvl);
  const lines=d.long||["It was a good day, and I want to remember it."];
  if(VOICE.live){
    const st=openLiveStream({onPartial:t=>tw.partial(t),onCommitted:t=>tw.type(t.charAt(0).toUpperCase()+t.slice(1)),onLevel:v=>lvl=v,onError:e=>{const sv=$("#saved");if(sv)sv.textContent="Live voice stopped: "+e.message;}});
    const sv=$("#saved");if(sv)sv.textContent="Listening… press ■ Stop or Esc when you're done.";
    await new Promise(res=>{const stop=()=>{removeEventListener("keydown",k);res();};const k=e=>{if(e.key==="Escape")stop();};addEventListener("keydown",k);rec&&rec.addEventListener("click",stop,{once:true,capture:true});});
    await st.stop();
  }else{const st=openDemoStream(lines,{onPartial:t=>tw.partial(t),onCommitted:t=>tw.type(t),onLevel:v=>lvl=v});await st.done;}
  await tw.done();clearInterval(timerI);if(run!==S.run){S.busy=false;return;}
  d.longText=tw.text;play("ding",{gain:.6});S.busy=false;renderSpread();const h=$("#spread .pg.r .hl");if(h)h.classList.add("pop");
  S.hung=d.id;renderLine();renderSide();const sv=$("#saved");if(sv)sv.textContent="Saved. "+d.wd+" is a full page now.";
  toast(dayPhoto(d),d.wd+" is a full page now","Six words from the trail became a page");
}

/* ---------- home: the week comes back ---------- */
function renderRecap(){
  const r=$("#recap");r.replaceChildren();
  const mc=el("div","mapcard");
  html(mc,`<svg viewBox="0 0 440 300" role="img" aria-label="Route: Milan, Lake Como, Dolomites, Cinque Terre, then home to Berlin">
   <path class="route" d="M140 170 C150 130 160 100 165 80 C220 50 300 40 360 50 C330 120 240 190 175 260 C130 230 120 200 140 170 M360 50 C380 34 400 20 420 8" fill="none" stroke="#c8402c" stroke-width="3" stroke-linecap="round"/>
   <g font-family="Caveat" font-weight="600" font-size="24" fill="#2b2118">
    <circle cx="140" cy="170" r="6" fill="${KINDCOL.city}"/><text x="72" y="176">Milan</text>
    <circle cx="165" cy="80" r="6" fill="${KINDCOL.lake}"/><text x="78" y="78">Lake Como</text>
    <circle cx="360" cy="50" r="6" fill="${KINDCOL.hike}"/><text x="300" y="84">Dolomites</text>
    <circle cx="175" cy="260" r="6" fill="${KINDCOL.sea}"/><text x="190" y="276">Cinque Terre</text>
    <text x="352" y="20" font-size="20">Berlin ↗</text></g></svg>`);
  mc.append(el("p","cap","Drawn from the places on her pages, not to scale."));
  const right=el("div");right.append(el("h2",null,"Your week, Jun 8–14"));
  const secs=DAYS.reduce((a,d)=>{const [m,s]=(d.dur||"0:00").split(":").map(Number);return a+m*60+s;},0);
  right.append(el("p","lede",`Seven pages, four places, one first. ${Math.floor(secs/60)} min ${secs%60} s of voice, one picture a day, one long page written on Sunday. Not bad for a week with almost no time.`));
  const ul=el("ul");DAYS.slice(0,4).forEach(d=>ul.append(el("li",null,d.expanded?d.longHl:d.hl)));right.append(ul);
  const acts=el("div","acts");const b1=el("button","btn");html(b1,'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l12.5-7.5z"/></svg>');b1.append(document.createTextNode("Play your week · 0:20"));b1.addEventListener("click",()=>playFilm(DAYS));
  const b2=el("button","btn ghost","Share as a Story");b2.addEventListener("click",openShare);acts.append(b1,b2);right.append(acts);
  const cr=el("details","credits");cr.append(el("summary",null,"Photo credits (Wikimedia Commons)"));const cl=el("p");
  CREDITS.forEach(c=>{const a=el("a",null,c.title);a.href=c.url;a.target="_blank";a.rel="noopener";cl.append(a,document.createTextNode(` · ${c.artist||"unknown"} · ${c.lic}`),el("br"));});cr.append(cl);right.append(cr);
  r.append(mc,right);
}

/* ---------- film: her own photos, slow camera moves ---------- */
let filmRun=0;
function playFilm(days){
  const run=++filmRun;const kb=$("#kb");kb.replaceChildren();const ov=$("#ov");
  const shots=days.map(d=>({d,src:dayPhoto(d)||IMG[d.photos[0]],cap:d.expanded?d.longHl:(d.hl||d.place)}));
  const per=days.length>1?2800:8000;const T=per*shots.length;
  $("#ov-code").textContent=days.length>1?"Week 24 · 0:"+String(Math.round(T/1000)).padStart(2,"0"):"E"+(158+days[0].n)+" · 0:08";
  const imgs=shots.map((s,k)=>{const i=el("img");i.src=s.src;i.alt="";kb.append(i);
    const m=[["scale(1.05)","scale(1.22)"],["scale(1.25) translateX(4%)","scale(1.25) translateX(-4%)"],["scale(1.3)","scale(1.06)"]][k%3];
    i.animate([{transform:m[0]},{transform:m[1]}],{duration:per+1000,delay:k*per,fill:"both",easing:"cubic-bezier(.25,.1,.25,1)"});return i;});
  ov.classList.add("on");play("cass",{gain:.35,rate:1.2});const t0=performance.now();let cur=-1;
  const loop=now=>{if(run!==filmRun)return;const t=now-t0;const k=Math.min(shots.length-1,Math.floor(t/per));
    if(k!==cur){cur=k;imgs.forEach(x=>x.classList.remove("show"));imgs[k].classList.add("show");$("#ov-day").textContent=dateStr(shots[k].d)+" · "+shots[k].d.place;}
    const local=(t-k*per)/per;const cap=shots[k].cap;$("#ov-cap").textContent=cap.slice(0,Math.floor(Math.max(0,Math.min(1,(local-.2)/.45))*cap.length));
    $("#ov-bar").style.width=Math.min(100,t/T*100)+"%";if(t<T)requestAnimationFrame(loop);else setTimeout(()=>{if(run===filmRun)closeFilm();},900);};
  requestAnimationFrame(loop);
}
function closeFilm(){filmRun++;$("#ov").classList.remove("on");}
$("#ov-close").addEventListener("click",closeFilm);

/* ---------- Story export ---------- */
const loadImg=src=>new Promise(res=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>res(null);i.src=src;});
async function openShare(){
  const c=$("#story-c"),x=c.getContext("2d");
  try{await Promise.all(["500 150px Fraunces","600 60px Caveat","400 40px 'Special Elite'"].map(f=>document.fonts.load(f)));}catch(e){}
  x.fillStyle="#d6c9ae";x.fillRect(0,0,1080,1920);
  x.fillStyle="#2b2118";x.font="560 132px Fraunces";x.fillText("My week",80,240);
  x.fillStyle="#5a4a3b";x.font="400 42px 'Special Elite'";x.fillText("Italy by train · Jun 8–14",86,320);
  x.strokeStyle="#6b5338";x.lineWidth=4;x.beginPath();x.moveTo(0,430);x.quadraticCurveTo(540,560,1080,430);x.stroke();
  const pick=[DAYS[0],DAYS[1],DAYS[2],DAYS[4]];const spots=[[60,440,-4],[560,450,3],[100,960,2],[580,980,-3]];
  for(let i=0;i<pick.length;i++){const d=pick[i];const im=await loadImg(dayPhoto(d)||IMG[d.photos[0]]);const [px,py,r]=spots[i];
    x.save();x.translate(px+215,py+240);x.rotate(r*Math.PI/180);x.shadowColor="rgba(40,25,10,.45)";x.shadowBlur=30;x.shadowOffsetY=14;x.fillStyle="#f7f2e6";x.fillRect(-215,-240,430,500);x.shadowColor="transparent";
    if(im){const s=Math.min(im.naturalWidth,im.naturalHeight);x.drawImage(im,(im.naturalWidth-s)/2,(im.naturalHeight-s)/2,s,s,-195,-220,390,390);}
    x.fillStyle="#c9a26c";x.fillRect(-12,-268,24,70);x.fillStyle="#2b2118";x.font="600 46px Caveat";x.textAlign="center";x.fillText(d.wd+" · "+d.place,0,214);x.textAlign="left";x.restore();}
  x.fillStyle="#2b2118";x.font="500 54px Fraunces";[DAYS[2].expanded?DAYS[2].longHl:DAYS[2].hl,DAYS[4].hl,DAYS[1].hl].forEach((l,i)=>x.fillText("— "+l,90,1560+i*80));
  x.fillStyle="#5a4a3b";x.font="400 34px 'Special Elite'";x.fillText("Mika's Diarium · 2026",90,1860);
  $("#share").classList.add("on");play("close",{gain:.5,rate:1.3});
}
$("#share-x").addEventListener("click",()=>$("#share").classList.remove("on"));
$("#save").addEventListener("click",()=>{const a=document.createElement("a");a.download="diarium-week-24-story.png";a.href=$("#story-c").toDataURL("image/png");a.click();$("#save").textContent="Saved";setTimeout(()=>$("#save").textContent="Save image",1600);});

/* ---------- modes, story note, fit, toast ---------- */
function setMode(m){
  if(S.rec||S.busy)return;document.body.classList.toggle("room-on",m==="room");if(m==="room"){S.mode="room";buildRoom();fitRoom();document.querySelectorAll(".tag").forEach(t=>t.setAttribute("aria-pressed",t.dataset.mode==="room"));return;}S.mode=m;document.querySelectorAll(".tag").forEach(b=>b.setAttribute("aria-pressed",b.dataset.mode===m));
  $("#room").classList.toggle("recap",m==="recap");
  if(m==="recap"){renderRecap();play("close",{gain:.4});}
  if(m==="sunday"){const i=DAYS.findIndex(x=>x.id===S.sundayDay);if(S.day!==i){S.day=i;}}
  renderSpread();renderSide();setTimeout(()=>{renderLine();fit();},m==="recap"||$("#room").dataset.was==="recap"?620:0);$("#room").dataset.was=m;markStep();
}
document.querySelectorAll(".tag").forEach(b=>b.addEventListener("click",()=>setMode(b.dataset.mode)));
function markStep(){const st=S.mode==="recap"?4:S.mode==="sunday"?3:S.day===0?1:2;document.querySelectorAll("#story button").forEach(b=>{if(+b.dataset.step===st)b.setAttribute("aria-current","step");else b.removeAttribute("aria-current");});}
$("#story").addEventListener("click",e=>{const b=e.target.closest("button");if(!b)return;const s=+b.dataset.step;
  if(s===1){setMode("road");goDay(0);}else if(s===2){setMode("road");goDay(S.day>=1&&S.day<5?S.day+1:1);}else if(s===3)setMode("sunday");else setMode("recap");});
function fit(){const z=$("#bookzone");const s=Math.min((z.clientWidth-90)/1000,(z.clientHeight-60)/680,1.1);$("#fit").style.transform=`translate(-50%,-50%) scale(${Math.max(.35,s)})`;}
addEventListener("resize",()=>{fit();renderLine();});
let toastT;function toast(img,t,s,undo){const ti=$("#toast-i");ti.hidden=!img;if(img)ti.src=img;$("#toast-t").textContent=t;$("#toast-s").textContent=s;$("#toast-undo").hidden=!undo;$("#toast").classList.add("on");clearTimeout(toastT);toastT=setTimeout(()=>$("#toast").classList.remove("on"),undo?5000:3200);}
$("#toast-undo").addEventListener("click",undoRemove);
renderSpread();renderSide();fit();renderLine();markStep();checkVoice();setMode("room");
