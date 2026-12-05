import sys; sys.path.insert(0,sys.argv[1]); import cog
url=sys.argv[2]; I=cog.ifds(url)
for k,d in enumerate(I): print(k,d['W'],d['H'],d['tw'],d['pred'],len(d['off']))
