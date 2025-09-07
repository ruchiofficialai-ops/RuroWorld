

'use client';

import React, { useState, useEffect, memo } from 'react';
import { useUser } from '@/hooks/use-user';
import { collection, query, where, onSnapshot, getDoc, doc, orderBy } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { UserData, Chat, Story } from '@/types';
import { Skeleton } from '@/components/ui/skeleton';
import { useRouter } from 'next/navigation';
import { Input } from '@/components/ui/input';
import { Search, MessageSquare, ArrowLeft, Users, PlusCircle, Music } from 'lucide-react';
import { UserCard } from '@/components/user-card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { formatDistanceToNow } from 'date-fns';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';


const ActiveUserCircle = memo(({ user, isCurrentUser, onNoteClick }: { user: UserData, isCurrentUser?: boolean, onNoteClick: (user: UserData) => void }) => {
    
    const hasActiveStory = user.hasActiveStory || false;

    return (
        <div className="flex flex-col items-center space-y-1.5 cursor-pointer group w-20" onClick={() => onNoteClick(user)}>
            <div className={cn(
                "relative rounded-full p-0.5",
                hasActiveStory && !isCurrentUser ? 'bg-gradient-to-tr from-yellow-400 via-red-500 to-purple-500' : ''
            )}>
                 <div className="p-0.5 bg-background rounded-full">
                    <Avatar className="h-16 w-16">
                        <AvatarImage src={user.photoURL || undefined} />
                        <AvatarFallback>{user.username.charAt(0).toUpperCase()}</AvatarFallback>
                    </Avatar>
                </div>

                {isCurrentUser ? (
                    <div className="absolute -bottom-1 -right-1 bg-background rounded-full p-0.5">
                        <PlusCircle className="h-5 w-5 text-primary" />
                    </div>
                ) : (
                    user.activeNote ? (
                         <div className="absolute -bottom-1 -right-1 bg-background p-1 rounded-full">
                            <Music className="h-4 w-4 text-accent animate-pulse" />
                        </div>
                    ) : (
                         user.status === 'online' && !hasActiveStory && <div className="absolute bottom-0 right-0 w-4 h-4 bg-green-500 rounded-full border-2 border-background" />
                    )
                )}
            </div>
            <p className="text-xs font-medium truncate w-full text-center">
                {isCurrentUser ? "Add Note" : user.username}
            </p>
        </div>
    )
});
ActiveUserCircle.displayName = 'ActiveUserCircle';


