import { doc, collection, serverTimestamp } from '../firebase-sdk.js';
import { db, auth } from '../firebase-init.js';

export function auditEntry(action, targetType, targetId, details = {}) {
  const u = auth.currentUser;
  const r = doc(collection(db, 'auditLogs'));
  return [r, {
    action, targetType, targetId: targetId || null,
    details,
    actorUid: u.uid,
    actorEmail: u.email.toLowerCase(),
    createdAt: serverTimestamp()
  }];
}

export function addAudit(batch, action, targetType, targetId, details) {
  const [r, d] = auditEntry(action, targetType, targetId, details);
  batch.set(r, d);
}
