

'use client';

import { useState, useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { doc, getDoc, collection, query, where, getDocs, limit, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Post, UserData } from '@/types';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Heart, MessageCircle, Send, MoreHorizontal, Download, Flag, ThumbsUp, ThumbsDown, UserPlus, UserCheck, Hourglass, MonitorDown, Save } from 'lucide-react';
import Link from 'next/link';
import NextImage from 'next/image';
import { PostCard } from '@/components/post-card';
import { CommentSection } from '@/components/comment-section';
import { saveVideoForOffline, isVideoOffline } from '@/lib/indexeddb';
import { useToast } from '@/hooks/use-toast';
import { likePost, unlikePost, followUser, unfollowUser, cancelFollowRequest, downloadOriginalFile, incrementVideoView } from '@/lib/firebase-actions';
import { useUser } from '@/hooks/use-user';
import { cartoonPosts } from '@/lib/dummy-data';
import { cn } from '@/lib/utils';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { VerifiedTick } from '@/components/verified-tick';


const WatchPageSkeleton = () => (
    <div className="grid grid-cols-12 gap-8 p-4">
        <div className="col-span-12 lg:col-span-8">
            <Skeleton className="w-full aspect-video rounded-lg" />
            <div className="mt-4 space-y-4">
                <Skeleton className="h-8 w-3/4" />
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                         <Skeleton className="h-12 w-12 rounded-full" />
                         <Skeleton className="h-6 w-32" />
                    </div>
                     <Skeleton className="h-10 w-24" />
                </div>
            </div>
        </div>
        <div className="col-span-12 lg:col-span-4 space-y-4">
             {[...Array(3)].map((_, i) => (
                <div key={i} className="flex gap-3">
                    <Skeleton className="w-40 aspect-video rounded" />
                    <div className="space-y-2 flex-1">
                        <Skeleton className="h-4 w-full" />
                        <Skeleton className="h-4 w-2/3" />
                    </div>
                </div>
            ))}
        </div>
    </div>
)

