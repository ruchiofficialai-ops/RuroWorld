
'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/hooks/use-user';
import { collection, query, where, onSnapshot, getDoc, doc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { UserData } from '@/types';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Input } from '@/components/ui/input';
import { Search, MessageSquare } from 'lucide-react';
import { UserCard } from '@/components/user-card';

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
    const router = useRouter();
    return (
        <div onClick={() => router.push(`/chat/${user.uid}`)}>
            <UserCard user={user} className="p-3 hover:bg-muted/50 transition-colors cursor-pointer border-none shadow-none" />
        </div>
    );
}

export default function InboxPage() {
    const { user: currentUser } = useUser();
    const router = useRouter();

    const [chats, setChats] = useState<UserData[]>([]);
    const [loadingChats, setLoadingChats] = useState(true);

    const [searchQuery, setSearchQuery] = useState('');
    const [allUsers, setAllUsers] = useState<UserData[]>([]);
    const [searchResults, setSearchResults] = useState<UserData[]>([]);
    const [loadingSearch, setLoadingSearch] = useState(true);

    // Effect for fetching existing chats (following list)
    useEffect(() => {
        if (!currentUser) return;

        const followingQuery = query(collection(db, `users/${currentUser.uid}/following`));

        const unsubscribe = onSnapshot(followingQuery, async (snapshot) => {
            if (snapshot.empty) {
                setChats([]);
                setLoadingChats(false);
                return;
            }

            const userIds = snapshot.docs.map(d => d.id);
            const userPromises = userIds.map(id => getDoc(doc(db, 'users', id)));
            const userDocs = await Promise.all(userPromises);
            const usersData = userDocs
                .filter(d => d.exists())
                .map(d => d.data() as UserData);

            setChats(usersData);
            setLoadingChats(false);
        });

        return () => unsubscribe();
    }, [currentUser]);

    // Effect for fetching all users for search
    useEffect(() => {
        if (!currentUser) return;
        setLoadingSearch(true);
        const usersQuery = query(collection(db, 'users'), where('uid', '!=', currentUser.uid));
        const unsubscribe = onSnapshot(usersQuery, (snapshot) => {
            const usersData = snapshot.docs.map(doc => doc.data() as UserData);
            setAllUsers(usersData);
            setLoadingSearch(false);
        });

        return () => unsubscribe();
    }, [currentUser]);


    // Effect for filtering users based on search query
    useEffect(() => {
        if (!searchQuery) {
            setSearchResults([]);
            return;
        }

        const lowercasedQuery = searchQuery.toLowerCase();
        const filtered = allUsers.filter(user =>
            user.username.toLowerCase().includes(lowercasedQuery) ||
            (user.displayName && user.displayName.toLowerCase().includes(lowercasedQuery))
        );
        setSearchResults(filtered);

    }, [searchQuery, allUsers]);

    const handleUserClick = (otherUserId: string) => {
        router.push(`/chat/${otherUserId}`);
    };

    const isLoading = loadingChats || loadingSearch;
    const showSearchResults = searchQuery.length > 0;

    return (
        <main className="container mx-auto max-w-2xl p-4 sm:p-6 lg:p-8">
            <h1 className="text-3xl font-bold mb-4">Inbox</h1>

            <div className="relative mb-6">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search for people..."
                className="pl-10"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            <div className="space-y-3">
                {isLoading && <UserListSkeleton />}
                
                {!isLoading && showSearchResults && (
                    <>
                        {searchResults.length > 0 ? (
                             searchResults.map(user => (
                                <div key={user.uid} onClick={() => handleUserClick(user.uid)}>
                                    <UserCard user={user} className="p-3 hover:bg-muted/50 transition-colors cursor-pointer border-none shadow-none" />
                                </div>
                            ))
                        ) : (
                            <p className="text-center text-muted-foreground py-10">No users found for &quot;{searchQuery}&quot;.</p>
                        )}
                    </>
                )}

                {!isLoading && !showSearchResults && (
                     <>
                        {chats.length > 0 ? (
                             chats.map(chatUser => (
                                <ChatListItem key={chatUser.uid} user={chatUser} />
                            ))
                        ) : (
                            <div className="text-center py-20 flex flex-col items-center">
                                <MessageSquare className="h-12 w-12 text-muted-foreground mb-4"/>
                                <h2 className="font-bold text-xl">Your Messages</h2>
                                <p className="text-muted-foreground">Follow people to start a conversation.</p>
                            </div>
                        )}
                    </>
                )}
            </div>
        </main>
    );
}
