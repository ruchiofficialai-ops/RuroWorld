
'use client';

import * as React from 'react';
import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from 'react';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { doc, getDoc, onSnapshot, updateDoc, serverTimestamp as firestoreServerTimestamp } from 'firebase/firestore';
import { auth, db, rtdb } from '@/lib/firebase';
import type { UserData } from '@/types';
import { getDatabase, ref, onValue, onDisconnect, set, serverTimestamp as rtdbServerTimestamp } from 'firebase/database';

// Performance optimization: Cache for user data to avoid repeated Firestore reads
const userCache = new Map<string, UserData>();

interface UserContextType {
  user: FirebaseUser | null;
  userData: UserData | null;
  loading: boolean;
  // New function to get any user's data, with caching
  getUser: (uid: string) => Promise<UserData | null>;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

export const UserProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [userData, setUserData] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);

  // Auth state listener
  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        setUser(firebaseUser);
      } else {
        setUser(null);
        setLoading(false);
      }
    });
    return () => unsubscribeAuth();
  }, []);

  // Firestore and RTDB listeners for user data and presence
  useEffect(() => {
    if (!user) {
      setUserData(null);
      return;
    }

    setLoading(true);

    // --- Realtime Database Presence System ---
    const userStatusDatabaseRef = ref(rtdb, '/status/' + user.uid);
    const userStatusFirestoreRef = doc(db, '/users/' + user.uid);
    
    const isOfflineForRTDB = {
        state: 'offline',
        last_changed: rtdbServerTimestamp(),
    };
    
    const isOnlineForRTDB = {
        state: 'online',
        last_changed: rtdbServerTimestamp(),
    };

    const isOfflineForFirestore = {
        status: 'offline',
        lastSeen: firestoreServerTimestamp(),
    };

    const isOnlineForFirestore = {
        status: 'online',
        lastSeen: firestoreServerTimestamp(),
    };

    const connectedRef = ref(rtdb, '.info/connected');
    const unsubRtdb = onValue(connectedRef, (snap) => {
        if (snap.val() === false) {
            // Firestore is our source of truth for lastSeen, so we only update it here.
            updateDoc(userStatusFirestoreRef, isOfflineForFirestore);
            return;
        }

        onDisconnect(userStatusDatabaseRef).set(isOfflineForRTDB).then(() => {
            set(userStatusDatabaseRef, isOnlineForRTDB);
            updateDoc(userStatusFirestoreRef, isOnlineForFirestore);
        });
    });

    // --- Firestore User Data Listener ---
    const userDocRef = doc(db, 'users', user.uid);
    const unsubFirestore = onSnapshot(userDocRef, (doc) => {
      if (doc.exists()) {
        const data = doc.data() as UserData;
        setUserData(data);
        userCache.set(user.uid, data); // Update cache
      } else {
        setUserData(null);
      }
      setLoading(false);
    });

    return () => {
      unsubRtdb();
      unsubFirestore();
       // When component unmounts, set user offline
      set(userStatusDatabaseRef, isOfflineForRTDB);
      updateDoc(userStatusFirestoreRef, isOfflineForFirestore);
    };
  }, [user]);

  // Cached function to get any user's data
  const getUser = useCallback(async (uid: string): Promise<UserData | null> => {
    if (userCache.has(uid)) {
      return userCache.get(uid) as UserData;
    }

    try {
      const userRef = doc(db, 'users', uid);
      const userSnap = await getDoc(userRef);
      if (userSnap.exists()) {
        const data = userSnap.data() as UserData;
        userCache.set(uid, data); // Store in cache
        return data;
      }
      return null;
    } catch (error) {
      console.error("Failed to fetch user:", error);
      return null;
    }
  }, []);

  return (
    <UserContext.Provider value={{ user, userData, loading, getUser }}>
      {children}
    </UserContext.Provider>
  );
};

export const useUser = () => {
  const context = useContext(UserContext);
  if (context === undefined) {
    throw new Error('useUser must be used within a UserProvider');
  }
  return context;
};
