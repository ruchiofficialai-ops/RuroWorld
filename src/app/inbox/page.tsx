

'use client';

import { useState, useEffect, memo } from 'react';
import { useUser } from '@/hooks/use-user';
import { collection, query, where, onSnapshot, getDoc, doc, orderBy } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { UserData, Chat } from '@/types';
import { Skeleton } from '@/components/ui/skeleton';
import { useRouter } from 'next/navigation';
import { Input } from '@/components/ui/input';
import { Search, MessageSquare, ArrowLeft, Users } from 'lucide-react';
import { UserCard } from '@/components/user-card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { formatDistanceToNow } from 'date-fns';
import { Button } from '@/components/ui/button';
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

const ChatListItem = memo(({ chat }: { chat: Chat }) => {
    const { user: currentUser } = useUser();
    const router = useRouter();

    const timeAgo = chat.lastMessageTimestamp
        ? formatDistanceToNow(chat.lastMessageTimestamp.toDate(), { addSuffix: true })
        : '';
    
    let lastMessagePrefix = '';
    if (chat.lastMessageSenderId) {
        lastMessagePrefix = chat.lastMessageSenderId === currentUser?.uid ? 'You: ' : '';
    }

    // Handle Group Chat
    if (chat.isGroup) {
        return (
            <div onClick={() => router.push(`/chat/${chat.id}`)} className="p-3 hover:bg-muted/50 transition-colors cursor-pointer rounded-lg">
                <div className="flex items-center gap-4">
                    <Avatar className="h-12 w-12">
                        <AvatarImage src={chat.groupAvatar || undefined} />
                        <AvatarFallback><Users /></AvatarFallback>
                    </Avatar>
                    <div className="flex-1 overflow-hidden">
                        <div className="flex justify-between items-start">
                            <p className="font-bold">{chat.groupName || 'Group Chat'}</p>
                            <p className="text-xs text-muted-foreground flex-shrink-0">{timeAgo}</p>
                        </div>
                        <p className="text-sm text-muted-foreground truncate">{lastMessagePrefix}{chat.lastMessage}</p>
                    </div>
                </div>
            </div>
        );
    }
    
    // Handle 1-on-1 Chat
    if (!chat.otherUser) return null;

    return (
        <div onClick={() => router.push(`/chat/${chat.otherUser!.uid}`)} className="p-3 hover:bg-muted/50 transition-colors cursor-pointer rounded-lg">
            <div className="flex items-center gap-4">
                <Avatar className="h-12 w-12">
                    <AvatarImage src={chat.otherUser.photoURL || undefined} alt={chat.otherUser.username} />
                    <AvatarFallback>{chat.otherUser.username.charAt(0).toUpperCase()}</AvatarFallback>
                </Avatar>
                <div className="flex-1 overflow-hidden">
                    <div className="flex justify-between items-start">
                        <p className="font-bold">{chat.otherUser.username}</p>
                        <p className="text-xs text-muted-foreground flex-shrink-0">{timeAgo}</p>
                    </div>
                    <p className="text-sm text-muted-foreground truncate">{lastMessagePrefix}{chat.lastMessage}</p>
                </div>
            </div>
        </div>
    );
});
ChatListItem.displayName = 'ChatListItem';


export default function InboxPage() {
    const { user: currentUser, getUser } = useUser();
    const router = useRouter();

    const [chats, setChats] = useState<Chat[]>([]);
    const [loadingChats, setLoadingChats] = useState(true);

    const [searchQuery, setSearchQuery] = useState('');
    const [allUsers, setAllUsers] = useState<UserData[]>([]);
    const [searchResults, setSearchResults] = useState<UserData[]>([]);
    const [loadingSearch, setLoadingSearch] = useState(true);

    // Effect for fetching existing chats
    useEffect(() => {
        if (!currentUser) return;

        const chatsQuery = query(
            collection(db, `chats`), 
            where('participants', 'array-contains', currentUser.uid)
        );

        const unsubscribe = onSnapshot(chatsQuery, async (snapshot) => {
            let chatsData: Chat[] = await Promise.all(snapshot.docs.map(async (d) => {
                const chatData = d.data();
                
                if(chatData.isGroup) {
                    return {
                        id: d.id,
                        ...chatData
                    } as Chat;
                }

                const otherUserId = chatData.participants.find((p: string) => p !== currentUser.uid);
                
                if (!otherUserId) {
                    // This could be a group chat document that wasn't properly marked, or a solo chat. Ignore for now.
                    return null;
                }

                const otherUser = await getUser(otherUserId);
                
                return {
                    id: d.id,
                    ...chatData,
                    otherUser,
                } as Chat;
            }));
            
            // Filter out null values from failed lookups
            let validChats = chatsData.filter(c => c !== null) as Chat[];

            validChats.sort((a, b) => 
                (b.lastMessageTimestamp?.toMillis() || 0) - (a.lastMessageTimestamp?.toMillis() || 0)
            );
            
            setChats(validChats.filter(c => c.otherUser || c.isGroup));
            setLoadingChats(false);
        });

        return () => unsubscribe();
    }, [currentUser, getUser]);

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
            <div className="flex items-center gap-4 mb-4">
                <Button variant="ghost" size="icon" onClick={() => router.back()}>
                    <ArrowLeft />
                </Button>
                <h1 className="text-3xl font-bold">Inbox</h1>
            </div>

            <div className="flex items-center gap-2 mb-6">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder="Search for people to message..."
                        className="pl-10"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>
                <Button variant="outline" size="icon" asChild>
                    <Link href="/inbox/create-group">
                        <Users />
                    </Link>
                </Button>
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
                             chats.map(chat => (
                                <ChatListItem key={chat.id} chat={chat} />
                            ))
                        ) : (
                            <div className="text-center py-20 flex flex-col items-center">
                                <MessageSquare className="h-12 w-12 text-muted-foreground mb-4"/>
                                <h2 className="font-bold text-xl">Your Messages</h2>
                                <p className="text-muted-foreground">Search for people to start a conversation.</p>
                            </div>
                        )}
                    </>
                )}
            </div>
        </main>
    );
}
