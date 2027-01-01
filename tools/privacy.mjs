// node tools/privacy.mjs : the texts of the public page privacy.html, taken from the game (src/ui/legal.js), so that both always say the same
import fs from 'fs'; import { OLD } from '../src/ui/legal.js'
const f = new URL('../public/privacy.js', import.meta.url), window = {}; new Function('window', fs.readFileSync(f, 'utf8'))(window); const I = window.POLARA_I18N, hold = I.S; let n = 0
for (const k of Object.keys(I)) if (k.startsWith('priv')) delete I[k]
for (const k in OLD) if (k.startsWith('priv')) { hold[k] = OLD[k]; n++ }
fs.writeFileSync(f, '// Texts of privacy.html, the same as in the game (src/ui/legal.js); written by tools/privacy.mjs. Order: tr, en, no, fr, es, it.\nwindow.POLARA_I18N = ' + JSON.stringify(I, null, 1) + '\n'); console.log(n, 'texts')
