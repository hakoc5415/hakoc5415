// Accounts and rankings (Firebase Auth, Firestore, Cloud Functions). Nothing of it is loaded before somebody needs it.
// The nights of this game are kept apart from the scores of the first POLARA: field "night" of a player, collection "lands".

import { FIREBASE_CONFIG, FIREBASE_EMULATOR } from './firebase-config.js';

// a name: 3 to 20 letters, digits, _ or - (it becomes the first half of an address that is never shown)
export const USERNAME_RE = /^[a-zA-Z0-9_-]{3,20}$/;
const EMAIL_DOMAIN = 'polara.users';

let _init = null;
let fb = null; // { auth, db, fns, mods: {...} }

export function isOnline() { return !!FIREBASE_CONFIG; }

async function ensureInit() {
  if (!FIREBASE_CONFIG) throw new Error('offline');
  if (_init) return _init;
  _init = (async () => {
    const [appM, authM, fsM, fnM] = await Promise.all([
      import('firebase/app'),
      import('firebase/auth'),
      import('firebase/firestore'),
      import('firebase/functions')
    ]);
    const app = appM.initializeApp(FIREBASE_CONFIG);
    const auth = authM.getAuth(app);
    const db = fsM.getFirestore(app);
    const fns = fnM.getFunctions(app, 'europe-west1');
    if (FIREBASE_EMULATOR) {
      authM.connectAuthEmulator(auth, 'http://localhost:9099', { disableWarnings: true });
      fsM.connectFirestoreEmulator(db, 'localhost', 8080);
      fnM.connectFunctionsEmulator(fns, 'localhost', 5001);
    }
    fb = { auth, db, fns, authM, fsM, fnM };
    return fb;
  })();
  return _init;
}

function userEmail(name) { return name.toLowerCase() + '@' + EMAIL_DOMAIN; }

// what went wrong, as a key of ui/legal.js
function mapErr(e) {
  const c = (e && e.code) || '';
  if (c.includes('email-already-in-use')) return 'errTaken';
  if (c.includes('user-not-found')) return 'errNoUser';
  if (c.includes('wrong-password') || c.includes('invalid-credential') || c.includes('invalid-login-credentials')) return 'errBadPass';
  if (c.includes('weak-password')) return 'errShortPass';
  if (c.includes('too-many-requests')) return 'errNet';
  return 'errNet';
}

// whoever is still signed in, or null
export async function restoreSession() {
  const { auth, db, fsM, authM } = await ensureInit();
  const user = await new Promise((resolve) => {
    const un = authM.onAuthStateChanged(auth, (u) => { un(); resolve(u); });
  });
  if (!user) return null;
  try {
    const snap = await fsM.getDoc(fsM.doc(db, 'players', user.uid));
    if (!snap.exists()) return null;
    const d = snap.data();
    return { name: d.name, country: d.country, avatar: d.avatar || 0, best: d.best || 0, uid: user.uid };
  } catch (e) { return null; }
}

export async function register(name, pass, country, avatar) {
  if (!USERNAME_RE.test(name)) throw { key: 'errUserFormat' };
  const { auth, db, fsM, authM } = await ensureInit();
  let cred;
  try {
    cred = await authM.createUserWithEmailAndPassword(auth, userEmail(name), pass);
  } catch (e) { throw { key: mapErr(e) }; }
  const profile = { name, nameLower: name.toLowerCase(), country, avatar: avatar || 0, best: 0, createdAt: fsM.serverTimestamp() };
  try {
    await fsM.setDoc(fsM.doc(db, 'players', cred.user.uid), profile);
  } catch (e) { throw { key: 'errNet' }; }
  return { name, country, avatar: avatar || 0, best: 0, uid: cred.user.uid };
}

export async function login(name, pass) {
  if (!USERNAME_RE.test(name)) throw { key: 'errNoUser' };
  const { auth, db, fsM, authM } = await ensureInit();
  let cred;
  try {
    cred = await authM.signInWithEmailAndPassword(auth, userEmail(name), pass);
  } catch (e) { throw { key: mapErr(e) }; }
  try {
    const snap = await fsM.getDoc(fsM.doc(db, 'players', cred.user.uid));
    const d = snap.exists() ? snap.data() : { name, country: '', avatar: 0, best: 0 };
    return { name: d.name || name, country: d.country || '', avatar: d.avatar || 0, best: d.best || 0, uid: cred.user.uid };
  } catch (e) { throw { key: 'errNet' }; }
}

export async function logout() {
  if (!FIREBASE_CONFIG || !fb) return;
  try { await fb.authM.signOut(fb.auth); } catch (e) {}
}

/** the best night goes to the server, which checks it */
export async function submitNight(score, km, place) {
  const { fns, fnM } = await ensureInit()
  return (await fnM.httpsCallable(fns, 'submitNight')({ score, km, place })).data }

/** the night of the day: everybody flies the same one */
export async function submitDay(score, day) { const { fns, fnM } = await ensureInit(); return (await fnM.httpsCallable(fns, 'submitDay')({ score, day })).data }
export const fetchDay = async (day) => (await top('days/' + day + '/nights', 's')).map((v) => ({ uid: v.id, name: v.name, country: v.country, s: v.s }))

const top = async (name, field) => { const { db, fsM } = await ensureInit(); const s = await fsM.getDocsFromServer(fsM.query(fsM.collection(db, name), fsM.orderBy(field, 'desc'), fsM.limit(100))); const r = []; s.forEach((d) => r.push({ id: d.id, ...d.data() })); return r }
export const fetchNights = async () => (await top('players', 'night')).filter((v) => v.night > 0).map((v) => ({ uid: v.id, name: v.name, country: v.country, s: v.night, km: v.km || 0 }))
export const fetchLands = async () => (await top('lands', 'top')).map((v) => ({ country: v.id, s: v.top || 0, n: v.n || 0 }))

/** the account and everything that belongs to it are deleted for good */
export async function deleteAccount() {
  const { fns, fnM } = await ensureInit();
  const call = fnM.httpsCallable(fns, 'deleteAccount');
  await call({});
  await logout();
}
