'use strict'
// Little-endian SuperH integer execution. PC points to the instruction being decoded.
class Hippolyta {
 constructor(bus,entry){
  this.bus=bus;this.r=new Int32Array(16);this.r[15]=0xffffe0
  this.pc=entry;this.delay=-1;this.q=this.m=this.t=this.pr=this.lo=this.hi=this.gbr=this.total=0
 }
 // Inferred 128-bit datapath. Four simultaneous signed dot products per input.
 transform(ptr,count,stride){
  const b=this.bus,M=b.io,D=b.ints
  if(ptr%4||stride%4||stride<12||stride>256||count>12288||ptr+stride*count>16777216)throw Error('Hippolyta vector range')
  for(let i=ptr>>>2;count--;i+=stride>>>2){
   const x=D[i],y=D[i+1],z=D[i+2]
   for(let j=0;j<4;j++){
    let k=48+4*j
    let q=(Math.imul(x,M[k])+Math.imul(y,M[k+1])+Math.imul(z,M[k+2])+M[k+3])>>12
    b.io[44+j]=q
    if(j<3)D[i+j]=q
   }
   this.vectorCycles+=4
  }
 }
 run(limit){
  const b=this.bus,r=this.r,ram=b.words
  this.yield=false
  let count=0;this.vectorCycles=0
  while(!this.yield&&count+this.vectorCycles<limit){
   const p=this.pc,slot=this.delay!==-1
   if(p&1||p<0||p>=16777216)throw Error('Instruction address '+p.toString(16))
   const op=ram[p>>1],n=op>>8&15,m=op>>4&15,k=op&15,i=op&255,s=i<<24>>24,x=r[n],y=r[m]
   this.pc=slot?this.delay:p+2;this.delay=-1;count++
   let a,w,z
   switch(op>>>12){
    case 0:
     if(op===9)break
     if(op===25){this.q=this.m=this.t=0;break}
     if(op===11){this.delay=this.pr;break}
     if(op===8||op===24){this.t=op>>4;break}
     if(i===0x29){r[n]=this.t;break}
     if(i===0x2a){r[n]=this.pr;break}
     if(i===10||i===26){r[n]=i===10?this.hi:this.lo;break}
     if(i===3||i===35){if(i===3)this.pr=p+4;this.delay=p+4+x;break}
     if(k===7){this.lo=Math.imul(x,y);break}
     if(k>=4&&k<=6){b.put(x+r[0],1<<(k-4),y);break}
     if(k>=12&&k<=14){r[n]=b.get(y+r[0],1<<(k-12));break}
     this.bad(op,p);break
    case 1:b.put(x+k*4,4,y);break
    case 2:
     if(k<=6&&k!==3){w=1<<(k&3);a=x;if(k>=4)r[n]=a=x-w;b.put(a,w,y);break}
     switch(k){
      case 7:this.q=x>>>31;this.m=y>>>31;this.t=this.q^this.m;break
      case 8:this.t=+!(x&y);break
      case 9:r[n]=x&y;break
      case 10:r[n]=x^y;break
      case 11:r[n]=x|y;break
      case 12:z=x^y;this.t=+(!(z&255)||!(z&65280)||!(z&0xff0000)||!(z>>>24));break
      case 13:r[n]=(x>>>16)|(y<<16);break
      case 14:this.lo=Math.imul(x&65535,y&65535);break
      case 15:this.lo=(x<<16>>16)*(y<<16>>16);break
      default:this.bad(op,p)
     }break
    case 3:
     switch(k){
      case 0:this.t=+(x===y);break
      case 2:this.t=+((x>>>0)>=(y>>>0));break
      case 3:this.t=+(x>=y);break
      case 4:{
       const shift=((x<<1)|this.t)>>>0
       z=this.q===this.m?shift-(y>>>0):shift+(y>>>0)
       r[n]=z;this.q=(x>>>31)^+(z<0||z>4294967295)^this.m
       this.t=+(this.q===this.m);break}
      case 5:case 13:{
       const prod=k===5?BigInt(x>>>0)*BigInt(y>>>0):BigInt(x)*BigInt(y)
       this.hi=Number(prod>>32n);this.lo=Math.imul(x,y);break}
      case 6:this.t=+((x>>>0)>(y>>>0));break
      case 7:this.t=+(x>y);break
      case 8:r[n]=x-y;break
      case 10:z=(x>>>0)-(y>>>0)-this.t;r[n]=z;this.t=+(z<0);break
      case 11:case 15:z=k===11?x-y:x+y;r[n]=z;this.t=+(z!==r[n]);break
      case 12:r[n]=x+y;break
      case 14:z=(x>>>0)+(y>>>0)+this.t;r[n]=z;this.t=+(z>0xffffffff);break
      default:this.bad(op,p)
     }break
    case 4:
     if(k===12||k===13){r[n]=y>=0?x<<y:k===12?x>>Math.min(31,(-y&31)||32):y&31?x>>>-y:0;break}
     switch(i){
      case 0:case 32:this.t=x>>>31;r[n]=x<<1;break
      case 1:case 33:this.t=x&1;r[n]=i===1?x>>>1:x>>1;break
      case 4:case 36:r[n]=(x<<1)|(i===4?x>>>31:this.t);this.t=x>>>31;break
      case 5:case 37:r[n]=(x>>>1)|((i===5?x:this.t)<<31);this.t=x&1;break
      case 8:case 24:case 40:r[n]=x<<(i===8?2:i===24?8:16);break
      case 9:case 25:case 41:r[n]=x>>>(i===9?2:i===25?8:16);break
      case 16:r[n]--;this.t=+(r[n]===0);break
      case 17:this.t=+(x>=0);break
      case 21:this.t=+(x>0);break
      case 11:case 43:if(i===11)this.pr=p+4;this.delay=x;break
      case 34:case 18:case 2:r[n]-=4;b.put(r[n],4,i===34?this.pr:i===18?this.lo:this.hi);break
      case 38:case 22:case 6:z=b.get(x,4);r[n]+=4;if(i===38)this.pr=z;else if(i===22)this.lo=z;else this.hi=z;break
      case 42:this.pr=x;break
      case 26:this.lo=x;break
      case 10:this.hi=x;break
      case 30:this.gbr=x;break
      default:this.bad(op,p)
     }break
    case 5:r[n]=b.get(y+4*k,4);break
    case 6:
     if(k<=6&&k!==3){w=1<<(k&3);r[n]=b.get(y,w);if(k>=4&&m!==n)r[m]+=w;break}
     switch(k){
      case 3:r[n]=y;break
      case 7:r[n]=~y;break
      case 8:r[n]=(y&-65536)|(y&255)<<8|(y>>8&255);break
      case 9:r[n]=(y>>>16)|(y<<16);break
      case 10:r[n]=-y-this.t;this.t=+(y!==0||this.t!==0);break
      case 11:r[n]=-y;break
      case 12:r[n]=y&255;break
      case 13:r[n]=y&65535;break
      case 14:r[n]=y<<24>>24;break
      case 15:r[n]=y<<16>>16;break
     }break
    case 7:r[n]+=s;break
    case 8:
     if(n===0||n===1)b.put(y+(k<<n),1<<n,r[0])
     else if(n===4||n===5)r[0]=b.get(y+(k<<(n&1)),1<<(n&1))
     else if(n===8)this.t=+(r[0]===s)
     else if([9,11,13,15].includes(n)){
      const take=this.t===((n&2)?0:1)
      if(n&4)this.delay=take?p+4+s*2:p+4
      else if(take)this.pc=p+4+s*2
     }else this.bad(op,p)
     break
    case 9:r[n]=b.get(p+4+i*2,2);break
    case 11:this.pr=p+4
    case 10:this.delay=p+4+(op<<20>>19);break
    case 12:
     if(n<3)b.put(this.gbr+(i<<n),1<<n,r[0])
     else if(n>=4&&n<=6)r[0]=b.get(this.gbr+(i<<(n-4)),1<<(n-4))
     else if(n===7)r[0]=(p&-4)+4+i*4
     else if(n>=8){
      a=this.gbr+r[0];z=n>=12?b.get(a,1):r[0]
      if(!(n&3))this.t=+!(z&i)
      else{z=(n&3)===1?z&i:(n&3)===2?z^i:z|i;if(n>=12)b.put(a,1,z);else r[0]=z}
     }else this.bad(op,p)
     break
    case 13:r[n]=b.get((p&-4)+4+i*4,4);break
    case 14:r[n]=s;break
    default:this.bad(op,p)
   }
   if(slot&&this.delay!==-1)this.bad(op,p)
  }
  this.total+=count;return count
 }
 bad(op,p){throw Error('SH-3 $'+op.toString(16)+' at $'+p.toString(16))}
}

