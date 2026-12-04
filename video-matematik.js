// Siri MATEMATIK TAHUN 5 (34 episod). Pilih episod dalam menu di atas kanvas.
// Gambar & skrip dimuat dari folder matematik/ dalam repo ini.
(function(){
const W=1080,H=1920,LS='m5_ep',pad=n=>String(n).padStart(2,'0');
// keadaan dikongsi antara semua salinan skrip (app boleh memuat adegan lebih sekali)
const G=window.__M5=window.__M5||{EP:null,IM:[],LIST:null,cur:+(localStorage.getItem(LS)||1)||1,insts:new Set()};
const $=id=>document.getElementById(id);
const say=m=>{try{st(m)}catch(e){const s=$('st');if(s)s.textContent=m}};

async function bin(p){return await window.getBin(p)}
async function json(p){return JSON.parse(new TextDecoder().decode(await bin(p)))}
async function img(p){
  const b=new Blob([await bin(p)],{type:'image/webp'});
  if(window.createImageBitmap)return await createImageBitmap(b);
  return await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=URL.createObjectURL(b)});
}
function scriptText(){return G.EP.lines.map(l=>l.t).join('\n')}
function setScript(){const s=$('script');if(s&&G.EP)s.value=scriptText()}

async function loadEp(n,status){
  status&&status('Memuat EP'+pad(n)+'...');
  const e=await json('matematik/ep'+pad(n)+'.json');
  let done=0;
  const ims=await Promise.all(Array.from({length:e.imgs},(_,k)=>img('matematik/ep'+pad(n)+'/'+pad(k)+'.webp').then(x=>{done++;status&&status('Memuat gambar EP'+pad(n)+' '+done+'/'+e.imgs);return x})));
  G.EP=e;G.IM=ims;G.cur=n;try{localStorage.setItem(LS,String(n))}catch(_){}
  for(const v of G.insts){v.duration=e.lines.length;v.beats=Array.from({length:e.lines.length+1},(_,i)=>i)}
}

async function picker(){
  const old=$('m5pick');if(old)old.remove();
  if(!G.LIST){try{G.LIST=await json('matematik/senarai.json')}catch(e){G.LIST=Array.from({length:34},(_,i)=>({n:i+1,t:''}))}}
  const box=document.createElement('div');box.className='w';box.id='m5pick';
  box.innerHTML='<div style="display:flex;gap:8px"><button id="m5prev" style="flex:0 0 56px">◀</button><select id="m5sel" style="flex:1"></select><button id="m5next" style="flex:0 0 56px">▶</button></div>'+
    '<div style="display:flex;gap:8px;margin-top:8px"><button id="m5up" style="flex:1">⬆ Hantar suara ke GitHub</button><button id="m5all" class="p" style="flex:1">Jana &amp; hantar semua</button></div>'+
    '<details style="margin-top:8px"><summary>Token GitHub (sekali sahaja)</summary><label>Token (fine-grained, repo jambatan, Contents: Read and write). Disimpan dalam telefon ini sahaja.</label><input id="m5tok" type="password" autocomplete="off"><label>Jana semua: hingga EP</label><input id="m5to" type="number" min="1" max="34" value="34"></details>'+
    '<div id="m5ust" style="font-size:13px;color:#9fb0c2;text-align:center;margin-top:6px"></div>';
  document.body.insertBefore(box,document.body.firstChild);
  const sel=$('m5sel');
  G.LIST.forEach(x=>sel.add(new Option('EP'+pad(x.n)+(x.t?' · '+x.t:''),x.n)));
  sel.value=G.cur;
  const go=async n=>{
    if(n<1||n>G.LIST.length)return;
    sel.value=n;
    try{stop()}catch(e){}
    try{await loadEp(n,say)}catch(e){say('Gagal muat EP'+pad(n)+': '+e.message);return}
    setScript();
    try{abuf=null;cues=null;vBuf=null;vCues=null}catch(e){}
    try{frame(0)}catch(e){}
    say('EP'+pad(n)+' sedia ('+G.EP.lines.length+' ayat). Tekan Jana Suara, kemudian Rakam & Simpan.');
  };
  sel.onchange=()=>go(+sel.value);
  const tok=$('m5tok');tok.value=localStorage.getItem('m5_tok')||'';tok.oninput=()=>{try{localStorage.setItem('m5_tok',tok.value.trim())}catch(e){}};
  $('m5up').onclick=()=>upload().catch(e=>ust('Gagal hantar: '+e.message,1));
  $('m5all').onclick=()=>runAll(go).catch(e=>ust('Berhenti: '+e.message,1));
  $('m5prev').onclick=()=>go(G.cur-1);
  $('m5next').onclick=()=>go(G.cur+1);
}

