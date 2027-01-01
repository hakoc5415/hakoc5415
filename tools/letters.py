"""Six Caps has no Turkish capitals. They are put together from its own parts: S with the hook of C, I with its dot, G with a breve of the same weight.
python tools/letters.py <six-caps.woff2> -> public/ui/name.woff2 (SIL OFL: the changed font goes by the name "Polara Name")"""
import sys, os; from fontTools.ttLib import TTFont; from fontTools.pens.ttGlyphPen import TTGlyphPen; from fontTools.pens.recordingPen import DecomposingRecordingPen; from fontTools.pens.boundsPen import BoundsPen; from fontTools.pens.transformPen import TransformPen
f = TTFont(sys.argv[1]); c = f.getBestCmap(); gs = f.getGlyphSet(); hm = f['hmtx']; B = lambda g: (lambda p: (gs[g].draw(p), p.bounds)[1])(BoundsPen(gs)); print({ch: (c.get(ord(ch)), ord(ch) in c) for ch in 'ÇCSIGŞİĞıŁ˘˙¸'}, 'units', f['head'].unitsPerEm)
def contours(g):
    p = DecomposingRecordingPen(gs); gs[g].draw(p); out, cur = [], []
    for op in p.value: cur.append(op); 
    for op in p.value: pass
    k = []; 
    for op in p.value:
        k.append(op)
        if op[0] in ('closePath', 'endPath'): out.append(k); k = []
    return out
def box(k): p = BoundsPen(None); [getattr(p, o)(*a) for o, a in k]; return p.bounds
def new(name, code, parts, width):
    p = TTGlyphPen(None)
    for k, dx, dy in parts: t = TransformPen(p, (1, 0, 0, 1, dx, dy)); [getattr(t, o)(*a) for o, a in k]
    f['glyf'][name] = p.glyph(); hm[name] = (width, int(f['glyf'][name].xMin if hasattr(f['glyf'][name], 'xMin') else 0)); f.setGlyphOrder([*f.getGlyphOrder(), name] if name not in f.getGlyphOrder() else f.getGlyphOrder())
    for t in f['cmap'].tables:
        if t.isUnicode(): t.cmap[code] = name
S, I, G, C, Cc = (c[ord(x)] for x in 'SIGCÇ'); cap = B(I)[3]; hook = [k for k in contours(Cc) if box(k)[1] < B(C)[1] - 5 and box(k)[3] < cap * .3]; hook = hook or [k for k in contours(Cc) if box(k)[1] < -5][:1]; mid = lambda g: (B(g)[0] + B(g)[2]) / 2; hx = sum((box(k)[0] + box(k)[2]) / 2 for k in hook) / len(hook)
stem = B(I)[2] - B(I)[0]; gap = stem * .55; sq = lambda x, y, w, h: [('moveTo', ((x, y),)), ('lineTo', ((x, y + h),)), ('lineTo', ((x + w, y + h),)), ('lineTo', ((x + w, y),)), ('closePath', ())]
new('Scedilla', 0x15E, [(k, 0, 0) for k in contours(S)] + [(k, mid(S) - hx, 0) for k in hook], hm[S][0]); new('Idotaccent', 0x130, [(k, 0, 0) for k in contours(I)] + [(sq(mid(I) - stem * .5, cap + gap, stem, stem * 1.05), 0, 0)], hm[I][0])
w, t, y = stem * 1.30, stem * .42, cap + gap; x = mid(G); br = [('moveTo', ((x - w, y + t * 2.3),)), ('lineTo', ((x - w + t, y + t * 2.3),)), ('qCurveTo', ((x - w + t, y + t), (x, y + t))), ('qCurveTo', ((x + w - t, y + t), (x + w - t, y + t * 2.3))), ('lineTo', ((x + w, y + t * 2.3),)), ('qCurveTo', ((x + w, y), (x, y))), ('qCurveTo', ((x - w, y), (x - w, y + t * 2.3))), ('closePath', ())]; new('Gbreve', 0x11E, [(k, 0, 0) for k in contours(G)] + [(br, 0, 0)], hm[G][0])
for n in f['name'].names:
    if n.nameID in (1, 3, 4, 6, 16): n.string = 'PolaraName' if n.nameID == 6 else 'Polara Name'
f['hhea'].ascent = max(f['hhea'].ascent, int(y + t * 2.4)); f.flavor = 'woff2'; out = os.path.join(os.path.dirname(__file__), '../public/ui/name.woff2'); f.save(out); print(os.path.getsize(out) // 1024, 'kB')
