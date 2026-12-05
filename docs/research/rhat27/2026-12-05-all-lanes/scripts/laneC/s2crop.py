import rasterio, numpy as np, sys
from rasterio.windows import from_bounds
from pyproj import Transformer
from PIL import Image
base=sys.argv[1]; lon,lat=float(sys.argv[2]),float(sys.argv[3]); out=sys.argv[4]; half=float(sys.argv[5]) if len(sys.argv)>5 else 1500
arrs=[]
for b in ['B04','B03','B02']:
    with rasterio.Env(AWS_NO_SIGN_REQUEST='YES', GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR'):
        with rasterio.open(f'{base}/{b}.tif') as src:
            x,y=Transformer.from_crs(4326,src.crs,always_xy=True).transform(lon,lat)
            w=from_bounds(x-half,y-half,x+half,y+half,src.transform)
            a=src.read(1,window=w).astype(float); arrs.append(a)
            if b=='B04': print(src.crs, src.res, src.profile['dtype'], a.shape, src.tags().get('OFFSET'))
rgb=np.dstack(arrs); print('mean DN',rgb.mean(axis=(0,1)))
v=np.clip(rgb/1500*255,0,255).astype(np.uint8)
Image.fromarray(v).resize((v.shape[1]*3,v.shape[0]*3),Image.NEAREST).save(out)
# simple moving-object score: blue-dominant pixel adjacent to red-dominant pixel
r,g,bl=arrs; s=(bl-np.maximum(r,g)); print('pixels with blue excess>150:',int((s>300).sum()))
