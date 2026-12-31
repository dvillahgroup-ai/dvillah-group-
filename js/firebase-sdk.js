// Single place where the Firebase SDK version is pinned.
export { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
export {
  getAuth, setPersistence, browserLocalPersistence, onAuthStateChanged,
  createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut,
  sendEmailVerification, sendPasswordResetEmail, verifyPasswordResetCode,
  confirmPasswordReset, applyActionCode, updateProfile
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
export {
  initializeFirestore, persistentLocalCache, persistentMultipleTabManager,
  doc, getDoc, getDocs, setDoc, addDoc, updateDoc, collection, query, where,
  orderBy, limit, onSnapshot, serverTimestamp, writeBatch, increment, Timestamp
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
export const SDK_VERSION = '10.12.2';
