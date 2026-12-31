import {
  onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut,
  sendEmailVerification, sendPasswordResetEmail, verifyPasswordResetCode, confirmPasswordReset,
  applyActionCode, updateProfile, doc, getDoc, setDoc, writeBatch, serverTimestamp
} from '../firebase-sdk.js';
import { auth, db } from '../firebase-init.js';
import { ADMIN_EMAILS } from '../config.js';
import { setState } from '../core/state.js';
import { validate, rules } from '../core/validators.js';

const isAllowlisted = (u) => !!u && u.emailVerified && ADMIN_EMAILS.includes((u.email || '').toLowerCase());

export async function register({ fullName, email, phone, password }) {
  const { ok, errors } = validate({ fullName, email, phone, password },
    { fullName: [rules.fullName], email: [rules.email], phone: [rules.phone], password: [rules.password] });
  if (!ok) { const e = new Error('Please correct the highlighted fields.'); e.fields = errors; throw e; }

  const cleanEmail = email.trim().toLowerCase();
  const cred = await createUserWithEmailAndPassword(auth, cleanEmail, password);
  const u = cred.user;
  await updateProfile(u, { displayName: fullName.trim() });

  const batch = writeBatch(db);
  const now = serverTimestamp();
  batch.set(doc(db, 'users', u.uid), {
    uid: u.uid, fullName: fullName.trim(), email: cleanEmail, phone: phone.trim(),
    role: 'member', status: 'active', createdAt: now, updatedAt: now
  });
  batch.set(doc(db, 'bankAccounts', u.uid), {
    uid: u.uid, balance: 0, currency: 'NGN', simulated: true, status: 'active', createdAt: now, updatedAt: now
  });
  batch.set(doc(db, 'savingsAccounts', u.uid), { uid: u.uid, balance: 0, createdAt: now, updatedAt: now });
  await batch.commit();
  await sendEmailVerification(u);
  return u;
}

export async function login(email, password) {
  const { ok, errors } = validate({ email, password }, { email: [rules.email], password: [rules.required] });
  if (!ok) { const e = new Error('Please correct the highlighted fields.'); e.fields = errors; throw e; }
  const cred = await signInWithEmailAndPassword(auth, email.trim().toLowerCase(), password);
  return cred.user;
}

export const logout = () => signOut(auth);

export async function resendVerification() {
  if (!auth.currentUser) throw new Error('Please sign in first.');
  await sendEmailVerification(auth.currentUser);
}

// Reload the user and force a fresh ID token so Firestore rules see email_verified = true.
export async function refreshVerification() {
  const u = auth.currentUser;
  if (!u) return false;
  await u.reload();
  await u.getIdToken(true);
  await hydrate(auth.currentUser);
  return auth.currentUser.emailVerified;
}

export async function forgotPassword(email) {
  const err = rules.email(email);
  if (err) { const e = new Error(err); e.fields = { email: err }; throw e; }
  await sendPasswordResetEmail(auth, email.trim().toLowerCase());
}

export async function checkResetCode(oobCode) { return verifyPasswordResetCode(auth, oobCode); }
export async function completePasswordReset(oobCode, newPassword) {
  const err = rules.password(newPassword);
  if (err) { const e = new Error(err); e.fields = { password: err }; throw e; }
  await confirmPasswordReset(auth, oobCode, newPassword);
}
export const confirmEmailCode = (oobCode) => applyActionCode(auth, oobCode);

async function ensureAdminProfile(u) {
  const r = doc(db, 'adminProfiles', u.uid);
  const s = await getDoc(r);
  if (!s.exists()) {
    await setDoc(r, { uid: u.uid, email: u.email.toLowerCase(), displayName: u.displayName || '', createdAt: serverTimestamp() });
  }
}

async function hydrate(u) {
  if (!u) { setState({ user: null, profile: null, isAdmin: false, ready: true }); return; }
  let profile = null;
  try {
    const s = await getDoc(doc(db, 'users', u.uid));
    profile = s.exists() ? { id: s.id, ...s.data() } : null;
  } catch (e) { console.warn('Profile load failed', e.code); }
  const admin = isAllowlisted(u);
  if (admin) { try { await ensureAdminProfile(u); } catch (e) { console.warn('Admin profile', e.code); } }
  setState({ user: u, profile, isAdmin: admin, ready: true });
}

export function initAuth() {
  return onAuthStateChanged(auth, (u) => { hydrate(u); });
}