// Artemis packet rasterizer. Color words in guest RAM are 00RRGGBB.
class Artemis{
 constructor(ctx){
  this.ctx=ctx;this.image=ctx.createImageData(320,240)
  this.pix=new Uint32Array(this.image.data.buffer);this.depth=new Float32Array(76800)
  this.cycles=this.faces=0
 }
 cost(n){this.cycles+=n;if(this.cycles>1666667)throw Error('Artemis command budget exceeded')}
 rgba(c){return 0xff000000|(c&255)<<16|(c&65280)|(c>>16&255)}
 clear(c){this.cost(19200);this.pix.fill(this.rgba(c));this.depth.fill(0)}
 rect(a,b,c){
  let x=a<<16>>16,y=a>>16,X=Math.min(320,x+(b&65535)),Y=Math.min(240,y+(b>>>16))
  x=Math.max(0,x);y=Math.max(0,y)
  if(x>=X||y>=Y)return
  this.cost(8+Math.ceil((X-x)*(Y-y)/2));c=this.rgba(c)
  for(;y<Y;y++)this.pix.fill(c,y*320+x,y*320+X)
 }
 submit(bus,ptr,count){
  if(ptr%4||count>4096||ptr+count*72>16777216)throw Error('Invalid command list')
  const mem=bus.ints
  for(let t=ptr/4;count--;t+=18){
   let v=[]
   for(let j=t;j<t+15;j+=5)v.push([mem[j],mem[j+1],mem[j+2],mem[j+3],mem[j+4]])
   const color=mem[t+15],tex=mem[t+16]>>>0,mode=mem[t+17]
   if(tex&&(tex%4||tex+16384>16777216))throw Error('Texture address')
   this.cost(64);this.faces++
   if(v.some(a=>a[2]<16)){
    let out=[],prev=v[2]
    for(const a of v){
     if((prev[2]<16)!==(a[2]<16)){
      let f=(16-prev[2])/(a[2]-prev[2]);out.push(prev.map((q,j)=>q+f*(a[j]-q)))
     }
     if(a[2]>=16)out.push(a);prev=a
    }
    v=out
   }
   for(let a of v){
    const q=1/a[2];a[0]=160+180*a[0]*q;a[1]=120+180*a[1]*q;a[2]=q;a[3]*=q;a[4]*=q
   }
   for(let j=2;j<v.length;j++)this.tri(v[0],v[j-1],v[j],color,tex>>>2,mode,mem,bus.io[22],bus.io[23])
  }
 }
 tri(A,B,C,col,tex,mode,mem,fog,range){
  const [a,b,z,u,w]=A,[c,d,h,s,r]=B,[e,f,k,m,n]=C
  const det=(d-f)*(a-e)+(e-c)*(b-f)
  if(Math.abs(det)<.001||((mode&4)&&det<0))return
  const x0=Math.max(0,Math.floor(Math.min(a,c,e))),x1=Math.min(320,Math.ceil(Math.max(a,c,e)))
  const y0=Math.max(0,Math.floor(Math.min(b,d,f))),y1=Math.min(240,Math.ceil(Math.max(b,d,f)))
  if(x1<=x0||y1<=y0)return
  this.cost(8+Math.ceil((x1-x0)*(y1-y0)/8))
  const R=col>>16&255,G=col>>8&255,H=col&255
  let work=0
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
   const l=((d-f)*(x+.5-e)+(e-c)*(y+.5-f))/det
   const g=((f-b)*(x+.5-e)+(a-e)*(y+.5-f))/det,o=1-l-g
   if(l< -1e-7||g< -1e-7||o< -1e-7)continue
   const i=y*320+x,q=l*z+g*h+o*k
   if(q<=this.depth[i])continue
   work+=tex?4:2
   let red=R,green=G,blue=H
   if(tex){
    const tx=Math.floor((l*u+g*s+o*m)/q)&63,ty=Math.floor((l*w+g*r+o*n)/q)&63
    const p=mem[tex+ty*64+tx]
    red*=(p>>16&255)/255;green*=(p>>8&255)/255;blue*=(p&255)/255
   }
   if((mode&1)&&range){
    const t=Math.min(1,1/(q*range))
    red+=( (fog>>16&255)-red)*t;green+=((fog>>8&255)-green)*t;blue+=((fog&255)-blue)*t
   }
   if(mode&2){
    const p=this.pix[i];red=(red+(p&255))/2;green=(green+(p>>8&255))/2;blue=(blue+(p>>16&255))/2
   }else this.depth[i]=q
   this.pix[i]=0xff000000|blue<<16|green<<8|red
  }
  this.cost(work)
 }
}
class Calliope{
 constructor(){
  this.voices=Array(32);this.echo=new Float32Array(8192);this.head=0
  this.left=new Float32Array(735);this.right=new Float32Array(735)
 }
 key(r,bytes){
  const index=r[32],ptr=r[33],blocks=r[34]
  if(index>=32)throw Error('Voice index')
  if(!r[37]){this.voices[index]=null;return}
  if(!blocks||blocks>8192||ptr+16*blocks>bytes.length)throw Error('ADPCM range')
  this.decodeCost+=blocks*28*3
  if(this.decodeCost>760000)throw Error('Calliope sample budget')
  let prev=0,old=0
  const samples=new Float32Array(blocks*28)
  const filters=[[0,0],[60,0],[115,-52],[98,-55],[122,-60]]
  for(let j=0;j<blocks;j++){
   const off=ptr+j*16,header=bytes[off],[a,b]=filters[header>>4]||filters[0]
   for(let i=0;i<28;i++){
    const v=bytes[off+2+(i>>1)]>>((i&1)*4)&15
    const delta=(v<<28>>16)>>(header&15)
    const next=Math.max(-32768,Math.min(32767,delta+((prev*a+old*b+32)>>6)))
    samples[j*28+i]=next/32768;old=prev;prev=next
   }
  }
  let pan=(r[36]>>16)/128,vol=(r[36]&255)/255
  this.voices[index]={samples,at:0,step:r[35]/4096,l:vol*(1-pan),r:vol*(1+pan),loop:r[37]===2}
 }
 mix(){
  const L=this.left,R=this.right,D=this.echo;L.fill(0);R.fill(0)
  let ticks=this.decodeCost+735*10
  for(let k=0;k<32;k++){
   let v=this.voices[k];if(!v)continue
   let s=v.samples
   for(let j=0;j<735;j++){
    if(v.at>=s.length){if(v.loop)v.at%=s.length;else{this.voices[k]=null;break}}
    const i=Math.floor(v.at),a=s[i]+((s[i+1]||0)-s[i])*(v.at-i)
    L[j]+=a*v.l;R[j]+=a*v.r;v.at+=v.step;ticks+=18
   }
  }
  for(let j=0;j<735;j++){
   let p=this.head,q=(p+1)&8191,l=D[p],r=D[q]
   D[p]=L[j]+r*.32;D[q]=R[j]+l*.32;this.head=(q+1)&8191
   L[j]=Math.tanh(L[j]+l*.28);R[j]=Math.tanh(R[j]+r*.28)
  }
  this.cycles=ticks;if(ticks>766667)throw Error('Calliope mix budget')
 }
}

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

module.exports={Ultra,Hippolyta,Artemis,Calliope}