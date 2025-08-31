
'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { doc, onSnapshot, collection, query, where, orderBy, getDocs, limit } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Post, UserData } from '@/types';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { CommentSection } from '@/components/comment-section';
import { Share2, Download, Heart, UserPlus, UserCheck, HardDriveDownload, MonitorDown, Trash2 } from 'lucide-react';
import { useUser } from '@/hooks/use-user';
import { followUser, unfollowUser, likePost, unlikePost } from '@/lib/firebase-actions';
import { formatDistanceToNow } from 'date-fns';
import { Card } from '@/components/ui/card';
import Link from 'next/link';
import { posts as dummyPosts } from '@/lib/dummy-data';
import { cn } from '@/lib/utils';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu"
import { useToast } from '@/hooks/use-toast';
import { saveVideoForOffline, isVideoOffline, deleteOfflineVideo } from '@/lib/indexeddb';

const WatchPageSkeleton = () => (
    <div className="container mx-auto max-w-7xl p-4 grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-4">
            <Skeleton className="w-full aspect-video rounded-lg" />
            <Skeleton className="h-8 w-3/4" />
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                    <Skeleton className="h-12 w-12 rounded-full" />
                    <div className="space-y-2">
                        <Skeleton className="h-4 w-32" />
                        <Skeleton className="h-3 w-20" />
                    </div>
                </div>
                <Skeleton className="h-10 w-24 rounded-md" />
            </div>
        </div>
        <div className="space-y-4">
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
        </div>
    </div>
)

