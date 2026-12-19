import sys,pathlib,math,random,struct,zlib,base64
P=pathlib.Path
# Sony-style ADPCM blocks, predictor zero for the generated samples
def bank():
 rng=random.Random(1997);buf=bytearray()
 for instrument in range(8):
  for j in range(512):
   seq=[]
   for k in range(28):
    t=(j*28+k)/14336
    phase=math.tau*t
    s=math.sin
    a=[s(phase*72)+.22*s(phase*144),s(phase*36)+.4*s(phase*72),s(phase*144)+.33*s(phase*216),s(phase*(19-10*t)),rng.uniform(-1,1),s(phase*(150+120*t)),s(phase*(92-68*t)),s(phase*23)+.22*s(phase*46)][instrument]
    env=1 if instrument==7 else min(1,t*120)*(1-t)**[2,1,3,9,16,3,5,1][instrument]
    seq.append(round(20800*env*a))
   shift=0
   while shift<12 and max(map(abs,seq))<=7*(2048>>shift):shift+=1
   q=[max(-8,min(7,round(x/(4096>>shift))))&15 for x in seq]
   buf.extend([shift,int(j==511)]+[q[i]|q[i+1]<<4 for i in range(0,28,2)])
 return buf
def image(name):
 b=P('out/'+name+'.bin').read_bytes()
 data=bank() if name=='Seabird' else b''
 d=struct.pack('<4sIIII44s',b'UGD2',len(b),zlib.crc32(b),65536,zlib.crc32(data),name.encode())+b+data
 P(name+'.ugd').write_bytes(d)
 return base64.b64encode(d).decode()
code='\n'.join(P(f+'.js').read_text(encoding='utf8') for f in ('cpu','devices','machine'))
P('out/core.cjs').write_text(code+'\nmodule.exports={Ultra,Hippolyta,Artemis,Calliope}',encoding='utf8')
if len(sys.argv)>1:
 for arg in sys.argv[1:]:image(arg)
 sys.exit()
ports=image('Ports')
image('Probe')
if P('shell.html').exists():
 html=P('shell.html').read_text(encoding='utf8').replace('@CODE@',code+'\n'+P('panel.js').read_text(encoding='utf8')).replace('@PORTS@',ports).replace('@GAME@',image('Seabird'))
 P('Ultra Nintendo Rev 2.html').write_text(html,encoding='utf8')
