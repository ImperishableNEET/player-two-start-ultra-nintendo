const assert=require('node:assert/strict'),fs=require('fs')
const {Ultra,Hippolyta,Calliope}=require('./out/core.cjs')
const ctx={createImageData:()=>({data:new Uint8ClampedArray(307200)}),putImageData(){}}
const disc=fs.readFileSync('Seabird.ugd'),ports=fs.readFileSync('Ports.ugd')
const cards=Array.from({length:4},()=>new DataView(new ArrayBuffer(4194304)))
const machine=()=>new Ultra(disc,ctx,cards)
let m=machine()
const reg=(i,v)=>m.put(0x1f000000+4*i,4,v)
assert.equal(m.bytes.length,16777216)
let bad=Buffer.from(disc);bad[80]^=1
assert.throws(()=>new Ultra(bad,ctx,cards),/CRC/)
bad=Buffer.from(disc);bad[bad.length-1]^=1
assert.throws(()=>new Ultra(bad,ctx,cards),/CRC/)
assert.throws(()=>m.get(3,2),/Unaligned/)
assert.throws(()=>m.put(0x11000000,4,1),/Unmapped/)
reg(24,disc.length);reg(25,0);reg(26,2);assert.equal(m.io[27],2)
m.ints.set([20,40,80],0)
reg(48,4096);reg(53,-4096);reg(58,2048);reg(63,4096)
reg(29,12);reg(30,1);reg(31,0)
assert.deepEqual(Array.from(m.ints.slice(0,3)),[20,-40,40]);assert.equal(m.io[47],1)
reg(0,0)
function triangle(ptr,z,color){
 m.ints.set([-20,-20,z,0,0,20,-20,z,0,0,0,20,z,0,0,color,0,0],ptr>>2)
 reg(20,1);reg(21,ptr)
}
triangle(1024,80,0xff0000);triangle(1024,120,255)
assert.equal(m.gpu.pix[120*320+160],0xff0000ff)
reg(0,0);triangle(1024,10,255);assert.equal(m.gpu.pix[120*320+160],0xff000000)
let cpu=new Hippolyta({words:new Uint16Array([0xe1ff,0xa001,0x7104,0xe109,0x4110])},0)
cpu.run(2);assert.equal(cpu.delay,8);cpu.run(2);assert.equal(cpu.r[1],2)
const a=new Calliope(),r=new Uint32Array(64),buf=new Uint8Array(16)
buf[0]=16;buf[2]=1;r[34]=1;r[35]=4096;r[36]=255;r[37]=1;a.decodeCost=0;a.key(r,buf)
assert.equal(a.voices[0].samples[0],.125);assert.equal(a.voices[0].samples[1],.1171875)
m=machine()
let stats=[0,0,0,0],vibes=0,pcm=0
const lanes=[0,128,-64,-162,32,162,0,-122,90,-80,172,48,-128,64,155,-32,-170,90,0,-96]
let cam=0,vel=0
for(let i=0;i<1660;i++){
 let target=lanes[m.io[42]]||0,diff=target-cam-vel
 let dir=Math.abs(diff)<6?0:Math.sign(diff)
 if(m.io[40]===1){
  vel=Math.trunc(vel*7/8)+dir*5;cam+=Math.trunc(vel/7);cam=Math.max(-210,Math.min(210,cam))
 }
 m.io[4]=4|(dir<0?1:dir>0?2:0)
 m.frame()
 if(i===0)assert.equal(m.io[27],1)
 if(i===20)assert.deepEqual(Buffer.from(m.bytes.subarray(4194304,4194304+65536)),disc.subarray(-65536))
 if(m.io[12])vibes++
 if(m.audio.left.some(x=>x!==0))pcm++
 stats=[m.used,m.gpu.cycles,m.audio.cycles,m.gpu.faces].map((v,j)=>Math.max(v,stats[j]))
}
assert.equal(m.io[40],2);assert.equal(m.io[42],20);assert.equal(m.io[41],20)
assert.equal(cards[0].getUint32(4,true),20)
assert.ok(vibes>100&&pcm>1500)
assert.equal(m.clock,1660*2362500)
let p=new Ultra(ports,ctx,cards)
p.io.set([1,2,4,8192],4);p.frame();assert.equal(p.io[3],15)
assert.ok(p.io.slice(12,16).every(x=>x===0x6060))
assert.equal(p.get(0x10000004,4),20)
cards[0]=null;p.frame();assert.equal(p.io[3],14);assert.equal(p.get(0x10000004,4),-1)
console.log('PASS SH-3, vectors, DMA, CRC, clipping, depth, ADPCM, four ports, removable cards, 20/20')
console.log({stats,vibes,pcm})
let probe=new Ultra(fs.readFileSync('Probe.ugd'),ctx,cards)
probe.frame()
assert.deepEqual(Array.from(probe.io.slice(40,43),x=>x|0),[-86,-19,86])
console.log('PASS signed division, remainder and unsigned division')
