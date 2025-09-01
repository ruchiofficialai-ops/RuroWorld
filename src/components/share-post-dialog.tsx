
'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/hooks/use-user';
import { getFollowers, sendMessage } from '@/lib/firebase-actions';
import type { Post, UserData } from '@/types';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { UserCard } from './user-card';
import { Button } from './ui/button';
import { Skeleton } from './ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Send, Gift } from 'lucide-react';
import { Input } from './ui/input';

const UserListSkeleton = () => (
    <div className="space-y-4 p-1">
        {[...Array(3)].map((_, i) => <Skeleton key={i} className="w-full h-16 rounded-lg" />)}
    </div>
);

interface SharePostDialogProps {
    post: Post;
    onClose: () => void;
}

export function SharePostDialog({ post, onClose }: SharePostDialogProps) {
    const { user: currentUser } = useUser();
    const { toast } = useToast();
    
    const [followers, setFollowers] = useState<UserData[]>([]);
    const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
    const [loading, setLoading] = useState(true);
    const [isSending, setIsSending] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");

    useEffect(() => {
        if (!currentUser) return;
        setLoading(true);
        getFollowers(currentUser.uid)
            .then(setFollowers)
            .finally(() => setLoading(false));
    }, [currentUser]);

    const handleToggleUser = (uid: string) => {
        setSelectedUsers(prev => 
            prev.includes(uid) ? prev.filter(id => id !== uid) : [...prev, uid]
        );
    }

    const handleSend = async () => {
        if (!currentUser || selectedUsers.length === 0) return;

        setIsSending(true);
        try {
            const sendPromises = selectedUsers.map(receiverId => {
                const chatId = [currentUser.uid, receiverId].sort().join('_');
                return sendMessage({
                    chatId,
                    senderId: currentUser.uid,
                    receiverId,
                    sharedPost: post
                });
            });

            await Promise.all(sendPromises);

            toast({
                title: "Post Sent!",
                description: `Shared with ${selectedUsers.length} user(s).`
            });
            onClose();

        } catch (error) {
            console.error("Failed to share post: ", error);
            toast({ title: "Failed to send", variant: "destructive"});
        } finally {
            setIsSending(false);
        }
    }
    
    const handleSendGift = () => {
        toast({ title: "Coming Soon!", description: "Gifting functionality will be available shortly."})
    }

    const filteredFollowers = followers.filter(f => 
        f.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (f.displayName && f.displayName.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    return (
        <Dialog open={true} onOpenChange={(isOpen) => !isOpen && onClose()}>
            <DialogContent className="max-w-md glass-card border-none">
                <DialogHeader>
                    <DialogTitle>Share & Gift</DialogTitle>
                    <DialogDescription>Send this post to followers or surprise the creator with a gift.</DialogDescription>
                </DialogHeader>

                <Button onClick={handleSendGift} size="lg" className="w-full bg-accent hover:bg-accent/90">
                    <Gift className="mr-2 h-5 w-5" /> Send a Gift to @{post.authorUsername}
                </Button>
                
                <div className="relative my-2">
                    <div className="absolute inset-0 flex items-center">
                        <span className="w-full border-t" />
                    </div>
                    <div className="relative flex justify-center text-xs uppercase">
                        <span className="bg-card px-2 text-muted-foreground">Or Share with</span>
                    </div>
                </div>

                <Input 
                    placeholder="Search followers..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />

                <ScrollArea className="h-64 pr-4 -mr-4">
                    <div className="space-y-2">
                        {loading && <UserListSkeleton />}
                        {!loading && filteredFollowers.map(follower => (
                            <div 
                                key={follower.uid} 
                                onClick={() => handleToggleUser(follower.uid)}
                                className={`rounded-lg ${selectedUsers.includes(follower.uid) ? 'ring-2 ring-primary' : ''}`}
                            >
                                <UserCard user={follower} className="border-none shadow-none" />
                            </div>
                        ))}
                         {!loading && followers.length === 0 && (
                            <p className="text-center text-muted-foreground py-10">You don't have any followers to share with.</p>
                         )}
                    </div>
                </ScrollArea>

                <DialogFooter>
                    <Button variant="outline" onClick={onClose}>Cancel</Button>
                    <Button onClick={handleSend} disabled={selectedUsers.length === 0 || isSending}>
                        {isSending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
                        Send ({selectedUsers.length})
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
