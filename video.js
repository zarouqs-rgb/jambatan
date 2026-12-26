// Dunia bawah mikroskop: cacing pipih menelan mangsa, kemudian planaria tumbuh semula.
// Semua dilukis dengan kod. Bingkai akhir = bingkai pertama supaya video berulang dengan kemas.
(function(){
const W=1080,H=1920;
const BEATS=[.05,3.9,7.6,12,15.4,18.1,20.9,25.1,28.8]; // 8 ayat + penanda tamat
const D=29.4,B=BEATS;
const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const lerp=(a,b,t)=>a+(b-a)*t;
const seg=(t,a,b)=>{const x=cl((t-a)/(b-a));return x*x*(3-2*x)};
const win=(t,a,b,f=.4)=>seg(t,a,a+f)*(1-seg(t,b-f,b));
const rng=s=>()=>(s=(s*16807)%2147483647)/2147483647;
const TAU=Math.PI*2, F=.0+TAU/D; // gerakan ambien berkala dalam D

// ---------- laluan cacing (kepala bergerak di atas laluan, badan ikut) ----------
const PS=-2600,PE=2600,ST=10,PX=[],PY=[],PA=[];
(function(){let x=0,y=0;const n=(PE-PS)/ST;for(let i=0;i<=n;i++){const s=PS+i*ST,a=-1.0+.62*Math.sin(s/300+.5);PX.push(x);PY.push(y);PA.push(a);x+=Math.cos(a)*ST;y+=Math.sin(a)*ST}
const m=-PS/ST,ox=PX[m],oy=PY[m];for(let i=0;i<=n;i++){PX[i]-=ox;PY[i]-=oy}})();
function P(s){const f=cl((s-PS)/ST,0,PX.length-1.001),i=f|0,k=f-i;return [lerp(PX[i],PX[i+1],k),lerp(PY[i],PY[i+1],k),lerp(PA[i],PA[i+1],k)]}
const L=1050,DG=520,PH=275,PW=100,H0=-300,MOUTH=165;

function headAt(t){
  if(t>=B[7]-.35) return lerp(-1080,H0,seg(t,B[7]-.6,D));
  const k=cl(t/3.3); // menelan berperingkat, macam denyutan otot
  const e=k*k*(3-2*k), pulse=.022*Math.sin(k*TAU*4)*Math.sin(k*Math.PI);
  return lerp(H0,DG,e+pulse)+Math.max(0,t-3.1)*38*seg(t,3.1,4.6);
}
function base(d){
  if(d<=0||d>=L) return 0;
  let w=lerp(76,108,seg(d,60,430));
  w=lerp(w,56,seg(d,620,930));w=lerp(w,80,seg(d,925,1000));
  if(d<78) w*=Math.sqrt(1-Math.pow(1-d/78,2));
  if(d>L-52) w*=Math.sqrt(Math.max(0,1-Math.pow(1-(L-d)/52,2)));
  return w;
}
const preyW=q=>PW*Math.sqrt(Math.max(0,1-Math.pow(Math.abs(q)/PH,2.3)));

// ---------- data tetap ----------
const r=rng(77),SPK=[],FOL=[],GRN=[],DEB=[],BLOB=[],O2=[];
for(let i=0;i<230;i++)SPK.push([30+r()*(L-60),(r()*2-1)*.88,1.2+r()*2.6,.12+r()*.3]);
for(let i=0;i<13;i++)for(const s of [-1,1])FOL.push([590+i*25+r()*8,s*(.60+r()*.13),11+r()*6,r()*6]);
for(let i=0;i<46;i++){const q=(r()*2-1)*.86,o=(r()*2-1)*.78*Math.sqrt(1-q*q);GRN.push([q*PH,o*PW,5+Math.pow(r(),2.2)*21,r()])}
for(let i=0;i<150;i++)DEB.push([-1900+r()*3900,-2300+r()*4000,3+r()*8,r()*6.3,r(),1+(r()*3|0)]);
for(let i=0;i<26;i++)BLOB.push([-1500+r()*3300,-1900+r()*3600,60+r()*170,r()]);
for(let i=0;i<46;i++)O2.push([60+r()*(L-120),r()<.5?-1:1,r(),.75+r()*.5,r()<.42]);

// ---------- sumber pra-lukis ----------
let bgA,bgB,cell,grain,vig;
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
function build(){
  const mkbg=(a,b,d)=>{const c=mk(W/4,H/4),g=c.getContext('2d'),q=g.createRadialGradient(W/8,H/9,20,W/8,H/8,H/6);q.addColorStop(0,a);q.addColorStop(.55,b);q.addColorStop(1,d);g.fillStyle=q;g.fillRect(0,0,W,H);return c};
  bgA=mkbg('#dcd8b4','#bfc09a','#83906f');bgB=mkbg('#e9e6da','#cfd0c6','#8f9a98');
  // satu sel alga berpilin (gaya Spirogyra), boleh disambung
  cell=mk(260,120);let g=cell.getContext('2d');
  g.fillStyle='rgba(150,185,90,.28)';g.fillRect(0,10,260,100);
  g.lineCap='round';
  for(const [w,col] of [[17,'rgba(66,112,32,.8)'],[7,'rgba(128,172,62,.75)']])for(let k=0;k<2;k++){
    g.strokeStyle=col;g.lineWidth=w;g.beginPath();for(let x=12;x<=248;x+=4){const y=60+36*Math.sin(x/236*TAU*1.5+k*Math.PI);x===12?g.moveTo(x,y):g.lineTo(x,y)}g.stroke()}
  g.fillStyle='rgba(45,80,22,.85)';for(let i=0;i<9;i++){const x=20+i*27;g.beginPath();g.arc(x,60+36*Math.sin(x/236*TAU*1.5),6,0,7);g.fill()}
  g.strokeStyle='rgba(45,62,26,.75)';g.lineWidth=4;g.beginPath();g.moveTo(0,10);g.lineTo(260,10);g.moveTo(0,110);g.lineTo(260,110);g.moveTo(2,10);g.lineTo(2,110);g.stroke();
  grain=mk(256,256);g=grain.getContext('2d');const im=g.createImageData(256,256),q=rng(5);for(let i=0;i<im.data.length;i+=4){const v=q()*255;im.data[i]=im.data[i+1]=im.data[i+2]=v;im.data[i+3]=13}g.putImageData(im,0,0);
  vig=mk(W/4,H/4);g=vig.getContext('2d');const v=g.createRadialGradient(W/8,H/8,H/14,W/8,H/8,H/7);v.addColorStop(0,'rgba(20,24,10,0)');v.addColorStop(1,'rgba(20,24,10,.62)');g.fillStyle=v;g.fillRect(0,0,W,H);
}
function soft(c,x,y,rad,col,a){const g=c.createRadialGradient(x,y,0,x,y,rad);g.addColorStop(0,'rgba('+col+','+a+')');g.addColorStop(.5,'rgba('+col+','+a*.6+')');g.addColorStop(1,'rgba('+col+',0)');c.fillStyle=g;c.fillRect(x-rad,y-rad,rad*2,rad*2)}
function debris(c,t,col){
  for(const [x,y,s,a,k,n] of DEB){
    const px=x+16*Math.sin(F*n*t+a),py=y+16*Math.cos(F*n*t+a*2);
    c.save();c.translate(px,py);c.rotate(a+.4*Math.sin(F*n*t));c.fillStyle='rgba('+col+','+(.25+k*.4)+')';
    if(k<.5){c.beginPath();c.ellipse(0,0,s,s*.6,0,0,7);c.fill()}
    else if(k<.8){c.strokeStyle='rgba(70,72,40,.55)';c.lineWidth=2;c.fillStyle='rgba(170,140,50,.35)';c.beginPath();c.ellipse(0,0,s*2.6,s*.65,0,0,7);c.fill();c.stroke()} // diatom
    else {c.fillRect(-s*1.3,-s*.3,s*2.6,s*.6)}
    c.restore()}
}
function filament(c,x,y,a,n,t,k){
  c.save();c.translate(x,y);c.rotate(a);
  for(let i=0;i<n;i++){const y0=14*Math.sin(i*.5+F*2*t+k);const y1=14*Math.sin((i+1)*.5+F*2*t+k);c.save();c.transform(1,(y1-y0)/256,0,1,i*256,y0);c.drawImage(cell,0,-60);c.restore()}
  c.restore();
}

// ---------- mangsa ----------
function prey(c,sc,inside,t,shrink){
  const pt=(q,o)=>{const p=P(sc+q);return [p[0]-Math.sin(p[2])*o,p[1]+Math.cos(p[2])*o]};
  const N=36,l=[],rr=[],wig=(1-inside)*3;
  for(let i=0;i<=N;i++){const q=-PH*Math.cos(i/N*Math.PI),w=preyW(q)*shrink+wig*Math.sin(q/40+Math.round(5*D/3)*F*t);l.push(pt(q,-w));rr.push(pt(q,w))}
  if(inside<1){c.strokeStyle='rgba(60,60,40,'+.5*(1-inside)+')';c.lineWidth=2;c.beginPath();
    for(let i=1;i<N;i++)for(const s of [-1,1])for(let j=0;j<2;j++){const q=-PH*Math.cos((i+j/2)/N*Math.PI),w=preyW(q),b=7*Math.sin(i*.9+Math.round(9*D)*F*t);const a=pt(q,s*w),e=pt(q+b,s*(w+15));c.moveTo(a[0],a[1]);c.lineTo(e[0],e[1])}c.stroke()}
  c.beginPath();l.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));for(let i=N;i>=0;i--)c.lineTo(rr[i][0],rr[i][1]);c.closePath();
  c.fillStyle='rgba(128,120,78,.55)';c.fill();c.strokeStyle='rgba(48,44,24,.85)';c.lineWidth=4;c.stroke();
  for(const [q,o,s,k] of GRN){const p=pt(q+4*Math.sin(F*6*t+k*9),o*shrink);
    c.beginPath();c.arc(p[0],p[1],s,0,7);c.fillStyle=k<.3?'rgba(74,92,30,.78)':k<.7?'rgba(58,50,24,.72)':'rgba(176,140,58,.6)';c.fill();
    if(s>9){c.strokeStyle='rgba(30,28,12,.5)';c.lineWidth=2;c.stroke();c.beginPath();c.arc(p[0]-s*.3,p[1]-s*.3,s*.25,0,7);c.fillStyle='rgba(255,250,215,.4)';c.fill()}}
}

