from PIL import Image, ImageDraw, ImageFont, ImageFilter
import glob
W = 1024
f = ImageFont.truetype('/home/user/hakoc5415/v2/assets/' + 'x', 10) if False else None
def font(sz, bold=True):
    import os
    c = [p for p in glob.glob('/usr/share/fonts/**/*.ttf', recursive=True) if 'Bold' in p and 'Oblique' not in p and 'Italic' not in p]
    c.sort(key=lambda p: (('Condensed' not in p), ('Sans' not in p), p)); return ImageFont.truetype(c[0], sz)
def back(name, num, path):
    im = Image.new('RGBA', (W, W), (255, 255, 255, 0)); d = ImageDraw.Draw(im)
    def ctr(t, y, sz, sx=1., stroke=0):
        fo = font(sz); b = d.textbbox((0, 0), t, font=fo, stroke_width=stroke); w, h = b[2] - b[0], b[3] - b[1]
        t2 = Image.new('RGBA', (w + 8, h + 8), (0, 0, 0, 0)); ImageDraw.Draw(t2).text((4 - b[0], 4 - b[1]), t, font=fo, fill=(250, 250, 250, 255), stroke_width=stroke, stroke_fill=(16, 26, 66, 255))
        t2 = t2.resize((int(t2.width * sx), t2.height), Image.LANCZOS); im.alpha_composite(t2, ((W - t2.width) // 2, y))
    ctr(name, 40, 190, 1.25, 0); ctr(num, 270, 720, 1.12, 16); im.save(path)
back('RO', '26', 'back_ro.png'); back('INGRID', '9', 'back_ingrid.png') ; back('BJØRN', '10', 'back_bjorn.png')
# Norwegian flag 22:16
k = 48; im = Image.new('RGB', (22 * k, 16 * k), (186, 12, 47)); d = ImageDraw.Draw(im)
d.rectangle([6 * k, 0, 10 * k - 1, 16 * k], fill='white'); d.rectangle([0, 6 * k, 22 * k, 10 * k - 1], fill='white')
d.rectangle([7 * k, 0, 9 * k - 1, 16 * k], fill=(0, 32, 91)); d.rectangle([0, 7 * k, 22 * k, 9 * k - 1], fill=(0, 32, 91)); im.save('flag.png')
