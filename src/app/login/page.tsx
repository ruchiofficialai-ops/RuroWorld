
'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { GoogleAuthProvider, signInWithPopup, createUserWithEmailAndPassword, signInWithEmailAndPassword, signInWithRedirect, getRedirectResult, type User as FirebaseUser } from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/logo';
import { useUser } from '@/hooks/use-user';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { addAccount, getAccounts } from '@/lib/account-switcher';
import type { UserData } from '@/types';

export default function LoginPage() {
  const { user, userData, loading: userLoading } = useUser();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSigningUp, setIsSigningUp] = useState(false);
  const [authLoading, setAuthLoading] = useState(true); // Start as true to handle redirect check

  const isSwitching = searchParams.get('switch') === 'true';
  
  const handleAuthSuccess = useCallback(async (firebaseUser: FirebaseUser) => {
    if (firebaseUser) {
        if(isSwitching) {
            const existingAccounts = getAccounts();
            if(existingAccounts.some(acc => acc.uid === firebaseUser.uid)) {
                toast({ title: 'Account Already Added', description: 'This account is already in your list.', variant: 'destructive'});
                await auth.signOut(); // Sign out the newly added user
                router.push('/settings'); // Go back to settings
                return;
            }
        }

        const userRef = doc(db, 'users', firebaseUser.uid);
        const userSnap = await getDoc(userRef);

        let finalUserData: UserData;

        if (!userSnap.exists() || !userSnap.data()?.username) {
            const initialData = {
                uid: firebaseUser.uid,
                email: firebaseUser.email,
                displayName: firebaseUser.displayName,
                photoURL: firebaseUser.photoURL,
                createdAt: serverTimestamp(),
            };
            await setDoc(userRef, initialData, { merge: true });
            router.push('/choose-username');
            return;
        } else {
          finalUserData = userSnap.data() as UserData;
          const updates: { [key: string]: any } = { 
            status: 'online', 
            lastSeen: serverTimestamp() 
          };
          
          if (finalUserData.status === 'deactivated') {
              updates.status = 'online';
              toast({ title: 'Welcome Back!', description: 'Your account has been reactivated.' });
          }

          if (finalUserData.username === 'ruroworld' && !finalUserData.isOwner) {
            updates.isOwner = true;
          }
          await updateDoc(userRef, updates);
        }
        
        addAccount({
            uid: finalUserData.uid,
            displayName: finalUserData.displayName || finalUserData.username,
            photoURL: finalUserData.photoURL || null
        });

        if (isSwitching) {
            router.push('/settings');
        } else {
            router.push('/');
        }
    }
  }, [isSwitching, router, toast]);

  // This effect handles the result from Google's redirect sign-in
  useEffect(() => {
    const handleRedirectResult = async () => {
        setAuthLoading(true);
        try {
            const result = await getRedirectResult(auth);
            if (result) {
                await handleAuthSuccess(result.user);
            }
        } catch (error: any) {
            if (error.code !== 'auth/popup-closed-by-user' && error.code !== 'auth/cancelled-popup-request') {
                console.error('Error during Google sign-in redirect:', error);
                toast({ title: 'Sign-in Failed', description: 'Could not sign in with Google.', variant: 'destructive' });
            }
        } finally {
            setAuthLoading(false); // Stop loading AFTER redirect check is complete
        }
    };
    handleRedirectResult();
  }, [handleAuthSuccess, toast]);


  useEffect(() => {
    if (!userLoading && user && userData?.username && !isSwitching) {
      router.replace('/');
    }
  }, [user, userData, userLoading, router, isSwitching]);
  
  const handleGoogleSignIn = async () => {
    setAuthLoading(true);
    const provider = new GoogleAuthProvider();
    await signInWithRedirect(auth, provider);
  };

  const handleEmailPasswordAuth = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!email || !password) {
          toast({ title: 'Missing fields', description: 'Please enter both email and password.', variant: 'destructive'});
          return;
      }
      setAuthLoading(true);

      try {
          let userCredential;
          if (isSigningUp) {
              userCredential = await createUserWithEmailAndPassword(auth, email, password);
          } else {
              userCredential = await signInWithEmailAndPassword(auth, email, password);
          }
          await handleAuthSuccess(userCredential.user);

      } catch (error: any) {
         console.error('Error with email/password auth:', error);
         
         let errorMessage = 'An unexpected error occurred.';
         if (isSigningUp) {
            if (error.code === 'auth/email-already-in-use') {
                errorMessage = 'This email is already in use. Please sign in or use a different email.';
            } else if (error.code === 'auth/weak-password') {
                errorMessage = 'Password should be at least 6 characters.';
            } else {
                 errorMessage = 'Could not create account. Please try again.';
            }
         } else {
            if (error.code === 'auth/invalid-credential' || error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password') {
                errorMessage = 'Invalid email or password. Please check your credentials or sign up.';
            } else {
                errorMessage = 'Could not sign in. Please check your credentials.';
            }
         }

         toast({ 
            title: 'Authentication Failed', 
            description: errorMessage, 
            variant: 'destructive' 
        });
      } finally {
        setAuthLoading(false);
      }
  }
  
  if (authLoading || (userLoading && !isSwitching)) {
    return (
        <div className="flex items-center justify-center h-screen">
            <Loader2 className="animate-spin h-8 w-8" />
        </div>
    );
  }

  if (user && userData?.username && !isSwitching) {
    // This case might not be hit often due to the effect above, but it's a good fallback.
    return (
        <div className="flex items-center justify-center h-screen">
            <p>Redirecting...</p>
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
            <h1 className="text-2xl font-bold text-center mb-2">{isSwitching ? 'Add Account' : (isSigningUp ? 'Create an Account' : 'Welcome to RuroWorld')}</h1>
            <p className="text-muted-foreground text-center mb-6 sm:mb-8">
                {isSwitching ? 'Sign in to add another account.' : (isSigningUp ? 'Join the creative social network for Shayari lovers.' : 'Sign in to continue.')}
            </p>

            <form onSubmit={handleEmailPasswordAuth} className="space-y-4">
                <Input type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} disabled={authLoading} autoComplete="email" />
                <Input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} disabled={authLoading} autoComplete={isSigningUp ? 'new-password' : 'current-password'} />
                <Button type="submit" className="w-full" size="lg" disabled={authLoading}>
                    {authLoading ? <Loader2 className="animate-spin" /> : (isSigningUp ? 'Sign Up' : 'Sign In')}
                </Button>
            </form>

            <div className="relative my-6">
                <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                    <span className="bg-card px-2 text-muted-foreground">Or continue with</span>
                </div>
            </div>

            <Button
                onClick={handleGoogleSignIn}
                variant="outline"
                className="w-full"
                size="lg"
                disabled={authLoading}
            >
                 {authLoading ? <Loader2 className="animate-spin" /> : 'Sign in with Google'}
            </Button>

            {!isSwitching && (
                <p className="text-sm text-muted-foreground text-center mt-6">
                    {isSigningUp ? 'Already have an account? ' : "Don't have an account? "}
                    <button onClick={() => setIsSigningUp(!isSigningUp)} className="font-semibold text-primary hover:underline">
                        {isSigningUp ? 'Sign In' : 'Sign Up'}
                    </button>
                </p>
            )}
             {isSwitching && (
                <Button variant="link" className="w-full mt-4" onClick={() => router.back()}>Cancel</Button>
            )}
        </Card>
      </div>
    </main>
  );
}