// ---------- cacing pipih lut sinar ----------
function worm(c,h,sc,t,o2){
  const has=sc!=null,dc=has?h-sc:-9999,sw=has?cl((h+PH-60)/250):0;
  const width=d=>{let w=base(d);if(w<=0)return 0;
    if(has){const q=dc-d; // perut membonjol ikut mangsa
      const pw=preyW(q*.93);if(d>MOUTH-40)w=Math.max(w,lerp(w,pw+20,seg(d,MOUTH-40,MOUTH+50)));
      const m=cl(1-Math.abs(dc-MOUTH)/PH);if(d<230)w+=20*m*Math.sin(cl(d/230)*Math.PI)}
    return w+2.2*Math.sin(d/46-Math.round(1.1*D)*F*t)*cl(d/80)*cl((L-d)/80)};
  // licinkan lebar
  const N=105,ds=L/N,ws=[],pts=[];
  for(let i=0;i<=N;i++)ws.push(width(cl(i*ds,0,L)));
  for(let k=0;k<2;k++){const q=ws.slice();for(let i=3;i<N-3;i++)ws[i]=(q[i-2]+q[i-1]*2+q[i]*3+q[i+1]*2+q[i+2])/9}
  for(let i=0;i<=N;i++)pts.push(P(h-i*ds));
  const at=(d,o,abs)=>{const f=cl(d/ds,0,N-.001),i=f|0,k=f-i,p=P(h-d),w=abs?1:lerp(ws[i],ws[i+1],k);return [p[0]-Math.sin(p[2])*o*w,p[1]+Math.cos(p[2])*o*w,p[2]]};
  const path=()=>{c.beginPath();
    for(let i=0;i<=N;i++){const a=pts[i][2],x=pts[i][0]+Math.sin(a)*ws[i],y=pts[i][1]-Math.cos(a)*ws[i];i?c.lineTo(x,y):c.moveTo(x,y)}
    for(let i=N;i>=0;i--){const a=pts[i][2];c.lineTo(pts[i][0]-Math.sin(a)*ws[i],pts[i][1]+Math.cos(a)*ws[i])}c.closePath()};
  // silia
  c.strokeStyle='rgba(70,68,45,.38)';c.lineWidth=1.8;c.beginPath();
  for(let d=14;d<L-8;d+=12)for(const s of [-1,1]){const a=at(d,s),b=9*Math.sin(d*.09-Math.round(7*D)*F*t),n=15,x=-Math.sin(a[2])*s,y=Math.cos(a[2])*s;c.moveTo(a[0],a[1]);c.lineTo(a[0]+x*n+Math.cos(a[2])*b,a[1]+y*n+Math.sin(a[2])*b)}
  c.stroke();
  c.lineJoin='round';path();c.strokeStyle='rgba(255,253,230,.35)';c.lineWidth=16;c.stroke();
  c.fillStyle='rgba(236,230,196,.30)';c.fill();
  c.save();path();c.clip();
  c.strokeStyle='rgba(96,90,54,.10)';for(const w of [80,52,28]){c.lineWidth=w;path();c.stroke()}
  // usus
  c.lineCap='round';for(const [w,col] of [[46,'rgba(190,160,72,.26)'],[26,'rgba(168,132,48,.25)']]){c.strokeStyle=col;c.lineWidth=w;c.beginPath();for(let d=250;d<=905;d+=20){const p=at(d,5*Math.sin(d/50),1);d===250?c.moveTo(p[0],p[1]):c.lineTo(p[0],p[1])}c.stroke()}
  // bintik tisu
  for(const [d,o,s,a] of SPK){const p=at(d,o);c.fillStyle='rgba(74,66,34,'+a+')';c.fillRect(p[0]-s/2,p[1]-s/2,s,s)}
  // folikel
  for(const [d,o,s,k] of FOL){const p=at(d,o);c.beginPath();c.ellipse(p[0],p[1],s*1.15,s,p[2],0,7);c.fillStyle='rgba(248,243,214,.5)';c.fill();c.strokeStyle='rgba(78,70,38,.5)';c.lineWidth=2;c.stroke();c.beginPath();c.arc(p[0]+3*Math.cos(k),p[1]+3*Math.sin(k),s*.36,0,7);c.fillStyle='rgba(110,96,50,.42)';c.fill()}
  if(has&&sw>0){c.globalAlpha=.5*sw;prey(c,sc,1,t,1-.1*seg(t,B[2],B[5]));c.globalAlpha=1}
  // otak & saraf
  c.strokeStyle='rgba(120,112,72,.35)';c.lineWidth=5;for(const s of [-1,1]){c.beginPath();for(let d=70;d<900;d+=30){const p=at(d,s*.5);d===70?c.moveTo(p[0],p[1]):c.lineTo(p[0],p[1])}c.stroke()}
  for(const s of [-1,1]){const p=at(62,s*20,1);c.beginPath();c.ellipse(p[0],p[1],17,22,p[2],0,7);c.fillStyle='rgba(250,246,222,.55)';c.fill()}
  // pelekat ekor
  c.strokeStyle='rgba(70,62,34,.5)';c.lineWidth=3;c.beginPath();for(let k=-6;k<=6;k++){const a=at(L-36+Math.abs(k)*-3,k*10,1),b=at(L-12-Math.abs(k)*4,k*11.5,1);c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1])}c.stroke();
  c.restore();
  // mulut (bawah badan, belakang mata)
  const q=dc-MOUTH,open=has?preyW(q):0,mp=at(MOUTH,0,1),mw=Math.max(15,open+9),ml=lerp(7,30,cl(open/PW));
  c.beginPath();c.ellipse(mp[0],mp[1],ml,mw,mp[2],0,7);if(open>8){c.strokeStyle='rgba(255,246,205,.5)';c.lineWidth=15;c.stroke()}else{c.fillStyle='rgba(80,62,32,.45)';c.fill()}
  c.strokeStyle='rgba(66,48,24,.8)';c.lineWidth=open>8?5:3;c.stroke();
  path();c.strokeStyle='rgba(52,48,26,.88)';c.lineWidth=4.5;c.stroke();
  // mata
  for(const s of [-1,1]){const p=at(88,s*29,1);c.beginPath();c.arc(p[0],p[1],10.5,0,7);c.fillStyle='#17140c';c.fill();c.beginPath();c.arc(p[0]+3,p[1]-4,3,0,7);c.fillStyle='rgba(255,255,255,.75)';c.fill()}
  // oksigen meresap
  if(o2>0)for(const [d,s,k,sp,lab] of O2){const u=((t*.42*sp+k)%1),off=lerp(270,14,u),p=at(d,s*off,1),e=at(d,s)
    ,wd=Math.hypot(e[0]-P(h-d)[0],e[1]-P(h-d)[1]),ins=cl((wd-off)/40),a=o2*Math.sin(Math.PI*u);
    soft(c,p[0],p[1],lerp(26,58,ins),'120,215,255',a*lerp(.5,.75,ins));
    c.globalAlpha=a;c.fillStyle='#2f9fd6';for(const m of [-7,7]){c.beginPath();c.arc(p[0]+m,p[1],8.5,0,7);c.fill()}
    if(lab&&ins<.9){c.globalAlpha=a*(1-ins);c.font='700 27px Arial, sans-serif';c.textAlign='center';c.fillStyle='#0f4f78';c.fillText('O₂',p[0],p[1]-18)}
    c.globalAlpha=1}
}

