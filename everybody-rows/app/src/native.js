// What only an app may do, as a handful of plain functions for the game (window.NATIVE). The game runs without it, too: in a browser there is none.
import { Capacitor } from '@capacitor/core'; import { App } from '@capacitor/app'; import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics'; import { Share } from '@capacitor/share'; import { Filesystem, Directory } from '@capacitor/filesystem';
import { SplashScreen } from '@capacitor/splash-screen'; import { KeepAwake } from '@capacitor-community/keep-awake';
const quiet = (p) => Promise.resolve(p).catch(() => {}), text = (file) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]); r.onerror = () => no(r.error); r.readAsDataURL(file); });
if (Capacitor.isNativePlatform()) {
  let awake = false; window.NATIVE = {
    os: Capacitor.getPlatform(), test: !!Capacitor.DEBUG,   // test: not the one from the store. Its settings tell how fast this phone draws
    /** A tap one can feel. ms: how long a phone would hum; iPhones have three strengths instead. */
    buzz(ms) { const n = Array.isArray(ms) ? Math.max(...ms) : +ms || 0; if (!n) return; if (this.os === 'android') quiet(Haptics.vibrate({ duration: Math.min(400, n) })); else if (n > 80) quiet(Haptics.notification({ type: NotificationType.Success })); else quiet(Haptics.impact({ style: n > 50 ? ImpactStyle.Heavy : n > 18 ? ImpactStyle.Medium : ImpactStyle.Light })); },
    /** The phone's own menu for sending a picture. -> false: changed his mind */
    async share(file, words) { const { uri } = await Filesystem.writeFile({ path: file.name, data: await text(file), directory: Directory.Cache }); try { await Share.share({ text: words, files: [uri] }); return true; } catch (e) { if (/cancel/i.test(e.message || '')) return false; throw e; } },
    /** While somebody rows the screen stays on. */
    awake(on) { if (on === awake) return; awake = on; quiet(on ? KeepAwake.keepAwake() : KeepAwake.allowSleep()); },
    /** The button that goes back (Android). f: true when there was something to go back from; otherwise the game is put away. */
    back(f) { App.addListener('backButton', () => { if (!f()) quiet(App.minimizeApp()); }); },
  };
// the phone's own picture of the start shows the studio's words, too: ours begin at the very same size
  const st = document.getElementById('studio'), w = st?.querySelector('svg').clientWidth; if (w) st.style.setProperty('--from', (Capacitor.getPlatform() === 'android' ? 160 : .245 * Math.max(innerWidth, innerHeight)) / w);
  // the phone's own picture of the start goes as soon as ours is painted; whatever happens, it does not stay for ever
  const shown = () => requestAnimationFrame(() => requestAnimationFrame(() => quiet(SplashScreen.hide({ fadeOutDuration: 200 })))); if (document.readyState === 'complete') shown(); else addEventListener('load', shown); setTimeout(shown, 4000);
}
