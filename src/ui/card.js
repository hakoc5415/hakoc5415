// The postcard: a photograph of the best moment of the night, with the name of the place on it.
import { t, num, loc } from './text.js'
const deg = (v, a, b) => { const w = Math.abs(v), d = Math.floor(w), m = Math.round((w - d) * 60); return `${m === 60 ? d + 1 : d}°${String(m % 60).padStart(2, '0')}'${v < 0 ? b : a}` }
export const where = (p) => `${deg(p.lat, 'N', 'S')}  ${deg(p.lon, 'E', 'W')}`
export async function card(photo, P, score, when = new Date()) {
  await Promise.all([document.fonts.load('200px Name', P.name.toUpperCase()), document.fonts.load('600 30px Text', '0')]); const W = photo.width, H = photo.height, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), m = W * .062; g.drawImage(photo, 0, 0)
  const s = g.createLinearGradient(0, H * .62, 0, H); s.addColorStop(0, 'rgba(5,12,24,0)'); s.addColorStop(1, 'rgba(5,12,24,.72)'); g.fillStyle = s; g.fillRect(0, H * .62, W, H * .38)
  g.textBaseline = 'alphabetic'; g.fillStyle = '#f5f3ee'; let size = W * .245; g.font = `${size}px Name`; g.letterSpacing = size * .03 + 'px'; const n = P.name.toUpperCase(), wide = g.measureText(n).width, most = W - m * 2 - W * .30; if (wide > most) { size *= most / wide; g.font = `${size}px Name`; g.letterSpacing = size * .03 + 'px' } g.fillText(n, m, H - m)
  g.letterSpacing = '0px'; g.textAlign = 'right'; g.font = `600 ${W * .040}px Text`; g.fillText(num(score), W - m, H - m - W * .070); g.globalAlpha = .78; g.font = `500 ${W * .0235}px Text`; g.fillText(where(P), W - m, H - m - W * .032); g.fillText(new Intl.DateTimeFormat(loc(), { day: 'numeric', month: 'long', year: 'numeric' }).format(when), W - m, H - m)
  g.globalAlpha = 1; g.textAlign = 'left'; g.letterSpacing = W * .004 + 'px'; g.font = `${W * .060}px Name`; g.fillText('POLARA', m, m + W * .050); g.strokeStyle = 'rgba(245,243,238,.0)'; return c }
export const small = (c) => { const k = document.createElement('canvas'); k.width = 300; k.height = 375; const g = k.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, 300, 375); return k.toDataURL('image/jpeg', .78) }
export async function share(c, P) {
  const b = await new Promise((r) => c.toBlob(r, 'image/jpeg', .93)), name = `polara-${P.id}.jpg`, f = new File([b], name, { type: 'image/jpeg' })
  const cap = window.Capacitor; if (cap?.isNativePlatform?.() && cap.Plugins?.Filesystem && cap.Plugins?.Share) { const data = await new Promise((r) => { const q = new FileReader(); q.onload = () => r(String(q.result).split(',')[1]); q.readAsDataURL(b) }); const { uri } = await cap.Plugins.Filesystem.writeFile({ path: name, data, directory: 'CACHE' }); try { await cap.Plugins.Share.share({ title: 'POLARA', files: [uri] }) } catch { /* closed again */ } return 'shared' }
  if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f], title: 'POLARA' }); return 'shared' } catch (e) { if (e.name === 'AbortError') return 'shared' } }
  if (window.top !== window) return 'hold'                       // inside another page nothing may be saved by a button: the finger can
  const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); return 'saved' }
