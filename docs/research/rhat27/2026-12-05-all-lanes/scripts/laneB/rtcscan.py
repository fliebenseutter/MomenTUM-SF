import sys,struct,zlib,math,urllib.request; sys.path.insert(0,sys.argv[1]); import cog
url=sys.argv[2]; I=cog.ifds(url); print([(d['W'],d['pred'],d['tw']) for d in I])
def ftile(d,tx,ty):
    nx=(d['W']+d['tw']-1)//d['tw']; i=ty*nx+tx
    raw=zlib.decompress(cog.rng(url,d['off'][i],d['cnt'][i])); tw=d['tw']
    if d['pred']==3:
        out=bytearray(len(raw)); n=tw
        for r in range(tw):
            row=bytearray(raw[r*4*n:(r+1)*4*n])
            for k in range(1,len(row)): row[k]=(row[k]+row[k-1])&0xff
            # bytes stored MSB plane first (big-endian order planes)
            for c in range(n):
                out[r*4*n+4*c:r*4*n+4*c+4]=bytes((row[3*n+c],row[2*n+c],row[n+c],row[c]))
        raw=bytes(out)
    return struct.unpack('<%df'%(len(raw)//4),raw)
L=int(sys.argv[3]); d=I[L]; tw=d['tw']; nx=(d['W']+tw-1)//tw; ny=(d['H']+tw-1)//tw
tiles=[tuple(map(int,s.split(','))) for s in sys.argv[4:]] or [(x,y) for y in range(ny) for x in range(nx)]
for tx,ty in tiles:
    a=ftile(d,tx,ty)
    v=[x for x in a if x==x and x>0]
    if not v: print(tx,ty,'empty'); continue
    v.sort(); med=v[len(v)//2]; seafrac=sum(1 for x in v if x<0.063)/len(v)
    # bright points: > 20x median (13 dB) local maxima
    hits=0
    if seafrac>0.9:
        for y in range(1,tw-1):
            for x in range(1,tw-1):
                p=a[y*tw+x]
                if p==p and p>max(20*med,0.3) and p>=max(a[(y+dy)*tw+x+dx] for dy in (-1,0,1) for dx in (-1,0,1)): hits+=1
    print('tile',tx,ty,'n',len(v),'median_dB %.1f'%(10*math.log10(med)),'seafrac %.2f'%seafrac,'bright_pts',hits)
