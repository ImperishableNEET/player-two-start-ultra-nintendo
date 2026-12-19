const {Ultra}=require('./out/core.cjs'),fs=require('fs')
const ctx={createImageData:()=>({data:new Uint8ClampedArray(307200)}),putImageData(){}}
const u=new Ultra(fs.readFileSync((process.argv[2]||'Ports')+'.ugd'),ctx,[new DataView(new ArrayBuffer(4194304))])
u.io[4]=4
for(let i=0;i<+(process.argv[3]||2);i++){
 u.frame()
 if(i%60===0)console.log(i,u.used,u.gpu.faces,u.gpu.cycles,u.audio.cycles,u.io[12])
}
