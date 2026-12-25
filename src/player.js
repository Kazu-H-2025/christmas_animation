/* ===== 表示 ===== */
$('svg').innerHTML = `<defs>${baseDefs}${S.defs||''}</defs><g clip-path="url(#cStage)">${S.scenes.map(s=>`<g id="${s.id}">${s.svg}</g>`).join('')}<g id="flakes" fill="#fff">${many(90,i=>`<circle id="sf${i}" r="${(1.6+i%5*1.1).toFixed(1)}" opacity="${.55+i%4*.12}"/>`)}</g><g id="over">${S.over||''}</g></g>`;
const tw=[0,1,2].map(g=>document.querySelectorAll('.tw'+g)), bulbs=[0,1,2].map(g=>document.querySelectorAll('.bulb'+g));
const flakes=Array.from({length:90},()=>({x:rnd()*1700,y:rnd()*940,v:38+rnd()*70,p:rnd()*7}));
function render(t){
  let snow=0;
  S.scenes.forEach((s,i)=>{ const b=i<S.scenes.length-1?S.scenes[i+1].a+.6:DUR+1, on=t>=s.a&&t<b; fade(s.id,on?(i?ease(t,s.a,s.a+.6):1):0); if(on){ s.draw(t); snow=typeof s.snow==='function'?s.snow(t):s.snow||0; } });
  if(S.drawOver) S.drawOver(t);
  fade('flakes',snow); if(snow>0) flakes.forEach((f,i)=>move('sf'+i,((f.x-t*14+sin(t*.8+f.p)*22)%1700+1700)%1700-50,(f.y+t*f.v)%940-20));
  tw.forEach((g,i)=>g.forEach(e=>e.setAttribute('opacity',.65+.35*sin(t*1.700+i*2.1)))); bulbs.forEach((g,i)=>g.forEach(e=>e.setAttribute('opacity',.62+.38*sin(t*3+i*2.1))));
}
/* ===== 音：著作権の切れた古いキャロルを、その場で合成 ===== */
const M=S.music, BEAT=M.beat||.8, BPB=M.beats||3, T0=2.4, ev=[...(S.sfx||[])];
const N={b:59,s:66,C:60,D:62,E:64,F:65,G:67,A:69,B:71,c:72,d:74,e:76,f:77,g:79,a:81}, CH={C:[48,55,60,64],F:[41,53,57,60],G:[43,53,55,59],E:[40,55,59,64],A:[45,52,57,60],D:[38,54,57,62]};
for(let q=0;q<M.reps;q++){ const base=T0+q*M.bars.length*BPB*BEAT; let b=-M.pickup;
  M.mel.split(/[\s|]+/).filter(Boolean).forEach(m=>{ const len=+m.slice(1); if(m[0]!=='r') ev.push({t:base+b*BEAT,k:M.voice,n:N[m[0]]+M.tr+(M.up||0),v:q?.21:.17}); b+=len; });
  [...M.bars].forEach((c,i)=>{ const ch=CH[c]; ch.forEach((n,j)=>{ if(j<3||q) ev.push({t:base+(i*BPB+(BPB>3?[0,1,2,3]:[0,1,2,1.500])[j])*BEAT,k:M.voice,n:n+M.tr,v:j?.06:.1}); }); if(q) ev.push({t:base+i*BPB*BEAT,k:'pad',ns:ch.map(n=>n+M.tr),v:.024,d:BPB*BEAT}); }); }
ev.sort((a,b)=>a.t-b.t);
let ac,master,rev,bus,noise,next=0,muted=false; const hz=n=>440*2**((n-69)/12);
function initAudio(){ const AC=window.AudioContext||window.webkitAudioContext; if(ac||!AC) return; ac=new AC(); master=ac.createGain(); master.gain.value=muted?0:.9; master.connect(ac.createDynamicsCompressor()).connect(ac.destination);
  noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate); const d=noise.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1;
  const ir=ac.createBuffer(2,ac.sampleRate*2,ac.sampleRate); for(let c=0;c<2;c++){ const q=ir.getChannelData(c); for(let i=0;i<q.length;i++) q[i]=(Math.random()*2-1)*(1-i/q.length)**3; }
  rev=ac.createConvolver(); const wet=ac.createGain(); rev.buffer=ir; wet.gain.value=.32; rev.connect(wet).connect(master); }
