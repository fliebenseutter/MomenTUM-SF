import sys, io, zipfile, urllib.request
class HF(io.RawIOBase):
    def __init__(s,url):
        s.url=url; s.pos=0
        r=urllib.request.urlopen(urllib.request.Request(url,method='HEAD')); s.size=int(r.headers['Content-Length']); s.url=r.geturl()
    def seekable(s): return True
    def readable(s): return True
    def tell(s): return s.pos
    def seek(s,o,w=0):
        s.pos = o if w==0 else (s.pos+o if w==1 else s.size+o); return s.pos
    def read(s,n=-1):
        if n<0: n=s.size-s.pos
        if n==0 or s.pos>=s.size: return b''
        end=min(s.pos+n,s.size)-1
        req=urllib.request.Request(s.url,headers={'Range':f'bytes={s.pos}-{end}'})
        d=urllib.request.urlopen(req).read(); s.pos+=len(d); return d
    def readinto(s,b):
        d=s.read(len(b)); b[:len(d)]=d; return len(d)
f=io.BufferedReader(HF(sys.argv[1]),buffer_size=1<<20)
z=zipfile.ZipFile(f)
if len(sys.argv)<3:
    for i in z.infolist(): print(i.filename,i.file_size,i.compress_size)
else:
    open(sys.argv[3],'wb').write(z.read(sys.argv[2]))
