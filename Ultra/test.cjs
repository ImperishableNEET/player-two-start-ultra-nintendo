require('./r3000')
const Ultra=require('./machine'),assert=require('node:assert/strict'),read=require('fs').readFileSync
const ctx=new Proxy({},{get:()=>()=>{}}),store={setItem(k,v){this[k]=v},getItem(k){return this[k]}}
const d=read('Afterglow.ugd'),u=new Ultra(d,ctx,store)
for(let i=0;i<90;i++){u.io[4]=i<13?1:4;u.frame()}
assert.equal(u.save.getUint32(0,true),1)
assert.equal(new Ultra(d,ctx,store).save.getUint32(0,true),1)
assert.equal(new Ultra(read('Probe.ugd'),ctx,store).save.getUint32(0,true),0)
const reg=(i,v)=>u.write(0x1f000000+4*i,4,v)
reg(24,0);reg(25,256);reg(26,4);assert.equal(u.readPrimary(256,4),0x31444755)
reg(24,d.length);reg(26,4);assert.equal(u.io[27],1)
const bad=Buffer.from(d);bad[99]^=1;assert.throws(()=>new Ultra(bad,ctx),/checksum/)
console.log('PASS streak, save reload, isolation, DMA, bounds and CRC')
