import numpy as np, rasterio, sys
from rasterio.enums import Resampling
from scipy import ndimage
base="https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_N{lat:02d}_00_E{lon:03d}_00_DEM/Copernicus_DSM_COG_10_N{lat:02d}_00_E{lon:03d}_00_DEM.tif"
F=4  # decimation factor (~120 m)
rows=[]
for lat in (11,10):
    row=[]
    for lon in (35,36):
        with rasterio.open(base.format(lat=lat,lon=lon)) as ds:
            a=ds.read(1,out_shape=(ds.height//F,ds.width//F),resampling=Resampling.average)
            if lat==11 and lon==35: print(ds.profile['width'],ds.profile['height'],ds.overviews(1))
        row.append(a)
    rows.append(np.hstack(row))
z=np.vstack(rows).astype(float)  # covers lat 12..10, lon 35..37
ny,nx=z.shape; res=1.0/(3600//F)
lat=12-(np.arange(ny)+0.5)*res; lon=35+(np.arange(nx)+0.5)*res
LAT,LON=np.meshgrid(lat,lon,indexing='ij')
pix_area=(res*111.32e3)*(res*111.32e3*np.cos(np.radians(LAT)))
seed=(np.argmin(abs(lat-11.19)),np.argmin(abs(lon-35.12)))
print('seed elev',z[seed])
allowed = LON>35.095   # crude dam cut
out=[]
for h in range(520,660,10):
    m=(z<h)&allowed
    lab,_=ndimage.label(m)
    # seed: lowest pixel near dam in allowed region
    win=(abs(LAT-11.2)<0.05)&(abs(LON-35.11)<0.03)&m
    if not win.any(): print(h,'no water'); continue
    ids=np.unique(lab[win]); ids=ids[ids>0]
    R=np.isin(lab,ids)
    A=(pix_area*R).sum()/1e6; V=(pix_area*R*(h-z)).sum()/1e9
    touches_edge = R[0,:].any() or R[-1,:].any() or R[:,-1].any()
    out.append((h,A,V,touches_edge)); print(h,'area_km2=%.0f vol_km3=%.1f edge=%s'%(A,V,touches_edge))
