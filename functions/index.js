// POLARA — Cloud Functions
// submitScore: skoru doğrulayıp oyuncunun rekorunu ve ülke sıralamasını günceller.
// deleteAccount: hesabı + verileri kalıcı siler (gizlilik politikası taahhüdü).

const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { initializeApp } = require('firebase-admin/app');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');
const { getAuth } = require('firebase-admin/auth');

initializeApp();
const db = getFirestore();

const REGION = 'europe-west1';
const MAX_SCORE = 5000000;      // tek oyunda fiziksel olarak ulaşılamaz üst sınır
const MIN_INTERVAL_MS = 15000;  // iki skor bildirimi arası en az süre

exports.submitScore = onCall({ region: REGION }, async (req) => {
  if (!req.auth) throw new HttpsError('unauthenticated', 'login required');
  const uid = req.auth.uid;
  const score = req.data && req.data.score;
  if (!Number.isInteger(score) || score <= 0 || score > MAX_SCORE) {
    throw new HttpsError('invalid-argument', 'bad score');
  }
  const ref = db.doc('players/' + uid);
  const out = await db.runTransaction(async (tx) => {
    // Firestore işlemi: TÜM okumalar yazmalardan önce yapılmalı
    const snap = await tx.get(ref);
    if (!snap.exists) throw new HttpsError('failed-precondition', 'no profile');
    const p = snap.data();
    const prevBest = p.best || 0;
    const cref = p.country ? db.doc('countries/' + p.country) : null;
    const csnap = cref ? await tx.get(cref) : null;
    const last = p.lastSubmitAt ? p.lastSubmitAt.toMillis() : 0;
    if (Date.now() - last < MIN_INTERVAL_MS) {
      return { best: prevBest }; // hız limiti: sessizce yok say
    }
    if (score <= prevBest) {
      tx.update(ref, { lastSubmitAt: FieldValue.serverTimestamp() });
      return { best: prevBest };
    }
    tx.update(ref, { best: score, lastSubmitAt: FieldValue.serverTimestamp() });
    // ülke sıralaması: ülkenin en iyi skoru + oyuncu sayısı (ilk skorda +1)
    if (cref) {
      const c = csnap && csnap.exists ? csnap.data() : { top: 0, topName: '', n: 0 };
      tx.set(cref, {
        top: Math.max(c.top || 0, score),
        topName: score > (c.top || 0) ? p.name : (c.topName || ''),
        n: (c.n || 0) + (prevBest === 0 ? 1 : 0)
      }, { merge: true });
    }
    return { best: score };
  });
  return out;
});

// POLARA 2: a night. Kept apart from the scores of the first game (best / countries), which stay as they are:
//   players/{uid}: night, km, place, nightAt      lands/{country}: top, topName, n
const MAX_NIGHT = 3000000, MAX_KM = 6000;
exports.submitNight = onCall({ region: REGION }, async (req) => {
  if (!req.auth) throw new HttpsError('unauthenticated', 'login required');
  const { score, km, place } = req.data || {};
  if (!Number.isInteger(score) || score <= 0 || score > MAX_NIGHT || !Number.isInteger(km) || km < 0 || km > MAX_KM || !Number.isInteger(place) || place < 0 || place > 7) throw new HttpsError('invalid-argument', 'bad night');
  // with every halo hit in the middle and the longest chain, a kilometre gives about 3500 points: more cannot be flown
  if (score > (km + 2) * 3600) throw new HttpsError('invalid-argument', 'impossible night');
  const ref = db.doc('players/' + req.auth.uid);
  return db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) throw new HttpsError('failed-precondition', 'no profile');
    const p = snap.data(), was = p.night || 0, cref = p.country ? db.doc('lands/' + p.country) : null, c = cref ? ((await tx.get(cref)).data() || {}) : null;
    if (score <= was || Date.now() - (p.nightAt ? p.nightAt.toMillis() : 0) < MIN_INTERVAL_MS) return { night: was };
    tx.update(ref, { night: score, km, place, nightAt: FieldValue.serverTimestamp() });
    if (cref) tx.set(cref, { top: Math.max(c.top || 0, score), topName: score > (c.top || 0) ? p.name : (c.topName || ''), n: (c.n || 0) + (was ? 0 : 1) }, { merge: true });
    return { night: score };
  });
});

// the night of the day: days/{yyyymmdd}/nights/{uid}: s, name, country. Only today (or the day just before and after, for other time zones)
exports.submitDay = onCall({ region: REGION }, async (req) => {
  if (!req.auth) throw new HttpsError('unauthenticated', 'login required');
  const { score, day } = req.data || {}, near = [-1, 0, 1].map((o) => new Date(Date.now() + o * 864e5).toISOString().slice(0, 10).replace(/-/g, ''));
  if (!Number.isInteger(score) || score <= 0 || score > MAX_NIGHT || !near.includes(day)) throw new HttpsError('invalid-argument', 'bad day');
  const p = (await db.doc('players/' + req.auth.uid).get()).data(); if (!p) throw new HttpsError('failed-precondition', 'no profile');
  const ref = db.doc(`days/${day}/nights/${req.auth.uid}`), was = ((await ref.get()).data() || {}).s || 0; if (score > was) await ref.set({ s: score, name: p.name, country: p.country || '', at: FieldValue.serverTimestamp() });
  return { s: Math.max(score, was) };
});

exports.deleteAccount = onCall({ region: REGION }, async (req) => {
  if (!req.auth) throw new HttpsError('unauthenticated', 'login required');
  const uid = req.auth.uid;
  // ülke oyuncu sayısını düş (skoru varsa)
  const ref = db.doc('players/' + uid);
  const snap = await ref.get();
  if (snap.exists) {
    const p = snap.data();
    if (p.country && (p.best || 0) > 0) {
      try { await db.doc('countries/' + p.country).update({ n: FieldValue.increment(-1) }); } catch (e) {}
    }
    if (p.country && (p.night || 0) > 0) {
      try { await db.doc('lands/' + p.country).update({ n: FieldValue.increment(-1) }); } catch (e) {}
    }
    await ref.delete();
  }
  // nights of the last days
  for (const o of [-2, -1, 0, 1]) { const d = new Date(Date.now() + o * 864e5).toISOString().slice(0, 10).replace(/-/g, ''); try { await db.doc(`days/${d}/nights/${uid}`).delete(); } catch (e) {} }
  await getAuth().deleteUser(uid);
  return { ok: true };
});
