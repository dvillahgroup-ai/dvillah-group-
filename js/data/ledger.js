import {
  doc, collection, getDoc, setDoc, writeBatch, serverTimestamp, increment
} from '../firebase-sdk.js';
import { db, auth } from '../firebase-init.js';
import { FOOD } from '../config.js';
import { normaliseRef } from '../core/format.js';
import { addAudit } from './audit.js';

const D = (name, id) => doc(db, name, id);
const me = () => auth.currentUser;

// Member: submit a bank-transfer payment reference (always pending)
export async function submitPaymentRequest({ service, amount, reference, paymentDate, groupId, memberDocId, userName }) {
  const u = me();
  const dedupeKey = `${service}_${u.uid}_${normaliseRef(reference)}`;
  const data = {
    uid: u.uid, userName, service, method: 'bank_transfer',
    amount: Number(amount), reference: reference.trim(),
    paymentDate: paymentDate || null, dedupeKey, status: 'pending',
    createdAt: serverTimestamp()
  };
  if (groupId) data.groupId = groupId;
  if (memberDocId) data.memberDocId = memberDocId;
  const r = D('paymentRequests', dedupeKey);
  const existing = await getDoc(r).catch(() => null);
  if (existing?.exists()) { const e = new Error('This payment reference was already submitted.'); e.code = 'already-exists'; throw e; }
  await setDoc(r, data);
  return dedupeKey;
}

// Ledger side effects of a confirmed payment (admin only)
async function applyConfirmed(batch, id, p) {
  const stamp = { createdAt: serverTimestamp() };
  if (p.service === 'savings') {
    batch.set(D('savingsTransactions', id), { uid: p.uid, type: 'deposit', amount: p.amount, paymentId: id, method: p.method, ...stamp });
    batch.update(D('savingsAccounts', p.uid), { balance: increment(p.amount), updatedAt: serverTimestamp() });
  } else if (p.service === 'bank') {
    batch.set(D('bankTransactions', id), { uid: p.uid, type: 'credit', amount: p.amount, paymentId: id, simulated: true, description: 'Simulated credit (admin confirmed)', status: 'completed', ...stamp });
    batch.update(D('bankAccounts', p.uid), { balance: increment(p.amount), updatedAt: serverTimestamp() });
  } else if (p.service === 'food') {
    if (p.amount !== FOOD.dailyAmount) throw new Error(`Food Supply payments must be exactly ₦${FOOD.dailyAmount} (one contribution day).`);
    const mRef = D('foodMembers', p.memberDocId);
    const m = await getDoc(mRef);
    if (!m.exists()) throw new Error('Food Supply membership not found.');
    const done = (m.data().confirmedDays || 0) + 1;
    batch.set(D('foodPayments', id), { uid: p.uid, memberDocId: p.memberDocId, planId: m.data().planId, amount: p.amount, paymentId: id, method: p.method, dayNumber: done, ...stamp });
    batch.update(mRef, { confirmedDays: increment(1), ...(done >= m.data().requiredDays ? { status: 'completed' } : {}) });
  } else if (p.service === 'funding') {
    const g = await getDoc(D('fundingGroups', p.groupId));
    if (!g.exists()) throw new Error('Funding group not found.');
    if (p.amount !== g.data().dailyAmount) throw new Error(`Funding payments must equal the group's daily amount (₦${g.data().dailyAmount}).`);
    batch.set(D('fundingPayments', id), { uid: p.uid, groupId: p.groupId, memberDocId: p.memberDocId || `${p.groupId}_${p.uid}`, amount: p.amount, paymentId: id, method: p.method, ...stamp });
  }
}

function notifyOp(batch, uid, title, body) {
  batch.set(doc(collection(db, 'notifications')), { uid, title, body, read: false, createdAt: serverTimestamp() });
}

