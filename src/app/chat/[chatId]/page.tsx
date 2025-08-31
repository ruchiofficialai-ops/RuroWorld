
'use client';

import { useParams, useRouter } from "next/navigation";
import { useUser } from "@/hooks/use-user";
import { useEffect, useState } from "react";
import { doc, getDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { UserData } from "@/types";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Send } from "lucide-react";

export default function ChatPage() {
    const { chatId } = useParams();
    const router = useRouter();
    const { user: currentUser } = useUser();
    const [otherUser, setOtherUser] = useState<UserData | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // The chatId is now just the other user's ID
        const otherUserId = chatId as string;
        if (!otherUserId) return;
        
        const fetchOtherUser = async () => {
            const userRef = doc(db, 'users', otherUserId);
            const userSnap = await getDoc(userRef);
            if (userSnap.exists()) {
                setOtherUser(userSnap.data() as UserData);
            } else {
                 console.error("Chat user not found");
            }
            setLoading(false);
        };

        fetchOtherUser();

    }, [chatId]);


    if (loading) {
        return <div className="flex h-screen items-center justify-center">Loading chat...</div>;
    }

    if (!otherUser) {
        return <div className="flex h-screen items-center justify-center">Could not load chat. User not found.</div>;
    }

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
                    <p className="text-xs text-muted-foreground">@{otherUser.username}</p>
                </div>
            </header>
            <main className="flex-1 p-4 overflow-y-auto">
                {/* Chat messages will go here */}
                <div className="text-center text-muted-foreground mt-8">
                    Chat feature coming soon! Start a conversation with {otherUser.username}.
                </div>
            </main>
            <footer className="p-4 border-t sticky bottom-0 bg-background">
                <div className="flex items-center gap-2">
                    <Input placeholder="Type a message..." className="flex-1" />
                    <Button size="icon">
                        <Send className="h-4 w-4" />
                    </Button>
                </div>
            </footer>
        </div>
    );
}
