import sys,json; sys.path.insert(0,sys.argv[1]); import cog
url=sys.argv[2]; I=cog.ifds(url); L=3; d=I[L]; W=d['W']; tw=d['tw']
img=[[0]*W for _ in range(W)]
for ty in range(3):
  for tx in range(3):
    a=cog.tile(url,d,tx,ty)
    for r in range(tw):
      y=ty*tw+r
      if y>=W: break
      row=a[r*tw:(r+1)*tw]
      for c in range(tw):
        x=tx*tw+c
        if x<W: img[y][x]=row[c]
# water mask: dark NIR in 11x11 box (avg) ; candidate: pixel > water_med + 400
cands=[]
for y in range(6,W-6,1):
  for x in range(6,W-6):
    v=img[y][x]
    if v<250 or v>6000: continue
    ring=[img[y+dy][x+dx] for dy in (-5,5) for dx in range(-5,6)]+[img[y+dy][x+dx] for dx in (-5,5) for dy in range(-4,5)]
    if max(ring)>120 or min(ring)<5: continue
    if v==max(img[y+dy][x+dx] for dy in (-1,0,1) for dx in (-1,0,1)):
      cands.append((v,x,y))
cands.sort(reverse=True); print('n',len(cands)); print(cands[:25])
json.dump(cands,open('cands.json','w'))
