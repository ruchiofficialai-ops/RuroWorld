

'use client';

import { useEffect, useState, useCallback, FormEvent } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { GoogleAuthProvider, FacebookAuthProvider, signInWithPopup, getRedirectResult, type User as FirebaseUser, createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';

export default function LoginPage() {
  const { user, userData, loading: userLoading } = useUser();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  const [authLoading, setAuthLoading] = useState(false);
  const [isSignUp, setIsSignUp] = useState(true);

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
    }

  }, [isSwitching, router, toast]);

  useEffect(() => {
    if (!userLoading && user && userData?.username && !isSwitching) {
      router.push('/');
    }
  }, [user, userData, userLoading, isSwitching, router]);


  useEffect(() => {
    getRedirectResult(auth)
      .then((result) => {
        if (result) {
          handleAuthSuccess(result.user);
        }
      })
      .catch((error) => {
        console.error('Error during social sign-in redirect:', error);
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

  const handleFacebookSignIn = async () => {
    setAuthLoading(true);
    const provider = new FacebookAuthProvider();
    try {
        const result = await signInWithPopup(auth, provider);
        await handleAuthSuccess(result.user);
    } catch (error: any) {
        if (error.code === 'auth/account-exists-with-different-credential') {
             toast({ title: 'Sign-in Failed', description: 'An account already exists with the same email address but different sign-in credentials. Please use your original sign-in method.', variant: 'destructive' });
        } else if (error.code !== 'auth/popup-closed-by-user') {
            toast({ title: 'Sign-in Failed', description: 'Could not sign in with Facebook.', variant: 'destructive' });
        }
        setAuthLoading(false);
    }
  };
  
  const handleEmailPasswordAuth = async (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      setAuthLoading(true);
      
      const email = e.currentTarget.email.value;
      const password = e.currentTarget.password.value;
      
      if (!email || !password) {
        toast({ title: "Email and password are required", variant: "destructive" });
        setAuthLoading(false);
        return;
      }
      
      try {
        let userCredential;
        if (isSignUp) {
            userCredential = await createUserWithEmailAndPassword(auth, email, password);
        } else {
            userCredential = await signInWithEmailAndPassword(auth, email, password);
        }
        await handleAuthSuccess(userCredential.user);
      } catch (error: any) {
          let errorMessage = "An unexpected error occurred. Please try again.";
          if (error.code === 'auth/email-already-in-use') {
              errorMessage = "This email is already registered. Please login instead.";
          } else if (error.code === 'auth/invalid-credential' || error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password') {
              errorMessage = "Invalid email or password. Please check your credentials or sign up.";
          } else if (error.code === 'auth/weak-password') {
              errorMessage = "Your password is too weak. Please choose a stronger password (at least 6 characters).";
          }
          toast({ title: isSignUp ? 'Sign-up Failed' : 'Login Failed', description: errorMessage, variant: 'destructive' });
          setAuthLoading(false);
      }
  }

  if (userLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="animate-spin h-8 w-8" />
      </div>
    );
  }
  
  // This effect handles redirecting an already logged-in user away from the login page.
  useEffect(() => {
    if (user && userData?.username && !isSwitching) {
        router.push('/');
    }
  }, [user, userData, isSwitching, router]);


  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4 bg-background">
      <div className="flex flex-col items-center justify-center w-full max-w-sm">
        <Card className="glass-card p-6 sm:p-8 rounded-2xl shadow-2xl w-full">
          <div className="flex justify-center mb-6">
            <Logo />
          </div>
          <h1 className="text-2xl font-bold text-center mb-2">{isSwitching ? 'Add Account' : (isSignUp ? 'Create an Account' : 'Welcome Back!')}</h1>
          <p className="text-muted-foreground text-center mb-6 sm:mb-8">
            {isSwitching ? 'Sign in to add another account.' : (isSignUp ? 'Join the creative social network for Shayari lovers.' : 'Sign in to continue to RuroWorld.')}
          </p>
          
          <form onSubmit={handleEmailPasswordAuth} className="space-y-4">
              <div>
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" name="email" type="email" placeholder="you@example.com" required disabled={authLoading} />
              </div>
               <div>
                  <Label htmlFor="password">Password</Label>
                  <Input id="password" name="password" type="password" placeholder="••••••••" required disabled={authLoading} />
              </div>
              <Button type="submit" className="w-full" size="lg" disabled={authLoading}>
                {authLoading ? <Loader2 className="animate-spin" /> : (isSignUp ? 'Sign Up' : 'Login')}
              </Button>
          </form>
          
          <div className="flex items-center my-4">
            <Separator className="flex-1" />
            <span className="mx-4 text-xs text-muted-foreground">OR</span>
            <Separator className="flex-1" />
          </div>
          
          <div className="space-y-3">
             <Button
                onClick={handleGoogleSignIn}
                variant="outline"
                className="w-full"
                size="lg"
                disabled={authLoading}
              >
                 Sign in with Google
              </Button>
               <Button
                onClick={handleFacebookSignIn}
                variant="outline"
                className="w-full bg-[#1877F2] text-white hover:bg-[#1877F2]/90"
                size="lg"
                disabled={authLoading}
              >
                 Sign in with Facebook
              </Button>
          </div>

          {!isSwitching && (
             <div className="mt-6 text-center text-sm">
              {isSignUp ? "Already have an account?" : "Don't have an account?"}
              <Button variant="link" onClick={() => setIsSignUp(!isSignUp)} className="font-bold">
                {isSignUp ? "Login" : "Sign Up"}
              </Button>
            </div>
          )}

          {isSwitching && (
            <Button variant="link" className="w-full mt-4" onClick={() => router.back()}>Cancel</Button>
          )}
        </Card>
      </div>
    </main>
  );
}

