# Run in this folder. Crops the renders in out/ and writes the sprites the game loads.
import json,os,glob,sys
from PIL import Image
B=json.load(open('box.json')); O='../src/art/'; os.makedirs(O,exist_ok=True); out={}
TILE={'wall','brim','stage','curtain','swag','stick','plank'}
for p in sorted(glob.glob('out/*.png')):
    n=os.path.basename(p)[:-4]; im=Image.open(p).convert('RGBA')
    x,y,w,h=B.get(n) or (-150,-130,300,300); s=im.width/w
    if n not in TILE:
        a=im.getchannel('A').point(lambda v:255 if v>6 else 0).getbbox()
        a=(max(0,a[0]-1),max(0,a[1]-1),min(im.width,a[2]+1),min(im.height,a[3]+1)); im=im.crop(a); x+=a[0]/s; y+=a[1]/s; w=im.width/s; h=im.height/s
    im.save(O+n+'.webp',quality=84,method=6); out[n]=[round(v,1) for v in (x,y,w,h)]
json.dump(out,open(O+'boxes.json','w')); print(len(out),sum(os.path.getsize(f) for f in glob.glob(O+'*.webp'))//1024,'kB')