export default function WatchPage() {
    const params = useParams();
    const router = useRouter();
    const { toast } = useToast();
    const { user, userData: currentUserData } = useUser();
    const postId = params.postId as string;
    
    const [post, setPost] = useState<Post | null>(null);
    const [authorData, setAuthorData] = useState<UserData | null>(null);
    const [relatedPosts, setRelatedPosts] = useState<Post[]>([]);
    const [loading, setLoading] = useState(true);
    const [isVideoDownloaded, setIsVideoDownloaded] = useState(false);
    const [isLiked, setIsLiked] = useState(false);
    const [likesCount, setLikesCount] = useState(0);

    const [isFollowing, setIsFollowing] = useState(false);
    const [followRequestSent, setFollowRequestSent] = useState(false);

    const isDummyPost = cartoonPosts.some(p => p.id === postId);
    const videoViewedRef = useRef(false);

     useEffect(() => {
        if (!postId) return;

        setLoading(true);

        const fetchPost = async () => {
            try {
                let postData: Post | null = null;
                let fetchedAuthorData: UserData | null = null;

                const dummyPost = cartoonPosts.find(p => p.id === postId);
                if (dummyPost) {
                    postData = dummyPost;
                    fetchedAuthorData = { uid: dummyPost.authorId, username: dummyPost.authorUsername, photoURL: dummyPost.authorAvatarUrl } as UserData;
                } else {
                    const docRef = doc(db, 'posts', postId);
                    const docSnap = await getDoc(docRef);
                    if (docSnap.exists()) {
                        postData = { id: docSnap.id, ...docSnap.data() } as Post;
                        const authorRef = doc(db, 'users', postData.authorId);
                        const authorSnap = await getDoc(authorRef);
                        if (authorSnap.exists()) {
                            fetchedAuthorData = authorSnap.data() as UserData;
                        }
                    }
                }

                if (postData) {
                    setPost(postData);
                    setLikesCount(postData.likesCount || 0);
                    setAuthorData(fetchedAuthorData);
                    if (user && !dummyPost) {
                        setIsLiked(postData.likes?.[user.uid] || false);
                    }
                } else {
                    setPost(null);
                }

                // Fetch related posts
                const relatedQuery = query(
                    collection(db, 'posts'),
                    where('type', '==', 'long-video'),
                    where('__name__', '!=', postId),
                    orderBy('__name__'),
                    limit(5)
                );
                const relatedSnapshot = await getDocs(relatedQuery);
                const fetchedRelatedPosts = relatedSnapshot.docs.map(d => ({ id: d.id, ...d.data() } as Post));

                const combined = [...fetchedRelatedPosts, ...cartoonPosts.filter(p => p.id !== postId)];
                const uniqueRelated = Array.from(new Map(combined.map(p => [p.id, p])).values());
                setRelatedPosts(uniqueRelated.slice(0, 10));
            } catch (error) {
                console.error("Error fetching video data:", error);
                setPost(null);
            } finally {
                setLoading(false);
            }
        };

        fetchPost();
        isVideoOffline(postId).then(setIsVideoDownloaded);

    }, [postId, user]);

    useEffect(() => {
        if (!user || !authorData || isDummyPost || user.uid === authorData.uid) return;

        const followingRef = doc(db, `users/${user.uid}/following`, authorData.uid);
        const unsubFollow = onSnapshot(followingRef, (snapshot) => setIsFollowing(snapshot.exists()));

        const requestRef = doc(db, `users/${authorData.uid}/followRequests`, user.uid);
        const unsubRequest = onSnapshot(requestRef, (snapshot) => setFollowRequestSent(snapshot.exists()));

        return () => {
            unsubFollow();
            unsubRequest();
        };

    }, [user, authorData, isDummyPost]);


    const handleLikeClick = async () => {
        if (!user || !post || isDummyPost) return;
        
        setIsLiked(!isLiked);
        setLikesCount(prev => isLiked ? prev - 1 : prev + 1);

        if (isLiked) {
            await unlikePost(user.uid, post.id);
        } else {
            await likePost(user.uid, post.id, post.authorId, post.title);
        }
    };
    
    const handleSaveOffline = async () => {
        if (!post) return;
        toast({ title: 'Saving for Offline...' });
        try {
            await saveVideoForOffline(post);
            setIsVideoDownloaded(true);
            toast({ title: 'Video saved!', description: 'You can watch this video from your Downloads.' });
        } catch (error) {
            console.error(error);
            toast({ title: 'Failed to save video', variant: 'destructive' });
        }
    }
    
    const handleDownloadToDevice = async () => {
        if (!post?.videoUrl) return;
        toast({ title: "Starting download..."});
        try {
            await downloadOriginalFile(post.videoUrl, `${post.authorUsername}-${post.title || post.id}.mp4`);
        } catch (error) {
            console.error(error);
            toast({ title: 'Failed to download video', variant: 'destructive' });
        }
    }

    const handleFollowToggle = async () => {
        if (!user || !authorData || isDummyPost) return;
        if (isFollowing) {
            await unfollowUser(user.uid, authorData.uid);
        } else if (followRequestSent) {
            await cancelFollowRequest(user.uid, authorData.uid);
        } else {
            await followUser(user.uid, authorData.uid, !!authorData.isPrivate);
        }
    }

    const handleVideoPlay = () => {
        if (!videoViewedRef.current && post && !isDummyPost && user && (post.seriesId || post.type === 'long-video')) {
            incrementVideoView(post.id, user.uid, post.type, post.seriesId);
            videoViewedRef.current = true;
        }
    };

    const getFollowButton = () => {
        if (!user || !authorData || user.uid === authorData.uid) return null;
        if (isDummyPost) {
            return <Button variant="outline" disabled><UserPlus className="mr-2 h-4 w-4"/> Follow</Button>;
        }
        if (isFollowing) {
            return (
                <Button variant="secondary" onClick={handleFollowToggle}>
                    <UserCheck className="mr-2 h-4 w-4"/> Following
                </Button>
            )
        }
        if (followRequestSent) {
             return (
                <Button variant="outline" onClick={handleFollowToggle}>
                    <Hourglass className="mr-2 h-4 w-4"/> Requested
                </Button>
            )
        }
        return (
           <Button variant="default" onClick={handleFollowToggle}>
              <UserPlus className="mr-2 h-4 w-4"/> Follow
           </Button>
        )
    }

    if (loading) {
        return <WatchPageSkeleton />;
    }

    if (!post) {
        return <div className="text-center p-8">Video not found.</div>;
    }

    return (
        <main className="container mx-auto p-4">
             <div className="grid grid-cols-12 gap-8">
                <div className="col-span-12 lg:col-span-8">
                    {post.videoUrl ? (
                         <div className="aspect-video w-full bg-black rounded-lg overflow-hidden">
                            <video src={post.videoUrl} controls autoPlay className="w-full h-full" onPlay={handleVideoPlay} />
                        </div>
                    ) : (
                        <div className="aspect-video w-full bg-muted rounded-lg flex items-center justify-center">
                            <p>Video not available.</p>
                        </div>
                    )}
                    <h1 className="text-2xl font-bold mt-4">{post.title}</h1>
                    <p className="text-sm text-muted-foreground">{post.adsViewCount || 0} Ad Views</p>
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mt-4 gap-4">
                        <div className="flex items-center gap-3">
                            <Link href={`/profile/${post.authorId}`}>
                                <Avatar className="h-12 w-12">
                                    <AvatarImage src={authorData?.photoURL || post.authorAvatarUrl || undefined} />
                                    <AvatarFallback>{post.authorUsername.charAt(0)}</AvatarFallback>
                                </Avatar>
                            </Link>
                             <div>
                               <Link href={`/profile/${post.authorId}`} className="flex items-center gap-1.5">
                                <p className="font-bold">{post.authorUsername}</p>
                                {authorData && <VerifiedTick user={authorData} />}
                               </Link>
                                <p className="text-sm text-muted-foreground">{isDummyPost ? `${(post.likesCount / 1000).toFixed(1)}k` : authorData?.followersCount || 0} followers</p>
                             </div>
                             <div className="ml-4">
                                {getFollowButton()}
                             </div>
                        </div>
                        <div className="flex items-center gap-2 flex-wrap">
                             <Button variant="outline" onClick={handleLikeClick} disabled={isDummyPost}>
                                 <ThumbsUp className={cn("mr-2 h-4 w-4", isLiked && "text-primary fill-current")} /> {likesCount}
                             </Button>
                             <Button variant="outline" disabled={isDummyPost}><ThumbsDown className="mr-2 h-4 w-4" /></Button>
                            
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button variant="outline">
                                        <Download className="mr-2 h-4 w-4" /> Download
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent>
                                    <DropdownMenuItem onClick={handleSaveOffline} disabled={isVideoDownloaded}>
                                        <Save className="mr-2 h-4 w-4"/>
                                        <span>{isVideoDownloaded ? 'Saved for Offline' : 'Save for Offline'}</span>
                                    </DropdownMenuItem>
                                    {currentUserData?.isPremium && !isDummyPost && (
                                        <DropdownMenuItem onClick={handleDownloadToDevice}>
                                            <MonitorDown className="mr-2 h-4 w-4" />
                                            <span>Download to Device</span>
                                        </DropdownMenuItem>
                                    )}
                                </DropdownMenuContent>
                            </DropdownMenu>

                             <Button variant="outline" disabled={isDummyPost}><Flag className="mr-2 h-4 w-4" /> Report</Button>
                        </div>
                    </div>
                     <div className="mt-4 p-4 bg-muted/50 rounded-lg">
                        <p className="text-sm whitespace-pre-wrap">{post.textContent}</p>
                    </div>
                    <div className="mt-6">
                        {!isDummyPost && <CommentSection postId={postId} />}
                    </div>
                </div>

                <div className="col-span-12 lg:col-span-4 space-y-4">
                    <h2 className="text-xl font-bold">Up Next</h2>
                    {relatedPosts.map(related => (
                        <Link href={`/watch/${related.id}`} key={related.id} className="flex gap-3 hover:bg-muted/50 p-2 rounded-lg">
                           <div className="w-40 aspect-video rounded-lg overflow-hidden flex-shrink-0 relative bg-muted">
                                {related.imageUrl && <NextImage src={related.imageUrl} alt={related.title || ''} fill className="object-cover"/>}
                           </div>
                           <div className="flex-1">
                               <h3 className="font-bold text-sm line-clamp-2">{related.title}</h3>
                               <p className="text-xs text-muted-foreground">{related.authorUsername}</p>
                           </div>
                        </Link>
                    ))}
                </div>
             </div>
        </main>
    )
}
