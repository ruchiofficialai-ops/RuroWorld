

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
import { Loader2, Send, Gift, Share2, Copy } from 'lucide-react';
import { Input } from './ui/input';
import { cn } from '@/lib/utils';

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
            // Simplify the post object to only include serializable data
            const simplifiedPost = {
                id: post.id,
                type: post.type,
                title: post.title || null,
                textContent: post.textContent || null,
                imageUrl: post.imageUrl || null,
                authorUsername: post.authorUsername || null,
                authorAvatarUrl: post.authorAvatarUrl || null,
            };

            const sendPromises = selectedUsers.map(receiverId => {
                const chatId = [currentUser.uid, receiverId].sort().join('_');
                return sendMessage({
                    chatId,
                    senderId: currentUser.uid,
                    receiverId,
                    sharedPost: simplifiedPost as Post // Pass the simplified object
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
    
    const getPostUrl = () => {
        const origin = typeof window !== 'undefined' ? window.location.origin : '';
        let path = '';
        switch(post.type) {
            case 'long-video': path = `/watch/${post.id}`; break;
            case 'reel': path = `/reels`; break; // A specific reel link might be better in the future
            default: path = `/post/${post.id}`; break;
        }
        return `${origin}${path}`;
    };

    const handleNativeShare = async () => {
        const postUrl = getPostUrl();
        const shareData = {
            title: `Check out this post from @${post.authorUsername}`,
            text: post.textContent?.substring(0, 100) || `A post from RuroWorld`,
            url: postUrl,
        };

        if (navigator.share) {
            try {
                await navigator.share(shareData);
            } catch (err) {
                console.error("Share failed:", err);
                navigator.clipboard.writeText(postUrl);
                toast({ title: "Link copied to clipboard!"});
            }
        } else {
            navigator.clipboard.writeText(postUrl);
            toast({ title: "Link copied to clipboard!"});
        }
    };
    
    const handleCopyLink = () => {
        const postUrl = getPostUrl();
        navigator.clipboard.writeText(postUrl);
        toast({ title: "Link copied to clipboard!"});
    }


    const filteredFollowers = followers.filter(f => 
        f.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (f.displayName && f.displayName.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    return (
        <Dialog open={true} onOpenChange={(isOpen) => !isOpen && onClose()}>
            <DialogContent className="max-w-md glass-card border-none">
                <DialogHeader>
                    <DialogTitle>Share Post</DialogTitle>
                    <DialogDescription>Send this post to your followers or share it anywhere.</DialogDescription>
                </DialogHeader>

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
                                className={cn("rounded-lg", selectedUsers.includes(follower.uid) && 'ring-2 ring-primary bg-primary/10')}
                            >
                                <UserCard 
                                    user={follower} 
                                    className="border-none shadow-none"
                                    onClick={() => handleToggleUser(follower.uid)}
                                />
                            </div>
                        ))}
                         {!loading && followers.length === 0 && (
                            <p className="text-center text-muted-foreground py-10">You don't have any followers to share with.</p>
                         )}
                    </div>
                </ScrollArea>

                <DialogFooter className="flex-col gap-2 sm:gap-2">
                     <div className="flex justify-end gap-2 w-full">
                        <Button variant="outline" onClick={onClose}>Cancel</Button>
                        <Button onClick={handleSend} disabled={selectedUsers.length === 0 || isSending}>
                            {isSending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
                            Send ({selectedUsers.length})
                        </Button>
                    </div>
                    <div className="flex gap-2">
                        <Button onClick={handleNativeShare} size="lg" variant="secondary" className="flex-1">
                            <Share2 className="mr-2 h-5 w-5" /> Share via...
                        </Button>
                        <Button onClick={handleCopyLink} size="lg" variant="outline" className="flex-1">
                             <Copy className="mr-2 h-5 w-5" /> Copy Link
                        </Button>
                    </div>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
