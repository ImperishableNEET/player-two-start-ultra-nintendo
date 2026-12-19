import pathlib as p,subprocess as s,sys,struct,zlib,base64,shutil
P=p.Path
zig=shutil.which('zig') or 'zig'
def compile(name):
 s.check_call([zig,'cc','-target','mipsel-freestanding-none','-mcpu=mips1+soft_float+noabicalls','-mabi=32','-msoft-float','-mno-abicalls','-G0','-fno-pic','-ffreestanding','-fno-stack-protector','-mno-check-zero-division','-O2','-mllvm','-disable-mips-delay-filler','-c',name+'.c','-o',name+'.o'])
 s.check_call([zig,'ld.lld','-m','elf32ltsmip','-T','link.ld','--oformat=binary',name+'.o','-o',name+'.bin'])
 b=P(name+'.bin').read_bytes()
 P(name+'.ugd').write_bytes(struct.pack('<4sIII',b'UGD1',len(b),zlib.crc32(b),65536)+name.encode()[:47].ljust(48,b'\0')+b)
if __name__=='__main__':
 for name in (sys.argv[1:] or ['Afterglow','Prism','Probe']): compile(name)
 if P('shell.html').exists():
  P('Ultra Nintendo.html').write_text(P('shell.html').read_text('utf8').replace('@CODE@','\n'.join(P(f+'.js').read_text('utf8') for f in ['r3000','machine','panel'])).replace('@DISC@',base64.b64encode(P('Afterglow.ugd').read_bytes()).decode()).replace('@PRISM@',base64.b64encode(P('Prism.ugd').read_bytes()).decode()),encoding='utf8')
