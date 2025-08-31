
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import { getDatabase } from 'firebase/database';

const firebaseConfig = {
  projectId: "ruroworld",
  appId: "1:1007594318848:web:ea3b8c94ca93e4347afce5",
  storageBucket: "ruroworld.firebasestorage.app",
  apiKey: "AIzaSyCSoLDNaNDFV2UDQw6c2OKmTRtpni6nmmY",
  authDomain: "ruroworld.firebaseapp.com",
  messagingSenderId: "1007594318848",
  databaseURL: "https://ruroworld-default-rtdb.firebaseio.com",
};

// Initialize Firebase
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const auth = getAuth(app);
const db = getFirestore(app);
const storage = getStorage(app);
const rtdb = getDatabase(app);


export { app, auth, db, storage, rtdb };

