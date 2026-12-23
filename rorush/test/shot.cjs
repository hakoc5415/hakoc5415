// node test/shot.cjs 'name|w|h|js that returns when the scene is set' …  (each scene in its own page, all at once)
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const BOT = require('fs').readFileSync(__dirname + '/bot.mjs', 'utf8').replace('export const makeBot', 'window.makeBot');
const OUT = process.env.OUT || __dirname;
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  await Promise.all(process.argv.slice(2).map(async (a) => {
    const [name, w, h, ...js] = a.split('|'); const p = await b.newPage({ viewport: { width: +w, height: +h }, hasTouch: true, deviceScaleFactor: +process.env.DPR || 1 }); const seen = new Set();
    p.on('console', (m) => { const s = m.text().slice(0, 700); if (/error|warn/i.test(m.type()) && !/GPU stall|ReadPixels/.test(s) && !seen.has(s)) { seen.add(s); console.log(name, s); } }); p.on('pageerror', (e) => console.log(name, 'ERR', e.message, e.stack?.slice(0, 300)));
    try { await p.goto((process.env.URL || 'http://localhost:8791/dist/index.html') + '?test'); await p.waitForFunction(() => window.RR?.ready, null, { timeout: 60000 }); await p.evaluate(BOT); const r = await p.evaluate(`(async()=>{const R=window.RR;const bot=makeBot(R.KIND);R.play=(sec,stop)=>{for(let i=0;i<sec*60;i++){const s=R.s;if(s.mode!=='run')break;if(s.run.rush){for(const b of s.run.rush.beats)if(!b.hit&&s.run.rush.t>=b.t)R.strike()}else bot(s.run);R.lite(1/60);if(stop&&stop(R.s))break}R.tick(1/60)};R.go=(sec,f)=>{for(let i=0;i<sec*30;i++){f&&f(R.s);R.lite(1/30)}R.tick(1/30)};R.lite=(d)=>{const r=R.renderer(),x=r.render;r.render=()=>{};try{R.tick(d)}finally{r.render=x}};${js.join('|')};return JSON.stringify({m:R.s.mode,s:R.s.run&&R.s.run.s|0,tris:R.s.info.triangles,calls:R.s.info.calls,x:R.x})})()`); await p.waitForTimeout(500); console.log(name, r); await p.screenshot({ path: `${OUT}/${name}.png` }); } catch (e) { console.log(name, 'FAIL', e.message.slice(0, 400)); }
    await p.close();
  })); await b.close();
})();
