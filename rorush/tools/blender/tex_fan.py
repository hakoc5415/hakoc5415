"""PNG bakes -> small WebP: ambient shadow travels in the colour picture's alpha"""
import sys; from PIL import Image, ImageFilter
import numpy as np
O = '/root/work/out/'; D = '/home/user/hakoc5415/rorush/assets/'
for n in sys.argv[1:]:
    c = Image.open(O + n + '_color.png').convert('RGB'); ao = Image.open(O + n + '_ao.png').convert('L').resize(c.size, Image.LANCZOS); a = np.asarray(ao).astype(float) / 255; a = np.clip((a ** 1.15) * 1.02, .08, 1)
    im = Image.merge('RGBA', (*c.split(), Image.fromarray((a * 255).astype(np.uint8)))); im.save(D + n + '_color.webp', quality=86, method=6, alpha_quality=70)
    s = 2048 if c.size[0] > 1500 else 1024; Image.open(O + n + '_normal.png').convert('RGB').resize((s // 1 if s < 2000 else 1024,) * 2, Image.LANCZOS).save(D + n + '_normal.webp', quality=90, method=6)
    Image.open(O + n + '_orm.png').convert('RGB').resize((256, 256)).save(D + n + '_orm.webp', quality=85)
