/* ---------- the room: start screen, one-point perspective ---------- */
const RW=1440,RH=900;
const LT=x=>110*x/300, LB=x=>900-x;                         // left wall top/bottom edge at x (0..300)
const RT=x=>110*(RW-x)/300, RB=x=>900-(RW-x);               // right wall at x (1140..1440)
const LY=(x,f)=>LT(x)+f*(LB(x)-LT(x)), RY=(x,f)=>RT(x)+f*(RB(x)-RT(x));
const pts=a=>a.map(p=>p.map(n=>Math.round(n*10)/10).join(",")).join(" ");
function buildRoom(){
  const sv=$("#rm");let o="";
  o+=`<defs>
   <linearGradient id="gFloor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6e4a2c"/><stop offset="1" stop-color="#9a6d45"/></linearGradient>
   <linearGradient id="gLeft" x1="0" x2="1"><stop offset="0" stop-color="#b6a483"/><stop offset="1" stop-color="#cfc0a2"/></linearGradient>
   <linearGradient id="gRight" x1="1" x2="0"><stop offset="0" stop-color="#b9a786"/><stop offset="1" stop-color="#d2c3a5"/></linearGradient>
   <linearGradient id="gSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9a76c"/><stop offset=".55" stop-color="#f3c99a"/><stop offset="1" stop-color="#f8e4c2"/></linearGradient>
   <radialGradient id="gLamp" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="rgba(255,214,150,.55)"/><stop offset="1" stop-color="rgba(255,214,150,0)"/></radialGradient>
   <linearGradient id="gBeam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="rgba(255,226,180,.32)"/><stop offset="1" stop-color="rgba(255,226,180,0)"/></linearGradient>
   <linearGradient id="gTop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5b3c22"/><stop offset="1" stop-color="#7a5232"/></linearGradient>
   <pattern id="pWeave" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 0h6v1H0zM0 3h6v1H0z" fill="rgba(90,70,40,.08)"/></pattern>
   <filter id="fGlow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="8" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
   <filter id="fSoft"><feGaussianBlur stdDeviation="6"/></filter>
  </defs>`;
  // faces
  o+=`<polygon points="0,0 1440,0 1140,110 300,110" fill="#e6dccb"/>`;
  o+=`<rect x="300" y="110" width="840" height="490" fill="#dccfb4"/><rect x="300" y="110" width="840" height="490" fill="url(#pWeave)"/>`;
  o+=`<polygon points="0,0 300,110 300,600 0,900" fill="url(#gLeft)"/><polygon points="1440,0 1140,110 1140,600 1440,900" fill="url(#gRight)"/>`;
  o+=`<polygon points="300,600 1140,600 1440,900 0,900" fill="url(#gFloor)"/>`;
  for(let i=0;i<=14;i++){const a=300+840*i/14,b=1440*i/14;o+=`<line x1="${a}" y1="600" x2="${b}" y2="900" stroke="rgba(40,22,8,.35)" stroke-width="${1+i%2}"/>`;}
  [612,628,650,680,720,775,845].forEach(y=>{const t=(y-600)/300;o+=`<line x1="${300-300*t}" y1="${y}" x2="${1140+300*t}" y2="${y}" stroke="rgba(40,22,8,.12)" stroke-width="1"/>`;});
  o+=`<rect x="300" y="590" width="840" height="10" fill="#8a6a45"/><polygon points="0,890 300,592 300,600 0,900" fill="#7d5f3d"/><polygon points="1440,890 1140,592 1140,600 1440,900" fill="#7d5f3d"/>`;
  o+=`<line x1="300" y1="110" x2="300" y2="600" stroke="rgba(60,40,20,.25)"/><line x1="1140" y1="110" x2="1140" y2="600" stroke="rgba(60,40,20,.25)"/>`;
  // window + evening light
  o+=`<rect x="868" y="150" width="214" height="262" fill="#f4ede0"/><rect x="882" y="164" width="186" height="234" fill="url(#gSky)"/>
      <path d="M882 340 L930 300 L965 325 L1010 280 L1068 330 L1068 398 L882 398Z" fill="rgba(120,90,80,.35)"/>
      <rect x="972" y="164" width="6" height="234" fill="#f4ede0"/><rect x="882" y="276" width="186" height="6" fill="#f4ede0"/>
      <rect x="858" y="410" width="234" height="12" fill="#efe6d4"/>
      <polygon points="882,422 1068,422 1180,880 760,880" fill="url(#gBeam)"/>`;
  // lamp glow + pendant
  o+=`<circle cx="430" cy="330" r="300" fill="url(#gLamp)"/><line x1="720" y1="0" x2="720" y2="58" stroke="#3a2a1c" stroke-width="2"/><path d="M690 58 L750 58 L740 84 L700 84Z" fill="#2e4a37"/><ellipse cx="720" cy="86" rx="16" ry="5" fill="#ffe3ad" filter="url(#fGlow)"/>`;
  // the line on the back wall
  o+=`<path d="M326 178 Q 588 238 850 178" fill="none" stroke="#6b5338" stroke-width="2"/>`;
  DAYS.forEach((d,i)=>{const t=(i+.5)/7,x=326+524*t,y=178+120*t*(1-t),src=dayPhoto(d);const r=[-4,3,-2,4,-3,2,-1][i];
    o+=`<g transform="translate(${x},${y+4}) rotate(${r})"><rect x="-27" y="0" width="54" height="64" fill="#f7f2e6" stroke="rgba(0,0,0,.12)"/>${src?`<image href="${src}" x="-23" y="4" width="46" height="46" preserveAspectRatio="xMidYMid slice"/>`:`<rect x="-23" y="4" width="46" height="46" fill="#e9dfca"/>`}<rect x="-3" y="-10" width="6" height="20" rx="1.5" fill="#d8b780"/></g>`;});
  // a frame and a calendar on the back wall
  o+=`<rect x="560" y="330" width="120" height="150" fill="#2b2118"/><rect x="570" y="340" width="100" height="130" fill="#e9ddc3"/><path d="M582 440 L610 400 L630 420 L650 395 L660 440Z" fill="#7fa36a"/><circle cx="645" cy="372" r="9" fill="#f1d667"/>`;
  // left wall: bookshelf in perspective
  const X0=48,X1=262;const shelf=f=>`<polygon points="${pts([[X0,LY(X0,f)],[X1,LY(X1,f)],[X1,LY(X1,f)+7],[X0,LY(X0,f)+9]])}" fill="#6b4a2c"/>`;
  o+=`<polygon points="${pts([[X0,LY(X0,.24)],[X1,LY(X1,.24)],[X1,LY(X1,.86)],[X0,LY(X0,.86)]])}" fill="rgba(60,40,20,.18)"/>`;
  const book=(xa,xb,f,h,fill,label,glow)=>{const q=[[xa,LY(xa,f-h)],[xb,LY(xb,f-h)],[xb,LY(xb,f)],[xa,LY(xa,f)]];
    let g=`<polygon points="${pts(q)}" fill="${fill}" ${glow?'filter="url(#fGlow)"':""} stroke="rgba(0,0,0,.25)" stroke-width=".8"/>`;
    if(label){const cx=(xa+xb)/2,cy=(LY(cx,f-h)+LY(cx,f))/2;const ang=Math.atan2(LY(xb,f)-LY(xa,f),xb-xa)*180/Math.PI;
      g+=`<text transform="translate(${cx},${cy}) skewY(${ang.toFixed(1)}) rotate(-90)" text-anchor="middle" dominant-baseline="middle" font-family="Fraunces" font-weight="600" font-size="15" fill="#e3c27e">${label}</text>`;}
    return g;};
  // top shelf: small books, middle: the years, bottom: boxes and a plant
  [[60,74,.38,.12,"#7a6a52"],[75,86,.38,.10,"#a5543b"],[87,100,.38,.13,"#3f5e7a"],[101,110,.38,.09,"#c9a45c"],[160,176,.38,.12,"#5d6b4d"],[177,188,.38,.10,"#8b5a7a"]].forEach(b=>o+=book(...b));
  o+=book(70,98,.62,.20,"#57534c","2024")+book(100,130,.62,.21,"#6a3f25","2025")+book(134,168,.62,.23,"#2e4a37","2026",true);
  o+=book(190,204,.62,.11,"#c9b998")+book(205,216,.62,.12,"#a5543b");
  o+=`<polygon points="${pts([[120,LY(120,.86)-2],[200,LY(200,.86)-2],[200,LY(200,.72)],[120,LY(120,.72)]])}" fill="#d9c7a0" stroke="rgba(0,0,0,.2)"/>`;
  [.38,.62,.86].forEach(f=>o+=shelf(f));
  // right wall: the travel map
  const mx0=1188,mx1=1336,f0=.2,f1=.46;const M=(u,v)=>{const x=mx0+(mx1-mx0)*u;return[x,RY(x,f0+(f1-f0)*v)];};
  o+=`<polygon points="${pts([M(0,0),M(1,0),M(1,1),M(0,1)])}" fill="#2b2118"/><polygon points="${pts([M(.05,.05),M(.95,.05),M(.95,.95),M(.05,.95)])}" fill="#e9ddc3"/>`;
  const route=[[.25,.55],[.32,.3],[.8,.22],[.36,.82]].map(([u,v])=>M(.05+.9*u,.05+.9*v));
  o+=`<polyline points="${pts(route)}" fill="none" stroke="#c8402c" stroke-width="2" stroke-dasharray="4 4"/>`;
  route.forEach((p,i)=>o+=`<circle cx="${p[0]}" cy="${p[1]}" r="3.5" fill="${["#c98a5a","#5aa0a8","#7fa36a","#4f86c6"][i]}"/>`);
  // plant in the corner
  o+=`<path d="M1230 820 L1290 820 L1282 870 L1238 870Z" fill="#a5543b"/>`;
  for(let i=0;i<9;i++){const a=-150+i*15;o+=`<ellipse cx="${1260+Math.cos(a*Math.PI/180)*40}" cy="${800+Math.sin(a*Math.PI/180)*60}" rx="12" ry="34" transform="rotate(${a+90} ${1260+Math.cos(a*Math.PI/180)*40} ${800+Math.sin(a*Math.PI/180)*60})" fill="${i%2?"#5d7d4a":"#6f9157"}"/>`;}
  // rug, desk, things on the desk, chair
  o+=`<ellipse cx="720" cy="835" rx="380" ry="52" fill="#8d4a36"/><ellipse cx="720" cy="835" rx="350" ry="42" fill="none" stroke="#e0b07a" stroke-width="3" stroke-dasharray="10 8"/>`;
  o+=`<ellipse cx="730" cy="790" rx="300" ry="22" fill="rgba(0,0,0,.25)" filter="url(#fSoft)"/>`;
  o+=`<rect x="452" y="700" width="14" height="96" fill="#4a301b"/><rect x="996" y="700" width="14" height="96" fill="#4a301b"/><rect x="500" y="690" width="10" height="70" fill="#3d2716"/><rect x="950" y="690" width="10" height="70" fill="#3d2716"/>`;
  o+=`<polygon points="490,612 970,612 1012,700 448,700" fill="url(#gTop)"/><polygon points="448,700 1012,700 1012,716 448,716" fill="#4a301b"/>`;
  o+=`<polygon points="590,624 840,624 856,672 574,672" fill="#2e4a37"/><polygon points="598,628 713,628 712,668 584,668" fill="#efe4cb"/><polygon points="717,628 834,628 848,668 716,668" fill="#e9ddc3"/>`;
  o+=`<polygon points="612,636 660,634 662,660 610,662" fill="#f7f2e6"/>${dayPhoto(DAYS[2])?`<image href="${dayPhoto(DAYS[2])}" x="615" y="637" width="43" height="20" preserveAspectRatio="xMidYMid slice"/>`:""}`;
  [640,646,652].forEach((y,i)=>o+=`<line x1="${726}" y1="${y}" x2="${818-i*14}" y2="${y}" stroke="#7d6a55" stroke-width="2"/>`);
  o+=`<line x1="726" y1="660" x2="800" y2="660" stroke="#f1d667" stroke-width="5"/>`;
  o+=`<polygon points="880,630 950,630 962,664 872,664" fill="#e9e0cd"/><rect x="884" y="636" width="34" height="14" rx="2" fill="#2a221c"/><circle cx="893" cy="643" r="4" fill="#d9ccb2"/><circle cx="909" cy="643" r="4" fill="#d9ccb2"/><rect x="926" y="652" width="22" height="7" rx="2" fill="#d23b26"/>`;
  o+=`<g transform="translate(520,600)"><rect x="-4" y="-80" width="6" height="80" fill="#2e2a26" transform="rotate(-14)"/><path d="M-30 -96 L10 -104 L6 -80 L-26 -74Z" fill="#2e4a37"/><ellipse cx="-12" cy="-72" rx="40" ry="16" fill="url(#gLamp)"/><ellipse cx="0" cy="2" rx="22" ry="6" fill="#2e2a26"/></g>`;
  o+=`<path d="M660 760 Q 730 740 800 760 L 806 860 L 654 860Z" fill="#3d2a1a"/><rect x="664" y="700" width="132" height="70" rx="12" fill="#4f3621"/>`;
  sv.innerHTML=o;
}
function fitRoom(){const s=Math.max(innerWidth/RW,innerHeight/RH);const st=$("#stage3");st.dataset.s=s;st.style.transform=`translate(-50%,-50%) scale(${s})`;}
function zoomInto(btn,mode,after){
  const st=$("#stage3");const s=+st.dataset.s||1;const tx=btn.offsetLeft+btn.offsetWidth/2,ty=btn.offsetTop+btn.offsetHeight/2;
  play("page",{gain:.4,rate:.8});st.style.transform=`translate(-50%,-50%) scale(${s}) translate(${-1.8*(tx-720)}px,${-1.8*(ty-450)}px) scale(1.8)`;st.classList.add("zoom");
  setTimeout(()=>{setMode(mode);after&&after();st.classList.remove("zoom");fitRoom();},650);
}
$("#hot-desk").addEventListener("click",e=>zoomInto(e.currentTarget,"road",()=>{const i=DAYS.findIndex(d=>!d.done);if(i>=0)goDay(i,true);}));
$("#hot-line").addEventListener("click",e=>zoomInto(e.currentTarget,"recap"));
$("#hot-map").addEventListener("click",e=>zoomInto(e.currentTarget,"recap"));
$("#hot-shelf").addEventListener("click",()=>{$("#years").classList.add("on");play("page",{gain:.4});});
$("#years-x").addEventListener("click",()=>$("#years").classList.remove("on"));
document.querySelectorAll(".yb").forEach(b=>b.addEventListener("click",()=>{if(b.dataset.year==="2026"){$("#years").classList.remove("on");zoomInto($("#hot-desk"),"road");}
  else toast(null,b.dataset.year+" is closed","This demo opens 2026. Older books are read-only.");}));
addEventListener("resize",fitRoom);

$("#brand-home").addEventListener("click",()=>setMode("room"));
