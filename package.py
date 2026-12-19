from pathlib import Path
import hashlib,zipfile,tempfile,subprocess,sys
dest=Path('../Player Two Start - Ultra Nintendo Rev 2.zip')
files=sorted(p for p in Path('.').iterdir() if p.is_file() and (p.suffix in '.md .html .ugd .js .py .c .cjs .h .ld .S .sh .png'.split() or p.name.startswith('LICENSE')))
with zipfile.ZipFile(dest,'w',zipfile.ZIP_DEFLATED) as z:
 for p in files:z.write(p,'Ultra2/'+p.name)
 for p in [Path('out/core.cjs'),*sorted(Path('out').glob('*.bin'))]:z.write(p,'Ultra2/'+p.as_posix())
with zipfile.ZipFile(dest) as z,tempfile.TemporaryDirectory() as temp:
 assert z.testzip() is None
 z.extractall(temp)
 cwd=Path(temp)/'Ultra2'
 for p in files:assert p.read_bytes()==(cwd/p).read_bytes()
 subprocess.run([sys.executable,'check.py'],cwd=cwd,check=True)
 subprocess.run([sys.executable,'build.py'],cwd=cwd,check=True)
 for p in [Path('Ultra Nintendo Rev 2.html'),*Path('.').glob('*.ugd')]:assert p.read_bytes()==(cwd/p).read_bytes()
 subprocess.run(['node','tests.cjs'],cwd=cwd,check=True)
 print(len(z.namelist()),dest.stat().st_size,hashlib.sha256(dest.read_bytes()).hexdigest())