// ---------- babak A ----------
function sceneA(c,t){
  const h=headAt(t),hunt=t>=B[7]-.35,o2=win(t,B[4]-.1,B[5]+.1,.6);
  const sc=h>DG?h-DG:0;
  c.drawImage(bgA,0,0,W,H);
  const mids=[150,350,550,750,950].map(d=>P(h-d));let cx=0,cy=0;for(const m of mids){cx+=m[0]/5;cy+=m[1]/5}
  // fokus kamera
  const toPrey=hunt?.72:.72*(1-seg(t,.5,3.4));
  if(toPrey>0){const p=P(-190);cx=lerp(cx,p[0],toPrey);cy=lerp(cy,p[1],toPrey)}
  const belly=seg(t,B[2]-.2,B[2]+1)*(1-seg(t,B[3]-.3,B[3]+.6)),bp=P(h-DG+20);
  cx=lerp(cx,bp[0],belly);cy=lerp(cy,bp[1],belly);
  let z=lerp(.98,1.18,seg(t,.3,3.2));z=lerp(z,.97,win(t,B[1]-.2,B[2]+.5,.9));z=lerp(z,1.95,belly);z=lerp(z,1.02,win(t,B[3]-.1,B[4]+.5,.7));z=lerp(z,1.3,win(t,B[4],B[5]+1,.7));if(hunt)z=lerp(.86,.98,seg(t,B[7],D));
  // lapisan luar fokus
  c.save();c.translate(W/2,H*.47);c.scale(z,z);
  c.save();c.translate(-cx*.55,-cy*.55);for(const [x,y,s,k] of BLOB)soft(c,x,y,s,k<.55?'92,116,54':'120,112,76',.13+k*.17);c.restore();
  c.translate(-cx,-cy);
  filament(c,-900,560,-.13,8,t,0);filament(c,330,-1500,1.12,8,t,2);filament(c,-1150,-560,.5,3,t,4);
  debris(c,t,'74,66,36');
  const inside=cl((h-60)/380),dig=1-.1*seg(t,B[2],B[5]);
  prey(c,sc,inside,t,dig);worm(c,h,sc,t,o2);
  c.restore();
  // skala
  const sb=win(t,B[1]+1.2,B[2]+.1,.4);if(sb>0){const w=500*z,y=1435;c.globalAlpha=sb;c.strokeStyle='#26240f';c.lineWidth=9;c.lineCap='butt';c.beginPath();c.moveTo(W/2-w/2,y);c.lineTo(W/2+w/2,y);c.moveTo(W/2-w/2,y-20);c.lineTo(W/2-w/2,y+20);c.moveTo(W/2+w/2,y-20);c.lineTo(W/2+w/2,y+20);c.stroke();c.fillStyle='#26240f';c.textAlign='center';c.font='800 58px Arial, sans-serif';c.lineWidth=16;c.lineJoin='round';c.strokeStyle='rgba(222,218,184,.9)';c.strokeText('1 mm',W/2,y-36);c.fillText('1 mm',W/2,y-36);c.globalAlpha=1}
  const dur=B[4]-B[3];
  organ(c,265,500,1.15,t,B[3]+dur*.18,B[4]+.05,lungs);organ(c,800,1240,1.15,t,B[3]+dur*.6,B[4]+.05,heart);
}
function lungs(c){for(const s of [-1,1]){c.beginPath();c.moveTo(s*16,-40);c.bezierCurveTo(s*30,-110,s*70,-95,s*98,-10);c.bezierCurveTo(s*122,60,s*112,112,s*84,108);c.bezierCurveTo(s*50,100,s*18,92,s*16,40);c.closePath();c.fill();c.stroke()}
  c.beginPath();c.moveTo(0,-140);c.lineTo(0,-62);c.moveTo(0,-62);c.lineTo(-44,-14);c.moveTo(0,-62);c.lineTo(44,-14);c.stroke()}
