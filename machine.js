function crc(bytes){
 let c=-1
 for(const b of bytes){c^=b;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0)}
 return (~c)>>>0
}
class Ultra{
 constructor(disc,ctx,cards){
  if(disc.length<66||disc.length>1024000000)throw Error('GigaDisc size')
  let h=new DataView(disc.buffer,disc.byteOffset),size=h.getUint32(4,true),entry=h.getUint32(12,true)
  if(h.getUint32(0,true)!==0x32444755||size<2||size>0x3f0000||size+64>disc.length||entry%2||entry<65536||entry+2>65536+size)throw Error('Expected a Rev 2 UGD2 disc')
  const boot=disc.subarray(64,64+size)
  if(crc(boot)!==h.getUint32(8,true)||crc(disc.subarray(64+size))!==h.getUint32(16,true))throw Error('Disc CRC mismatch')
  this.title=new TextDecoder().decode(disc.subarray(20,64)).split('\0')[0]
  this.disc=disc;this.cards=cards;this.io=new Uint32Array(64);this.io[28]=64+size
  this.bytes=new Uint8Array(16777216);this.bytes.set(boot,65536)
  this.words=new Uint16Array(this.bytes.buffer);this.ints=new Int32Array(this.bytes.buffer)
  this.gpu=new Artemis(ctx);this.audio=new Calliope();this.cpu=new Hippolyta(this,entry)
  this.clock=0;this.dirty=0;this.lba=0;this.frames=0
 }
 access(a,w){
  if(a>=0x10000000&&a<0x11000000)return this.cards[a>>22&3]
  throw Error('Unmapped $'+(a>>>0).toString(16))
 }
 get(a,w){
  if(a&(w-1))throw Error('Unaligned read')
  if(a>=0&&a<16777216)return w===4?this.ints[a>>2]:w===2?this.words[a>>1]<<16>>16:this.bytes[a]<<24>>24
  if(w===4&&a>=0x1f000000&&a<0x1f000100)return this.io[(a&255)>>2]|0
  const card=this.access(a,w);a&=4194303
  return !card?-1:w===4?card.getInt32(a,true):w===2?card.getInt16(a,true):card.getInt8(a)
 }
 put(a,w,v){
  if(a&(w-1))throw Error('Unaligned write')
  if(a>=0&&a<16777216){
   if(w===4)this.ints[a>>2]=v;else if(w===2)this.words[a>>1]=v;else this.bytes[a]=v
   return
  }
  if(w===4&&a>=0x1f000000&&a<0x1f000100){
   const i=(a&255)>>2,r=this.io
   if([2,3,4,5,6,7,8,9,10,11,27,28].includes(i))return
   r[i]=v
   switch(i){
    case 0:this.gpu.clear(v);break
    case 1:this.cpu.yield=true;break
    case 18:this.gpu.rect(r[16],r[17],v);break
    case 21:this.gpu.submit(this,r[21],r[20]);break
    case 26:{
     if(this.transfer)throw Error('Drive busy')
     let off=r[24],dst=r[25],len=r[26]
     if(!len||dst+len>16777216||off+len>this.disc.length){r[27]=2;break}
     this.transfer={off,dst,len,seek:Math.abs(this.lba-off)>2048?9:0};r[27]=1;break}
    case 31:this.cpu.transform(r[31],r[30],r[29]);break
    case 37:this.audio.key(r,this.bytes);break
   }
   return
  }
  const card=this.access(a,w);if(!card)return
  this.dirty|=1<<(a>>22&3);a&=4194303
  if(w===4)card.setInt32(a,v,true);else if(w===2)card.setInt16(a,v,true);else card.setInt8(a,v)
 }
 frame(){
  const r=this.io,t=this.transfer
  if(t&&t.seek--<=0){
   const n=Math.min(t.len,10240)
   this.bytes.set(this.disc.subarray(t.off,t.off+n),t.dst)
   t.len-=n;t.dst+=n;t.off+=n;this.lba=t.off
   if(!t.len){this.transfer=null;r[27]=0}
  }
  r[2]=this.frames;r[3]=0
  for(let j=0;j<4;j++)if(this.cards[j])r[3]|=1<<j
  r.fill(0,12,16)
  this.gpu.cycles=this.gpu.faces=this.audio.decodeCost=0
  this.used=this.cpu.run(2362500)
  this.clock+=2362500
  if(this.cpu.yield)this.gpu.ctx.putImageData(this.gpu.image,0,0)
  this.audio.mix();this.frames++
 }
}
