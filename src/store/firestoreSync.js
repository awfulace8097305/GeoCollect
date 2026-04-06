import { doc, getDoc, setDoc, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';

const SAVE_FIELDS = [
  'coins', 'inventory', 'colorMap', 'level', 'levelPoints',
  'geopassCredits', 'geopassTier', 'geopassPlusActive', 'geopassClaimed',
  'exchangeTokens', 'wildcards', 'quizCategory', 'quizDifficulty',
  'packAlgo', 'mapRegion',
];

let unsubSnapshot = null;
let saveTimeout = null;

function userDocRef(uid) {
  return doc(db, 'players', uid);
}

/** Load user data from Firestore. Returns null for new users. */
export async function loadUserData(uid) {
  const snap = await getDoc(userDocRef(uid));
  return snap.exists() ? snap.data() : null;
}

/** Save current store state to Firestore (debounced). */
export function saveUserData(uid, state) {
  if (saveTimeout) clearTimeout(saveTimeout);
  saveTimeout = setTimeout(() => {
    const data = {};
    for (const key of SAVE_FIELDS) {
      if (state[key] !== undefined) data[key] = state[key];
    }
    data.lastSaved = Date.now();
    setDoc(userDocRef(uid), data, { merge: true }).catch(console.error);
  }, 1000);
}

/** Subscribe to realtime updates (for multi-tab sync). Returns unsubscribe fn. */
export function subscribeUserData(uid, onData) {
  if (unsubSnapshot) unsubSnapshot();
  unsubSnapshot = onSnapshot(userDocRef(uid), (snap) => {
    if (snap.exists()) onData(snap.data());
  });
  return () => {
    if (unsubSnapshot) { unsubSnapshot(); unsubSnapshot = null; }
  };
}

/** Force immediate save. */
export async function saveUserDataNow(uid, state) {
  if (saveTimeout) clearTimeout(saveTimeout);
  const data = {};
  for (const key of SAVE_FIELDS) {
    if (state[key] !== undefined) data[key] = state[key];
  }
  data.lastSaved = Date.now();
  await setDoc(userDocRef(uid), data, { merge: true });
}
