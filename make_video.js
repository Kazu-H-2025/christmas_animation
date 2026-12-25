// stories/*.html を MP4（1920x1080 / 30fps / 字幕・音つき）に書き出す。Playwright と ffmpeg が必要。
// 使い方: node make_video.js [最後の秒数=120] [作品名の一部]      出力先: videos/
const {chromium}=require('playwright'),{spawn,execFileSync}=require('child_process'),fs=require('fs'),path=require('path');
const FPS=30,DUR=+process.argv[2]||120,WORKERS=4,PARTS=4,dir=path.join(__dirname,'stories'),out=path.join(__dirname,'videos'),tmp=fs.mkdtempSync(path.join(require('os').tmpdir(),'video-'));
const names=fs.readdirSync(dir).filter(f=>f.endsWith('.html')).map(f=>f.slice(0,-5)).filter(n=>n.includes(process.argv[3]||'')); fs.mkdirSync(out,{recursive:true});
const url=n=>'file://'+path.join(dir,n+'.html');
// 音：AudioContext をオフライン版に差しかえ、仮想の時計で最後まで進めてから一気に書き出す
async function audio(b,n){ const c=await b.newContext({offline:true}),p=await c.newPage(); p.on('pageerror',e=>{throw e});
  await p.addInitScript(()=>{ window.vt=0; window.q=[]; window.requestAnimationFrame=f=>q.push(f); window.AudioContext=function(){ const a=new OfflineAudioContext(2,48000*120,48000); Object.defineProperty(a,'currentTime',{get:()=>vt}); a.resume=a.suspend=()=>Promise.resolve(); return window.off=a; }; });
  await p.goto(url(n)); const b64=await p.evaluate(async()=>{ document.getElementById('start').click(); for(let i=0;i<=120*10+2;i++){ vt=i/10; /* 音は0.2秒先まで予約されるので0.1秒刻みで足りる */ q.splice(0).forEach(f=>f(1000+vt*1000)); }
    const r=await off.startRendering(),L=r.getChannelData(0),R=r.getChannelData(1),d=new Int16Array(L.length*2); for(let i=0;i<L.length;i++){ d[2*i]=Math.max(-1,Math.min(1,L[i]))*32767; d[2*i+1]=Math.max(-1,Math.min(1,R[i]))*32767; }
    const u=new Uint8Array(d.buffer); let s=''; for(let i=0;i<u.length;i+=32768) s+=String.fromCharCode(...u.subarray(i,i+32768)); return btoa(s); });
  fs.writeFileSync(path.join(tmp,n+'.pcm'),Buffer.from(b64,'base64')); await c.close(); }
// 絵：1コマずつ時刻を指定して描き、ffmpeg へ流しこむ
async function part(n,k){ const b=await chromium.launch(),c=await b.newContext({offline:true,viewport:{width:1920,height:1080}}),p=await c.newPage(); await p.goto(url(n));
  await p.addStyleTag({content:'#bar,#start{display:none!important}#stage{width:1712px!important}#caption{height:117px!important;max-width:none!important;font-size:38px!important}#black{position:fixed;inset:0;background:#000;opacity:0}'});
  await p.evaluate(()=>{ document.getElementById('seek').step='any'; const d=document.createElement('div'); d.id='black'; document.body.append(d); return document.fonts.ready; });
  const total=DUR*FPS,a=Math.floor(total*k/PARTS),z=Math.floor(total*(k+1)/PARTS),ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-c:v','mjpeg','-framerate',FPS,'-i','-','-vf','scale=in_range=full:out_range=tv,format=yuv420p','-c:v','libx264','-preset','veryfast','-crf','18','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-threads','1',path.join(tmp,`${n}-${k}.mp4`)],{stdio:['pipe','inherit','inherit']});
  const done=new Promise((r,j)=>ff.on('close',x=>x?j(Error('ffmpeg '+x)):r()));
  for(let i=a;i<z;i++){ await p.evaluate(t=>{ const s=document.getElementById('seek'); s.value=t; s.dispatchEvent(new Event('input')); document.getElementById('black').style.opacity=Math.max(0,(t-119)/.9); },i/FPS); if(!ff.stdin.write(await p.screenshot({type:'jpeg',quality:95}))) await new Promise(r=>ff.stdin.once('drain',r)); }
  ff.stdin.end(); await done; await b.close(); console.log(n,`${k+1}/${PARTS}`,z-a,'frames'); }
(async()=>{ const t0=Date.now(),b=await chromium.launch(); await Promise.all(names.map(n=>audio(b,n))); await b.close(); console.log('audio',(Date.now()-t0)/1000|0,'s');
  const jobs=names.flatMap(n=>Array.from({length:PARTS},(_,k)=>[n,k])); await Promise.all(Array.from({length:WORKERS},async()=>{ while(jobs.length) await part(...jobs.shift()); }));
  for(const n of names){ const l=path.join(tmp,n+'.txt'); fs.writeFileSync(l,Array.from({length:PARTS},(_,k)=>`file '${tmp}/${n}-${k}.mp4'`).join('\n'));
    execFileSync('ffmpeg',['-y','-loglevel','error','-f','concat','-safe','0','-i',l,'-f','s16le','-ar','48000','-ac','2','-i',path.join(tmp,n+'.pcm'),'-map','0:v','-map','1:a','-c:v','copy','-af','loudnorm=I=-18:TP=-1.5:LRA=11,afade=t=out:st=118.500:d=1.5','-ar','48000','-c:a','aac','-b:a','192k','-t',String(DUR),'-movflags','+faststart',path.join(out,n+'.mp4')]); }
  fs.rmSync(tmp,{recursive:true}); console.log('done',(Date.now()-t0)/1000|0,'s'); })();
