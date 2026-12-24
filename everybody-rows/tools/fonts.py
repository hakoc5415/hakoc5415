# Protest Strike (assets/strike-latin*.woff2) is taken as it is from the package @fontsource/protest-strike 5.3.1
# Archivo with two sliders, weight and width, cut down to what the game uses
from fontTools.ttLib import TTFont; from fontTools.varLib.instancer import instantiateVariableFont; from fontTools import subset; import glob, os
D = glob.glob('/root/work/ext/ui/fontsource*/package/files/')[0]; O = '/home/user/hakoc5415/everybody-rows/assets/'
for n, u in (('latin', None), ('latin-ext', 'U+0100-017F,U+0218-021B,U+1E9E,U+20BA')):
    f = TTFont(D + f'archivo-{n}-wdth-normal.woff2'); o = subset.Options(); o.layout_features = ['kern', 'liga', 'tnum', 'mark', 'mkmk', 'ccmp', 'locl']; o.flavor = 'woff2'; s = subset.Subsetter(o); s.populate(unicodes=subset.parse_unicodes(u.replace('U+', '')) if u else f.getBestCmap().keys()); s.subset(f); f.flavor = None; f.save('/tmp/a.ttf'); f = instantiateVariableFont(TTFont('/tmp/a.ttf'), {'wght': (500, 900), 'wdth': (100, 125)}); f.flavor = 'woff2'; p = O + f'archivo-{n}.woff2'; f.save(p); print(p, os.path.getsize(p), len(f.getBestCmap()), [a.axisTag for a in f['fvar'].axes])
