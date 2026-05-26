// ══════════════════════════════════════════════════════
// 🔧 PASTE YOUR FIREBASE CONFIG HERE
// You can reuse the SAME config from your flowstate-prod project!
// (Firebase Console → Project Settings → Your App → Config)
// ══════════════════════════════════════════════════════

import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyAM3bjZ0p__EdKMjepwFc9_qTi27__fiZI",
  authDomain: "flowstate-prod-e0d0d.firebaseapp.com",
  projectId: "flowstate-prod-e0d0d",
  storageBucket: "flowstate-prod-e0d0d.firebasestorage.app",
  messagingSenderId: "390318144233",
  appId: "1:390318144233:web:84e858b177d8db05358e78"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
export const db = getFirestore(app);