function heart(c){c.beginPath();c.moveTo(0,100);c.bezierCurveTo(-150,0,-100,-112,-40,-92);c.bezierCurveTo(-14,-84,0,-58,0,-46);c.bezierCurveTo(0,-58,14,-84,40,-92);c.bezierCurveTo(100,-112,150,0,0,100);c.closePath();c.fill();c.stroke()}
function organ(c,x,y,s,t,a,b,fn){
  const k=win(t,a,b,.3);if(k<=0)return;
  const pop=1+.18*Math.sin(cl((t-a)/.35)*Math.PI),x1=seg(t,a+.4,a+.6),x2=seg(t,a+.55,a+.75);
  c.save();c.globalAlpha=k*lerp(1,.62,x2);c.translate(x,y);c.scale(s*pop,s*pop);c.fillStyle='rgba(222,120,110,.62)';c.strokeStyle='#5a2320';c.lineWidth=8;c.lineJoin=c.lineCap='round';fn(c);
  c.globalAlpha=k;c.strokeStyle='#c81e1e';c.lineWidth=22;
  if(x1>0){c.beginPath();c.moveTo(-120,-120);c.lineTo(lerp(-120,120,x1),lerp(-120,120,x1));c.stroke()}
  if(x2>0){c.beginPath();c.moveTo(120,-120);c.lineTo(lerp(120,-120,x2),lerp(-120,120,x2));c.stroke()}
  c.restore();
}

