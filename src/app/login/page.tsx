
'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { GoogleAuthProvider, signInWithPopup, createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/logo';
import { useUser } from '@/hooks/use-user';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Loader2 } from 'lucide-react';
import { Card } from '@/components/ui/card';

export default function LoginPage() {
  const { user, userData, loading } = useUser();
  const router = useRouter();
  const { toast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isSigningUp, setIsSigningUp] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);

  useEffect(() => {
    // If loading is finished and user is logged in (and has a username), redirect them.
    if (!loading && user && userData?.username) {
      router.replace('/');
    }
  }, [user, userData, loading, router]);
  
  const handleAuthSuccess = async (firebaseUser: import("firebase/auth").User) => {
    if (firebaseUser) {
        const userRef = doc(db, 'users', firebaseUser.uid);
        const userSnap = await getDoc(userRef);

        if (!userSnap.exists() || !userSnap.data()?.username) {
            // New user, or existing user without a username, direct to username selection
            // Pre-populate with as much info as we can
            await setDoc(userRef, {
                uid: firebaseUser.uid,
                email: firebaseUser.email,
                displayName: firebaseUser.displayName,
                photoURL: firebaseUser.photoURL,
                createdAt: serverTimestamp(),
            }, { merge: true });
            router.push('/choose-username');
        } else {
          // Existing user - just update status and go home
          const existingUserData = userSnap.data();
          const updates: { [key: string]: any } = { 
            status: 'online', 
            lastSeen: serverTimestamp() 
          };

          // This ensures that if the user is 'ruroworld', their owner status is always set correctly on login.
          if (existingUserData.username === 'ruroworld' && !existingUserData.isOwner) {
            updates.isOwner = true;
          }

          await updateDoc(userRef, updates);
          router.push('/');
        }
      }
  }


  const handleGoogleSignIn = async () => {
    setAuthLoading(true);
    const provider = new GoogleAuthProvider();
    try {
      const result = await signInWithPopup(auth, provider);
      await handleAuthSuccess(result.user);
    } catch (error: any) {
      // Don't show an error toast if the user simply closes the popup
      if (error.code !== 'auth/popup-closed-by-user') {
        console.error('Error during Google sign-in:', error);
        toast({ title: 'Sign-in Failed', description: 'Could not sign in with Google.', variant: 'destructive' });
      }
    } finally {
        setAuthLoading(false);
    }
  };

  const handleEmailPasswordAuth = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!email || !password) {
          toast({ title: 'Missing fields', description: 'Please enter both email and password.', variant: 'destructive'});
          return;
      }
      setAuthLoading(true);

      try {
          if (isSigningUp) {
              // Signing up
              const userCredential = await createUserWithEmailAndPassword(auth, email, password);
              await handleAuthSuccess(userCredential.user);
          } else {
              // Signing in
              const userCredential = await signInWithEmailAndPassword(auth, email, password);
              await handleAuthSuccess(userCredential.user);
          }
      } catch (error: any) {
         console.error('Error with email/password auth:', error);
         
         let errorMessage = 'An unexpected error occurred.';
         if (isSigningUp) {
            errorMessage = error.code === 'auth/email-already-in-use' 
                ? 'This email is already in use. Please sign in or use a different email.'
                : 'Could not create account. Please try again.';
         } else {
            errorMessage = error.code === 'auth/invalid-credential'
                ? 'Invalid email or password. Please check your credentials or sign up.'
                : 'Could not sign in. Please check your credentials.';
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
  
  // This page shouldn't be accessible if a user is already logged in
  if (user && userData?.username) {
    return <div className="flex items-center justify-center h-screen"><p>Redirecting...</p></div>;
  }
  
  if (loading) {
    return <div className="flex items-center justify-center h-screen"><Loader2 className="animate-spin" /></div>;
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-4 bg-background">
       <div className="flex flex-col items-center justify-center w-full max-w-sm">
        <Card className="glass-card p-6 sm:p-8 rounded-2xl shadow-2xl w-full">
            <div className="flex justify-center mb-6">
                <Logo />
            </div>
            <h1 className="text-2xl font-bold text-center mb-2">{isSigningUp ? 'Create an Account' : 'Welcome to RuroWorld'}</h1>
            <p className="text-muted-foreground text-center mb-6 sm:mb-8">
                {isSigningUp ? 'Join the creative social network for Shayari lovers.' : 'Sign in to continue.'}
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

            <p className="text-sm text-muted-foreground text-center mt-6">
                {isSigningUp ? 'Already have an account? ' : "Don't have an account? "}
                <button onClick={() => setIsSigningUp(!isSigningUp)} className="font-semibold text-primary hover:underline">
                    {isSigningUp ? 'Sign In' : 'Sign Up'}
                </button>
            </p>
        </Card>
      </div>
    </main>
  );
}
