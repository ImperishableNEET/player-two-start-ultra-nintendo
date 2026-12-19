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
