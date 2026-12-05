import numpy as np, rasterio, json
from rasterio.enums import Resampling
from scipy import ndimage
base="https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_N{lat:02d}_00_E{lon:03d}_00_DEM/Copernicus_DSM_COG_10_N{lat:02d}_00_E{lon:03d}_00_DEM.tif"
F=4; LATS=(11,10,9); LONS=(34,35,36)
rows=[]
for la in LATS:
    row=[]
    for lo in LONS:
        with rasterio.open(base.format(lat=la,lon=lo)) as ds:
            row.append(ds.read(1,out_shape=(ds.height//F,ds.width//F),resampling=Resampling.average))
    rows.append(np.hstack(row))
z=np.vstack(rows).astype(float); np.save('dem_gerd_120m.npy',z)
ny,nx=z.shape; res=1.0/(3600//F)
lat=12-(np.arange(ny)+0.5)*res; lon=34+(np.arange(nx)+0.5)*res
LAT,LON=np.meshgrid(lat,lon,indexing='ij')
pix=(res*111.32e3)**2*np.cos(np.radians(LAT))
blocked=(LON<35.095)&(LAT>11.0)   # downstream of main dam / saddle dam (crude)
res_out=[]
for h in list(range(520,660,10))+[640]:
    m=(z<h)&~blocked
    lab,_=ndimage.label(m)
    win=(abs(LAT-11.2)<0.05)&(abs(LON-35.11)<0.03)&m
    ids=np.unique(lab[win]); ids=ids[ids>0]; R=np.isin(lab,ids)
    A=(pix*R).sum()/1e6; V=(pix*R*(h-z)).sum()/1e9
    e=dict(top=bool(R[0].any()),bottom=bool(R[-1].any()),left=bool(R[:,0].any()),right=bool(R[:,-1].any()))
    ys,xs=np.nonzero(R)
    print(h,'A=%.0f km2 V=%.1f km3'%(A,V),'lon %.2f-%.2f lat %.2f-%.2f'%(lon[xs.min()],lon[xs.max()],lat[ys.max()],lat[ys.min()]),e)
    res_out.append((h,A,V))
json.dump(res_out,open('gerd_hyps_copdem.json','w'))
