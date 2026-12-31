import { getState } from './state.js';

// UI-level routing guards only. Real protection is firestore.rules.
export const isSignedIn = () => !!getState().user;
export const isVerified = () => !!getState().user?.emailVerified;
export const isAdminUser = () => !!getState().isAdmin;

export function guard(kind) {
  if (!isSignedIn()) return '/login';
  if (!isVerified()) return '/verify';
  if (kind === 'admin' && !isAdminUser()) return '/app';
  return null;
}
