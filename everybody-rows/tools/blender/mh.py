"""MakeHuman (CC0) body data -> numpy: shaped mesh, reduced 22-bone skeleton, weights."""
import json, os, numpy as np
D = os.path.expanduser('~/work/mh/makehuman/data/')
S = .1  # decimetres -> metres

def load_obj(p):
    V, T, F, G = [], [], [], []
    g = ''
    for l in open(p):
        if l.startswith('v '): V.append([float(x) for x in l.split()[1:4]])
        elif l.startswith('vt '): T.append([float(x) for x in l.split()[1:3]])
        elif l.startswith('g '): g = l[2:].strip()
        elif l.startswith('f '):
            a = [t.split('/') for t in l.split()[1:]]
            F.append(([int(t[0]) - 1 for t in a], [int(t[1]) - 1 if len(t) > 1 and t[1] else 0 for t in a])); G.append(g)
    return np.array(V), np.array(T), F, G

BASE_V, BASE_T, BASE_F, BASE_G = load_obj(D + '3dobjs/base.obj')
RIG = json.load(open(D + 'rigs/default.mhskel'))
W = json.load(open(D + 'rigs/default_weights.mhw'))['weights']

def target(V, name, k=1.):
    a = np.loadtxt(D + 'targets/' + name + '.target', comments=['#'], usecols=(0, 1, 2, 3))
    V[a[:, 0].astype(int)] += k * a[:, 1:4]

BONES = ['hips', 'spine', 'chest', 'neck', 'head',
         'clavL', 'armL', 'foreL', 'handL', 'clavR', 'armR', 'foreR', 'handR',
         'thighL', 'shinL', 'footL', 'toeL', 'thighR', 'shinR', 'footR', 'toeR']
PARENT = [-1, 0, 1, 2, 3, 2, 5, 6, 7, 2, 9, 10, 11, 0, 13, 14, 15, 0, 17, 18, 19]
# head joint of every reduced bone = head of this MakeHuman bone
HEADS = dict(hips='root', spine='spine04', chest='spine02', neck='neck01', head='head',
  clavL='clavicle.L', armL='upperarm01.L', foreL='lowerarm01.L', handL='wrist.L',
  clavR='clavicle.R', armR='upperarm01.R', foreR='lowerarm01.R', handR='wrist.R',
  thighL='upperleg01.L', shinL='lowerleg01.L', footL='foot.L', toeL='toe2-1.L',
  thighR='upperleg01.R', shinR='lowerleg01.R', footR='foot.R', toeR='toe2-1.R')

def reduce_bone(b):
    s = b[-1] if b[-2:] in ('.L', '.R') else ''
    n = b[:-2] if s else b
    if n in ('root', 'pelvis'): return 'hips'
    if n in ('spine05', 'spine04'): return 'spine' if n == 'spine04' else 'hips'
    if n == 'spine03': return 'spine'
    if n in ('spine02', 'spine01', 'breast'): return 'chest'
    if n.startswith('neck'): return 'neck'
    if n in ('clavicle', 'shoulder01'): return 'clav' + s
    if n.startswith('upperarm'): return 'arm' + s
    if n.startswith('lowerarm'): return 'fore' + s
    if n == 'wrist' or n.startswith('finger') or n.startswith('metacarpal'): return 'hand' + s
    if n.startswith('upperleg'): return 'thigh' + s
    if n.startswith('lowerleg'): return 'shin' + s
    if n == 'foot': return 'foot' + s
    if n.startswith('toe') : return 'toe' + s
    return 'head'

def body(spec, height=1.8):
    V = BASE_V.copy()
    for n, k in spec.items(): target(V, n, k)
    foot = V[:13380, 1].min()
    J = {}
    for b, i in RIG['joints'].items(): J[b] = V[i].mean(0)
    heads = np.array([J[RIG['bones'][HEADS[b]]['head']] for b in BONES])
    tails = {b: J[RIG['bones'][b]['tail']] for b in RIG['bones']}
    w = np.zeros((len(V), len(BONES)))
    for b, l in W.items():
        k = BONES.index(reduce_bone(b))
        for i, x in l: w[i, k] += x
    s = w.sum(1, keepdims=True); w = np.where(s > 0, w / np.maximum(s, 1e-9), 0)
    off = np.array([0, foot, 0])
    fingers = {b: ((J[RIG['bones'][b]['head']] - off) * S, (J[RIG['bones'][b]['tail']] - off) * S) for b in RIG['bones'] if b.startswith('finger')}
    k = height / ((V[:13380, 1].max() - foot) * S)
    return (V - off) * S * k, (heads - off) * S * k, w, {b: (p * k, q * k) for b, (p, q) in fingers.items()}, {b: (p - off) * S * k for b, p in J.items()}

M = 'macrodetails/'
X = 'expression/units/caucasian/'
SMILE = {X + 'mouth-corner-puller': .75, X + 'mouth-part-later': .45, X + 'mouth-open': .10, X + 'eye-left-slit': .35, X + 'eye-right-slit': .35, X + 'eyebrows-left-up': .1, X + 'eyebrows-right-up': .1}
LARS = {**SMILE, M + 'caucasian-male-young': 1, M + 'universal-male-young-averagemuscle-averageweight': .6, M + 'universal-male-young-maxmuscle-averageweight': .4,
        M + 'height/male-young-averagemuscle-averageweight-maxheight': .25}
INGRID = {**SMILE, M + 'caucasian-female-young': 1, M + 'universal-female-young-averagemuscle-minweight': .25, M + 'universal-female-young-maxmuscle-averageweight': .35, M + 'height/female-young-averagemuscle-averageweight-maxheight': .3}
BJORN = {**SMILE, M + 'caucasian-male-young': .7, M + 'caucasian-male-old': .3, M + 'universal-male-young-averagemuscle-maxweight': .55, M + 'universal-male-young-maxmuscle-averageweight': .45,
         M + 'height/male-young-averagemuscle-averageweight-maxheight': .45}
