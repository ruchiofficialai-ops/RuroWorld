
'use client';

import * as React from 'react';
import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from 'react';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { doc, getDoc, onSnapshot, updateDoc, serverTimestamp as firestoreServerTimestamp } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import type { UserData } from '@/types';
import { addAccount } from '@/lib/account-switcher';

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
    const unsubscribeAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        const userRef = doc(db, 'users', firebaseUser.uid);
        const userSnap = await getDoc(userRef);

        // On initial login, check if account was deactivated. If so, reactivate it.
        if (userSnap.exists() && userSnap.data().status === 'deactivated') {
            await updateDoc(userRef, { status: 'online', lastSeen: firestoreServerTimestamp() });
        }

        setUser(firebaseUser);
      } else {
        setUser(null);
        setUserData(null); // Clear user data on logout
        setLoading(false);
      }
    });
    return () => unsubscribeAuth();
  }, []);

  // Firestore and RTDB listeners for user data and presence
  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    setLoading(true);

    const userDocRef = doc(db, 'users', user.uid);
    const unsubFirestore = onSnapshot(userDocRef, (doc) => {
      if (doc.exists()) {
        const data = doc.data() as UserData;
        setUserData(data);
        userCache.set(user.uid, data); // Update cache
        
        // Add/update user in the account switcher list on load
        if (data.username) {
            addAccount({
                uid: data.uid,
                displayName: data.displayName || data.username,
                photoURL: data.photoURL || null
            });
        }
      } else {
        setUserData(null);
      }
      setLoading(false);
    }, (error) => {
        console.error("Error listening to user document:", error);
        setLoading(false);
    });

    return () => {
      unsubFirestore();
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
