import sys,struct,zlib,urllib.request,json
def rng(url,a,n):
    r=urllib.request.Request(url,headers={'Range':'bytes=%d-%d'%(a,a+n-1)})
    return urllib.request.urlopen(r,timeout=60).read()
def ifds(url):
    b=rng(url,0,65536); off=struct.unpack('<I',b[4:8])[0]; out=[]
    while off:
        n=struct.unpack('<H',b[off:off+2])[0]; t={}
        for k in range(n):
            tag,ty,c,v=struct.unpack('<HHII',b[off+2+12*k:off+14+12*k])
            if ty==3 and c==1: v&=0xffff
            t[tag]=(ty,c,v)
        def arr(tag):
            ty,c,v=t[tag]
            if c==1: return [v]
            fmt={3:'H',4:'I',16:'Q'}[ty]; sz=struct.calcsize(fmt)
            return list(struct.unpack('<%d%s'%(c,fmt),b[v:v+c*sz]))
        out.append(dict(W=t[256][2],H=t[257][2],tw=t[322][2],th=t[323][2],pred=t.get(317,(0,0,1))[2],off=arr(324),cnt=arr(325)))
        off=struct.unpack('<I',b[off+2+12*n:off+6+12*n])[0]
    return out
def tile(url,ifd,tx,ty):
    nx=(ifd['W']+ifd['tw']-1)//ifd['tw']; i=ty*nx+tx
    raw=zlib.decompress(rng(url,ifd['off'][i],ifd['cnt'][i]))
    tw=ifd['tw']; a=list(struct.unpack('<%dH'%(len(raw)//2),raw))
    if ifd['pred']==2:
        for r in range(len(a)//tw):
            s=r*tw
            for c in range(1,tw): a[s+c]=(a[s+c]+a[s+c-1])&0xffff
    return a
