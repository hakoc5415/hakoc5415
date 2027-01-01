"""The name of the game as one drawing: strong plain letters, the O is a fox asleep with its tail round itself, the A's are mountains with snow on them.
python tools/logo.py -> public/ui/name.svg"""
import math, os
H, S = 200, 46                                     # height of the letters, thickness of a stroke
def P(x): r = 62; w = 128; return w, f'M{x} {H}V0H{x+w-r}A{r} {r} 0 0 1 {x+w-r} {2*r}H{x+S}V{H}ZM{x+S} {S-6}V{2*r-S+6}H{x+w-r-2}A{r-S+6} {r-S+6} 0 0 0 {x+w-r-2} {S-6}Z'
def R(x): r = 62; w = 136; return w, f'M{x} {H}V0H{x+w-8-r}A{r} {r} 0 0 1 {x+w-8-r+18} {2*r-2.6}L{x+w} {H}H{x+w-S-6}L{x+62} {2*r}H{x+S}V{H}ZM{x+S} {S-6}V{2*r-S+6}H{x+w-8-r-2}A{r-S+6} {r-S+6} 0 0 0 {x+w-8-r-2} {S-6}Z'
def L(x): w = 104; return w, f'M{x} 0H{x+S}V{H-S+4}H{x+w}V{H}H{x}Z'
def A(x):                                          # a peak: snow above, rock below, the line between them as the snow lies
    w = 182; c = x + w / 2; a = w / 2; top = -6; f = lambda y: (y - top) / (H - top) * a        # half the width at height y
    y0, y1, y2 = 104, 80, 118; zig = [(c - f(y0), y0), (c - f(y0) * .52, y1 + 6), (c - f(y0) * .18, y2 + 6), (c + f(y0) * .22, y1 + 12), (c + f(y0) * .56, y2 - 4), (c + f(y1 + 14), y1 + 14)]
    snow = f'M{c} {top}L' + ' '.join(f'{p[0]:.1f} {p[1]:.1f}' for p in zig) + 'Z'; gap = 9
    rock = f'M{c - f(y0 + gap):.1f} {y0 + gap}L' + ' '.join(f'{p[0]:.1f} {p[1] + gap:.1f}' for p in zig[1:-1]) + f' {c + f(y1 + 14 + gap):.1f} {y1 + 14 + gap}L{x + w} {H}H{x + w - 56}L{c} {H - 48}L{x + 56} {H}H{x}Z'
    return w, snow, rock
def fox(cx, cy, k=1.):
    R0 = 106; t = lambda a, r: (r * math.cos(math.radians(a)), r * math.sin(math.radians(a)))
    # the body: a ring from the neck over the back, and its end is the tail that lies under the chin
    a0, a1, n = 168, 494, 90; out, inn = [], []
    for i in range(n + 1):
        u = i / n; a = a0 + (a1 - a0) * u; b = max(0, (u - .60) / .40); ro = R0 - 26 * max(0, (u - .86) / .14) ** 2; ri = 44 - 9 * math.sin(math.pi * min(1, b * 1.25)) + 36 * max(0, (u - .78) / .22) ** 2.1; out.append(t(a, ro)); inn.append(t(a, ri))
    pt = lambda L: ' '.join(f'{x:.1f} {y:.1f}' for x, y in L); body = 'M' + pt(out) + 'L' + pt(inn[::-1]) + 'Z'; c = int(n * .665)
    zig = [t(a0 + (a1 - a0) * u, r) for u, r in ((.695, 90), (.655, 78), (.70, 64), (.66, 52), (.69, 44))]; tip = 'M' + pt(out[c:]) + 'L' + pt(inn[c + 2:][::-1]) + 'L' + pt(zig[::-1]) + 'Z'
    head = 'M-48-26L-43-80C-42-86-36-87-33-82L-14-56C-5-59 5-59 14-56L33-82C36-87 42-86 43-80L48-26C48-4 25 22 7 36Q0 41-7 36C-25 22-48-4-48-26Z'; T = 'translate(-60 40) rotate(27) scale(1.0)'
    return f'''<g transform="translate({cx} {cy}) scale({k})"><mask id="cut" maskUnits="userSpaceOnUse" x="-130" y="-130" width="260" height="260"><path d="M-130-130h260v260h-260z" fill="#fff"/><path transform="{T}" d="{head}" fill="#000" stroke="#000" stroke-width="15" stroke-linejoin="round"/></mask><g mask="url(#cut)"><path d="{body}" fill="url(#fur)"/><path d="{tip}" fill="#fff4e6"/></g><g transform="{T}"><path d="{head}" fill="url(#face)"/><path d="M-48-22C-34-22-14-8 0 39Q-4 39-7 36C-25 22-48-2-48-22ZM48-22C34-22 14-8 0 39Q4 39 7 36C25 22 48-2 48-22Z" fill="#fff4e6"/><path d="M-38-69L-40-45L-23-51ZM38-69L40-45L23-51Z" fill="#5a1c0a"/><path d="M-33-12q9 8 18 1M33-12q-9 8-18 1" fill="none" stroke="#2a0f08" stroke-width="5.5" stroke-linecap="round"/><ellipse cx="0" cy="34" rx="7.5" ry="6" fill="#2a0f08"/></g></g>'''
x, out, snow, rock, G = 0, [], [], [], 20
w, d = P(x); out.append(d); x += w + 11
O = 212; ox = x + O / 2; x += O + 16
w, d = L(x); out.append(d); x += w + 4
w, s, r = A(x); snow.append(s); rock.append(r); x += w + 14
w, d = R(x); out.append(d); x += w + 6
w, s, r = A(x); snow.append(s); rock.append(r); x += w
svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -12 {x + 8:.0f} 224" role="img" aria-label="POLARA"><defs><linearGradient id="fur" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffa24a"/><stop offset="1" stop-color="#f0641c"/></linearGradient><linearGradient id="face" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffab55"/><stop offset="1" stop-color="#f26a20"/></linearGradient></defs><path fill="#f7f8fa" fill-rule="evenodd" d="{''.join(out)}{''.join(snow)}"/><path fill="#a9bdd6" d="{''.join(rock)}"/>{fox(ox, 100)}</svg>'''
open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../public/ui/name.svg'), 'w').write(svg); print(len(svg), x)
