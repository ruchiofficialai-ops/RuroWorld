

'use client';

import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useUser } from "@/hooks/use-user";
import { useEffect, useState, useRef, ChangeEvent, memo } from "react";
import { doc, collection, query, onSnapshot, orderBy, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { sendMessage, blockUser, unblockUser, toggleOwnerStatus, toggleVerifiedStatus, togglePremiumStatus, grantCoinsToUser, toggleSellerStatus } from "@/lib/firebase-actions";
import type { UserData, Comment as MessageType, Post, Chat, Product } from "@/types";
import { ArrowLeft, Send, MoreVertical, User, Wallpaper, UserCog, BellOff, Search, Timer, Eraser, ShieldAlert, ShieldCheck, Shield, Paperclip, X, Image as ImageIcon, Video as VideoIcon, Type as TextIcon, Camera, Mic, CheckCircle2, Star, Coins, Store, Dices } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { format, isToday, isYesterday, formatDistanceToNowStrict } from 'date-fns';
import { cn } from "@/lib/utils";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator, DropdownMenuSub, DropdownMenuSubTrigger, DropdownMenuSubContent } from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import Image from 'next/image';
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { uploadFile } from "@/lib/storage-service";
import Link from 'next/link';
import { VerifiedTick, GoldenTickGrantIcon, GoldenTickRevokeIcon } from "@/components/verified-tick";
import { PostCard } from "@/components/post-card";
import { Card, CardHeader, CardContent } from "@/components/ui/card";


const SharedPostBubble = memo(({ post }: { post: Partial<Post | Product> }) => {
    const router = useRouter();

    if (!post || !post.id) {
        return (
            <div className="w-full max-w-sm rounded-2xl overflow-hidden border bg-card text-card-foreground shadow-lg p-4">
                <p className="text-sm text-muted-foreground">Post not available.</p>
            </div>
        );
    }
    
    const isProduct = 'sellerName' in post;
    const postType = isProduct ? 'Product' : (post as Post).type;

    let linkHref = `/post/${post.id}`;
    if (postType === 'long-video') linkHref = `/watch/${post.id}`;
    else if (postType === 'reel') linkHref = `/reels`;
    else if (isProduct) linkHref = `/market/${post.id}`;

    const getPostTypeDisplay = () => {
        switch (postType) {
            case 'long-video': return 'Video';
            case 'reel': return 'Reel';
            case 'image': return 'Photo';
            case 'text': return 'Shayari';
            case 'Product': return 'Product';
            default: return 'Post';
        }
    };
    
    const mediaUrl = (post as Post).imageUrl || (post as Post).videoUrl || (post as Product).photoURL;
    const authorUsername = (post as Post).authorUsername || (post as Product).sellerName;
    const authorAvatarUrl = (post as Post).authorAvatarUrl || (post as Product).sellerPhotoURL;
    const textContent = (post as Post).textContent || (post as Product).description;

    const MiniPostCard = () => (
        <div className="w-full max-w-xs rounded-2xl overflow-hidden border bg-card text-card-foreground shadow-lg hover:shadow-xl transition-shadow duration-300 transform hover:-translate-y-1">
             <div className="p-3 flex items-center gap-3 border-b">
                <Avatar className="h-8 w-8">
                    <AvatarImage src={authorAvatarUrl || undefined} />
                    <AvatarFallback>{authorUsername?.charAt(0)}</AvatarFallback>
                </Avatar>
                <div>
                    <p className="text-sm font-bold">{authorUsername}</p>
                    <p className="text-xs text-muted-foreground">{getPostTypeDisplay()}</p>
                </div>
            </div>
            {(textContent || mediaUrl) && (
                <div className="p-3 bg-muted/50">
                    {textContent && <p className="text-sm font-semibold truncate">{textContent}</p>}
                    {!textContent && mediaUrl && <p className="text-sm text-muted-foreground italic">View media</p>}
                </div>
            )}
            <div className="p-3">
                <Button className="w-full" onClick={() => router.push(linkHref)}>View {getPostTypeDisplay()}</Button>
            </div>
        </div>
    );

    return <MiniPostCard />;
});
SharedPostBubble.displayName = 'SharedPostBubble';


