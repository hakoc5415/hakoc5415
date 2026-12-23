// npm run v2:music  — needs ffmpeg and Playwright's Chromium.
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
const jobs = [['fjord', 'renderSong(Synth.SONGS.fjord)', 2, 0.5], ['stadium', 'renderSong(Synth.SONGS.stadium)', 2, 0.5], ['drum', 'renderDrum()', 1, 0], ['choir', 'renderChoir()', 1, 0]];
const only = process.argv.slice(2);
const browser = await pw.chromium.launch({ executablePath: process.env.CHROMIUM || undefined }); // set CHROMIUM to use an installed browser
await Promise.all(jobs.filter(([n]) => !only.length || only.includes(n)).map(async ([name, call, ch, lead]) => {
  const page = await browser.newPage(); await page.addScriptTag({ content: js });
  const b64 = await page.evaluate(async ([call, ch, lead]) => {
    const b = await eval('Synth.' + call), pad = Math.round(lead * 44100), n = b.length + pad, pcm = new Int16Array(n * ch);
    let peak = 0; for (let c = 0; c < ch; c++) for (const v of b.getChannelData(c)) peak = Math.max(peak, Math.abs(v));
    const k = 30000 / peak; // normalise so nothing clips
    for (let c = 0; c < ch; c++) { const d = b.getChannelData(c); for (let i = 0; i < b.length; i++) pcm[(i + pad) * ch + c] = d[i] * k; }
    if (lead) for (let i = 0; i < 40; i++) for (let c = 0; c < ch; c++) pcm[(4410 + i) * ch + c] = 30000 * (i % 20 < 10 ? 1 : -1);
    const u = new Uint8Array(pcm.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768));
    return btoa(s);
  }, [call, ch, lead]);
  const raw = out + name + '.raw'; writeFileSync(raw, Buffer.from(b64, 'base64'));
  const input = ['-loglevel', 'error', '-y', '-f', 's16le', '-ar', '44100', '-ac', String(ch), '-i', raw];
  execFileSync('ffmpeg', lead ? [...input, '-b:a', '128k', out + name + '.mp3'] : [...input, ...(name === 'choir' ? ['-ar', '22050'] : []), out + name + '.wav']);
  rmSync(raw); console.log('rendered', name);
}));
await browser.close();
