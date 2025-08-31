
'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/hooks/use-user';
import { collection, query, where, onSnapshot, getDoc, doc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { UserData } from '@/types';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

const UserListSkeleton = () => (
    <div className="space-y-4 p-4">
        {[...Array(5)].map((_, i) => (
            <div key={i} className="flex items-center gap-4">
                <Skeleton className="h-14 w-14 rounded-full" />
                <div className="space-y-2 flex-1">
                    <Skeleton className="h-4 w-1/2" />
                    <Skeleton className="h-3 w-3/4" />
                </div>
            </div>
        ))}
    </div>
);

const ChatListItem = ({ user }: { user: UserData }) => {
    return (
        <Link href={`/chat/${user.uid}`}>
            <Card className="p-3 hover:bg-muted/50 transition-colors cursor-pointer">
                <div className="flex items-center gap-4">
                    <Avatar className="h-14 w-14">
                        <AvatarImage src={user.photoURL || undefined} alt={user.username} />
                        <AvatarFallback>{user.username.charAt(0).toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                        <p className="font-bold">{user.displayName}</p>
                        <p className="text-sm text-muted-foreground">@{user.username}</p>
                    </div>
                </div>
            </Card>
        </Link>
    );
}

export default function InboxPage() {
    const { user: currentUser } = useUser();
    const [chats, setChats] = useState<UserData[]>([]);
    const [loading, setLoading] = useState(true);
    const router = useRouter();

    useEffect(() => {
        if (!currentUser) return;

        // A real implementation would involve a `chats` subcollection for each user.
        // For this demo, we'll fetch all users the current user is following.
        const followingQuery = query(collection(db, `users/${currentUser.uid}/following`));

        const unsubscribe = onSnapshot(followingQuery, async (snapshot) => {
            if (snapshot.empty) {
                setChats([]);
                setLoading(false);
                return;
            }

            const userIds = snapshot.docs.map(d => d.id);
            const userPromises = userIds.map(id => getDoc(doc(db, 'users', id)));
            const userDocs = await Promise.all(userPromises);
            const usersData = userDocs
                .filter(d => d.exists())
                .map(d => d.data() as UserData);

            setChats(usersData);
            setLoading(false);
        });

        return () => unsubscribe();
    }, [currentUser]);

    const handleUserClick = (otherUserId: string) => {
        if (!currentUser) return;
        const chatId = [currentUser.uid, otherUserId].sort().join('_');
        router.push(`/chat/${chatId}`);
    };

    return (
        <main className="container mx-auto max-w-2xl p-4 sm:p-6 lg:p-8">
            <h1 className="text-3xl font-bold mb-6">Inbox</h1>
            <div className="space-y-3">
                {loading && <UserListSkeleton />}
                {!loading && chats.length === 0 && (
                    <p className="text-center text-muted-foreground py-10">You have no active chats.</p>
                )}
                {!loading && chats.map(chatUser => (
                     <div key={chatUser.uid} onClick={() => handleUserClick(chatUser.uid)}>
                        <ChatListItem user={chatUser} />
                    </div>
                ))}
            </div>
        </main>
    );
}