const MediaBubble = memo(({ url, type }: { url: string, type: 'image' | 'video' | 'audio' }) => {
    if (type === 'audio') {
        return <audio src={url} controls className="w-full max-w-xs" />
    }
    return (
        <Dialog>
            <DialogTrigger asChild>
                <div className="relative w-64 h-64 cursor-pointer">
                    {type === 'image' ? (
                        <Image src={url} alt="Shared media" fill className="object-cover rounded-lg" />
                    ) : (
                        <video src={url} className="w-full h-full object-cover rounded-lg" />
                    )}
                </div>
            </DialogTrigger>
            <DialogContent className="max-w-3xl p-0">
                 {type === 'image' ? (
                    <Image src={url} alt="Shared media" width={1000} height={1000} className="w-full h-auto object-contain rounded-lg" />
                ) : (
                    <video src={url} controls autoPlay className="w-full h-auto rounded-lg" />
                )}
            </DialogContent>
        </Dialog>
    )
});
MediaBubble.displayName = 'MediaBubble';

const ChatBubble = memo(({ message, isOwnMessage }: { message: MessageType, isOwnMessage: boolean }) => {
    
    if (message.isSystemMessage) {
        return (
            <div className="text-center text-xs text-muted-foreground my-2">
                {message.text}
            </div>
        )
    }

    if (message.sharedPost) {
        return (
             <div className={cn("flex w-full my-2", isOwnMessage ? "justify-end" : "justify-start")}>
                <div className="p-2 bg-transparent max-w-sm">
                     <SharedPostBubble post={message.sharedPost} />
                </div>
            </div>
        )
    }

    if (message.mediaUrl && message.mediaType) {
         return (
             <div className={cn("flex w-full", isOwnMessage ? "justify-end" : "justify-start")}>
                <div className={cn("p-2", message.mediaType !== 'audio' ? 'bg-transparent' : isOwnMessage ? 'bg-primary/20 rounded-lg' : 'bg-muted rounded-lg')}>
                    <MediaBubble url={message.mediaUrl} type={message.mediaType as 'image' | 'video' | 'audio'} />
                </div>
            </div>
         )
    }

    const getFormattedTime = () => {
        if (!message.createdAt) {
            return 'sending...';
        }
        if (typeof message.createdAt === 'object' && 'toDate' in message.createdAt) {
             return format(message.createdAt.toDate(), 'p');
        }
        const date = new Date(message.createdAt as any);
        if (!isNaN(date.getTime())) {
            return format(date, 'p');
        }
        return '...';
    };

    return (
        <div className={cn("flex w-full", isOwnMessage ? "justify-end" : "justify-start")}>
            <div className={cn(
                "p-3 rounded-2xl max-w-sm sm:max-w-md",
                 message.text && message.text.startsWith('Replied to your story:') ? "bg-muted text-muted-foreground" : "animated-gradient-background text-primary-foreground",
                 isOwnMessage ? "rounded-br-none" : "rounded-bl-none"
            )}>
                <p className="text-sm whitespace-pre-wrap">{message.text}</p>
                 <p className="text-xs mt-1 opacity-70 text-right">
                    {getFormattedTime()}
                </p>
            </div>
        </div>
    );
});
ChatBubble.displayName = 'ChatBubble';

const DateSeparator = ({ date }: { date: Date | string }) => {
  const d = typeof date === 'string' ? new Date(date) : date;
  let formattedDate: string;
  if (isToday(d)) {
    formattedDate = 'Today';
  } else if (isYesterday(d)) {
    formattedDate = 'Yesterday';
  } else {
    formattedDate = format(d, 'MMMM d, yyyy');
  }

  return (
    <div className="text-center text-xs text-muted-foreground my-4">
      {formattedDate}
    </div>
  );
};

