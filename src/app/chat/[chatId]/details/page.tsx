
'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useUser } from '@/hooks/use-user';
import { db } from '@/lib/firebase';
import { doc, onSnapshot, collection, query, orderBy } from 'firebase/firestore';
import type { Chat, UserData, Comment as MessageType, Post } from '@/types';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { ArrowLeft, User, Video, Image as ImageIcon, Trash2, LogOut } from 'lucide-react';
import { UserCard } from '@/components/user-card';
import Image from 'next/image';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { leaveGroup } from '@/lib/firebase-actions';
import { useToast } from '@/hooks/use-toast';

const DetailsSkeleton = () => (
    <div className="space-y-6">
        <Card>
            <CardHeader>
                <Skeleton className="h-6 w-1/2" />
            </CardHeader>
            <CardContent>
                <div className="space-y-2">
                    <Skeleton className="h-16 w-full" />
                    <Skeleton className="h-16 w-full" />
                </div>
            </CardContent>
        </Card>
         <Card>
            <CardHeader>
                <Skeleton className="h-6 w-1/2" />
            </CardHeader>
            <CardContent>
                <div className="grid grid-cols-3 gap-2">
                    <Skeleton className="h-24 w-full aspect-square" />
                    <Skeleton className="h-24 w-full aspect-square" />
                    <Skeleton className="h-24 w-full aspect-square" />
                </div>
            </CardContent>
        </Card>
    </div>
);


export default function ChatDetailsPage() {
    const { chatId } = useParams();
    const router = useRouter();
    const { user: currentUser, getUser } = useUser();
    const { toast } = useToast();

    const [chatData, setChatData] = useState<Chat | null>(null);
    const [members, setMembers] = useState<UserData[]>([]);
    const [media, setMedia] = useState<MessageType[]>([]);
    const [loading, setLoading] = useState(true);
    const [isLeaveAlertOpen, setIsLeaveAlertOpen] = useState(false);

    useEffect(() => {
        if (!chatId || !currentUser) return;
        
        const chatDocId = chatId as string;
        const chatRef = doc(db, 'chats', chatDocId);

        const unsubChat = onSnapshot(chatRef, async (chatSnap) => {
            if (chatSnap.exists()) {
                const data = chatSnap.data() as Chat;
                setChatData(data);

                const memberPromises = data.participants.map(uid => getUser(uid));
                const resolvedMembers = (await Promise.all(memberPromises)).filter(Boolean) as UserData[];
                setMembers(resolvedMembers);
            } else {
                 // It might be a 1-on-1 chat that doesn't have a document yet.
                 // We can construct a temporary chat object.
                 const otherUserId = chatDocId.replace(currentUser.uid, '').replace('_', '');
                 const otherUser = await getUser(otherUserId);
                 if (otherUser) {
                    setChatData({
                        id: chatDocId,
                        participants: [currentUser.uid, otherUserId],
                        isGroup: false,
                    });
                    setMembers([otherUser]);
                 }
            }

            const messagesQuery = query(collection(db, `chats/${chatDocId}/messages`), orderBy('createdAt', 'desc'));
            const unsubMessages = onSnapshot(messagesQuery, (msgSnap) => {
                const mediaMessages = msgSnap.docs
                    .map(d => d.data() as MessageType)
                    .filter(msg => msg.mediaUrl);
                setMedia(mediaMessages);
                setLoading(false);
            });
            
            return unsubMessages;
        });


        return () => {
            unsubChat();
        };
    }, [chatId, currentUser, getUser]);

    const handleLeaveGroup = async () => {
        if (!chatId || !currentUser) return;
        try {
            await leaveGroup(chatId as string, currentUser.uid);
            toast({ title: "You have left the group." });
            router.push('/inbox');
        } catch (error) {
            console.error("Failed to leave group:", error);
            toast({ title: "Error leaving group", variant: "destructive" });
        } finally {
            setIsLeaveAlertOpen(false);
        }
    }
    
    const isGroup = chatData?.isGroup === true;

    return (
        <main className="container mx-auto max-w-2xl p-4">
            <header className="flex items-center gap-4 mb-6">
                <Button variant="ghost" size="icon" onClick={() => router.back()}>
                    <ArrowLeft />
                </Button>
                <h1 className="text-2xl font-bold">Chat Details</h1>
            </header>

            {loading ? <DetailsSkeleton /> : (
                <div className="space-y-6">
                    {isGroup && (
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2"><User /> Members</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="space-y-2">
                                    {members.map(member => <UserCard key={member.uid} user={member} />)}
                                </div>
                            </CardContent>
                        </Card>
                    )}
                    
                    <Card>
                        <CardHeader>
                             <CardTitle className="flex items-center gap-2"><ImageIcon /> Shared Media</CardTitle>
                        </CardHeader>
                        <CardContent>
                            {media.length > 0 ? (
                                <div className="grid grid-cols-3 gap-2">
                                    {media.map((item, index) => (
                                        <div key={index} className="relative aspect-square bg-muted rounded-lg overflow-hidden">
                                            {item.mediaType === 'image' && <Image src={item.mediaUrl!} alt="Shared media" fill className="object-cover" />}
                                            {item.mediaType === 'video' && (
                                                <>
                                                    <video src={item.mediaUrl!} className="w-full h-full object-cover" />
                                                    <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                                                        <Video className="h-8 w-8 text-white" />
                                                    </div>
                                                </>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="text-muted-foreground text-center p-8">No media has been shared in this chat yet.</p>
                            )}
                        </CardContent>
                    </Card>

                    {isGroup && (
                        <Card>
                            <CardHeader>
                                <CardTitle>Danger Zone</CardTitle>
                                <CardDescription>Be careful with these actions.</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <Button variant="destructive" onClick={() => setIsLeaveAlertOpen(true)}>
                                    <LogOut className="mr-2 h-4 w-4" /> Leave Group
                                </Button>
                            </CardContent>
                        </Card>
                    )}
                </div>
            )}
            
            <AlertDialog open={isLeaveAlertOpen} onOpenChange={setIsLeaveAlertOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                    <AlertDialogTitle>Are you sure you want to leave this group?</AlertDialogTitle>
                    <AlertDialogDescription>
                        You will be removed from the group and will no longer receive messages. This action cannot be undone.
                    </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={handleLeaveGroup} className="bg-destructive hover:bg-destructive/90">
                        Leave
                    </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

        </main>
    );
}
