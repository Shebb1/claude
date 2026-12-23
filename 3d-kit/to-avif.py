# Turns the PNG renders in out/ into small AVIF files. Needs Pillow 11.3 or newer.
import glob, os
from PIL import Image
for f in glob.glob('out/*.png'):
    room = f.endswith(('-hell.png', '-dunkel.png'))
    im = Image.open(f)
    im = im.convert('RGB') if room else im
    im.save(f[:-4] + '.avif', quality=58 if room else 52, speed=4)
    print(os.path.basename(f), os.path.getsize(f[:-4] + '.avif'))
