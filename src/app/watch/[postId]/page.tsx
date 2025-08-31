
'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { doc, onSnapshot, collection, query, where, getDocs, limit, orderBy } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Post } from '@/types';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Heart, MessageCircle, Send, MoreHorizontal, Download, Flag, ThumbsUp, ThumbsDown } from 'lucide-react';
import Link from 'next/link';
import NextImage from 'next/image';
import { PostCard } from '@/components/post-card';
import { CommentSection } from '@/components/comment-section';
import { saveVideoForOffline, isVideoOffline } from '@/lib/indexeddb';
import { useToast } from '@/hooks/use-toast';
import { likePost, unlikePost } from '@/lib/firebase-actions';
import { useUser } from '@/hooks/use-user';
import { cartoonPosts } from '@/lib/dummy-data';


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
    const { user } = useUser();
    const postId = params.postId as string;
    
    const [post, setPost] = useState<Post | null>(null);
    const [relatedPosts, setRelatedPosts] = useState<Post[]>([]);
    const [loading, setLoading] = useState(true);
    const [isVideoDownloaded, setIsVideoDownloaded] = useState(false);
    const [isLiked, setIsLiked] = useState(false);
    const [likesCount, setLikesCount] = useState(0);

     useEffect(() => {
        if (!postId) return;

        setLoading(true);

        const postRef = doc(db, 'posts', postId);
        const unsubPost = onSnapshot(postRef, async (docSnap) => {
            if (docSnap.exists()) {
                const postData = { id: docSnap.id, ...docSnap.data() } as Post;
                setPost(postData);
                setLikesCount(postData.likesCount || 0);
                if (user) {
                    setIsLiked(postData.likes?.[user.uid] || false);
                }
            } else {
                // If not in Firebase, check dummy data
                const dummyPost = cartoonPosts.find(p => p.id === postId);
                if (dummyPost) {
                    setPost(dummyPost);
                    setLikesCount(dummyPost.likesCount || 0);
                } else {
                     setPost(null);
                }
            }

            // Fetch related posts regardless of main post source
             const relatedQuery = query(
                collection(db, 'posts'),
                where('type', '==', 'long-video'),
                where('__name__', '!=', postId),
                orderBy('__name__'), // To get consistent pagination
                limit(5)
            );
            const relatedSnapshot = await getDocs(relatedQuery);
            const fetchedRelatedPosts = relatedSnapshot.docs.map(d => ({ id: d.id, ...d.data() } as Post));
            setRelatedPosts([...fetchedRelatedPosts, ...cartoonPosts.filter(p => p.id !== postId)]);
            
            setLoading(false);
        });

        if (postId !== 'big-buck-bunny') { // Avoid DB check for dummy data
            isVideoOffline(postId).then(setIsVideoDownloaded);
        }

        return () => unsubPost();
    }, [postId, user]);

    const handleLikeClick = async () => {
        if (!user || !post || post.id === 'big-buck-bunny') return;
        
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
            toast({ title: 'Video saved!', description: 'You can watch this video offline from your profile.' });
        } catch (error) {
            console.error(error);
            toast({ title: 'Failed to save video', variant: 'destructive' });
        }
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
                    <div className="aspect-video w-full bg-black rounded-lg overflow-hidden">
                        <video src={post.videoUrl} controls autoPlay className="w-full h-full" />
                    </div>
                    <h1 className="text-2xl font-bold mt-4">{post.title}</h1>
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between mt-4 gap-4">
                        <div className="flex items-center gap-3">
                            <Link href={`/profile/${post.authorId}`}>
                                <Avatar className="h-12 w-12">
                                    <AvatarImage src={post.authorAvatarUrl || undefined} />
                                    <AvatarFallback>{post.authorUsername.charAt(0)}</AvatarFallback>
                                </Avatar>
                            </Link>
                             <div>
                               <Link href={`/profile/${post.authorId}`}><p className="font-bold">{post.authorUsername}</p></Link>
                                <p className="text-sm text-muted-foreground">{post.likesCount} subscribers</p>
                             </div>
                        </div>
                        <div className="flex items-center gap-2">
                             <Button variant="outline" onClick={handleLikeClick}>
                                 <ThumbsUp className={`mr-2 h-4 w-4 ${isLiked ? 'text-primary fill-current' : ''}`} /> {likesCount}
                             </Button>
                             <Button variant="outline"><ThumbsDown className="mr-2 h-4 w-4" /></Button>
                            <Button variant="outline" onClick={handleSaveOffline}>
                                <Download className="mr-2 h-4 w-4" /> {isVideoDownloaded ? 'Saved' : 'Save'}
                            </Button>
                             <Button variant="outline"><Flag className="mr-2 h-4 w-4" /> Report</Button>
                        </div>
                    </div>
                     <div className="mt-4 p-4 bg-muted/50 rounded-lg">
                        <p className="text-sm whitespace-pre-wrap">{post.textContent}</p>
                    </div>
                    <div className="mt-6">
                        <CommentSection postId={postId} />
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