const MediaPreview = ({ file, onRemove }: { file: File, onRemove: () => void }) => {
    const previewUrl = URL.createObjectURL(file);
    const isImage = file.type.startsWith('image/');
    const isVideo = file.type.startsWith('video/');
    
    return (
         <div className="relative w-24 h-24 rounded-lg overflow-hidden border p-1">
             {isImage ? (
                <Image src={previewUrl} alt="Preview" fill className="object-cover rounded-md" />
             ) : isVideo ? (
                <video src={previewUrl} className="w-full h-full object-cover rounded-md" />
             ) : (
                <div className="w-full h-full flex items-center justify-center bg-muted">
                    <Mic className="h-8 w-8 text-muted-foreground" />
                </div>
             )}
            <Button size="icon" variant="destructive" className="absolute top-1 right-1 h-6 w-6 z-10" onClick={onRemove}>
                <X className="h-4 w-4" />
            </Button>
        </div>
    )
}

export default function ChatPage() {
    const { chatId } = useParams();
    const router = useRouter();
    const searchParams = useSearchParams();
    const { user: currentUser, userData: currentUserData, getUser } = useUser();
    const { toast } = useToast();
    
    const [otherUser, setOtherUser] = useState<UserData | null>(null);
    const [chatData, setChatData] = useState<Chat | null>(null);
    const [messages, setMessages] = useState<MessageType[]>([]);
    const [newMessage, setNewMessage] = useState('');
    const [mediaFile, setMediaFile] = useState<File | null>(null);
    const [loading, setLoading] = useState(true);
    const [isBlockedByMe, setIsBlockedByMe] = useState(false);
    const [isBlockedByOther, setIsBlockedByOther] = useState(false);
    
    const [isRecording, setIsRecording] = useState(false);
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);

    const messagesEndRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const autoReplySentRef = useRef(false);

    const isVaultChat = searchParams.get('vault') === 'true';

    const handleBack = () => {
        if (isVaultChat) {
            router.push('/vault');
        } else {
            router.back();
        }
    }

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    useEffect(() => {
        if (!currentUser || !chatId) return;
        
        let unsubUser: (() => void) | null = null;
        let unsubMessages: (() => void) | null = null;
        let unsubMyBlock: (() => void) | null = null;
        let unsubOtherBlock: (() => void) | null = null;
        let unsubChat: (() => void) | null = null;
        let otherUserId: string | null = null;

        const setupChat = async () => {
            const chatDocId = chatId as string;
            let currentChatPath: string;

            if (isVaultChat) {
                otherUserId = chatId as string;
                currentChatPath = `users/${currentUser.uid}/vault_chats/${otherUserId}/messages`;
            } else {
                 currentChatPath = `chats/${chatDocId}/messages`;
                 const chatDocRef = doc(db, 'chats', chatDocId);
                 unsubChat = onSnapshot(chatDocRef, async (chatSnap) => {
                     if (chatSnap.exists()) {
                         const data = chatSnap.data() as Chat;
                         setChatData(data);
                         if (!data.isGroup) {
                             const foundOtherId = data.participants.find(p => p !== currentUser.uid);
                             if (foundOtherId && foundOtherId !== otherUserId) {
                                otherUserId = foundOtherId;
                                setupUserListeners(otherUserId);
                             }
                         }
                     } else {
                         const idFromParams = chatDocId.replace(currentUser.uid, '').replace('_', '');
                          if (idFromParams !== otherUserId) {
                             otherUserId = idFromParams;
                             setupUserListeners(otherUserId);
                          }
                     }
                 });
            }
            
            if (otherUserId) {
                setupUserListeners(otherUserId);
            }

            const messagesQuery = query(collection(db, currentChatPath), orderBy("createdAt", "asc"));
            unsubMessages = onSnapshot(messagesQuery, (querySnapshot) => {
                const msgs = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as MessageType));
                setMessages(msgs);
                setLoading(false);
            }, (error) => {
                console.error("Error listening to messages:", error);
                setLoading(false);
            });
        };

        const setupUserListeners = (uid: string) => {
            if (unsubUser) unsubUser();
            const userDocRef = doc(db, 'users', uid);
            unsubUser = onSnapshot(userDocRef, (docSnap) => {
                if (docSnap.exists()) {
                    setOtherUser(docSnap.data() as UserData);
                } else {
                    router.push('/inbox');
                }
            });
            
            if (unsubMyBlock) unsubMyBlock();
            const myBlockRef = doc(db, `users/${currentUser.uid}/blocked`, uid);
            unsubMyBlock = onSnapshot(myBlockRef, (doc) => setIsBlockedByMe(doc.exists()));
            
            if (unsubOtherBlock) unsubOtherBlock();
            const otherBlockRef = doc(db, `users/${uid}/blocked`, currentUser.uid);
            unsubOtherBlock = onSnapshot(otherBlockRef, (doc) => setIsBlockedByOther(doc.exists()));
        };

        setupChat();

        return () => {
            unsubUser?.();
            unsubMessages?.();
            unsubMyBlock?.();
            unsubOtherBlock?.();
            unsubChat?.();
        }
        
    }, [chatId, currentUser, isVaultChat, router]);


    const productTitle = searchParams.get('productTitle');
    const productDetails = productTitle ? { title: productTitle } : null;

    useEffect(() => {
        if (loading) return; 
        
        const sendAutoReply = async () => {
            if (autoReplySentRef.current || messages.length > 0 || isVaultChat || !otherUser || !productDetails) {
                 return;
            }
    
            autoReplySentRef.current = true; // Mark as sent to prevent re-sending
            try {
                await sendMessage({
                    chatId: [currentUser!.uid, otherUser.uid].sort().join('_'),
                    senderId: currentUser!.uid, 
                    receiverId: otherUser.uid,
                    text: `Hi, I'm interested in your product: ${productDetails.title}`,
                });
            } catch (error) {
                 console.error("Failed to send auto-reply:", error);
                 autoReplySentRef.current = false; // Allow retrying if it failed
            }
        };
    
        sendAutoReply();

    }, [loading, messages, isVaultChat, otherUser, productDetails, currentUser]);


    const handleSendMessage = async () => {
        if (!currentUser || (!newMessage.trim() && !mediaFile)) return;
        if (isBlockedByMe || isBlockedByOther) return;

        const text = newMessage;
        const file = mediaFile;
        
        let determinedChatId: string | null = chatId as string;
        if (!determinedChatId) {
             toast({ title: "Could not send message", description: "Chat information is missing.", variant: 'destructive'});
             return;
        }

        setNewMessage('');
        setMediaFile(null);
        
        try {
            let mediaInfo: { url: string; type: 'image' | 'video' | 'audio' } | null = null;
            if (file) {
                 const mediaPath = `chats/${determinedChatId}/media/${Date.now()}_${file.name}`;
                 const url = await uploadFile(file, mediaPath);
                 const type = file.type.startsWith('image/') ? 'image' : (file.type.startsWith('video/') ? 'video' : 'audio');
                 mediaInfo = { url, type };
            }

            await sendMessage({
                chatId: determinedChatId,
                senderId: currentUser.uid, 
                receiverId: otherUser?.uid, 
                participantIds: chatData?.participants,
                isGroupChat: chatData?.isGroup,
                groupName: chatData?.groupName,
                text,
                mediaUrl: mediaInfo?.url,
                mediaType: mediaInfo?.type,
                isVault: isVaultChat,
            });
        } catch (error) {
            console.error("Error sending message: ", error);
            setNewMessage(text);
            setMediaFile(file);
            toast({ title: "Failed to send", description: "Please try again.", variant: 'destructive'});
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

    const handleAdminAction = async (action: 'owner' | 'verified' | 'premium' | 'seller' | 'grant_coins', value?: number) => {
        if (!currentUserData?.isOwner || !otherUser) return;

        try {
            let successMessage = '';
            switch (action) {
                case 'owner':
                    await toggleOwnerStatus(currentUser.uid, otherUser.uid);
                    successMessage = `Golden Tick for @${otherUser.username} has been ${otherUser.isOwner ? 'revoked' : 'granted'}.`;
                    break;
                case 'verified':
                    await toggleVerifiedStatus(currentUser.uid, otherUser.uid);
                    successMessage = `Blue Tick for @${otherUser.username} has been ${otherUser.isVerified ? 'revoked' : 'granted'}.`;
                    break;
                case 'premium':
                    await togglePremiumStatus(currentUser.uid, otherUser.uid, value);
                    successMessage = `Premium status for @${otherUser.username} has been ${otherUser.isPremium ? 'revoked' : 'granted'}.`;
                    break;
                 case 'seller':
                    await toggleSellerStatus(currentUser.uid, otherUser.uid);
                    successMessage = `Business Card for @${otherUser.username} has been ${otherUser.isSeller ? 'revoked' : 'granted'}.`;
                    break;
                case 'grant_coins':
                    if (value && value > 0) {
                        await grantCoinsToUser(currentUser.uid, otherUser.uid, value);
                        successMessage = `Successfully granted ${value} coins to @${otherUser.username}.`;
                    } else {
                        throw new Error("Invalid coin amount.");
                    }
                    break;
            }
            toast({ title: 'Success!', description: successMessage });
        } catch (error: any) {
            console.error(`Error toggling ${action} status:`, error);
            toast({ title: 'Action Failed', description: error.message || 'Could not update user status.', variant: 'destructive' });
        }
    };
    
    const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            if (file.type.startsWith('image/') || file.type.startsWith('video/')) {
                setMediaFile(file);
            } else {
                toast({ title: "Unsupported file", description: "Please select an image or video.", variant: 'destructive' })
            }
        }
    }

    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            mediaRecorderRef.current = new MediaRecorder(stream);
            const audioChunks: Blob[] = [];

            mediaRecorderRef.current.ondataavailable = (event) => {
                audioChunks.push(event.data);
            };

            mediaRecorderRef.current.onstop = async () => {
                const audioBlob = new Blob(audioChunks, { type: 'audio/webm' });
                const audioFile = new File([audioBlob], "voice-message.webm", { type: 'audio/webm' });
                stream.getTracks().forEach(track => track.stop());
                
                if (!currentUser || (!chatData && !otherUser)) return;
                setMediaFile(null); // Clear any other media
                
                try {
                    const currentChatId = chatId as string;
                    const mediaPath = `chats/${currentChatId}/media/${Date.now()}_voice.webm`;
                    const url = await uploadFile(audioFile, mediaPath);
                    await sendMessage({
                        chatId: currentChatId, 
                        senderId: currentUser.uid, 
                        receiverId: otherUser?.uid,
                        participantIds: chatData?.participants,
                        isGroupChat: chatData?.isGroup,
                        mediaUrl: url, 
                        mediaType: 'audio'
                    });
                } catch(e) {
                    toast({ title: 'Failed to send voice message', variant: 'destructive' });
                }
            };
            
            mediaRecorderRef.current.start();
            setIsRecording(true);
            toast({ title: "Recording...", description: "Release to send."});
        } catch (error) {
            toast({ title: "Microphone access denied", description: "Please allow microphone access to send voice messages.", variant: "destructive" });
        }
    };
    
    const stopRecording = () => {
        if (mediaRecorderRef.current && isRecording) {
            mediaRecorderRef.current.stop();
            setIsRecording(false);
        }
    };
    
    const renderUserStatus = () => {
        if (!otherUser) return null;
        if (otherUser.status === 'online') {
            return <p className="text-xs text-green-500">Online</p>;
        }
        if (otherUser.lastSeen) {
            const lastSeenDate = typeof otherUser.lastSeen === 'string' 
                ? new Date(otherUser.lastSeen) 
                : otherUser.lastSeen.toDate();
            
            return <p className="text-xs text-muted-foreground">Active {formatDistanceToNowStrict(lastSeenDate)} ago</p>;
        }
        return <p className="text-xs text-muted-foreground">Offline</p>;
    }


    if (loading) {
        return (
            <div className="flex flex-col h-screen">
                <header className="flex items-center gap-4 border-b p-3">
                    <Button variant="ghost" size="icon" onClick={handleBack}><ArrowLeft /></Button>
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
    
    let lastMessageDate: string | null = null;
    const isChatDisabled = isBlockedByMe || isBlockedByOther;
    const isGroupChat = chatData?.isGroup === true;
    
    const getHeaderData = () => {
        if (isGroupChat) {
            return {
                photoURL: chatData?.groupAvatar,
                displayName: chatData?.groupName || 'Group Chat',
                username: `${chatData?.participants?.length || 0} members`,
            };
        }
        if (otherUser) {
             return {
                photoURL: otherUser.photoURL,
                displayName: otherUser.displayName,
                username: otherUser.username || '',
            };
        }
        return {
            photoURL: '',
            displayName: 'Loading...',
            username: '...'
        };
    };
    
    const headerData = getHeaderData();
    const showOwnerActions = currentUserData?.isOwner && otherUser;

    return (
        <div className="flex flex-col h-screen bg-background">
            <header className="flex items-center gap-4 border-b p-3 sticky top-0 bg-background/95 backdrop-blur-sm z-10">
                <Button variant="ghost" size="icon" onClick={handleBack}>
                    <ArrowLeft />
                </Button>
                 <Link href={`/chat/${chatId}/details`} className="flex-1 flex items-center gap-4 cursor-pointer" prefetch={true}>
                    <Avatar>
                        <AvatarImage src={headerData.photoURL || undefined} alt={headerData.username}/>
                        <AvatarFallback>{headerData.displayName?.charAt(0).toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                        <div className="flex items-center gap-1.5">
                          <p className="font-bold">{headerData.displayName}</p>
                          {!isGroupChat && otherUser && <VerifiedTick user={otherUser} />}
                          {!isGroupChat && chatData?.streakCount && chatData.streakCount > 0 && (
                            <span className="text-xs font-bold text-orange-500 flex items-center">
                                {chatData.streakCount} 🔥
                            </span>
                          )}
                        </div>
                        {isGroupChat ? <p className="text-xs text-muted-foreground">{headerData.username}</p> : renderUserStatus()}
                    </div>
                </Link>
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                            <MoreVertical />
                        </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                        {!isGroupChat && otherUser && (
                            <DropdownMenuItem onClick={() => router.push(`/profile/${otherUser.uid}`)}>
                                <User className="mr-2 h-4 w-4" />
                                <span>View Profile</span>
                            </DropdownMenuItem>
                        )}
                        {isGroupChat && (
                             <DropdownMenuItem onClick={() => router.push(`/secret-dare?chatId=${chatId}`)}>
                                <Dices className="mr-2 h-4 w-4" />
                                <span>Dare Game</span>
                            </DropdownMenuItem>
                        )}
                        <DropdownMenuItem onClick={() => router.push(`/chat/${chatId}/details`)}>
                            <UserCog className="mr-2 h-4 w-4" />
                            <span>Chat Details</span>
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
                        {!isGroupChat && (
                            <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem onClick={handleBlockToggle} className={cn(isBlockedByMe && "text-destructive")}>
                                    {isBlockedByMe ? <ShieldCheck className="mr-2 h-4 w-4" /> : <ShieldAlert className="mr-2 h-4 w-4" />}
                                    <span>{isBlockedByMe ? 'Unblock User' : 'Block User'}</span>
                                </DropdownMenuItem>
                            </>
                        )}
                        {showOwnerActions && (
                            <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem onClick={() => handleAdminAction('owner')}>
                                    <GoldenTickRevokeIcon className="text-yellow-500" />
                                    <span>{otherUser.isOwner ? 'Revoke Golden Tick' : 'Grant Golden Tick'}</span>
                                </DropdownMenuItem>
                                 <DropdownMenuItem onClick={() => handleAdminAction('verified')}>
                                    <CheckCircle2 className="mr-2 h-4 w-4 text-sky-500"/>
                                    <span>{otherUser.isVerified ? 'Revoke Blue Tick' : 'Grant Blue Tick'}</span>
                                </DropdownMenuItem>
                                 <DropdownMenuItem onClick={() => handleAdminAction('seller')}>
                                    <Store className="mr-2 h-4 w-4 text-indigo-500"/>
                                    <span>{otherUser.isSeller ? 'Revoke Business Card' : 'Grant Business Card'}</span>
                                </DropdownMenuItem>
                                <DropdownMenuSub>
                                    <DropdownMenuSubTrigger>
                                        <Star className="mr-2 h-4 w-4 text-pink-500"/>
                                        <span>Premium Status</span>
                                    </DropdownMenuSubTrigger>
                                    <DropdownMenuSubContent>
                                        <DropdownMenuItem onClick={() => handleAdminAction('premium', 28)}>1 Month</DropdownMenuItem>
                                        <DropdownMenuItem onClick={() => handleAdminAction('premium', 150)}>5 Months</DropdownMenuItem>
                                        <DropdownMenuItem onClick={() => handleAdminAction('premium', 365)}>12 Months</DropdownMenuItem>
                                        <DropdownMenuSeparator />
                                         <DropdownMenuItem onClick={() => handleAdminAction('premium')} className="text-destructive">
                                            Revoke Premium
                                        </DropdownMenuItem>
                                    </DropdownMenuSubContent>
                                </DropdownMenuSub>
                                 <DropdownMenuSub>
                                    <DropdownMenuSubTrigger>
                                        <Coins className="mr-2 h-4 w-4 text-yellow-500"/>
                                        <span>Grant Coins</span>
                                    </DropdownMenuSubTrigger>
                                    <DropdownMenuSubContent>
                                        <DropdownMenuItem onClick={() => handleAdminAction('grant_coins', 10)}>10 Coins</DropdownMenuItem>
                                        <DropdownMenuItem onClick={() => handleAdminAction('grant_coins', 50)}>50 Coins</DropdownMenuItem>
                                        <DropdownMenuItem onClick={() => handleAdminAction('grant_coins', 100)}>100 Coins</DropdownMenuItem>
                                         <DropdownMenuItem onClick={() => handleAdminAction('grant_coins', 500)}>500 Coins</DropdownMenuItem>
                                    </DropdownMenuSubContent>
                                </DropdownMenuSub>
                            </>
                        )}
                    </DropdownMenuContent>
                </DropdownMenu>
            </header>
            <main className="flex-1 p-4 overflow-y-auto space-y-4">
                 {messages.map((msg, index) => {
                    let showDateSeparator = false;
                    const messageDate = (msg.createdAt && typeof msg.createdAt === 'object' && 'toDate' in msg.createdAt)
                        ? msg.createdAt.toDate()
                        : new Date();
                    const messageDateString = messageDate.toDateString();


                    if (lastMessageDate !== messageDateString) {
                        showDateSeparator = true;
                        lastMessageDate = messageDateString;
                    }
                    
                    return (
                        <div key={msg.id || index}>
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
                                ? <>You have blocked this user. You must <button onClick={handleBlockToggle} className="font-bold underline">unblock</button> them to send messages.</>
                                : `This user has blocked you.`
                            }
                        </AlertDescription>
                    </Alert>
                ) : (
                    <div className="space-y-2">
                        {mediaFile && <MediaPreview file={mediaFile} onRemove={() => setMediaFile(null)} />}
                        <div className="flex items-center gap-2">
                            <Button size="icon" variant="ghost" asChild>
                                <Link href={`/chat/${chatId}/camera`} prefetch={true}>
                                    <Camera />
                                </Link>
                            </Button>
                            <Button size="icon" variant="ghost" onClick={() => fileInputRef.current?.click()}>
                                <Paperclip />
                            </Button>
                             <input type="file" ref={fileInputRef} className="hidden" accept="image/*,video/*" onChange={handleFileChange} />
                            <Input 
                                placeholder="Type a message..." 
                                value={newMessage} 
                                onChange={(e) => setNewMessage(e.target.value)}
                                onKeyDown={(e) => { if (e.key === 'Enter') handleSendMessage() }}
                            />
                             {newMessage.trim() === '' && !mediaFile ? (
                                <Button
                                    size="icon"
                                    onPointerDown={startRecording}
                                    onPointerUp={stopRecording}
                                    onTouchStart={startRecording}
                                    onTouchEnd={stopRecording}
                                    className={cn(isRecording && "bg-destructive")}
                                >
                                    <Mic />
                                </Button>
                            ) : (
                                <Button size="icon" onClick={handleSendMessage} disabled={!newMessage.trim() && !mediaFile}>
                                    <Send />
                                </Button>
                            )}
                        </div>
                    </div>
                )}
            </footer>
        </div>
    );
}