// Admin: confirm or reject a pending payment
export async function reviewPayment(id, decision, note = '') {
  const u = me();
  const r = D('paymentRequests', id);
  const snap = await getDoc(r);
  if (!snap.exists() || snap.data().status !== 'pending') throw new Error('Only pending payments can be reviewed.');
  const p = snap.data();
  if (p.uid === u.uid) throw new Error('You cannot review your own payment.');
  const batch = writeBatch(db);
  batch.update(r, {
    status: decision, reviewedBy: u.uid, reviewedByEmail: u.email.toLowerCase(),
    reviewedAt: serverTimestamp(), reviewNote: note
  });
  if (decision === 'confirmed') await applyConfirmed(batch, id, p);
  notifyOp(batch, p.uid, `Payment ${decision}`, `Your ${p.service} payment (${p.reference}) was ${decision}.${note ? ' Note: ' + note : ''}`);
  addAudit(batch, `payment.${decision}`, 'paymentRequests', id, { service: p.service, amount: p.amount, uid: p.uid });
  await batch.commit();
}

// Admin: record a cash payment (confirmed immediately, attributed to the admin)
export async function recordCashPayment({ uid, userName, service, amount, paymentDate, reference, groupId, memberDocId }) {
  const u = me();
  amount = Number(amount);
  const dedupeKey = `${service}_cash_${uid}_${normaliseRef(reference)}`;
  const r = D('paymentRequests', dedupeKey);
  if ((await getDoc(r)).exists()) { const e = new Error('A cash record with this receipt reference already exists.'); e.code = 'already-exists'; throw e; }
  const p = {
    uid, userName, service, method: 'cash', amount, reference: reference.trim(),
    paymentDate, dedupeKey, status: 'confirmed',
    recordedBy: u.uid, recordedByEmail: u.email.toLowerCase(), confirmedBy: u.uid,
    createdAt: serverTimestamp()
  };
  if (groupId) p.groupId = groupId;
  if (memberDocId) p.memberDocId = memberDocId;
  const batch = writeBatch(db);
  batch.set(r, p);
  await applyConfirmed(batch, dedupeKey, p);
  notifyOp(batch, uid, 'Cash payment recorded', `A cash payment of ₦${amount} for ${service} was recorded (ref ${reference}).`);
  addAudit(batch, 'payment.cash_recorded', 'paymentRequests', dedupeKey, { service, amount, uid });
  await batch.commit();
  return dedupeKey;
}

// Member: request a savings withdrawal
export async function requestWithdrawal({ amount, note, userName }) {
  const u = me();
  const acct = await getDoc(D('savingsAccounts', u.uid));
  if (!acct.exists() || Number(amount) > acct.data().balance) throw new Error('Amount exceeds your available savings.');
  const r = doc(collection(db, 'withdrawalRequests'));
  const data = { uid: u.uid, userName, amount: Number(amount), status: 'pending', createdAt: serverTimestamp() };
  if (note) data.note = note;
  await setDoc(r, data);
  return r.id;
}

// Admin: process a withdrawal ('processing' | 'completed' | 'rejected')
export async function reviewWithdrawal(id, decision, note = '') {
  const u = me();
  const r = D('withdrawalRequests', id);
  const snap = await getDoc(r);
  if (!snap.exists() || !['pending', 'processing'].includes(snap.data().status)) throw new Error('This request can no longer be changed.');
  const w = snap.data();
  if (w.uid === u.uid) throw new Error('You cannot process your own withdrawal.');
  const batch = writeBatch(db);
  batch.update(r, { status: decision, reviewedBy: u.uid, reviewedByEmail: u.email.toLowerCase(), reviewedAt: serverTimestamp(), reviewNote: note });
  if (decision === 'completed') {
    const acct = await getDoc(D('savingsAccounts', w.uid));
    if (!acct.exists() || w.amount > acct.data().balance) throw new Error('Member savings balance is lower than the requested amount.');
    batch.set(D('savingsTransactions', `wd_${id}`), { uid: w.uid, type: 'withdrawal', amount: w.amount, withdrawalId: id, createdAt: serverTimestamp() });
    batch.update(D('savingsAccounts', w.uid), { balance: increment(-w.amount), updatedAt: serverTimestamp() });
  }
  notifyOp(batch, w.uid, `Withdrawal ${decision}`, `Your withdrawal request of ₦${w.amount} is ${decision}.${note ? ' ' + note : ''}`);
  addAudit(batch, `withdrawal.${decision}`, 'withdrawalRequests', id, { amount: w.amount, uid: w.uid });
  await batch.commit();
}
