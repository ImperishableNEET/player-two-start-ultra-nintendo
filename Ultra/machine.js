function checksum(bytes){
 let c=-1;
 for(const b of bytes){c^=b;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0)}
 return (~c)>>>0
}
class Ultra {
 constructor(disc,ctx,storage){
  if(disc.length<68||disc.length>1e9)throw Error('Invalid GigaDisc length')
  const h=new DataView(disc.buffer,disc.byteOffset),size=h.getUint32(4,true),crc=h.getUint32(8,true),entry=h.getUint32(12,true)
  if(h.getUint32(0,true)!==0x31444755||size<4||size>0x7e0000||size+64>disc.length||entry<65536||entry+4>65536+size||entry%4)throw Error('Invalid UGD1 header')
  const boot=disc.subarray(64,64+size)
  if(checksum(boot)!==crc)throw Error('Boot checksum mismatch')
  this.name=new TextDecoder().decode(disc.subarray(16,64)).split('\0')[0]
  this.disc=disc;this.ctx=ctx;this.storage=storage;this.key='ultra-'+crc
  this.ram=new DataView(new ArrayBuffer(8388608))
  new Uint8Array(this.ram.buffer,65536,size).set(boot)
  this.save=new DataView(new ArrayBuffer(32768))
  try{const s=storage?.getItem(this.key);if(s)new Uint8Array(this.save.buffer).set(Uint8Array.from(atob(s),v=>v.charCodeAt(0)))}catch{this.warning='Save unavailable'}
  this.depth=new Float32Array(76800);this.io=new Uint32Array(32);this.cpu=new N32CPU(this);this.cpu.pc=entry;this.cpu.regs[29]=0x7ffff0
 }
 readPrimary(a,w){if(a+w<=8388608)return this.get(this.ram,a,w)}
 get(m,a,w){return w===4?m.getUint32(a,true):w===2?m.getUint16(a,true):m.getUint8(a)}
 read(a,w){
  if(a>=0x10000000&&a+w<=0x10008000)return this.get(this.save,a-0x10000000,w)
  if(w===4&&a>=0x1f000000&&a<0x1f000080)return this.io[(a-0x1f000000)/4]
 }
 writeMaskedWord(a,v,mask){
  if(a+4>8388608)return false
  for(let k=0;k<4;k++)if(mask>>k&1)this.ram.setUint8(a+k,v>>>(8*k))
  return true
 }
 write(a,w,v){
  let m=this.ram
  if(a>=0x10000000&&a+w<=0x10008000){this.dirty=true;m=this.save;a-=0x10000000}
  if(a+w<=m.byteLength){
   if(w===4)m.setUint32(a,v,true);else if(w===2)m.setUint16(a,v,true);else m.setUint8(a,v)
   return true
  }
  if(w!==4||a<0x1f000000||a>=0x1f000080)return false
  const i=(a-0x1f000000)/4,r=this.io,g=this.ctx
  r[i]=v
  if(i===28)return this.textured(r[28],r[29])
  if(this.image&&[0,1,19,22].includes(i)){g.putImageData(this.image,0,0);this.image=null}
  if(i===0)this.depth.fill(0)
  if(i===1)this.cpu.halt()
  if(i===26){
   const off=r[24],dst=r[25],len=r[26]
   r[27]=+(len>65536||off+len>this.disc.length||dst+len>8388608)
   if(!r[27])new Uint8Array(this.ram.buffer,dst,len).set(this.disc.subarray(off,off+len))
  }
  if(i===0||i===19||i===22){
   g.fillStyle='#'+(v&0xffffff).toString(16).padStart(6,'0')
   if(!i)g.fillRect(0,0,320,240)
   else if(i===22)g.fillRect(r[20]<<16>>16,r[20]>>16,r[21]&65535,r[21]>>>16)
   else{
    g.beginPath();g.moveTo(r[16]<<16>>16,r[16]>>16)
    for(let j=17;j<19;j++)g.lineTo(r[j]<<16>>16,r[j]>>16)
    g.closePath();g.fill()
   }
  }
  return true
 }
 // Guest supplies screen coordinates, positive camera distance and texel coordinates.
 textured(ptr,tex){
  if((ptr|tex)&3||ptr+60>8388608||tex+16384>8388608)return false
  const v=new Int32Array(this.ram.buffer,ptr,15),t=new Uint32Array(this.ram.buffer,tex,4096)
  const [a,b,z,u,w,c,d,h,s,r,e,f,k,m,n]=v
  if(z<=0||h<=0||k<=0||v.some(q=>Math.abs(q)>65535))return false
  const det=(d-f)*(a-e)+(e-c)*(b-f)
  if(!det)return true
  if(!this.image){
   this.image=this.ctx.getImageData(0,0,320,240)
   this.pixels=new Uint32Array(this.image.data.buffer)
  }
  const x0=Math.max(0,Math.min(a,c,e)),x1=Math.min(320,Math.max(a,c,e))
  const y0=Math.max(0,Math.min(b,d,f)),y1=Math.min(240,Math.max(b,d,f))
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
   const A=((d-f)*(x+.5-e)+(e-c)*(y+.5-f))/det
   const B=((f-b)*(x+.5-e)+(a-e)*(y+.5-f))/det,C=1-A-B
   if(A< -1e-8||B< -1e-8||C< -1e-8)continue
   const i=y*320+x,L=A/z,M=B/h,N=C/k,q=L+M+N
   if(q<=this.depth[i])continue
   this.depth[i]=q
   const tx=Math.floor((L*u+M*s+N*m)/q)&63,ty=Math.floor((L*w+M*r+N*n)/q)&63
   const color=t[ty*64+tx]
   this.pixels[i]=0xff000000|(color&255)<<16|(color&65280)|(color>>>16&255)
  }
  return true
 }
 diagnostic(d){throw Error('CPU exception at $'+d.pc.toString(16))}
 frame(){
  this.cpu.sleeping=false;this.cpu.runCycles(1500000)
  if(!this.cpu.sleeping)throw Error('Frame exceeded 1.5M clocks')
  this.io[3]++
  if(this.dirty){
   try{this.storage.setItem(this.key,btoa(String.fromCharCode(...new Uint8Array(this.save.buffer))))}catch{this.warning='Save unavailable'}
   this.dirty=false
  }
 }
}
if(typeof module!=='undefined')module.exports=Ultra
