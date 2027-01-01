// What only the app from the store can do. In a browser none of this is loaded.
import { Capacitor } from '@capacitor/core'; import { App } from '@capacitor/app'; import { Haptics, ImpactStyle } from '@capacitor/haptics'; import { Share } from '@capacitor/share'; import { Filesystem, Directory } from '@capacitor/filesystem'; import { SplashScreen } from '@capacitor/splash-screen'; import { KeepAwake } from '@capacitor-community/keep-awake'
const quiet = (p) => Promise.resolve(p).catch(() => {}), android = Capacitor.getPlatform() === 'android'; let awake = false
const words = (blob) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = () => no(r.error); r.readAsDataURL(blob) })
export const native = {
  /** a knock one can feel; iPhones have three strengths instead of a length */
  buzz(ms) { const n = Array.isArray(ms) ? Math.max(...ms.filter((_, i) => i % 2 === 0)) : +ms || 0; if (!n) return; if (android) quiet(Haptics.vibrate({ duration: Math.min(120, Math.max(8, n)) })); else quiet(Haptics.impact({ style: n > 40 ? ImpactStyle.Heavy : n > 16 ? ImpactStyle.Medium : ImpactStyle.Light })) },
  /** the phone's own menu for sending a picture; false: they thought better of it */
  async share(file, text) { const { uri } = await Filesystem.writeFile({ path: file.name, data: await words(file), directory: Directory.Cache }); try { await Share.share({ text, files: [uri] }); return true } catch (e) { if (/cancel/i.test(e.message || '')) return false; throw e } },
  /** during a run the screen stays on */
  awake(on) { if (on === awake) return; awake = on; quiet(on ? KeepAwake.keepAwake() : KeepAwake.allowSleep()) },
  /** the button that goes back; f says whether there was something to go back from, otherwise the game is put away */
  back(f) { App.addListener('backButton', () => { if (!f()) quiet(App.minimizeApp()) }) } }
/** the phone's own first picture goes as soon as ours is painted */
requestAnimationFrame(() => requestAnimationFrame(() => { quiet(SplashScreen.hide({ fadeOutDuration: 180 })); window.sign?.() }))
