
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { doc, getDoc, setDoc, writeBatch, serverTimestamp, updateDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { useUser } from '@/hooks/use-user';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { claimUsername } from '@/lib/firebase-actions';

export default function ChooseUsernamePage() {
  const { user, userData, loading: userLoading } = useUser();
  const router = useRouter();
  const { toast } = useToast();
  const [username, setUsername] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isAvailable, setIsAvailable] = useState<boolean | null>(null);

  useEffect(() => {
    if (!userLoading && !user) {
      router.push('/login');
    }
  }, [user, userLoading, router]);

  const checkUsernameAvailability = async (name: string) => {
    if (name.length < 3) {
      setIsAvailable(null);
      return;
    }
    const usernameRef = doc(db, 'usernames', name);
    const usernameSnap = await getDoc(usernameRef);
    setIsAvailable(!usernameSnap.exists());
  };

  const handleUsernameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newUsername = e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '');
    setUsername(newUsername);
    checkUsernameAvailability(newUsername);
  };

  const handleClaimUsername = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isAvailable || username.length < 3) return;

    setIsLoading(true);
    try {
      await claimUsername(user.uid, username);

      // If the user document was created via Google Sign-In, it exists but needs username
      // and potentially other details.
      const userRef = doc(db, 'users', user.uid);
      if (userData) {
        // User data exists, just update it
        const updates: { [key: string]: any } = { username };
        if (username === 'ruroworld') {
          updates.isOwner = true;
        }
         await updateDoc(userRef, updates);
      } else {
        // This case is for when the user document doesn't exist yet, 
        // e.g., if Google Sign-In flow was interrupted.
        await setDoc(userRef, {
            uid: user.uid,
            email: user.email,
            displayName: user.displayName || username,
            photoURL: user.photoURL,
            createdAt: serverTimestamp(),
            followersCount: 0,
            followingCount: 0,
            postsCount: 0,
            isPrivate: false,
            bio: '',
            isPremium: false,
            isVerified: false,
            isOwner: username === 'ruroworld', // Grant owner status if username is 'ruroworld'
            hasAcceptedTerms: false,
            status: 'online',
            lastSeen: serverTimestamp(),
            username: username,
            usernameLastChangedAt: serverTimestamp()
        }, { merge: true });
      }

      toast({ title: "Username claimed successfully!"});
      router.push('/');
    } catch (error) {
      console.error('Error claiming username:', error);
      const errorMessage = error instanceof Error ? error.message : "Please try another one.";
      toast({ title: "Failed to claim username", description: errorMessage, variant: "destructive"});
    } finally {
      setIsLoading(false);
    }
  };

  if (userLoading) {
    return <div className="flex items-center justify-center h-screen"><p>Loading...</p></div>;
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-8 bg-background">
      <div className="w-full max-w-md text-center">
        <h1 className="text-3xl font-bold mb-4">Choose Your Username</h1>
        <p className="text-muted-foreground mb-8">
          Pick a unique username. You can always change it later.
        </p>
        <form onSubmit={handleClaimUsername} className="space-y-4">
          <div className="relative">
            <Input
              type="text"
              placeholder="your_unique_username"
              value={username}
              onChange={handleUsernameChange}
              className="pl-10 text-center text-lg h-12"
            />
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground">@</span>
          </div>
          {isAvailable === true && (
            <p className="text-green-500">@{username} is available!</p>
          )}
          {isAvailable === false && (
            <p className="text-destructive">@{username} is taken.</p>
          )}
          <Button
            type="submit"
            disabled={isLoading || !isAvailable || username.length < 3}
            className="w-full"
            size="lg"
          >
            {isLoading ? <Loader2 className="animate-spin" /> : 'Claim Username'}
          </Button>
        </form>
      </div>
    </main>
  );
}