// ---------- hantar suara ke GitHub (cabang matematik, folder suara/) ----------
const ust=(m,e)=>{const u=$('m5ust');if(u){u.textContent=m;u.style.color=e?'#ff8a8a':'#9fb0c2'}};
function curBuf(){try{return abuf}catch(e){return null}}
function wavB64(buf){
  const d=buf.getChannelData(0),rate=buf.sampleRate,n=d.length,ab=new ArrayBuffer(44+n*2),v=new DataView(ab);
  const w=(o,s)=>{for(let i=0;i<s.length;i++)v.setUint8(o+i,s.charCodeAt(i))};
  w(0,'RIFF');v.setUint32(4,36+n*2,true);w(8,'WAVE');w(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);
  v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);w(36,'data');v.setUint32(40,n*2,true);
  for(let i=0;i<n;i++){const x=Math.max(-1,Math.min(1,d[i]));v.setInt16(44+i*2,x<0?x*32768:x*32767,true)}
  const u=new Uint8Array(ab);let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));
  return btoa(s);
}
async function existing(t){ // {'EP01.wav':sha,...} dalam suara/
  const repo=(($('repo')||{}).value||'').trim()||'zarouqs-rgb/jambatan';
  const r=await fetch('https://api.github.com/repos/'+repo+'/contents/suara?ref=matematik&_='+Date.now(),{headers:{Authorization:'Bearer '+t,Accept:'application/vnd.github+json'},cache:'no-store'});
  const o={};if(r.ok)for(const f of await r.json())o[f.name]=f.sha;return o;
}
async function upload(){
  const t=(localStorage.getItem('m5_tok')||'').trim(),buf=curBuf();
  if(!t)throw new Error('isi Token GitHub dahulu');
  if(!buf)throw new Error('jana suara dahulu');
  const repo=(($('repo')||{}).value||'').trim()||'zarouqs-rgb/jambatan',br='matematik',path='suara/EP'+pad(G.cur)+'.wav';
  const api='https://api.github.com/repos/'+repo+'/contents/'+path,h={Authorization:'Bearer '+t,Accept:'application/vnd.github+json'};
  ust('Menghantar EP'+pad(G.cur)+' ('+buf.duration.toFixed(0)+' saat)...');
  const content=wavB64(buf),ex=await existing(t);
  const put=sha=>fetch(api,{method:'PUT',headers:h,body:JSON.stringify({message:'Suara EP'+pad(G.cur),content,branch:br,sha})});
  let r=await put(ex[path.split('/')[1]]);
  if(r.status===422||r.status===409){const ex2=await existing(t);r=await put(ex2[path.split('/')[1]])}
  if(!r.ok){const j=await r.json().catch(()=>({}));throw new Error('GitHub '+r.status+' '+(j.message||''))}
  ust('✓ Suara EP'+pad(G.cur)+' dihantar ke GitHub. Beritahu Claude.');
}
const waitSt=(re,ms)=>new Promise((res,rej)=>{const t0=Date.now(),iv=setInterval(()=>{const s=($('st')||{}).textContent||'';
  if(re.test(s)){clearInterval(iv);res(s)}else if(/^(Suara \d|Tiada audio|Isi skrip)/.test(s)||Date.now()-t0>ms){clearInterval(iv);rej(new Error(s||'masa tamat'))}},400)});
