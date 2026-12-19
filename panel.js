const $=s=>document.querySelector(s),view=$('canvas'),ctx=view.getContext('2d',{alpha:false})
const decode=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
const game=decode('@GAME@'),ports=decode('@PORTS@'),keys=new Set()
const cards=Array(4).fill(null),images=Array(4).fill(null)
let db,u,paused=false,fault=false,launch=false,muted=true,ac,next=0,last=0,pending=0
const msg=s=>$('#status').textContent=s
const slot=()=>$('#slot').selectedIndex
function showCard(){
 let i=slot(),c=cards[i]
 $('#eject').textContent=c?'Eject':images[i]?'Insert':'New card'
 $('#save').disabled=!images[i]
 $('#card').textContent=c?'4 MB inserted'+(c.getUint32(0,true)===0x53454132?' · Seabird best '+c.getUint32(4,true)+'/20':''):'Slot empty'
}
function persist(i){
 if(!db){msg('Temporary card · export before closing');return}
 const write=db.transaction('cards','readwrite')
 write.objectStore('cards').put(images[i].buffer,i)
 write.onabort=()=>msg('Save failed · export card')
}
async function loadCards(){
 try{
  db=await new Promise((resolve,reject)=>{
   const q=indexedDB.open('UltraRev2',1)
   q.onupgradeneeded=()=>q.result.createObjectStore('cards')
   q.onsuccess=()=>resolve(q.result);q.onerror=q.onblocked=reject
  })
  await Promise.all(images.map((_,i)=>new Promise((resolve,reject)=>{
   const q=db.transaction('cards').objectStore('cards').get(i)
   q.onsuccess=()=>{if(q.result?.byteLength===4194304)images[i]=new DataView(q.result);resolve()}
   q.onerror=reject
  })))
 }catch{msg('Local saving unavailable · export cards')}
 images[0]??=new DataView(new ArrayBuffer(4194304))
 for(let i=0;i<4;i++)cards[i]=images[i]
 showCard()
}
$('#slot').onchange=showCard
$('#eject').onclick=()=>{
 let i=slot()
 if(cards[i])cards[i]=null
 else cards[i]=images[i]??=new DataView(new ArrayBuffer(4194304))
 showCard()
}
$('#save').onclick=()=>{
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([images[slot()].buffer]))
 a.download='Ultra-P'+(slot()+1)+'.umc';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
