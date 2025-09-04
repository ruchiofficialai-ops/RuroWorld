
'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { GoogleAuthProvider, signInWithPopup, getRedirectResult, type User as FirebaseUser } from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/logo';
import { useUser } from '@/hooks/use-user';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { addAccount } from '@/lib/account-switcher';
import type { UserData } from '@/types';
import { switchAccount } from '@/lib/firebase-actions';

export default function LoginPage() {
  const { user, userData, loading: userLoading } = useUser();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const [authLoading, setAuthLoading] = useState(false);

  const isSwitching = searchParams.get('switch') === 'true';

  const handleAuthSuccess = useCallback(async (firebaseUser: FirebaseUser | null) => {
    if (!firebaseUser) {
        setAuthLoading(false);
        return;
    }

    setAuthLoading(true);
    const userRef = doc(db, 'users', firebaseUser.uid);
    const userSnap = await getDoc(userRef);

    if (!userSnap.exists() || !userSnap.data()?.username) {
        const initialData = {
            uid: firebaseUser.uid,
            email: firebaseUser.email,
            displayName: firebaseUser.displayName,
            photoURL: firebaseUser.photoURL,
        };
        await setDoc(userRef, initialData, { merge: true });
        router.push('/choose-username');
        return;
    } 
    
    const finalUserData = userSnap.data() as UserData;
    addAccount({
        uid: finalUserData.uid,
        displayName: finalUserData.displayName || finalUserData.username,
        photoURL: finalUserData.photoURL || null
    });

    const updates: { [key: string]: any } = { 
        status: 'online', 
        lastSeen: serverTimestamp() 
    };
    
    if (finalUserData.status === 'deactivated') {
        updates.status = 'online';
        toast({ title: 'Welcome Back!', description: 'Your account has been reactivated.' });
    }

    await updateDoc(userRef, updates);
    
    if (isSwitching) {
        await switchAccount(finalUserData.uid);
    } else {
        router.push('/');
    }

  }, [isSwitching, router, toast]);

  useEffect(() => {
    getRedirectResult(auth)
      .then((result) => {
        if (result) {
          handleAuthSuccess(result.user);
        }
      })
      .catch((error) => {
        console.error('Error during Google sign-in redirect:', error);
      });
  }, [handleAuthSuccess]);

  const handleGoogleSignIn = async () => {
    setAuthLoading(true);
    const provider = new GoogleAuthProvider();
    try {
        const result = await signInWithPopup(auth, provider);
        await handleAuthSuccess(result.user);
    } catch (error: any) {
        if (error.code !== 'auth/popup-closed-by-user') {
            toast({ title: 'Sign-in Failed', description: 'Could not sign in with Google.', variant: 'destructive' });
        }
        setAuthLoading(false);
    }
  };
  
  if (userLoading || authLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="animate-spin h-8 w-8" />
      </div>
    );
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4 bg-background">
      <div className="flex flex-col items-center justify-center w-full max-w-sm">
        <Card className="glass-card p-6 sm:p-8 rounded-2xl shadow-2xl w-full">
          <div className="flex justify-center mb-6">
            <Logo />
          </div>
          <h1 className="text-2xl font-bold text-center mb-2">{isSwitching ? 'Add Account' : 'Welcome to RuroWorld'}</h1>
          <p className="text-muted-foreground text-center mb-6 sm:mb-8">
            {isSwitching ? 'Sign in to add another account.' : 'Join the creative social network for Shayari lovers.'}
          </p>

          <Button
            onClick={handleGoogleSignIn}
            variant="outline"
            className="w-full"
            size="lg"
            disabled={authLoading}
          >
            {authLoading ? <Loader2 className="animate-spin" /> : 'Sign in with Google'}
          </Button>

          {isSwitching && (
            <Button variant="link" className="w-full mt-4" onClick={() => router.back()}>Cancel</Button>
          )}
        </Card>
      </div>
    </main>
  );
}
