

'use client';

import { useState, useEffect, useMemo } from 'react';
import { useUser } from '@/hooks/use-user';
import { getFollowers, sendMessage, addStory } from '@/lib/firebase-actions';
import type { Post, UserData } from '@/types';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from './ui/button';
import { Skeleton } from './ui/skeleton';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Send, Share2, Copy, Search, CheckCircle, PlusCircle } from 'lucide-react';
import { Input } from './ui/input';
import { cn } from '@/lib/utils';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';

const UserGridSkeleton = () => (
    <div className="grid grid-cols-3 gap-4">
        {[...Array(6)].map((_, i) => (
            <div key={i} className="flex flex-col items-center gap-2">
                <Skeleton className="w-16 h-16 rounded-full" />
                <Skeleton className="h-4 w-12" />
            </div>
        ))}
    </div>
);

interface SharePostDialogProps {
    post: Post;
    onClose: () => void;
}

export function SharePostDialog({ post, onClose }: SharePostDialogProps) {
    const { user: currentUser, userData } = useUser();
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
            const simplifiedPost = {
                id: post.id,
                type: post.type,
                title: post.title || null,
                textContent: post.textContent || null,
                imageUrl: post.imageUrl || null,
                authorUsername: post.authorUsername || null,
                authorAvatarUrl: post.authorAvatarUrl || null,
                videoUrl: post.videoUrl || null,
                style: post.style || null,
            };

            const sendPromises = selectedUsers.map(receiverId => {
                const chatId = [currentUser.uid, receiverId].sort().join('_');
                return sendMessage({
                    chatId,
                    senderId: currentUser.uid,
                    receiverId,
                    sharedPost: simplifiedPost as Post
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
            case 'reel': path = `/reels`; break; 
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
                // Fallback to copying link if share fails
                navigator.clipboard.writeText(postUrl);
                toast({ title: "Link copied to clipboard!"});
            }
        } else {
            // Fallback for browsers that don't support navigator.share
            navigator.clipboard.writeText(postUrl);
            toast({ title: "Link copied to clipboard!"});
        }
    };
    
    const handleCopyLink = () => {
        const postUrl = getPostUrl();
        navigator.clipboard.writeText(postUrl);
        toast({ title: "Link copied to clipboard!"});
    }

    const handleShareToStory = async () => {
        if (!currentUser || !userData) {
            toast({ title: "Please login to share.", variant: "destructive" });
            return;
        }

        setIsSending(true);

         // Create a serializable plain object from the post
        const simplifiedPost: Partial<Post> = {
            id: post.id,
            type: post.type,
            title: post.title || null,
            textContent: post.textContent || null,
            imageUrl: post.imageUrl || null,
            videoUrl: post.videoUrl || null,
            authorUsername: post.authorUsername,
            authorAvatarUrl: post.authorAvatarUrl,
        };

        try {
            await addStory({
                userId: currentUser.uid,
                username: userData.username,
                authorAvatarUrl: userData.photoURL || '',
                type: 'shared_post',
                sharedPost: simplifiedPost as Post,
            });
            toast({ title: "Shared to your story!" });
            onClose();
        } catch (error) {
            console.error("Failed to share to story:", error);
            toast({ title: "Failed to share to story", variant: "destructive" });
        } finally {
            setIsSending(false);
        }
    };


    const { selectedFollowers, unselectedFollowers } = useMemo(() => {
        const filtered = followers.filter(f => 
            f.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
            (f.displayName && f.displayName.toLowerCase().includes(searchTerm.toLowerCase()))
        );

        const selected = filtered.filter(f => selectedUsers.includes(f.uid));
        const unselected = filtered.filter(f => !selectedUsers.includes(f.uid));
        
        return { selectedFollowers: selected, unselectedFollowers: unselected };
    }, [followers, selectedUsers, searchTerm]);


    return (
        <Dialog open={true} onOpenChange={(isOpen) => !isOpen && onClose()}>
            <DialogContent className="max-w-sm glass-card border-none">
                <DialogHeader>
                    <DialogTitle className="text-center">Share Post</DialogTitle>
                </DialogHeader>

                 <Button onClick={handleShareToStory} variant="outline" className="w-full" disabled={isSending}>
                    <PlusCircle className="mr-2 h-4 w-4" /> Share to your Story
                </Button>

                <div className="relative">
                     <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                     <Input 
                        placeholder="Search followers..."
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10"
                    />
                </div>

                <ScrollArea className="h-64 pr-4 -mr-4">
                    <div className="grid grid-cols-3 gap-4">
                        {loading ? <UserGridSkeleton /> : (
                            <>
                                {selectedFollowers.map(follower => (
                                    <div key={follower.uid} className="flex flex-col items-center gap-1 cursor-pointer" onClick={() => handleToggleUser(follower.uid)}>
                                        <div className="relative">
                                            <Avatar className="w-16 h-16 border-2 border-primary">
                                                <AvatarImage src={follower.photoURL || undefined} />
                                                <AvatarFallback>{follower.username.charAt(0)}</AvatarFallback>
                                            </Avatar>
                                            <CheckCircle className="absolute -bottom-1 -right-1 h-5 w-5 bg-background text-primary rounded-full fill-primary-foreground" />
                                        </div>
                                        <p className="text-xs font-medium truncate w-full text-center">{follower.username}</p>
                                    </div>
                                ))}
                                {unselectedFollowers.map(follower => (
                                      <div key={follower.uid} className="flex flex-col items-center gap-1 cursor-pointer" onClick={() => handleToggleUser(follower.uid)}>
                                        <div className="relative">
                                            <Avatar className="w-16 h-16">
                                                <AvatarImage src={follower.photoURL || undefined} />
                                                <AvatarFallback>{follower.username.charAt(0)}</AvatarFallback>
                                            </Avatar>
                                        </div>
                                        <p className="text-xs font-medium truncate w-full text-center">{follower.username}</p>
                                    </div>
                                ))}
                            </>
                        )}
                         {!loading && followers.length === 0 && (
                            <p className="col-span-3 text-center text-muted-foreground py-10">You don't have any followers to share with.</p>
                         )}
                    </div>
                </ScrollArea>

                <DialogFooter className="flex-col gap-2">
                     <Button onClick={handleSend} disabled={selectedUsers.length === 0 || isSending} className="w-full">
                        {isSending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
                        Send ({selectedUsers.length})
                    </Button>
                    <div className="flex gap-2">
                        <Button onClick={handleNativeShare} variant="secondary" className="flex-1">
                            <Share2 className="mr-2 h-4 w-4" /> Share...
                        </Button>
                        <Button onClick={handleCopyLink} variant="outline" className="flex-1">
                             <Copy className="mr-2 h-4 w-4" /> Copy
                        </Button>
                    </div>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}
