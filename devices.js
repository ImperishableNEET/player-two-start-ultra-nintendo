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