const NoteViewerDialog = ({ userWithNote, onClose, onMusicToggle, isPlaying }: { userWithNote: UserData, onClose: () => void, onMusicToggle: () => void, isPlaying: boolean }) => {
    if (!userWithNote.activeNote) return null;
    
    const { text, backgroundColor, textColor } = userWithNote.activeNote;

    return (
        <Dialog open={true} onOpenChange={(isOpen) => !isOpen && onClose()}>
            <DialogContent className="max-w-sm h-[60vh] p-0 flex flex-col glass-card border-none overflow-hidden" style={{ backgroundColor: backgroundColor || '#1a2a6c' }}>
                <DialogHeader className="sr-only">
                    <DialogTitle>Note by {userWithNote.username}</DialogTitle>
                </DialogHeader>
                 <div className="p-4 flex items-center gap-3 bg-black/20">
                     <Link href={`/profile/${userWithNote.uid}`} className="flex-shrink-0">
                        <Avatar>
                            <AvatarImage src={userWithNote.photoURL || undefined} />
                            <AvatarFallback>{userWithNote.username.charAt(0)}</AvatarFallback>
                        </Avatar>
                     </Link>
                     <p className="font-bold text-white">{userWithNote.username}</p>
                 </div>
                 <div className="flex-1 flex items-center justify-center text-center p-6">
                    <p className="text-2xl font-bold whitespace-pre-wrap" style={{ color: textColor || '#FFFFFF' }}>{text}</p>
                 </div>
                 {userWithNote.activeNote.musicUrl && (
                    <div className="p-4 flex justify-center">
                        <Button onClick={onMusicToggle} variant="secondary" size="icon" className="rounded-full">
                           <Music className={cn(isPlaying && "animate-pulse")} />
                        </Button>
                    </div>
                 )}
            </DialogContent>
        </Dialog>
    )
}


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
    const otherUser = chat.otherUser;
    if (!otherUser) return null;
    const chatId = chat.id.startsWith(otherUser.uid) ? chat.id : [currentUser?.uid, otherUser.uid].sort().join('_');


    return (
        <div onClick={() => router.push(`/chat/${chatId}`)} className="p-3 hover:bg-muted/50 transition-colors cursor-pointer rounded-lg">
            <div className="flex items-center gap-4">
                 <div className="relative">
                    <Avatar className="h-12 w-12">
                        <AvatarImage src={otherUser.photoURL || undefined} alt={otherUser.username} />
                        <AvatarFallback>{otherUser.username.charAt(0).toUpperCase()}</AvatarFallback>
                    </Avatar>
                    {otherUser.status === 'online' && <div className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-green-500 rounded-full border-2 border-background" />}
                 </div>
                <div className="flex-1 overflow-hidden">
                    <div className="flex justify-between items-start">
                        <p className="font-bold">{otherUser.username}</p>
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
    const { user: currentUser, userData, getUser } = useUser();
    const router = useRouter();

    const [chats, setChats] = useState<Chat[]>([]);
    const [loadingChats, setLoadingChats] = useState(true);

    const [searchQuery, setSearchQuery] = useState('');
    const [allUsers, setAllUsers] = useState<UserData[]>([]);
    const [searchResults, setSearchResults] = useState<UserData[]>([]);
    const [loadingSearch, setLoadingSearch] = useState(true);

    const [onlineUsers, setOnlineUsers] = useState<UserData[]>([]);
    const [userWithNoteToView, setUserWithNoteToView] = useState<UserData | null>(null);
    const audioRef = React.useRef<HTMLAudioElement | null>(null);
    const [isPlayingMusic, setIsPlayingMusic] = useState(false);

    // Effect for fetching existing chats
    useEffect(() => {
        if (!currentUser) return;

        const chatsQuery = query(
            collection(db, 'chats'),
            where('participants', 'array-contains', currentUser.uid)
        );

        const unsubscribe = onSnapshot(chatsQuery, async (snapshot) => {
            try {
                const chatsData: Chat[] = await Promise.all(snapshot.docs.map(async (d) => {
                    const chatData = d.data() as Omit<Chat, 'id'>;
                    
                    if(chatData.isGroup) {
                        return { id: d.id, ...chatData } as Chat;
                    }

                    const otherUserId = chatData.participants.find((p: string) => p !== currentUser.uid);
                    if (!otherUserId) return null;

                    const otherUser = await getUser(otherUserId);
                    return { id: d.id, ...chatData, otherUser } as Chat;
                }));
                
                const validChats = chatsData.filter(c => c !== null) as Chat[];

                // Filter out duplicate chats by ID
                const uniqueChats = Array.from(new Map(validChats.map(chat => [chat.id, chat])).values());

                // Sort chats by timestamp
                uniqueChats.sort((a, b) => {
                    const timeA = a.lastMessageTimestamp?.toMillis() || 0;
                    const timeB = b.lastMessageTimestamp?.toMillis() || 0;
                    return timeB - timeA;
                });
                
                setChats(uniqueChats.filter(c => c.otherUser || c.isGroup));
            } catch (error) {
                 console.error("Error processing chats snapshot:", error);
                 setLoadingChats(true);
            } finally {
                setLoadingChats(false);
            }
        }, (error) => {
            console.error("Firestore snapshot error (likely index not ready):", error);
            setLoadingChats(true);
        });

        return () => unsubscribe();
    }, [currentUser, getUser]);

    // Effect for fetching users for search and online status bar
    useEffect(() => {
        if (!currentUser) return;
        setLoadingSearch(true);
        const usersQuery = query(collection(db, 'users'), where('uid', '!=', currentUser.uid));
        const unsubscribe = onSnapshot(usersQuery, (snapshot) => {
            const usersData = snapshot.docs.map(doc => doc.data() as UserData);
            setAllUsers(usersData);
            
            const now = new Date();
            const onlineWithNotes = usersData.filter(u => u.status === 'online' || (u.activeNote && u.activeNote.expiresAt.toDate() > now));
            setOnlineUsers(onlineWithNotes);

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

    const handleNoteClick = (user: UserData) => {
        if (user.uid === currentUser?.uid) {
            router.push('/create/note');
        } else if (user.activeNote) {
            const now = new Date();
            if (user.activeNote.expiresAt.toDate() > now) {
              setUserWithNoteToView(user);
            }
        } else {
             router.push(`/profile/${user.uid}`);
        }
    };
    
    useEffect(() => {
        if (userWithNoteToView?.activeNote?.musicUrl) {
            const audio = new Audio(userWithNoteToView.activeNote.musicUrl);
            audioRef.current = audio;
            audio.loop = true;
            audio.play().catch(e => console.log(e));
            setIsPlayingMusic(true);
        }
        return () => {
            audioRef.current?.pause();
            audioRef.current = null;
            setIsPlayingMusic(false);
        }
    }, [userWithNoteToView]);

    const handleMusicToggle = () => {
        if (audioRef.current) {
            if (isPlayingMusic) {
                audioRef.current.pause();
                setIsPlayingMusic(false);
            } else {
                audioRef.current.play().catch(e => console.log(e));
                setIsPlayingMusic(true);
            }
        }
    };

    const handleUserClick = (otherUserId: string) => {
        const chatId = [currentUser!.uid, otherUserId].sort().join('_');
        router.push(`/chat/${chatId}`);
    };

    const isLoading = loadingChats || loadingSearch;
    const showSearchResults = searchQuery.length > 0;

    return (
        <>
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
                
                 <div className="mb-6">
                    <ScrollArea>
                        <div className="flex space-x-4">
                             {userData && <ActiveUserCircle user={userData} isCurrentUser onNoteClick={handleNoteClick} />}
                            {onlineUsers.map(user => (
                                <ActiveUserCircle key={user.uid} user={user} onNoteClick={handleNoteClick} />
                            ))}
                        </div>
                        <ScrollBar orientation="horizontal" />
                    </ScrollArea>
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
            {userWithNoteToView && (
                <NoteViewerDialog 
                    userWithNote={userWithNoteToView} 
                    onClose={() => setUserWithNoteToView(null)}
                    onMusicToggle={handleMusicToggle}
                    isPlaying={isPlayingMusic}
                />
            )}
        </>
    );
}
