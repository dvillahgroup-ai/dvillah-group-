import {
  doc, getDoc, getDocs, setDoc, collection, query, onSnapshot
} from '../firebase-sdk.js';
import { db } from '../firebase-init.js';
import { CONTACT_PLACEHOLDERS } from '../config.js';

export const col = (name) => collection(db, name);
export const ref = (name, id) => doc(db, name, id);

export async function getOne(name, id) {
  const s = await getDoc(ref(name, id));
  return s.exists() ? { id: s.id, ...s.data() } : null;
}

export async function list(name, ...constraints) {
  const s = await getDocs(query(col(name), ...constraints));
  return s.docs.map((d) => ({ id: d.id, ...d.data() }));
}

export function watch(name, constraints, cb, onError = console.error) {
  return onSnapshot(query(col(name), ...constraints),
    (s) => cb(s.docs.map((d) => ({ id: d.id, ...d.data() }))), onError);
}

export function watchOne(name, id, cb, onError = console.error) {
  return onSnapshot(ref(name, id), (s) => cb(s.exists() ? { id: s.id, ...s.data() } : null), onError);
}

export async function getContact() {
  const c = await getOne('settings', 'contact').catch(() => null);
  return { ...CONTACT_PLACEHOLDERS, ...(c || {}) };
}

export async function getLimits() {
  const l = await getOne('settings', 'limits').catch(() => null);
  return { minDeposit: 0, minWithdrawal: 0, ...(l || {}) };
}

export const saveSetting = (id, data) => setDoc(ref('settings', id), data, { merge: true });
