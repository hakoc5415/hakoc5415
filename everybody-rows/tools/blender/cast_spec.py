import mh; M, X = mh.M, mh.X
OLD_M = {M + 'caucasian-male-old': .55, M + 'caucasian-male-young': .45, M + 'universal-male-old-averagemuscle-averageweight': .5, M + 'universal-male-young-averagemuscle-averageweight': .5, X + 'mouth-corner-puller': .25, X + 'mouth-part-later': .1}
MID_F = {M + 'caucasian-female-old': .35, M + 'caucasian-female-young': .65, M + 'universal-female-young-averagemuscle-averageweight': .7, M + 'universal-female-old-averagemuscle-averageweight': .3, X + 'mouth-corner-puller': .35}
KING = {M + 'caucasian-male-old': .85, M + 'caucasian-male-young': .15, M + 'universal-male-old-averagemuscle-averageweight': .6, M + 'universal-male-old-averagemuscle-maxweight': .4, X + 'mouth-corner-puller': .5, X + 'mouth-part-later': .2, X + 'eye-left-slit': .2, X + 'eye-right-slit': .2}
VIK = {M + 'caucasian-male-young': .55, M + 'caucasian-male-old': .45, M + 'universal-male-young-maxmuscle-averageweight': .7, M + 'universal-male-young-averagemuscle-maxweight': .3, X + 'mouth-corner-puller': .2}
ODIN = {M + 'caucasian-male-old': 1., M + 'universal-male-old-averagemuscle-averageweight': .35, M + 'universal-male-young-maxmuscle-averageweight': .65}
PLAYER = {M + 'caucasian-male-young': 1., M + 'universal-male-young-maxmuscle-averageweight': .5, M + 'universal-male-young-averagemuscle-averageweight': .5, X + 'mouth-corner-puller': .2}
SPEC = dict(player=(PLAYER, 1.84), mpm=(OLD_M, 1.81), mpw=(MID_F, 1.68), king=(KING, 1.80), viking=(VIK, 1.88), odin=(ODIN, 1.98))
