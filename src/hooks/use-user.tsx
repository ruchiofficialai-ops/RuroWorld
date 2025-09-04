
'use client';

import * as React from 'react';
import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from 'react';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { doc, getDoc, onSnapshot, updateDoc, serverTimestamp as firestoreServerTimestamp, setDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import type { UserData } from '@/types';
import { addAccount } from '@/lib/account-switcher';

const userCache = new Map<string, UserData>();

interface UserContextType {
  user: FirebaseUser | null;
  userData: UserData | null;
  loading: boolean;
  getUser: (uid: string) => Promise<UserData | null>;
}

const UserContext = createContext<UserContextType | undefined>(undefined);

export const UserProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [userData, setUserData] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (!firebaseUser) {
        setUserData(null);
        setLoading(false);
      }
    });
    return () => unsubscribeAuth();
  }, []);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    setLoading(true);

    const userDocRef = doc(db, 'users', user.uid);
    const unsubFirestore = onSnapshot(userDocRef, async (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data() as UserData;
        
        if (data.status === 'deactivated') {
            await updateDoc(userDocRef, { status: 'online', lastSeen: firestoreServerTimestamp() });
        }
        
        setUserData(data);
        userCache.set(user.uid, data);
        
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

  const getUser = useCallback(async (uid: string): Promise<UserData | null> => {
    if (userCache.has(uid)) {
      return userCache.get(uid)!;
    }

    try {
      const userRef = doc(db, 'users', uid);
      const userSnap = await getDoc(userRef);
      if (userSnap.exists()) {
        const data = userSnap.data() as UserData;
        userCache.set(uid, data);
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