export default function WatchPage() {
    const params = useParams();
    const postId = params.postId as string;
    const { user: currentUser, userData } = useUser();
    const { toast } = useToast();
    
    const [post, setPost] = useState<Post | null>(null);
    const [author, setAuthor] = useState<UserData | null>(null);
    const [relatedPosts, setRelatedPosts] = useState<Post[]>([]);
    const [loading, setLoading] = useState(true);
    const [isFollowing, setIsFollowing] = useState(false);
    const [isLiked, setIsLiked] = useState(false);
    const [likesCount, setLikesCount] = useState(0);
    const [isOffline, setIsOffline] = useState(false);

    useEffect(() => {
        if (!postId) return;
        
        isVideoOffline(postId).then(setIsOffline);

        // Fetch the main post
        const postRef = doc(db, 'posts', postId);
        const unsubPost = onSnapshot(postRef, async (docSnap) => {
            if (docSnap.exists()) {
                const postData = { id: docSnap.id, ...docSnap.data() } as Post;
                setPost(postData);
                setLikesCount(postData.likesCount);

                if (currentUser) {
                    setIsLiked(postData.likes?.[currentUser.uid] || false);
                }

                // Fetch author data
                const authorRef = doc(db, 'users', postData.authorId);
                onSnapshot(authorRef, (authorSnap) => {
                    if (authorSnap.exists()) {
                        setAuthor(authorSnap.data() as UserData);
                    }
                    setLoading(false);
                });

                // Fetch related posts
                let fetchedRelatedPosts: Post[] = [];
                // 1. By tags
                if (postData.tags && postData.tags.length > 0) {
                    const relatedQuery = query(
                        collection(db, 'posts'),
                        where('tags', 'array-contains-any', postData.tags),
                        where('__name__', '!=', postId), // Exclude the current post
                        limit(10)
                    );
                    const relatedSnapshot = await getDocs(relatedQuery);
                    fetchedRelatedPosts = relatedSnapshot.docs.map(d => ({ id: d.id, ...d.data() } as Post));
                }

                // 2. Fallback to same author if not enough tag-related posts
                if (fetchedRelatedPosts.length < 5) {
                    const authorPostsQuery = query(
                        collection(db, 'posts'),
                        where('authorId', '==', postData.authorId),
                        where('__name__', '!=', postId),
                        limit(5)
                    );
                    const authorPostsSnapshot = await getDocs(authorPostsQuery);
                    const authorPosts = authorPostsSnapshot.docs.map(d => ({ id: d.id, ...d.data() } as Post));
                    
                    // Combine and remove duplicates
                    const allRelated = [...fetchedRelatedPosts, ...authorPosts];
                    const uniqueRelated = Array.from(new Map(allRelated.map(p => [p.id, p])).values());
                    setRelatedPosts(uniqueRelated.filter(p => p.id !== postId));
                } else {
                     setRelatedPosts(fetchedRelatedPosts.filter(p => p.id !== postId));
                }


            } else {
                 // Check if it's the dummy post
                const dummyVideo = dummyPosts.find(p => p.id === postId && p.type === 'long-video');
                if (dummyVideo) {
                    setPost(dummyVideo);
                    setLikesCount(dummyVideo.likesCount);
                    setAuthor({
                        uid: dummyVideo.authorId,
                        username: dummyVideo.authorUsername,
                        photoURL: dummyVideo.authorAvatarUrl,
                        displayName: dummyVideo.authorUsername,
                        email: null,
                        followersCount: 123,
                        followingCount: 45,
                        postsCount: 12,
                        isPremium: true, // For demo
                        createdAt: new Date(),
                    });
                    // For dummy data, we won't show related posts for simplicity
                    setRelatedPosts([]);
                }
                setLoading(false);
            }
        });

        return () => unsubPost();
    }, [postId, currentUser]);
    
    useEffect(() => {
        // Check following status
        if (currentUser && author && author.uid !== 'google') {
            const followRef = doc(db, `users/${currentUser.uid}/following`, author.uid);
            const unsubFollow = onSnapshot(followRef, (doc) => {
                setIsFollowing(doc.exists());
            });
            return () => unsubFollow();
        }
    }, [currentUser, author]);

    const handleFollow = async () => {
        if (!currentUser || !author || author.uid === 'google') return;
        if (isFollowing) {
            await unfollowUser(currentUser.uid, author.uid);
        } else {
            await followUser(currentUser.uid, author.uid, !!author.isPrivate);
        }
    };
    
    const handleLike = async () => {
        if (!currentUser || !post || post.id === 'big-buck-bunny') return; // Disable like for dummy post
        setIsLiked(!isLiked); // Optimistic update
        setLikesCount(prev => isLiked ? prev - 1 : prev + 1);
        if (isLiked) {
            await unlikePost(currentUser.uid, post.id);
        } else {
            await likePost(currentUser.uid, post.id, post.authorId, post.title);
        }
    };
    
    const handleSaveOffline = async () => {
        if (!post?.videoUrl) return;
        toast({ title: "Downloading...", description: "Video is being saved for offline viewing." });
        try {
            await saveVideoForOffline(post);
            setIsOffline(true);
            toast({ title: "Download Complete!", description: "Video is now available in your Downloads." });
        } catch (error) {
            console.error("Failed to save video for offline:", error);
            toast({ title: "Download Failed", variant: "destructive" });
        }
    };

    const handleRemoveOffline = async () => {
        if (!post) return;
        await deleteOfflineVideo(post.id);
        setIsOffline(false);
        toast({ title: "Video Removed", description: "The video has been removed from your offline downloads." });
    };

    const handleDirectDownload = async () => {
        if (!post?.videoUrl) return;
        toast({ title: "Starting Download..." });
        try {
            // Using a proxy is better for CORS and naming, but for simplicity, we'll do a direct link.
            const response = await fetch(post.videoUrl);
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.style.display = 'none';
            a.href = url;
            a.download = `${post.title || post.id}.mp4`;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            a.remove();
        } catch (error) {
            console.error("Direct download failed:", error);
            toast({ title: "Download Failed", variant: "destructive" });
        }
    }

    if (loading) {
        return <WatchPageSkeleton />;
    }

    if (!post) {
        return <div className="text-center p-8">Post not found.</div>;
    }

    return (
        <main className="container mx-auto max-w-7xl p-2 sm:p-4 lg:p-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Main Content */}
                <div className="lg:col-span-2 space-y-4">
                    {/* Video Player */}
                    <div className="aspect-video w-full bg-black rounded-lg overflow-hidden shadow-lg">
                        {post.videoUrl ? (
                            <video src={post.videoUrl} controls autoPlay className="w-full h-full" />
                        ) : (
                            <Skeleton className="w-full h-full" />
                        )}
                    </div>

                    {/* Title & Metadata */}
                    <h1 className="text-2xl font-bold">{post.title}</h1>
                    <p className="text-sm text-muted-foreground">{post.createdAt ? formatDistanceToNow(post.createdAt.toDate(), { addSuffix: true }) : ''}</p>

                    {/* Actions & Author Info */}
                    <div className="flex flex-col sm:flex-row gap-4 justify-between items-start sm:items-center">
                        {author && (
                            <div className="flex items-center gap-4">
                                <Link href={`/profile/${author.uid}`}>
                                    <Avatar className="h-12 w-12">
                                        <AvatarImage src={author.photoURL || undefined} />
                                        <AvatarFallback>{author.username.charAt(0)}</AvatarFallback>
                                    </Avatar>
                                </Link>
                                <div>
                                    <Link href={`/profile/${author.uid}`}><p className="font-bold">{author.username}</p></Link>
                                    <p className="text-sm text-muted-foreground"> {author.followersCount || 0} followers</p>
                                </div>
                                {currentUser?.uid !== author.uid && author.uid !== 'google' && (
                                     <Button onClick={handleFollow} variant={isFollowing ? 'secondary' : 'default'} size="sm">
                                        {isFollowing ? <UserCheck className="mr-2 h-4 w-4" /> : <UserPlus className="mr-2 h-4 w-4" />}
                                        {isFollowing ? 'Following' : 'Follow'}
                                    </Button>
                                )}
                            </div>
                        )}
                        <div className="flex items-center gap-2">
                             <Button variant="outline" onClick={handleLike} disabled={post.id === 'big-buck-bunny'}>
                                <Heart className={cn("mr-2 h-4 w-4", isLiked && "fill-destructive text-destructive")} /> {likesCount}
                            </Button>
                            <Button variant="outline"><Share2 className="mr-2 h-4 w-4" /> Share</Button>
                            
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="outline"><Download className="mr-2 h-4 w-4" /> Download</Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent>
                                    {isOffline ? (
                                        <DropdownMenuItem onClick={handleRemoveOffline}>
                                            <Trash2 className="mr-2 h-4 w-4 text-destructive"/>
                                            <span>Remove from Downloads</span>
                                        </DropdownMenuItem>
                                    ) : (
                                        <DropdownMenuItem onClick={handleSaveOffline}>
                                            <MonitorDown className="mr-2 h-4 w-4"/>
                                            <span>Save Offline</span>
                                        </DropdownMenuItem>
                                    )}
                                    {userData?.isPremium && (
                                        <>
                                        <DropdownMenuSeparator />
                                        <DropdownMenuItem onClick={handleDirectDownload}>
                                            <HardDriveDownload className="mr-2 h-4 w-4 text-primary"/>
                                            <span className="text-primary">Direct Download</span>
                                        </DropdownMenuItem>
                                        </>
                                    )}
                                </DropdownMenuContent>
                            </DropdownMenu>

                        </div>
                    </div>

                     {/* Description */}
                     <div className="p-4 bg-muted/50 rounded-lg">
                        <p className="whitespace-pre-wrap">{post.textContent}</p>
                     </div>

                    {/* Comments */}
                   <CommentSection postId={postId} />

                </div>

                {/* Related Videos */}
                <div className="space-y-4">
                    <h2 className="text-xl font-bold">Up Next</h2>
                    {relatedPosts.map(relatedPost => (
                         <Link href={`/watch/${relatedPost.id}`} key={relatedPost.id}>
                            <Card className="p-0 hover:bg-muted/50 transition-colors cursor-pointer overflow-hidden">
                               <div className="flex gap-2">
                                    <div className="relative w-40 aspect-video flex-shrink-0">
                                        {relatedPost.imageUrl && <img src={relatedPost.imageUrl} alt={relatedPost.title || ''} className="w-full h-full object-cover"/>}
                                    </div>
                                    <div className="p-2">
                                        <h3 className="font-bold text-sm line-clamp-2">{relatedPost.title}</h3>
                                        <p className="text-xs text-muted-foreground">{relatedPost.authorUsername}</p>
                                        <p className="text-xs text-muted-foreground">{relatedPost.createdAt ? formatDistanceToNow(relatedPost.createdAt.toDate()) : ''}</p>
                                    </div>
                               </div>
                            </Card>
                        </Link>
                    ))}
                </div>
            </div>
        </main>
    );
}