function newBus(t){ if(!ac) return; if(bus) bus.disconnect(); bus=ac.createGain(); bus.connect(master); bus.connect(rev); next=ev.findIndex(e=>e.t>=t); if(next<0) next=ev.length; }
function tone(at,f,v,d,type='sine',att=.004,f2){ const o=ac.createOscillator(),g=ac.createGain(); o.type=type; o.frequency.setValueAtTime(f,at); if(f2) o.frequency.exponentialRampToValueAtTime(f2,at+d); g.gain.setValueAtTime(0,at); g.gain.linearRampToValueAtTime(v,at+att); g.gain.exponentialRampToValueAtTime(.0001,at+d); o.connect(g).connect(bus); o.start(at); o.stop(at+d+.02); }
function hiss(at,v,d,freq,q=1){ const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain(); s.buffer=noise; f.type='bandpass'; f.frequency.value=freq; f.Q.value=q; g.gain.setValueAtTime(v,at); g.gain.exponentialRampToValueAtTime(.0001,at+d); s.connect(f).connect(g).connect(bus); s.start(at,Math.random()); s.stop(at+d); }
const sound={ box(e,a){ const f=hz(e.n); tone(a,f,e.v,2.4); tone(a,f*3,e.v*.18,.7); tone(a,f*5.4,e.v*.07,.2); }, piano(e,a){ const f=hz(e.n); tone(a,f,e.v,2.2); tone(a,f*2,e.v*.32,1.3); tone(a,f*3,e.v*.12,.7); hiss(a,e.v*.08,.03,1800); }, pluck(e,a){ const f=hz(e.n); tone(a,f,e.v,1.5,'triangle'); tone(a,f*2,e.v*.3,.6); },
  pad(e,a){ e.ns.forEach(n=>tone(a,hz(n),e.v,e.d*1.350,'triangle',.7)); }, buzz(e,a){ [0,.25].forEach(x=>tone(a+x,165,.09,.17,'triangle')); }, pop(e,a){ tone(a,620,.09,.09,'sine',.003,980); }, step(e,a){ hiss(a,.09,.07,500); }, chime(e,a){ [0,4,7,12].forEach((n,i)=>tone(a+i*.09,hz(82+n),.07,1.6)); },
  bell(e,a){ tone(a,1320,.1,1.2); tone(a,1980,.05,.8); }, door(e,a){ tone(a,190,.2,.12,'triangle',.002,90); hiss(a,.16,.08,800); }, bark(e,a){ tone(a,520,.13,.13,'sawtooth',.01,300); hiss(a,.06,.08,1100); }, clap(e,a){ hiss(a,.05,.05,1500,.8); } };
const audioTick=t=>{ if(ac) while(next<ev.length&&ev[next].t<t+.2){ const e=ev[next++]; sound[e.k](e,ac.currentTime+Math.max(.005,e.t-t)); } };
/* ===== 操作 ===== */
let now=0, playing=false, last=0, cap=null, begun=false; const mmss=t=>`${t/60|0}:${String(t%60|0).padStart(2,'0')}`;
function ui(){ render(now); const c=S.captions.find(c=>now>=c[0]&&now<c[1]), s=c?c[2]:''; if(begun&&s!==cap){ cap=s; $('caption').innerHTML=s.split('|').join('<wbr>'); }
  $('seek').value=now; attr('seek','aria-valuetext',mmss(now)); $('time').textContent=`${mmss(now)} / ${mmss(DUR)}`; }
function ending(){ stop(); $('start').textContent='もう一度みる'; $('start').style.top='90%'; $('start').style.left=S.endLeft||''; $('start').hidden=false; }
function frame(ts){ if(!playing) return; now=Math.min(DUR,now+(ts-last)/1000); last=ts; ui(); audioTick(now); if(now>=DUR) return ending(); requestAnimationFrame(frame); }
function play(){ if(playing) return; if(now>=DUR) now=0; begun=true; playing=true; $('start').hidden=true; $('start').style.top=S.startTop||''; $('start').style.left=''; initAudio(); newBus(now); if(ac) ac.resume(); attr('playIcon','d','M6 4h4v16H6zM14 4h4v16h-4z'); attr('play','aria-label','一時停止'); requestAnimationFrame(ts=>{ last=ts; frame(ts); }); }
function stop(){ playing=false; if(ac&&now<DUR) ac.suspend(); attr('playIcon','d','M7 4v16l13-8z'); attr('play','aria-label','再生'); }
function seek(t){ now=clamp(t,0,DUR); begun=true; $('start').hidden=now<DUR; if(playing) newBus(now); ui(); if(now>=DUR) ending(); }
const toggle=()=>playing?stop():play();
$('start').onclick=play; $('play').onclick=toggle; $('svg').onclick=toggle; $('seek').oninput=e=>seek(+e.target.value);
$('mute').onclick=()=>{ muted=!muted; if(master) master.gain.value=muted?0:.9; $('wave').style.display=muted?'none':''; attr('mute','aria-pressed',muted); };
if(!document.fullscreenEnabled) $('full').hidden=true;
$('full').onclick=()=>{ (document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>{}); };
addEventListener('keydown',e=>{ if(e.target.closest('button,input')||e.ctrlKey||e.metaKey||e.altKey) return; if(e.key===' '){ e.preventDefault(); toggle(); } else if(e.key==='ArrowRight') seek(now+5); else if(e.key==='ArrowLeft') seek(now-5); });
document.addEventListener('visibilitychange',()=>{ if(document.hidden&&playing) stop(); });
$('start').style.top=S.startTop||'';
ui();
