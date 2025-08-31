
'use client';

import * as React from 'react';
import { createContext, useContext, useEffect, useState, ReactNode, useCallback } from 'react';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { doc, getDoc, onSnapshot, updateDoc, serverTimestamp } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import type { UserData } from '@/types';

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
      }
      setLoading(false); // Auth state is the primary loading indicator now
    });
    return () => unsubscribeAuth();
  }, []);

  // Firestore listener for the *current* logged-in user's presence and data
  useEffect(() => {
    let unsubscribeFirestore: () => void;
    
    if (user) {
        const userRef = doc(db, 'users', user.uid);

        // Set online status
        updateDoc(userRef, { status: 'online', lastSeen: serverTimestamp() });

        // Listen for user data changes
        unsubscribeFirestore = onSnapshot(userRef, (doc) => {
            if (doc.exists()) {
                const data = doc.data() as UserData;
                setUserData(data);
                userCache.set(user.uid, data); // Update cache
            } else {
                setUserData(null);
            }
        });

        // Set offline status on disconnect (best effort)
        const handleBeforeUnload = () => {
             updateDoc(userRef, {
                status: 'offline',
                lastSeen: serverTimestamp(),
            });
        };
        window.addEventListener('beforeunload', handleBeforeUnload);

        return () => {
             // This might not run reliably, but it's our best shot without Realtime Database
            updateDoc(userRef, {
                status: 'offline',
                lastSeen: serverTimestamp(),
            });
            window.removeEventListener('beforeunload', handleBeforeUnload);
            if (unsubscribeFirestore) {
                unsubscribeFirestore();
            }
        };

    } else {
        setUserData(null);
    }
    
    return () => {
        if (unsubscribeFirestore) {
            unsubscribeFirestore();
        }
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
