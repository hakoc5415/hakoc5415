// node tools/render-audio.mjs  — needs ffmpeg and Playwright's Chromium.
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { writeFileSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const here = fileURLToPath(new URL('.', import.meta.url)), out = here + '../assets/';
const require = createRequire(import.meta.url);
const pw = require('playwright');
const js = (await build({ entryPoints: [here + 'synth.js'], bundle: true, format: 'iife', globalName: 'Synth', write: false })).outputFiles[0].text;

// MP3 decoders pad the start differently on every phone. A click at 0.1 s lets
// the game find the true start; the song itself begins at 0.5 s.
const jobs = Array.from({ length: 23 }, (_, i) => ['song/w' + i, `renderSong(Synth.SONGS.w${i})`, 2, 0.5]);
const only = process.argv.slice(2).map((q) => 'song/' + q);
const browser = await pw.chromium.launch({ executablePath: process.env.CHROMIUM || undefined }); // set CHROMIUM to use an installed browser
const todo = jobs.filter(([n]) => !only.length || only.includes(n)); const work = async () => { for (let j; (j = todo.shift());) await one(j); };
const one = async ([name, call, ch, lead]) => {
  const page = await browser.newPage(); await page.addScriptTag({ content: js });
  const b64 = await page.evaluate(async ([call, ch, lead]) => {
    const b = await eval('Synth.' + call), pad = Math.round(lead * 44100), n = b.length + pad, pcm = new Int16Array(n * ch);
    // all pieces equally loud where a phone can play (300 to 4000 Hz); the few highest peaks are rounded off
    const band = async () => { const O = new OfflineAudioContext(1, b.length, 44100), q = O.createBufferSource(), h = O.createBiquadFilter(), l = O.createBiquadFilter(); q.buffer = b; h.type = 'highpass'; h.frequency.value = 300; l.type = 'lowpass'; l.frequency.value = 4000; q.connect(h); h.connect(l); l.connect(O.destination); q.start(); const d = (await O.startRendering()).getChannelData(0); let e = 0; const m = Math.floor(d.length * .75); for (let i = 0; i < m; i++) e += d[i] * d[i]; return Math.sqrt(e / m); };
    const G = .085 / await band(), soft = (v) => { v *= G; const a = Math.abs(v); return Math.sign(v) * (a < .6 ? a : .6 + .33 * Math.tanh((a - .6) / .33)); }, k = 32000;
    for (let c = 0; c < ch; c++) { const d = b.getChannelData(c); for (let i = 0; i < b.length; i++) pcm[(i + pad) * ch + c] = soft(d[i]) * k; }
    if (lead) for (let i = 0; i < 40; i++) for (let c = 0; c < ch; c++) pcm[(4410 + i) * ch + c] = 30000 * (i % 20 < 10 ? 1 : -1);
    const u = new Uint8Array(pcm.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768));
    return btoa(s);
  }, [call, ch, lead]);
  const raw = out + name + '.raw'; writeFileSync(raw, Buffer.from(b64, 'base64'));
  const input = ['-loglevel', 'error', '-y', '-f', 's16le', '-ar', '44100', '-ac', String(ch), '-i', raw];
  execFileSync('ffmpeg', lead ? [...input, '-b:a', '96k', out + name + '.mp3'] : [...input, ...(name === 'choir' ? ['-ar', '22050'] : []), out + name + '.wav']);
  rmSync(raw); await page.close(); console.log('rendered', name);
};
await Promise.all([work(), work(), work()]);
await browser.close();
