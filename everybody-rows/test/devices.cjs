// Does pressing Start really start the RO on every kind of phone? Each case is a page with a different sound system.
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const CASES = {
  'phone 48 kHz': () => { const A = window.AudioContext; window.AudioContext = class extends A { constructor(o) { super({ ...o, sampleRate: 48000 }); } }; },
  'computer 44.1 kHz': () => { const A = window.AudioContext; window.AudioContext = class extends A { constructor(o) { super({ ...o, sampleRate: 44100 }); } }; },
  'bluetooth 24 kHz': () => { const A = window.AudioContext; window.AudioContext = class extends A { constructor(o) { super({ ...o, sampleRate: 24000 }); } }; },
  'no sound at all': () => { delete window.AudioContext; delete window.webkitAudioContext; window.AudioContext = undefined; },
  'sound refused': () => { window.AudioContext = class { constructor() { throw new Error('refused'); } }; },
  'sound never wakes': () => { const A = window.AudioContext; window.AudioContext = class extends A { get state() { return 'suspended'; } resume() { return new Promise(() => {}); } get currentTime() { return 0; } }; },
  'clock stands still': () => { const A = window.AudioContext; window.AudioContext = class extends A { get currentTime() { return 0; } }; },
  'files cannot be decoded': () => { const O = window.OfflineAudioContext; window.OfflineAudioContext = class extends O { decodeAudioData(b, ok, no) { no(new Error('bad')); return Promise.resolve(); } }; },
  'private mode': () => { Object.defineProperty(window, 'localStorage', { get() { throw new Error('denied'); } }); },
};
(async () => { const b = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); let failed = 0; const only = process.argv[2];
  const one = async ([name, fake]) => { const p = await b.newPage({ viewport: { width: 200, height: 400 }, hasTouch: true }); const bad = []; p.on('pageerror', (e) => bad.push(e.message + ' ' + (e.stack || '').split('\n')[1])); p.on('console', (m) => m.type() === 'error' && bad.push(m.text().slice(0, 140))); await p.addInitScript(fake); await p.goto((process.env.URL || 'http://localhost:8791/dist/index.html') + '?test=live'); let r = {}; try { await p.waitForFunction(() => window.RR?.ready, null, { timeout: 30000 }); await p.evaluate(() => { RR.renderer().render = () => {}; document.getElementById('go').click(); }); await p.waitForTimeout(6500); r = await p.evaluate(() => ({ screen: document.body.dataset.screen, t: +RR.s.run.t.toFixed(1), wave: RR.s.run.stat.wave, k: RR.s.run.k })); } catch (e) { bad.push(e.message.slice(0, 120)); } const ok = r.screen === 'run' && r.t > 4.5 && !bad.length; if (!ok) failed++; console.log(ok ? 'ok  ' : 'FAIL', name.padEnd(26), JSON.stringify(r), bad.slice(0, 2).join(' | ')); await p.close(); };
  const L = Object.entries(CASES).filter(([n]) => !only || n.includes(only)); for (let i = 0; i < L.length; i += 3) await Promise.all(L.slice(i, i + 3).map(one)); await b.close(); process.exitCode = failed ? 1 : 0; })();
