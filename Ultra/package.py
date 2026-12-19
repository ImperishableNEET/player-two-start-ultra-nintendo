from pathlib import Path
from zipfile import ZipFile,ZIP_DEFLATED
with ZipFile('../Player Two Start - Ultra Nintendo Rev 1.zip','w',ZIP_DEFLATED) as z:
 for pattern in ['*.html','*.c','*.h','*.ld','*.js','*.cjs','*.py','*.md','*.ugd','LICENSE*','Preview.png','Prism.png']:
  for p in Path('.').glob(pattern):z.write(p,'Ultra/'+p.name)
with ZipFile(z.filename) as f:
 assert f.testzip() is None
 print(len(f.namelist()),Path(z.filename).stat().st_size)
