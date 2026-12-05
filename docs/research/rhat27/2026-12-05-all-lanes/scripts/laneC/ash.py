import h5py, numpy as np, sys
from PIL import Image
d=sys.argv[1]
def L(c):
    f=h5py.File(f'{d}/{c}.nc','r'); v=f['CMI']; a=v[:].astype(float)
    sf=v.attrs.get('scale_factor',[1])[0]; of=v.attrs.get('add_offset',[0])[0]; fv=v.attrs.get('_FillValue',[None])[0]
    m=(v[:]==fv); a=a*sf+of; a[m]=np.nan; return a
c11,c13,c14,c15=[L(c) for c in ['C11','C13','C14','C15']]
print('shape',c13.shape,'C13 BT range',np.nanmin(c13),np.nanmax(c13))
r=np.clip((c15-c13+6.7)/9.3,0,1); g=np.clip((c14-c11+6.0)/12.3,0,1); b=np.clip((c13-243.6)/58.8,0,1)
rgb=(np.nan_to_num(np.dstack([r,g,b]))*255).astype(np.uint8)
Image.fromarray(rgb).save(f'{d}/ash_full.png')
# crop eastern-central US region (rows/cols guessed)
Image.fromarray(rgb[650:950,1250:1650]).resize((800,600)).save(f'{d}/ash_crop.png')
