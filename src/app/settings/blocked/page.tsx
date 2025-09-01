

'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/hooks/use-user';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, getDoc, doc } from 'firebase/firestore';
import type { UserData, BlockedUser } from '@/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { ArrowLeft, UserX, ShieldCheck } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { UserCard } from '@/components/user-card';
import { unblockUser } from '@/lib/firebase-actions';
import { useToast } from '@/hooks/use-toast';

const BlockedListSkeleton = () => (
  <div className="space-y-4">
    {[...Array(3)].map((_, i) => (
      <div key={i} className="flex items-center gap-4 p-2">
        <Skeleton className="h-12 w-12 rounded-full" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-3 w-3/4" />
        </div>
        <Skeleton className="h-10 w-24 rounded-md" />
      </div>
    ))}
  </div>
);

export default function BlockedUsersPage() {
    const { user, loading: userLoading } = useUser();
    const router = useRouter();
    const { toast } = useToast();
    const [blockedUsers, setBlockedUsers] = useState<UserData[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (userLoading) return;
        if (!user) {
            router.push('/login');
            return;
        }

        setLoading(true);
        const blockedRef = collection(db, `users/${user.uid}/blocked`);

        const unsubscribe = onSnapshot(blockedRef, async (snapshot) => {
            const blockedIds = snapshot.docs.map(doc => doc.id);
            if (blockedIds.length === 0) {
                setBlockedUsers([]);
                setLoading(false);
                return;
            }

            const userPromises = blockedIds.map(id => getDoc(doc(db, 'users', id)));
            const userDocs = await Promise.all(userPromises);
            
            const usersData = userDocs
                .filter(doc => doc.exists())
                .map(doc => doc.data() as UserData);
            
            setBlockedUsers(usersData);
            setLoading(false);
        }, (error) => {
            console.error("Error fetching blocked users: ", error);
            setLoading(false);
        });

        return () => unsubscribe();
    }, [user, userLoading, router]);

    const handleUnblock = async (targetUserId: string) => {
        if (!user) return;
        try {
            await unblockUser(user.uid, targetUserId);
            toast({ title: "User unblocked", description: "You can now interact with this user again." });
        } catch (error) {
            toast({ title: "Failed to unblock", variant: "destructive" });
        }
    }

    return (
        <main className="container mx-auto max-w-2xl p-4">
            <Card className="glass-card border-none shadow-lg">
                <CardHeader>
                    <div className="flex items-center gap-4">
                        <Button variant="ghost" size="icon" onClick={() => router.back()}>
                            <ArrowLeft />
                        </Button>
                        <div className='flex items-center gap-2'>
                           <UserX className="h-6 w-6"/>
                           <CardTitle>Blocked Accounts</CardTitle>
                        </div>
                    </div>
                    <CardDescription className="ml-14">
                        Users you block can no longer see your profile, posts, or message you.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {loading ? (
                        <BlockedListSkeleton />
                    ) : blockedUsers.length > 0 ? (
                        <div className="space-y-2">
                           {blockedUsers.map(blockedUser => (
                                <div key={blockedUser.uid} className="flex items-center p-2 rounded-lg hover:bg-muted/50">
                                    <UserCard user={blockedUser} className="flex-1 border-none shadow-none !p-0" />
                                    <Button size="sm" variant="secondary" onClick={() => handleUnblock(blockedUser.uid)}>
                                        <ShieldCheck className="h-4 w-4 mr-2" />
                                        Unblock
                                    </Button>
                                </div>
                           ))}
                        </div>
                    ) : (
                        <div className="text-center py-20 flex flex-col items-center">
                            <UserX className="h-12 w-12 text-muted-foreground mb-4"/>
                            <h2 className="font-bold text-xl">No Blocked Users</h2>
                            <p className="text-muted-foreground">You haven't blocked anyone yet.</p>
                        </div>
                    )}
                </CardContent>
            </Card>
        </main>
    );
}
