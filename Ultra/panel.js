const $=s=>document.querySelector(s),canvas=$('canvas'),ctx=canvas.getContext('2d'),keys=new Set()
const demoDisc=Uint8Array.from(atob('@DISC@'),c=>c.charCodeAt(0))
const prismDisc=Uint8Array.from(atob('@PRISM@'),c=>c.charCodeAt(0))
$('#prism').onclick=()=>boot(prismDisc)
let u,paused=false,fault=false,ac,osc,gain,sound=false,last=0,store
try{store=localStorage}catch{}
function boot(d){
 try{
  const next=new Ultra(d,ctx,store)
  u=next;fault=false;keys.clear();$('h2').textContent=u.name
  $('#guide').hidden=d!==demoDisc;$('#keys').hidden=d!==demoDisc&&d!==prismDisc
  $('#keys').innerText=d===prismDisc?'Textured 3D test\n← → to change rotation\nSpace to pause':'Enter to launch\n← → or left stick to steer\nSpace to pause'
  $('#status').textContent='Ready · '+d.length.toLocaleString()+' bytes'
  pause(false)
 }catch(e){$('#status').textContent=e.message}
}
function pause(v){paused=v;$('#pause').textContent=v?'Resume':'Pause';if(gain)gain.gain.value=0}
$('#demo').onclick=()=>boot(demoDisc)
$('#reset').onclick=()=>boot(u.disc)
$('#pause').onclick=()=>pause(!paused)
$('#full').onclick=()=>canvas.requestFullscreen()
$('#load').onclick=()=>$('input').click()
$('input').onchange=async e=>{
 try{const f=e.target.files[0];if(!f)return;if(f.size>1e9)throw Error('Over 1 GB');boot(new Uint8Array(await f.arrayBuffer()))}
 catch(err){$('#status').textContent=err.message}finally{e.target.value=''}
}
$('#sound').onclick=()=>{
 if(!ac){ac=new AudioContext();osc=ac.createOscillator();gain=ac.createGain();gain.gain.value=0;osc.type='triangle';osc.connect(gain).connect(ac.destination);osc.start()}
 ac.resume();sound=!sound;$('#sound').textContent=sound?'Sound on':'Sound off'
}
const audio=$('audio')
$('#music').onclick=()=>$('input[multiple]').click()
$('input[multiple]').onchange=e=>{
 const tracks=Array.from(e.target.files);if(!tracks.length)return
 pause(true);audio.hidden=false
 function play(){if(audio.src)URL.revokeObjectURL(audio.src);if(tracks.length){audio.src=URL.createObjectURL(tracks.shift());audio.play()}}
 audio.onended=play;play()
}
const codes=['ArrowLeft','ArrowRight','Enter','ArrowUp','ArrowDown','KeyZ','KeyX','KeyA','KeyS','KeyQ','KeyW','Digit1','Digit2']
onkeydown=e=>{
 if(e.target===audio||e.target.tagName==='A')return
 if(e.code==='Space'||codes.includes(e.code)){e.preventDefault();keys.add(e.code);if(!e.repeat&&e.code==='Space')pause(!paused)}
}
onkeyup=e=>keys.delete(e.code)
onblur=()=>keys.clear()
document.onvisibilitychange=()=>{last=0;if(document.hidden&&gain)gain.gain.value=0}
function tick(now){
 requestAnimationFrame(tick)
 if(paused||fault||document.hidden)return
 if(now-last<16.5)return
 last=now-last>50?now:last+1000/60
 try{
 const pads=Array.from(navigator.getGamepads?.()||[]).filter(Boolean)
 for(let i=0;i<4;i++){
  const p=pads[i];let bits=0,axes=0
  for(let j=0;j<13;j++)if((!i&&keys.has(codes[j]))||p?.buttons[[14,15,9,12,13,0,1,2,3,4,5,6,7][j]]?.pressed)bits|=1<<j
  for(let j=0;j<4;j++){let a=p?.axes[j]||0;if(Math.abs(a)>.15)axes|=(Math.round(a*127)&255)<<(8*j)}
  u.io[4+i]=bits;u.io[8+i]=axes
 }
 u.frame()
 if(gain){osc.frequency.value=Math.min(16000,u.io[2]);gain.gain.value=sound&&u.io[2] ? .045 : 0}
 $('#ports').textContent='P1  '+[1,2,3].map(i=>pads[i]?'P'+(i+1):'○').join('  ')
 if(u.warning)$('#status').textContent=u.warning
 }catch(e){fault=true;pause(true);$('#status').textContent=String(e)}
}
boot(demoDisc);requestAnimationFrame(tick)
