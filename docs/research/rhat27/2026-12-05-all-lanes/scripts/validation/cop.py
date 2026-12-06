import sys,struct,zlib,urllib.request,math
from collections import Counter
def get(url,a,b):
    return urllib.request.urlopen(urllib.request.Request(url,headers={'Range':f'bytes={a}-{b}'}),timeout=120).read()
def tilename(lat,lon):
    la=math.floor(lat); lo=math.floor(lon)
    ns='N' if la>=0 else 'S'; ew='E' if lo>=0 else 'W'
    n=f"Copernicus_DSM_COG_10_{ns}{abs(la):02d}_00_{ew}{abs(lo):03d}_00_DEM"
    return f"https://copernicus-dem-30m.s3.amazonaws.com/{n}/{n}.tif",la,lo
def read_ifd(url):
    h=get(url,0,65535); assert h[:2]==b'II'
    off=struct.unpack('<I',h[4:8])[0]; n=struct.unpack('<H',h[off:off+2])[0]; tags={}
    sz={1:1,2:1,3:2,4:4,11:4,12:8,16:8}
    fmt={1:'B',2:'c',3:'H',4:'I',11:'f',12:'d',16:'Q'}
    for i in range(n):
        e=h[off+2+12*i:off+14+12*i]; tag,typ,cnt=struct.unpack('<HHI',e[:8])
        L=sz[typ]*cnt
        if L<=4: data=e[8:8+L]
        else:
            p=struct.unpack('<I',e[8:12])[0]
            data=h[p:p+L] if p+L<=len(h) else get(url,p,p+L-1)
        tags[tag]=struct.unpack('<'+fmt[typ]*cnt,data) if typ!=2 else data
    return tags
def window(lat0,lat1,lon0,lon1,url,la,lo,tags):
    W=tags[256][0];H=tags[257][0];tw=tags[322][0];th=tags[323][0]
    pred=tags.get(317,(1,))[0]; offs=tags[324]; cnts=tags[325]; ntx=(W+tw-1)//tw
    def px(lat,lon): return int((lon-lo)*W), int((la+1-lat)*H)
    x0,y0=px(lat1,lon0); x1,y1=px(lat0,lon1)
    vals=[]
    for ty in range(max(0,y0)//th, min(H-1,y1)//th+1):
        for tx in range(max(0,x0)//tw, min(W-1,x1)//tw+1):
            k=ty*ntx+tx; raw=zlib.decompress(get(url,offs[k],offs[k]+cnts[k]-1))
            if pred==3:
                b=bytearray(raw); rl=tw*4
                for r in range(th):
                    row=b[r*rl:(r+1)*rl]
                    for i in range(1,rl): row[i]=(row[i]+row[i-1])&255
                    out=bytearray(rl)
                    for i in range(tw):
                        # bytes stored big-endian-order planes
                        out[i*4+3]=row[i]; out[i*4+2]=row[tw+i]; out[i*4+1]=row[2*tw+i]; out[i*4]=row[3*tw+i]
                    b[r*rl:(r+1)*rl]=out
                raw=bytes(b)
            f=struct.unpack('<%df'%(tw*th),raw[:tw*th*4])
            for r in range(th):
                Y=ty*th+r
                if Y<y0 or Y>y1: continue
                for c in range(tw):
                    X=tx*tw+c
                    if x0<=X<=x1: vals.append(f[r*tw+c])
    return vals
if __name__=='__main__':
    name=sys.argv[1]; lat0,lat1,lon0,lon1=map(float,sys.argv[2:6])
    url,la,lo=tilename((lat0+lat1)/2,(lon0+lon1)/2); tags=read_ifd(url)
    v=window(lat0,lat1,lon0,lon1,url,la,lo,tags)
    c=Counter(round(x,2) for x in v).most_common(5)
    print(name,'pred',tags.get(317),'n',len(v),'min',round(min(v),2),'top modes (m, count):',c)