$('#import').onclick=()=>$('#cardfile').click()
$('#cardfile').onchange=async e=>{
 const f=e.target.files[0],i=slot();e.target.value=''
 if(!f)return
 if(f.size!==4194304)return msg('A card must be exactly 4 MiB')
 if(images[i]&&!confirm('Replace the card in port '+(i+1)+'? Export it first to keep a copy.'))return
 cards[i]=images[i]=new DataView(await f.arrayBuffer());persist(i);showCard()
}
function pause(v){paused=v;$('#pause').textContent=v?'Resume':'Pause';last=0;pending=0;if(v)next=0}
function boot(d){
 try{
  const m=new Ultra(d,ctx,cards)
  u=m;tapped=0;fault=launch=false;keys.clear();pause(false);msg(db?'':'Temporary card · export before closing')
  $('h2').textContent=u.title
  $('#hint').textContent=d===game?'Fly through 20 gates along the island chain. Line up the gold marker with the white notch.':d===ports?'Each column tests one controller. Move both sticks and press buttons to test vibration. A teal panel means a card is inserted.':'External SH-3 program'
  $('#controls').innerHTML=d===game?'<strong>Enter</strong> launch &nbsp; · &nbsp; <strong>← →</strong> steer<br>Left stick or D-pad &nbsp; · &nbsp; Space pauses':'<strong>Space</strong> pause &nbsp; · &nbsp; Enter is Start'
  $('#go').hidden=d!==game;$('#go').disabled=false;$('#go').textContent='Launch'
  $('#state').textContent='READING DISC'
 }catch(e){msg(e.message)}
}
$('#load').onclick=()=>$('#disc').click()
$('#disc').onchange=async e=>{
 const f=e.target.files[0];e.target.value=''
 if(!f)return
 if(f.size>1024000000)return msg('Exceeds GigaDisc capacity')
 try{boot(new Uint8Array(await f.arrayBuffer()))}catch(err){msg(err.message)}
}
$('#reset').onclick=()=>boot(u.disc)
$('#game').onclick=()=>boot(game)
$('#portsButton').onclick=()=>boot(ports)
$('#pause').onclick=()=>pause(!paused)
$('#full').onclick=()=>view.requestFullscreen()
function sound(on){
 if(on){ac??=new AudioContext();ac.resume();next=0}
 muted=!on;$('#sound').textContent=on?'Sound on':'Sound off'
}
$('#sound').onclick=()=>sound(muted)
function play(){
 if(muted||ac.state!=='running')return
 const b=ac.createBuffer(2,735,44100)
 b.copyToChannel(u.audio.left,0);b.copyToChannel(u.audio.right,1)
 const src=ac.createBufferSource();src.buffer=b;src.connect(ac.destination)
 if(next<ac.currentTime||next>ac.currentTime+.16)next=ac.currentTime+.055
 src.start(next);next+=1/60
}
const audio=$('audio')
$('#music').onclick=()=>$('#tracks').click()
$('#tracks').onchange=e=>{
 const tracks=Array.from(e.target.files);e.target.value='';if(!tracks.length)return
 pause(true);audio.hidden=false
 async function advance(){
  let f=tracks.shift();if(!f)return
  if(audio.src)URL.revokeObjectURL(audio.src)
  $('#track').textContent=f.name
  try{
   let source=f
   if(/\.(bin|raw|cdda)$/i.test(f.name)){
    if(!f.size||f.size%2352||f.size>846720000)throw Error('Expected raw 2352-byte CD audio sectors')
    // Header plus File-backed payload avoids decoding an entire disc into memory.
    const header=new DataView(new ArrayBuffer(44))
    for(const [offset,s] of [[0,'RIFF'],[8,'WAVEfmt '],[36,'data']])
     for(let i=0;i<s.length;i++)header.setUint8(offset+i,s.charCodeAt(i))
    for(const [offset,n] of [[4,f.size+36],[16,16],[24,44100],[28,176400],[40,f.size]])header.setUint32(offset,n,true)
    for(const [offset,n] of [[20,1],[22,2],[32,4],[34,16]])header.setUint16(offset,n,true)
    source=new Blob([header,f],{type:'audio/wav'})
   }
   audio.src=URL.createObjectURL(source);await audio.play()
  }catch(e){msg('Track unavailable · '+e.message)}
 }
 audio.onended=advance;advance()
}
const codes=['ArrowLeft','ArrowRight','Enter','ArrowUp','ArrowDown','KeyZ','KeyX','KeyA','KeyS','KeyQ','KeyW','Digit1','Digit2','ShiftRight']
let tapped=0
onkeydown=e=>{
 if(e.target===audio||e.target.tagName==='A'||(e.target.tagName==='SELECT'&&e.code!=='Enter'))return
 if(e.code==='Space'||codes.includes(e.code)){
  e.preventDefault();keys.add(e.code)
  if(!e.repeat&&e.code==='Space')pause(!paused)
  if(!e.repeat&&e.code==='Enter')tapped|=4
 }
}
onkeyup=e=>keys.delete(e.code)
onblur=()=>{keys.clear();tapped=0}
$('#go').onclick=()=>{pause(false);launch=true;view.focus()}
document.onvisibilitychange=()=>{last=pending=0;keys.clear()}
function step(){
 const pads=Array.from(navigator.getGamepads?.()||[]).filter(Boolean)
 for(let i=0;i<4;i++){
  let p=pads[i],bits=0,axes=0
  for(let j=0;j<14;j++)if((!i&&keys.has(codes[j]))||p?.buttons[[14,15,9,12,13,0,1,2,3,4,5,6,7,8][j]]?.pressed)bits|=1<<j
  for(let j=0;j<4;j++){let a=p?.axes[j]||0;if(Math.abs(a)>.15)axes|=(Math.round(a*127)&255)<<(8*j)}
  u.io[4+i]=bits;u.io[8+i]=axes
 }
 if(u.frames>0&&!u.transfer){u.io[4]|=tapped|(launch?4:0);tapped=0;launch=false}
 u.frame();play()
 if(u.dirty){for(let i=0;i<4;i++)if(u.dirty>>i&1)persist(i);u.dirty=0;showCard()}
 for(let i=0;i<4;i++){
  const v=u.io[12+i],motor=pads[i]?.vibrationActuator
  if(v&&motor?.playEffect&&u.frames%3===0)motor.playEffect('dual-rumble',{duration:65,strongMagnitude:(v>>8&255)/255,weakMagnitude:(v&255)/255}).catch(()=>{})
 }
 if(u.frames%6===0){
  const r=u.io
  $('#ports').textContent=[0,1,2,3].map(i=>pads[i]?'PAD '+(i+1):i?'○':'KEYS').join('  ')
  $('#state').textContent=r[27]===1?'READING DISC':u.disc!==game?'RUNNING':r[40]===0?'SEABIRD   /   READY':r[40]===1?'GATES   '+r[42]+' / 20':'FINISH   /   '+r[41]+' OF 20'
  $('#go').disabled=r[40]===1;$('#go').textContent=r[40]===2?'Fly again':r[40]===1?'In flight':'Launch'
  $('#meter').textContent='SH-3     '+u.used.toLocaleString()+' instructions\nArtemis  '+u.gpu.faces+' triangles\nCalliope '+u.audio.voices.filter(Boolean).length+' / 32 voices'
 }
}
function tick(time){
 requestAnimationFrame(tick)
 if(!u||paused||fault||document.hidden)return
 pending+=last?Math.min(50,time-last):17;last=time
 try{while(pending>=1000/60){pending-=1000/60;step()}}
 catch(e){fault=true;pause(true);msg(String(e))}
}
loadCards().then(()=>{boot(game);requestAnimationFrame(tick)})
