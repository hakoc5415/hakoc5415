from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance
import numpy as np
G = '/root/work/gen/'; F = lambda s, w=900: ImageFont.truetype(f'{G}archivo{w}.ttf', s); RED, NAVY, WHITE = (200, 16, 46), (0, 26, 84), (250, 250, 248)
A = Image.new('RGB', (2048, 1024), (8, 8, 10)); face = {n: Image.open(f'{G}face_{n}.png').convert('RGBA') for n in ('lars', 'ingrid', 'bjorn')}; flag = Image.open(G + 'flag.png')
def grad(w, h, a, b): t = np.linspace(0, 1, h)[:, None, None]; return Image.fromarray(np.broadcast_to(np.array(a) * (1 - t) + np.array(b) * t, (h, w, 3)).astype(np.uint8))
def txt(im, xy, s, f, fill=WHITE, anchor='mm', skew=0): ImageDraw.Draw(im).text(xy, s, font=f, fill=fill, anchor=anchor)
def fit(s, w, h, wt=900):
    z = 10
    while True:
        b = F(z + 4, wt).getbbox(s)
        if b[2] - b[0] > w or b[3] - b[1] > h: return F(z, wt)
        z += 4
def head(im, n, x, y, h): f = face[n]; f = f.resize((int(f.width * h / f.height), h), Image.LANCZOS); im.paste(f, (x, y), f)
def wave(w, h):
    f = flag.resize((w + 80, int((w + 80) * 16 / 22)), Image.LANCZOS); a = np.asarray(f).astype(float); H, W, _ = a.shape; X = np.arange(w); o = np.zeros((h, w, 3)); 
    for x in X: d = 14 * np.sin(x / 62.) + 6 * np.sin(x / 27. + 1); s = 1 + .22 * np.cos(x / 62.) + .10 * np.cos(x / 27. + 1); y = np.clip(np.arange(h) + (H - h) // 2 + d, 0, H - 1).astype(int); o[:, x] = np.clip(a[y, x + 40] * s, 0, 255)
    return Image.fromarray(o.astype(np.uint8))
P = []
im = grad(512, 256, (220, 22, 48), (130, 4, 24)); head(im, 'lars', 270, 0, 300); txt(im, (150, 134), 'RO!', fit('RO!', 260, 190)); P.append(im)
im = wave(512, 256); txt(im, (256, 128), 'HEIA NORGE', fit('HEIA NORGE', 440, 90)); P.append(im)
im = grad(512, 256, (4, 20, 74), (1, 7, 30)); txt(im, (256, 88), 'NEW YORK', fit('NEW YORK', 440, 80)); txt(im, (256, 178), 'ROWS TONIGHT', fit('ROWS TONIGHT', 440, 70), (255, 64, 74)); P.append(im)
im = grad(512, 256, (244, 244, 240), (206, 212, 226)); head(im, 'ingrid', 290, 4, 262); txt(im, (24, 92), 'PULL', fit('PULL', 250, 78), NAVY, 'lm'); txt(im, (24, 172), 'TOGETHER', fit('TOGETHER', 270, 66), RED, 'lm'); P.append(im)
im = grad(512, 256, (255, 190, 60), (236, 110, 20)); head(im, 'bjorn', 0, 0, 272); txt(im, (376, 90), 'GAME', fit('GAME', 230, 78), NAVY); txt(im, (376, 170), 'DAY', fit('DAY', 230, 86), NAVY); P.append(im)
im = grad(512, 256, (12, 12, 16), (30, 4, 10)); d = ImageDraw.Draw(im)
for i in range(7): x = 40 + i * 64; d.line([(x, 40), (x + 40, 216)], fill=(255, 60, 70) if i % 2 else WHITE, width=9); d.ellipse([x + 30, 190, x + 56, 236], fill=(255, 60, 70) if i % 2 else WHITE)
txt(im, (256, 128), 'RO  RO  RO', fit('RO  RO  RO', 470, 120)); P.append(im)
for i, p in enumerate(P): A.paste(p, ((i % 2) * 512, (i // 2) * 256))
t = grad(512, 768, (214, 18, 44), (90, 0, 18)); head(t, 'bjorn', -90, 150, 720); txt(t, (256, 86), 'RO!', fit('RO!', 420, 150)); A.paste(t, (1024, 0))
t = grad(512, 768, (20, 60, 170), (2, 10, 44)); head(t, 'ingrid', -60, 40, 700); d = ImageDraw.Draw(t); d.rectangle([0, 640, 512, 768], fill=RED); txt(t, (256, 704), 'EVERYBODY ROWS', fit('EVERYBODY ROWS', 460, 80)); A.paste(t, (1536, 0))
for i, (s, bg, fg) in enumerate([('FJORD DELI', (20, 60, 44), (255, 230, 180)), ('OSLO PIZZA', (190, 20, 30), WHITE), ('BERGEN BAGELS', (250, 210, 90), (60, 20, 10)), ('NORDLYS COFFEE', (16, 18, 24), (140, 240, 220)), ('42 TICKETS', (255, 90, 30), WHITE), ('DRAGON NOODLES', (24, 6, 10), (255, 90, 80)), ('VIK SNEAKERS', WHITE, (14, 14, 18)), ('LONGSHIP BAR', (6, 20, 60), (255, 200, 90))]):
    im = Image.new('RGB', (512, 128), bg); ImageDraw.Draw(im).rectangle([7, 7, 504, 120], outline=fg, width=4); txt(im, (256, 66), s, fit(s, 440, 70), fg); A.paste(im, (i % 4 * 512, 768 + i // 4 * 128))
A.save('/home/user/hakoc5415/rorush/assets/screens.webp', quality=88, method=6); A.save('/tmp/claude-0/s/331607995696/scratchpad/screens.png')
