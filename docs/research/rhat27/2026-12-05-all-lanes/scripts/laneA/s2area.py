import json, numpy as np, rasterio, urllib.request
from rasterio.warp import reproject, Resampling
from rasterio.transform import from_origin
from scipy import ndimage
z=np.load('dem_gerd_120m.npy'); res=1/900; ny,nx=z.shape; dst_t=from_origin(34,12,res,res)
lat=12-(np.arange(ny)+0.5)*res; lon=34+(np.arange(nx)+0.5)*res
LAT,LON=np.meshgrid(lat,lon,indexing='ij'); pix=(res*111.32e3)**2*np.cos(np.radians(LAT))
blocked=(LON<35.095)&(LAT>11.0)
def basin(h):
    m=(z<h)&~blocked; lab,_=ndimage.label(m)
    win=(abs(LAT-11.2)<0.05)&(abs(LON-35.11)<0.03)&m
    k=np.unique(lab[win]); k=k[k>0]; return np.isin(lab,k)
env=basin(650)
H=np.arange(520,656,0.5); A=np.array([(pix*basin(h)).sum()/1e6 for h in H]); V=np.array([(pix*basin(h)*(h-z)).sum()/1e9 for h in H])
np.save('hyps_HAV.npy',np.vstack([H,A,V]))
# S2 L2A scenes from earth-search, low cloud, Nov 2025 - Jan 2026 (dry season, after full)
q={"collections":["sentinel-2-l2a"],"bbox":[35.0,9.9,35.75,11.3],"datetime":"2025-11-01T00:00:00Z/2025-12-31T00:00:00Z","query":{"eo:cloud_cover":{"lt":5}},"limit":100}
req=urllib.request.Request("https://earth-search.aws.element84.com/v1/search",data=json.dumps(q).encode(),headers={"Content-Type":"application/json"})
f=json.load(urllib.request.urlopen(req))['features']
from collections import defaultdict
byday=defaultdict(list)
for it in f: byday[it['properties']['datetime'][:10]].append(it)
day=max(byday,key=lambda k:len(byday[k])); print('day',day,[i['id'] for i in byday[day]])
G=np.full(z.shape,np.nan,'float32'); N=np.full(z.shape,np.nan,'float32')
for it in byday[day]:
    for band,arr in (('green',G),('nir',N)):
        with rasterio.open(it['assets'][band]['href']) as ds:
            dec=8; s=ds.read(1,out_shape=(ds.height//dec,ds.width//dec),resampling=Resampling.average).astype('float32')
            st=ds.transform*ds.transform.scale(ds.width/s.shape[1],ds.height/s.shape[0])
            tmp=np.full(z.shape,np.nan,'float32')
            reproject(s,tmp,src_transform=st,src_crs=ds.crs,dst_transform=dst_t,dst_crs='EPSG:4326',resampling=Resampling.average,src_nodata=0,dst_nodata=np.nan)
            ok=np.isfinite(tmp); arr[ok]=tmp[ok]
ndwi=(G-N)/(G+N)
cov=np.isfinite(ndwi)[env].mean(); print('S2 coverage of envelope',round(float(cov),3))
for t in (0.0,0.1):
    w=(ndwi>t)&env; lab,_=ndimage.label(w); win=(abs(LAT-11.2)<0.05)&(abs(LON-35.11)<0.03)&w
    k=np.unique(lab[win]); k=k[k>0]; W=np.isin(lab,k); a=(pix*W).sum()/1e6; h=np.interp(a,A,H)
    print('S2',day,'ndwi>',t,'area',round(a),'level',round(float(h),1),'vol',round(float(np.interp(h,H,V)),1))
np.save('s2_ndwi_%s.npy'%day,ndwi)
