// 1. Copy this file to js/firebase-config.js
// 2. Replace the values with your Firebase Web App config
//    (Firebase Console > Project settings > Your apps > Web app).
// These values identify your project; they are not secrets.
// Security comes from firestore.rules. NEVER add service-account keys here.
export const firebaseConfig = {
  apiKey: "REPLACE_WITH_YOUR_API_KEY",
  authDomain: "REPLACE_WITH_PROJECT_ID.firebaseapp.com",
  projectId: "REPLACE_WITH_PROJECT_ID",
  storageBucket: "REPLACE_WITH_PROJECT_ID.appspot.com",
  messagingSenderId: "REPLACE_WITH_SENDER_ID",
  appId: "REPLACE_WITH_APP_ID"
};
