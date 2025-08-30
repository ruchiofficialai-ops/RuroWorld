
'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { Button } from '@/components/ui/button';
import { Logo } from '@/components/logo';
import { useUser } from '@/hooks/use-user';

export default function LoginPage() {
  const { user, loading } = useUser();
  const router = useRouter();

  useEffect(() => {
    if (!loading && user) {
      router.push('/');
    }
  }, [user, loading, router]);

  const handleGoogleSignIn = async () => {
    const provider = new GoogleAuthProvider();
    try {
      const result = await signInWithPopup(auth, provider);
      const firebaseUser = result.user;

      if (firebaseUser) {
        const userRef = doc(db, 'users', firebaseUser.uid);
        const userSnap = await getDoc(userRef);

        if (!userSnap.exists()) {
          // New user, check for username document
          const usernameRef = doc(db, 'usernames', firebaseUser.uid);
          const usernameSnap = await getDoc(usernameRef);

          if(!usernameSnap.exists()) {
            // First time login, redirect to choose username
            await setDoc(doc(db, 'users', firebaseUser.uid), {
                uid: firebaseUser.uid,
                email: firebaseUser.email,
                displayName: firebaseUser.displayName,
                photoURL: firebaseUser.photoURL,
                createdAt: new Date(),
            });
            router.push('/choose-username');
          } else {
             router.push('/');
          }
        } else {
          // Existing user
          router.push('/');
        }
      }
    } catch (error) {
      console.error('Error during Google sign-in:', error);
    }
  };
  
  if (loading || user) {
    return <div className="flex items-center justify-center h-screen"><p>Loading...</p></div>;
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-8 bg-background">
       <div className="flex flex-col items-center justify-center w-full max-w-sm">
        <div className="glass-card p-8 rounded-2xl shadow-2xl w-full">
            <div className="flex justify-center mb-8">
                <Logo />
            </div>
            <h1 className="text-2xl font-bold text-center mb-2">Welcome to RuroWorld</h1>
            <p className="text-muted-foreground text-center mb-8">
                The creative social network for Shayari lovers.
            </p>
            <Button
                onClick={handleGoogleSignIn}
                variant="default"
                className="w-full bg-accent hover:bg-accent/90"
                size="lg"
            >
                Sign in with Google
            </Button>
            <p className="text-xs text-muted-foreground text-center mt-8">
                By signing in, you agree to our Terms of Service and Privacy Policy.
            </p>
        </div>
      </div>
    </main>
  );
}
