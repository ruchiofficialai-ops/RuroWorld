
'use client';

import { useParams, useRouter } from "next/navigation";
import { useUser } from "@/hooks/use-user";
import { useEffect, useState, useRef } from "react";
import { doc, getDoc, collection, query, onSnapshot, orderBy, where, getDocs, Timestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { sendMessage, blockUser, unblockUser } from "@/lib/firebase-actions";
import type { UserData, Comment as MessageType } from "@/types";
import { ArrowLeft, Send, MoreVertical, User, Wallpaper, UserCog, BellOff, Search, Timer, Eraser, ShieldAlert, ShieldCheck, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { format, isToday, isYesterday } from 'date-fns';
import { cn } from "@/lib/utils";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

const ChatBubble = ({ message, isOwnMessage }: { message: MessageType, isOwnMessage: boolean }) => {
    return (
        <div className={cn("flex w-full", isOwnMessage ? "justify-end" : "justify-start")}>
            <div className={cn(
                "p-3 rounded-2xl max-w-sm sm:max-w-md",
                isOwnMessage ? "bg-primary text-primary-foreground rounded-br-none" : "bg-muted rounded-bl-none"
            )}>
                <p className="text-sm">{message.text}</p>
                 <p className="text-xs mt-1 opacity-70 text-right">
                    {message.createdAt ? format(message.createdAt.toDate(), 'p') : 'sending...'}
                </p>
            </div>
        </div>
    );
}

const DateSeparator = ({ date }: { date: Date }) => {
  let formattedDate: string;
  if (isToday(date)) {
    formattedDate = 'Today';
  } else if (isYesterday(date)) {
    formattedDate = 'Yesterday';
  } else {
    formattedDate = format(date, 'MMMM d, yyyy');
  }

  return (
    <div className="text-center text-xs text-muted-foreground my-4">
      {formattedDate}
    </div>
  );
};


export default function ChatPage() {
    const { chatId } = useParams();
    const router = useRouter();
    const { user: currentUser, userData: currentUserData } = useUser();
    const { toast } = useToast();
    
    const [otherUser, setOtherUser] = useState<UserData | null>(null);
    const [messages, setMessages] = useState<MessageType[]>([]);
    const [newMessage, setNewMessage] = useState('');
    const [loading, setLoading] = useState(true);
    const [chatIdState, setChatIdState] = useState<string | null>(null);
    const [isBlockedByMe, setIsBlockedByMe] = useState(false);
    const [isBlockedByOther, setIsBlockedByOther] = useState(false);
    
    const messagesEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    useEffect(() => {
        if (!currentUser || !chatId) return;
        
        const otherUserId = chatId as string;
        
        const userRef = doc(db, 'users', otherUserId);
        const unsubUser = onSnapshot(userRef, (docSnap) => {
             if (docSnap.exists()) {
                setOtherUser(docSnap.data() as UserData);
            } else {
                 router.push('/inbox');
            }
        });

        const chatDocId = [currentUser.uid, otherUserId].sort().join('_');
        setChatIdState(chatDocId);

        const messagesQuery = query(
            collection(db, `chats/${chatDocId}/messages`),
            orderBy("createdAt", "asc")
        );
        
        const unsubMessages = onSnapshot(messagesQuery, (querySnapshot) => {
            const msgs = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as MessageType));
            setMessages(msgs);
            setLoading(false);
        });

        // Check block status
        const myBlockRef = doc(db, `users/${currentUser.uid}/blocked`, otherUserId);
        const unsubMyBlock = onSnapshot(myBlockRef, (doc) => setIsBlockedByMe(doc.exists()));
        
        const otherBlockRef = doc(db, `users/${otherUserId}/blocked`, currentUser.uid);
        const unsubOtherBlock = onSnapshot(otherBlockRef, (doc) => setIsBlockedByOther(doc.exists()));


        return () => {
            unsubUser();
            unsubMessages();
            unsubMyBlock();
            unsubOtherBlock();
        }
        
    }, [chatId, currentUser, router]);

    const handleSendMessage = async () => {
        if (!newMessage.trim() || !currentUser || !chatIdState || !otherUser || isBlockedByMe || isBlockedByOther) return;
        
        const text = newMessage;
        setNewMessage('');
        
        try {
            await sendMessage(chatIdState, currentUser.uid, otherUser.uid, text);
        } catch (error) {
            console.error("Error sending message: ", error);
            setNewMessage(text);
        }
    }
    
    const handleMenuClick = (action: string) => {
        toast({ title: "Coming Soon!", description: `The "${action}" feature is not yet implemented.`})
    }

    const handleBlockToggle = async () => {
        if (!currentUser || !otherUser) return;
        try {
            if (isBlockedByMe) {
                await unblockUser(currentUser.uid, otherUser.uid);
                toast({ title: 'User Unblocked', description: `You can now send messages to ${otherUser.username}.` });
            } else {
                await blockUser(currentUser.uid, otherUser.uid);
                toast({ title: 'User Blocked', description: `You have blocked ${otherUser.username}.`, variant: "destructive" });
            }
        } catch (error) {
             toast({ title: 'Action Failed', description: `Could not ${isBlockedByMe ? 'unblock' : 'block'} user.`, variant: 'destructive' });
        }
    }


    if (loading || !otherUser || !currentUserData) {
        return (
            <div className="flex flex-col h-screen">
                <header className="flex items-center gap-4 border-b p-3">
                    <Button variant="ghost" size="icon" onClick={() => router.back()}><ArrowLeft /></Button>
                    <Skeleton className="h-10 w-10 rounded-full" />
                    <div className="space-y-2">
                        <Skeleton className="h-4 w-24" />
                        <Skeleton className="h-3 w-16" />
                    </div>
                </header>
                 <main className="flex-1 p-4 overflow-y-auto space-y-4">
                    <Skeleton className="h-16 w-3/4 rounded-lg" />
                    <Skeleton className="h-12 w-1/2 rounded-lg self-end ml-auto" />
                    <Skeleton className="h-20 w-2/3 rounded-lg" />
                </main>
            </div>
        );
    }
    
    let lastMessageDate: Date | null = null;
    const isChatDisabled = isBlockedByMe || isBlockedByOther;


    return (
        <div className="flex flex-col h-screen bg-background">
            <header className="flex items-center gap-4 border-b p-3 sticky top-0 bg-background/95 backdrop-blur-sm z-10">
                <Button variant="ghost" size="icon" onClick={() => router.back()}>
                    <ArrowLeft />
                </Button>
                <Avatar>
                    <AvatarImage src={otherUser.photoURL || undefined} alt={otherUser.username}/>
                    <AvatarFallback>{otherUser.username.charAt(0).toUpperCase()}</AvatarFallback>
                </Avatar>
                <div className="flex-1">
                    <p className="font-bold">{otherUser.displayName}</p>
                    <p className="text-xs text-muted-foreground">{otherUser.status}</p>
                </div>
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                            <MoreVertical />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                        <DropdownMenuItem onClick={() => router.push(`/profile/${otherUser.uid}`)}>
                            <User className="mr-2 h-4 w-4" />
                            <span>View Profile</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleMenuClick('Change Wallpaper')}>
                            <Wallpaper className="mr-2 h-4 w-4" />
                            <span>Change Wallpaper</span>
                        </DropdownMenuItem>
                         <DropdownMenuItem onClick={() => handleMenuClick('Set Nickname')}>
                            <UserCog className="mr-2 h-4 w-4" />
                            <span>Set Nickname</span>
                        </DropdownMenuItem>
                         <DropdownMenuItem onClick={() => handleMenuClick('Mute Notifications')}>
                            <BellOff className="mr-2 h-4 w-4" />
                            <span>Mute Notifications</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleMenuClick('Search')}>
                            <Search className="mr-2 h-4 w-4" />
                            <span>Search</span>
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={() => handleMenuClick('Disappearing Messages')}>
                            <Timer className="mr-2 h-4 w-4" />
                            <span>Disappearing Messages</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => handleMenuClick('Clear Chat')}>
                            <Eraser className="mr-2 h-4 w-4" />
                            <span>Clear Chat</span>
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={handleBlockToggle} className={cn(isBlockedByMe && "text-destructive")}>
                            {isBlockedByMe ? <ShieldCheck className="mr-2 h-4 w-4" /> : <ShieldAlert className="mr-2 h-4 w-4" />}
                            <span>{isBlockedByMe ? 'Unblock User' : 'Block User'}</span>
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </header>
            <main className="flex-1 p-4 overflow-y-auto space-y-4">
                 {messages.map((msg) => {
                    let showDateSeparator = false;
                    const messageDate = msg.createdAt ? msg.createdAt.toDate() : new Date();

                    if (!lastMessageDate || lastMessageDate.toDateString() !== messageDate.toDateString()) {
                        showDateSeparator = true;
                        lastMessageDate = messageDate;
                    }
                    
                    return (
                        <div key={msg.id}>
                            {showDateSeparator && <DateSeparator date={messageDate} />}
                            <ChatBubble message={msg} isOwnMessage={msg.senderId === currentUser?.uid} />
                        </div>
                    );
                })}
                <div ref={messagesEndRef} />
            </main>
            <footer className="p-4 border-t sticky bottom-0 bg-background">
                {isChatDisabled ? (
                    <Alert variant={isBlockedByMe ? "destructive" : "default"} className="text-center">
                        <Shield className="h-4 w-4" />
                        <AlertTitle>Chat Disabled</AlertTitle>
                        <AlertDescription>
                            {isBlockedByMe 
                                ? `You have blocked ${otherUser.username}. You must unblock them to send messages.`
                                : `${otherUser.username} has blocked you.`
                            }
                        </AlertDescription>
                    </Alert>
                ) : (
                    <div className="flex items-center gap-2">
                        <Input 
                            placeholder="Type a message..." 
                            className="flex-1"
                            value={newMessage}
                            onChange={(e) => setNewMessage(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                        />
                        <Button size="icon" onClick={handleSendMessage} disabled={!newMessage.trim()}>
                            <Send className="h-4 w-4" />
                        </Button>
                    </div>
                )}
            </footer>
        </div>
    );
}
