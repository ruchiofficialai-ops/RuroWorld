
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  projectId: "ruroworld",
  appId: "1:1007594318848:web:ea3b8c94ca93e4347afce5",
  storageBucket: "ruroworld.appspot.com",
  apiKey: "AIzaSyCSoLDNaNDFV2UDQw6c2OKmTRtpni6nmmY",
  authDomain: "ruroworld.firebaseapp.com",
  messagingSenderId: "1007594318848",
};

// Initialize Firebase
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);


export { app, auth, db, storage };