async function runAll(go){
  if(!(localStorage.getItem('m5_tok')||'').trim())throw new Error('isi Token GitHub dahulu');
  const last=Math.min(34,+$('m5to').value||34);
  window.__m5batch=1;try{
  const have=await existing((localStorage.getItem('m5_tok')||'').trim());
  for(let n=G.cur;n<=last;n++){
    if(have['EP'+pad(n)+'.wav']){ust('EP'+pad(n)+' sudah ada di GitHub, langkau.');continue}
    await go(n);
    ust('EP'+pad(n)+': menjana suara...');
    for(let a=0;;a++){
      $('voice').click();
      try{await waitSt(/^Suara siap/,600000);break}
      catch(e){
        if(a>=5)throw e;
        // contoh: keluar dari app -> Canvas beri 401; tunggu app dibuka semula, kemudian cuba lagi
        ust('EP'+pad(n)+' tersangkut ('+e.message.slice(0,40)+'). Akan cuba semula bila app dibuka...',1);
        while(document.hidden)await new Promise(r=>setTimeout(r,1000));
        await new Promise(r=>setTimeout(r,5000));
      }
    }
    await upload();
  }
  ust('✓ Siap hingga EP'+pad(last)+'. Beritahu Claude.');
  }finally{window.__m5batch=0}
}
// auto hantar selepas Jana Suara jika token ada
if(!window.__m5iv){let lastSt='';window.__m5iv=setInterval(()=>{const s=($('st')||{}).textContent||'';if(s!==lastSt){lastSt=s;
  if(/^Suara siap/.test(s)&&!window.__m5busy&&(localStorage.getItem('m5_tok')||'').trim()&&!(window.__m5batch)){window.__m5busy=1;upload().catch(e=>ust('Gagal hantar: '+e.message,1)).finally(()=>window.__m5busy=0)}}},500);}

function wrap(c,t,maxw){
  const out=[];let line='';
  for(const w of t.split(' ')){const s=line?line+' '+w:w;if(c.measureText(s).width>maxw&&line){out.push(line);line=w}else line=s}
  if(line)out.push(line);return out;
}
function caption(c,t){
  if(!t)return;
  let size=50,lines;
  for(;;){c.font='800 '+size+'px system-ui,Arial,sans-serif';lines=wrap(c,t,940);if(lines.length<=3||size<=38)break;size-=3}
  const lh=size*1.3,h=lines.length*lh,y0=1440;
  c.fillStyle='rgba(20,24,40,.88)';
  c.beginPath();if(c.roundRect)c.roundRect(40,y0-18,W-80,h+36,30);else c.rect(40,y0-18,W-80,h+36);c.fill();
  c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle';
  lines.forEach((l,i)=>c.fillText(l,W/2,y0+lh*i+lh/2));
}

function draw(c,t,w,h){
  c.save();c.scale(w/W,h/H);
  c.fillStyle='#FFFDF6';c.fillRect(0,0,W,H);
  const EP=G.EP,IM=G.IM;
  if(!EP||!IM.length){c.fillStyle='#333';c.font='700 56px system-ui';c.textAlign='center';c.fillText('Memuat...',W/2,H/2);c.restore();return}
  const n=EP.lines.length,i=Math.max(0,Math.min(n-1,Math.floor(t))),f=Math.max(0,t-i);
  const L=EP.lines[i],im=IM[L.k],pk=i>0?EP.lines[i-1].k:L.k;
  if(pk!==L.k&&f<.22){
    const a=f/.22,e=1-Math.pow(1-a,3);
    c.drawImage(IM[pk],0,0,W,H);
    c.globalAlpha=e;c.drawImage(im,0,(1-e)*40,W,H);c.globalAlpha=1;
  }else c.drawImage(im,0,0,W,H);
  if(!this.hideLabels)caption(c,L.c);
  c.restore();
}

const V={width:W,height:H,fps:30,duration:1,loop:false,beats:[0,1],hideLabels:false,draw,
  async ready(status){
    await picker();
    if(!G.EP||G.EP.n!==G.cur)await loadEp(G.cur,status);
    else for(const v of G.insts){v.duration=G.EP.lines.length;v.beats=Array.from({length:G.EP.lines.length+1},(_,i)=>i)}
    // app memuat skrip.txt selepas ready(); ganti dengan skrip episod terpilih
    let k=0;const iv=setInterval(()=>{k++;const s=$('st');
      if((s&&/^Siap dimuatkan/.test(s.textContent))||k>60){clearInterval(iv);setScript();
        if(s&&k<=60)say('EP'+pad(G.cur)+' · '+G.EP.title+' sedia ('+G.EP.lines.length+' ayat). Tekan Jana Suara, kemudian Rakam & Simpan.')}},250);
  }
};
G.insts.add(V);
window.VIDEO=V;
})();