// ---------- babak B: planaria ----------
const PF=[[0,0],[.006,.15],[.02,.27],[.05,.5],[.085,.8],[.105,.93],[.12,.88],[.145,.64],[.19,.7],[.3,.9],[.48,1],[.68,.93],[.84,.66],[.94,.36],[.98,.18],[.995,.07],[1,0]];
function prof(u){u=cl(u);let i=0;while(i<PF.length-2&&u>PF[i+1][0])i++;return lerp(PF[i][1],PF[i+1][1],cl((u-PF[i][0])/(PF[i+1][0]-PF[i][0])))}
const PL=1060,PWD=128,CUT=[0,.35,.67,1],MOT=[];
{const q=rng(31);for(let i=0;i<520;i++)MOT.push([q(),(q()*2-1)*.95,2+q()*5,q()])}
const TA=[-1.05,-2.0,-.9],TX=[620,470,600],TY=[470,870,1275];
function planaria(c,t){
  c.drawImage(bgB,0,0,W,H);
  c.save();c.translate(W/2,H/2);for(const [x,y,s,k] of BLOB)soft(c,x*.6,y*.6,s,'120,124,112',.08+k*.08);debris(c,t,'96,90,74');c.restore();
  const T=B[6],T7=B[7]-T,glide=(1-seg(t,B[5]-.4,T+.2))*330,
    sep=seg(t,T+T7*.17,T+T7*.36),g=seg(t,T+T7*.36,T+T7*.86),m=seg(t,T+T7*.36,T+T7*.95),cut=t>T+T7*.1;
  const thW=u=>-1.45+.42*Math.sin(u*5.2-t*1.5)*(.35+.65*u);
  // tulang belakang cacing penuh, dari tengah
  const pos=[];{const N=100;let x=0,y=0;pos.push([0,0]);for(let i=0;i<N;i++){const a=thW((i+.5)/N);x-=Math.cos(a)*PL/N;y-=Math.sin(a)*PL/N;pos.push([x,y])}const mx=pos[50][0],my=pos[50][1];for(const p of pos){p[0]+=535-mx;p[1]+=870-my+glide}}
  const list=cut?[0,1,2]:[-1];
  for(const k of list){
    const a=k<0?0:CUT[k],b=k<0?1:CUT[k+1],uc=(a+b)/2,mid=pos[Math.round(uc*100)],gg=k<0?0:g,mm=k<0?0:m;
    const len=(b-a)*PL*lerp(1,1.2,gg);
    const dir=k<0?0:k-1,hx=Math.cos(thW(uc)),hy=Math.sin(thW(uc));
    let x=mid[0]-hx*dir*62*sep,y=mid[1]-hy*dir*62*sep;
    if(k>=0){x=lerp(x,TX[k]+Math.cos(TA[k])*20*(t-T-T7*.8)*mm,mm);y=lerp(y,TY[k]+Math.sin(TA[k])*20*(t-T-T7*.8)*mm,mm)}
    const th=v=>lerp(thW(a+(b-a)*v),TA[k<0?0:k]+.4*Math.sin(v*4.6-t*2.2+k*2),mm);
    const N=60,pp=[],an=[],hw=[];let px=0,py=0;
    // sampel padat di hujung
    const U=[];for(let i=0;i<=N;i++)U.push(.5-.5*Math.cos(i/N*Math.PI));
    for(let i=0;i<=N;i++){const u=U[i];if(i){const aa=th((u+U[i-1])/2),dl=(u-U[i-1])*len;px-=Math.cos(aa)*dl;py-=Math.sin(aa)*dl}pp.push([px,py]);an.push(th(u));
      const flat=(k<=0&&u<.5)?1:Math.sqrt(1-Math.pow(1-cl(u/.045),2)),fl2=(k<0||k===2)&&u>.5?1:Math.sqrt(1-Math.pow(1-cl((1-u)/.045),2));
      hw.push(PWD*lerp(prof(a+(b-a)*u)*(u<.5?flat:fl2),prof(u)*.66,gg))}
    const c0=pp[N/2];const ox=x-c0[0],oy=y-c0[1];for(const p of pp){p[0]+=ox;p[1]+=oy}
    const at=(u,o)=>{let i=0;while(i<N-1&&U[i+1]<u)i++;const q=cl((u-U[i])/(U[i+1]-U[i])),A=lerp(an[i],an[i+1],q),w=lerp(hw[i],hw[i+1],q);return [lerp(pp[i][0],pp[i+1][0],q)-Math.sin(A)*w*o,lerp(pp[i][1],pp[i+1][1],q)+Math.cos(A)*w*o,A,w]};
    const path=()=>{c.beginPath();for(let i=0;i<=N;i++){const X=pp[i][0]+Math.sin(an[i])*hw[i],Y=pp[i][1]-Math.cos(an[i])*hw[i];i?c.lineTo(X,Y):c.moveTo(X,Y)}for(let i=N;i>=0;i--)c.lineTo(pp[i][0]-Math.sin(an[i])*hw[i],pp[i][1]+Math.cos(an[i])*hw[i]);c.closePath()};
    c.save();c.translate(16,24);path();c.fillStyle='rgba(50,48,40,.16)';c.fill();c.restore();
    path();c.fillStyle='#8a6c4a';c.fill();
    c.save();path();c.clip();c.lineJoin='round';
    c.strokeStyle='rgba(58,40,24,.13)';for(const w of [70,44,22]){c.lineWidth=w;path();c.stroke()}
    c.lineCap='round';c.strokeStyle='rgba(222,190,142,.3)';c.lineWidth=26;c.beginPath();for(let u=.1;u<=.93;u+=.05){const p=at(u,0);u===.1?c.moveTo(p[0],p[1]):c.lineTo(p[0],p[1])}c.stroke();
    // usus bercabang
    c.strokeStyle='rgba(66,44,24,.3)';c.lineWidth=7;c.beginPath();const nb=k<0?22:9;for(let i=0;i<nb;i++)for(const s of [-1,1]){const u=.2+i/nb*.7,p=at(u,s*.12),q=at(u+.02,s*.72);c.moveTo(p[0],p[1]);c.lineTo(q[0],q[1])}c.stroke();
    for(const [u,o,s,v] of MOT){if(k>=0&&(u<a||u>b))continue;const p=at((u-a)/(b-a),o);c.fillStyle=v<.62?'rgba(52,34,18,.36)':'rgba(214,178,128,.38)';c.fillRect(p[0]-s/2,p[1]-s/2,s,s)}
    // farinks
    const ph=(k<0||k===1)?1-gg*.3:gg;if(ph>.05){const pu=k<0||gg>.5?.56:(.56-a)/(b-a),p=at(cl(pu),0);c.save();c.translate(p[0],p[1]);c.rotate(p[2]);c.globalAlpha=ph*.75;c.fillStyle='#d9c19a';c.beginPath();c.ellipse(0,0,(k<0?74:58)*lerp(1,.7,gg),15,0,0,7);c.fill();c.restore()}
    // tisu baharu lebih pucat
    if(k>=0&&gg>0){const pal=Math.sin(cl(gg*1.02)*Math.PI*.62);if(k>0){const p=at(.06,0);soft(c,p[0],p[1],150,'246,226,196',.9*pal)}if(k<2){const p=at(.95,0);soft(c,p[0],p[1],140,'246,226,196',.9*pal)}}
    if(k>=0&&gg<1){c.globalAlpha=1-gg;c.strokeStyle='#e9c9a4';c.lineWidth=12;for(const u of [k>0?.006:-1,k<2?.994:-1])if(u>=0){const p=at(u<.5?.02:.98,-1),q=at(u<.5?.02:.98,1);c.beginPath();c.moveTo(p[0],p[1]);c.lineTo(q[0],q[1]);c.stroke()}c.globalAlpha=1}
    c.restore();
    path();c.strokeStyle='rgba(48,32,18,.8)';c.lineWidth=4;c.stroke();
    // mata juling
    const ea=k<=0?1:seg(gg,.45,.85);if(ea>0){const wFull=k<0?1:lerp(1,.66,gg),eu=k<0?.078:lerp(.078/(b-a),.085,gg);
      for(const s of [-1,1]){const p=at(k<=0?eu:.085,0),nx=-Math.sin(p[2]),ny=Math.cos(p[2]),of=s*36*wFull;c.globalAlpha=ea;c.save();c.translate(p[0]+nx*of,p[1]+ny*of);c.rotate(p[2]);c.scale(wFull,wFull);c.fillStyle='#f6ecd6';c.beginPath();c.ellipse(0,0,21,16,0,0,7);c.fill();c.fillStyle='#15100a';c.beginPath();c.arc(-2,-s*6,9,0,7);c.fill();c.restore();c.globalAlpha=1}}
  }
  // garis potongan
  for(let j=0;j<2;j++){const t0=T+T7*(.05+j*.04),k=seg(t,t0,t0+.13),f=1-seg(t,t0+.2,t0+.5);if(k<=0||f<=0)continue;const i=Math.round(CUT[j+1]*100),p=pos[i],A=thW(CUT[j+1]),nx=-Math.sin(A),ny=Math.cos(A);
    c.globalAlpha=f;c.lineCap='round';c.strokeStyle='#fff';c.lineWidth=11;c.beginPath();c.moveTo(p[0]-nx*230,p[1]-ny*230);c.lineTo(p[0]+nx*lerp(-230,230,k),p[1]+ny*lerp(-230,230,k));c.stroke();c.globalAlpha=1}
  // kiraan hari: tumbuh semula ambil masa kira-kira dua minggu
  const da=win(t,T+T7*.32,B[7]+.3,.3);if(da>0){c.globalAlpha=da;c.font='900 74px Arial, sans-serif';c.textAlign='left';c.lineWidth=12;c.lineJoin='round';c.strokeStyle='rgba(38,28,18,.85)';const s='Hari '+Math.round(lerp(1,14,g));c.strokeText(s,110,390);c.fillStyle='#fff';c.fillText(s,110,390);c.globalAlpha=1}
}

window.VIDEO={width:W,height:H,fps:30,duration:D,loop:false,beats:BEATS,
draw(c,t){
  if(!bgA)build();
  t=cl(t,0,D);
  // tukar slaid mikroskop
  const x1=seg(t,B[5]-.35,B[5]+.25),x2=seg(t,B[7]-.35,B[7]+.25),x=x1-x2;
  c.save();c.fillStyle='#14160c';c.fillRect(0,0,W,H);
  if(x<1){c.save();c.beginPath();c.rect(-x*W,0,W+1,H);c.clip();c.translate(-x*W,0);sceneA(c,t);c.restore()}
  if(x>0){c.save();c.beginPath();c.rect(W-x*W-1,0,W+1,H);c.clip();c.translate(W-x*W,0);planaria(c,t);c.restore()}
  c.drawImage(vig,0,0,W,H);
  const fr=Math.round(t*30)%Math.round(D*30),gx=(fr*97)%256,gy=(fr*61)%256;for(let y=-gy;y<H;y+=256)for(let xx=-gx;xx<W;xx+=256)c.drawImage(grain,xx,y);
  c.restore();
}};
})();
