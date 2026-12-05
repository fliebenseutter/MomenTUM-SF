import sys; sys.path.insert(0,sys.argv[1]); import cog
url=sys.argv[2]; I=cog.ifds(url); d=I[3]
a=cog.tile(url,d,1,1); a=sorted(a); n=len(a)
print([a[int(n*q)] for q in (0,0.05,0.1,0.25,0.5,0.75,0.9,0.99,0.999)])
