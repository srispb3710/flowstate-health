import {
  collection, doc, getDocs, addDoc, updateDoc, deleteDoc,
  query, orderBy, onSnapshot, setDoc, getDoc
} from 'firebase/firestore';
import { db } from './firebase';

// Data model: users/{accountId}/profiles/{profileId}
//             users/{accountId}/logs/{profileId_date}
// One Google account holds the whole family's profiles for shared accountability.

const profilesCol = (acc) => collection(db, 'health', acc, 'profiles');
const profileDoc = (acc, pid) => doc(db, 'health', acc, 'profiles', pid);
const logsCol = (acc) => collection(db, 'health', acc, 'logs');
const logDoc = (acc, logId) => doc(db, 'health', acc, 'logs', logId);

// ══ PROFILES ══
export function subscribeProfiles(acc, cb) {
  const q = query(profilesCol(acc), orderBy('order', 'asc'));
  return onSnapshot(q, (snap) => cb(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
}

export async function addProfile(acc, profile) {
  return addDoc(profilesCol(acc), {
    name: profile.name,
    emoji: profile.emoji || '🙂',
    color: profile.color || '#16a34a',
    calorieTarget: profile.calorieTarget || 1600,
    goals: profile.goals || [],
    metrics: profile.metrics || [],
    favMeals: profile.favMeals || [],
    order: profile.order || 0,
    createdAt: Date.now(),
  });
}

export async function updateProfile(acc, pid, data) {
  return updateDoc(profileDoc(acc, pid), data);
}

export async function deleteProfile(acc, pid) {
  return deleteDoc(profileDoc(acc, pid));
}

// ══ DAILY LOGS ══
// logId = `${profileId}_${dateStr}`
export function subscribeDayLogs(acc, dateStr, cb) {
  // Listen to all logs; filter by date client-side (small data)
  return onSnapshot(logsCol(acc), (snap) => {
    const logs = {};
    snap.docs.forEach(d => {
      const data = d.data();
      if (data.date === dateStr) logs[data.profileId] = { id: d.id, ...data };
    });
    cb(logs);
  });
}

export function subscribeAllLogs(acc, cb) {
  return onSnapshot(logsCol(acc), (snap) => {
    cb(snap.docs.map(d => ({ id: d.id, ...d.data() })));
  });
}

export async function getDayLog(acc, profileId, dateStr) {
  const logId = `${profileId}_${dateStr}`;
  const snap = await getDoc(logDoc(acc, logId));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}

export async function saveDayLog(acc, profileId, dateStr, data) {
  const logId = `${profileId}_${dateStr}`;
  const ref = logDoc(acc, logId);
  const snap = await getDoc(ref);
  if (snap.exists()) {
    return updateDoc(ref, data);
  } else {
    return setDoc(ref, {
      profileId, date: dateStr,
      meals: [[], [], [], []], // breakfast, lunch, dinner, snack
      water: 0,
      activities: [],
      mood: null,
      metricValues: {},
      ...data,
    });
  }
}

// ══ ACCOUNT META ══
export function subscribeMeta(acc, cb) {
  const ref = doc(db, 'health', acc, 'meta', 'account');
  return onSnapshot(ref, (snap) => cb(snap.exists() ? snap.data() : null));
}

export async function updateMeta(acc, data) {
  const ref = doc(db, 'health', acc, 'meta', 'account');
  const snap = await getDoc(ref);
  if (snap.exists()) return updateDoc(ref, data);
  return setDoc(ref, { setupComplete: false, ...data });
}
