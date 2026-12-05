import sys,json,math; sys.path.insert(0,sys.argv[1]); import cog
base=sys.argv[2]; cands=json.load(open('cands.json'))[:int(sys.argv[3])]
T={'B02':0.0,'B08':0.263,'B03':0.527,'B04':1.005}
meta={b:cog.ifds(base+b+'.tif')[0] for b in T}
cache={}
def get(b,tx,ty):
    k=(b,tx,ty)
    if k not in cache: cache[k]=cog.tile(base+b+'.tif',meta[b],tx,ty)
    return cache[k]
for v,x,y in cands:
    X,Y=x*8+4,y*8+4; tx,ty=X//1024,Y//1024
    if not (40<X%1024<984 and 40<Y%1024<984): print('edge skip',x,y); continue
    res={}
    for b in T:
        a=get(b,tx,ty); cx,cy=X%1024,Y%1024
        # locate peak within 12px
        best=max(((a[(cy+dy)*1024+cx+dx],dx,dy) for dy in range(-12,13) for dx in range(-12,13)))
        px,py=cx+best[1],cy+best[2]
        win=[(a[(py+dy)*1024+px+dx],dx,dy) for dy in range(-15,16) for dx in range(-15,16)]
        vals=sorted(w[0] for w in win); bg=vals[len(vals)//2]
        thr=bg+0.3*(best[0]-bg)
        s=sx=sy=0
        for w,dx,dy in win:
            if w>thr: ww=w-bg; s+=ww; sx+=ww*(px+dx); sy+=ww*(py+dy)
        res[b]=(sx/s,sy/s,best[0],bg)
    x0,y0=res['B02'][0],res['B02'][1]
    # linear fit of position vs time
    ts=list(T.values()); xs=[res[b][0] for b in T]; ys=[res[b][1] for b in T]
    tm=sum(ts)/4; vx=sum((t-tm)*(xx-sum(xs)/4) for t,xx in zip(ts,xs))/sum((t-tm)**2 for t in ts)*10
    vy=sum((t-tm)*(yy-sum(ys)/4) for t,yy in zip(ts,ys))/sum((t-tm)**2 for t in ts)*10
    resid=math.sqrt(sum(((xx-(sum(xs)/4+vx/10*(t-tm)))**2+(yy-(sum(ys)/4+vy/10*(t-tm)))**2) for t,xx,yy in zip(ts,xs,ys))/4)*10
    E,N=tx*1024+x0, ty*1024+y0
    print('cand(%d,%d) peakB08=%d px=(%.1f,%.1f) shifts_px:'%(x,y,res['B08'][2],E,N), ' '.join('%s:(%+.2f,%+.2f)'%(b,res[b][0]-x0,res[b][1]-y0) for b in T), ' v=%.1f m/s (%.1f kn) hdg_img=%.0f resid=%.1fm'%(math.hypot(vx,vy),math.hypot(vx,vy)*1.944,math.degrees(math.atan2(vx,-vy))%360,resid))
