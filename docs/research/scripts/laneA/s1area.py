import json, numpy as np, rasterio, urllib.request
from rasterio.warp import reproject, Resampling
from rasterio.transform import from_origin
from scipy import ndimage
tok=json.load(urllib.request.urlopen("https://planetarycomputer.microsoft.com/api/sas/v1/token/sentinel-1-rtc"))['token']
d=json.load(open('s1_gerd_all.json'))
ids=["S1C_IW_GRDH_1SDV_20250701T032426_20250701T032458_003021_rtc","S1C_IW_GRDH_1SDV_20250818T032429_20250818T032501_003721_0076EF_rtc","S1C_IW_GRDH_1SDV_20250830T032429_20250830T032502_003896_007C2B_rtc","S1C_IW_GRDH_1SDV_20251005T032430_20251005T032503_004421_008C1D_rtc"]
z=np.load('dem_gerd_120m.npy'); F=4; res=1.0/(3600//F)  # grid: lat 12..9, lon 34..37
ny,nx=z.shape
dst_t=from_origin(34,12,res,res)
lat=12-(np.arange(ny)+0.5)*res; lon=34+(np.arange(nx)+0.5)*res
LAT,LON=np.meshgrid(lat,lon,indexing='ij'); pix=(res*111.32e3)**2*np.cos(np.radians(LAT))
blocked=(LON<35.095)&(LAT>11.0)
def basin(h):
    m=(z<h)&~blocked; lab,_=ndimage.label(m)
    win=(abs(LAT-11.2)<0.05)&(abs(LON-35.11)<0.03)&m
    ids_=np.unique(lab[win]); ids_=ids_[ids_>0]; return np.isin(lab,ids_)
env=basin(655)   # analysis envelope
H=np.arange(520,656,0.5); A=np.array([(pix*basin(h)).sum()/1e6 for h in H])
V=np.array([(pix*basin(h)*(h-z)).sum()/1e9 for h in H])
out=[]
for it in d['features']:
    if it['id'] not in ids: continue
    href=it['assets']['vv']['href']+'?'+tok
    with rasterio.open(href) as ds:
        dec=8  # ~80 m
        src=ds.read(1,out_shape=(ds.height//dec,ds.width//dec),resampling=Resampling.average)
        st=ds.transform*ds.transform.scale(ds.width/src.shape[1],ds.height/src.shape[0])
        dst=np.full(z.shape,np.nan,dtype='float32')
        reproject(src,dst,src_transform=st,src_crs=ds.crs,dst_transform=dst_t,dst_crs='EPSG:4326',resampling=Resampling.average,src_nodata=0,dst_nodata=np.nan)
    db=10*np.log10(dst)
    valid=np.isfinite(db)&env
    for thr in (-20,-18,-16):
        w=(db<thr)&env
        lab,_=ndimage.label(w); win=(abs(LAT-11.2)<0.05)&(abs(LON-35.11)<0.03)&w
        k=np.unique(lab[win]); k=k[k>0]; W=np.isin(lab,k)
        a=(pix*W).sum()/1e6; h=np.interp(a,A,H); v=np.interp(h,H,V)
        out.append((it['properties']['datetime'][:10],thr,round(a),round(float(h),1),round(float(v),1),round(float(valid.mean()),3)))
        print(out[-1],flush=True)
json.dump(out,open('s1_gerd_results.json','w'))
