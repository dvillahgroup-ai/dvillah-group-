import { doc, updateDoc, serverTimestamp, updateProfile } from '../firebase-sdk.js';
import { auth, db } from '../firebase-init.js';
import { validate, rules } from '../core/validators.js';
import { getState, setState } from '../core/state.js';

// Members may change ONLY fullName and phone (enforced by firestore.rules).
export async function updateMyProfile({ fullName, phone }) {
  const { ok, errors } = validate({ fullName, phone }, { fullName: [rules.fullName], phone: [rules.phone] });
  if (!ok) { const e = new Error('Please correct the highlighted fields.'); e.fields = errors; throw e; }
  const u = auth.currentUser;
  await updateDoc(doc(db, 'users', u.uid), { fullName: fullName.trim(), phone: phone.trim(), updatedAt: serverTimestamp() });
  await updateProfile(u, { displayName: fullName.trim() });
  const s = getState();
  setState({ profile: { ...s.profile, fullName: fullName.trim(), phone: phone.trim() } });
}
