import { doc, collection, writeBatch, serverTimestamp, getDoc } from '../firebase-sdk.js';
import { db, auth } from '../firebase-init.js';
import { addAudit } from '../data/audit.js';
import { list } from '../data/repo.js';

export const D = (n, id) => doc(db, n, id);

export function notifyBatch(batch, uid, title, body) {
  batch.set(doc(collection(db, 'notifications')), { uid, title, body, read: false, createdAt: serverTimestamp() });
}

// Status decision on a member request (transfers, airtime). Rules restrict which fields change.
export async function decide(coll, id, decision, { note = '', withNote = true, title, body, action } = {}) {
  const r = D(coll, id);
  const snap = await getDoc(r);
  if (!snap.exists()) throw new Error('Record not found.');
  const d = snap.data(); const u = auth.currentUser;
  const patch = { status: decision, reviewedBy: u.uid, reviewedByEmail: u.email.toLowerCase(), reviewedAt: serverTimestamp() };
  if (withNote) patch.reviewNote = note;
  const b = writeBatch(db);
  b.update(r, patch);
  if (d.uid && title) notifyBatch(b, d.uid, title, body || '');
  addAudit(b, action || `${coll}.${decision}`, coll, id, { amount: d.amount ?? null, uid: d.uid ?? null });
  await b.commit();
}

// Generic admin write + audit entry in one atomic batch.
export async function adminWrite(coll, id, data, action, details = {}, { merge = false, create = false, notify = null } = {}) {
  const r = id ? D(coll, id) : doc(collection(db, coll));
  const b = writeBatch(db);
  if (create || merge) b.set(r, data, merge ? { merge: true } : {}); else b.update(r, data);
  if (notify?.uid) notifyBatch(b, notify.uid, notify.title, notify.body || '');
  addAudit(b, action, coll, r.id, details);
  await b.commit();
  return r.id;
}

export const userMap = async () => Object.fromEntries((await list('users')).map((u) => [u.id, u]));
export const stamp = () => serverTimestamp();
