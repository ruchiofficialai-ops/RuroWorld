
'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { doc, onSnapshot, collection, query, where, orderBy, getDocs, limit } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Post } from '@/types';
import { PostCard } from '@/components/post-card';
import { CommentSection } from '@/components/comment-section';
import { Skeleton } from '@/components/ui/skeleton';
import Link from 'next/link';
import Image from 'next/image';
import { Heart, MessageCircle, PlayCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card } from '@/components/ui/card';

const PostPageSkeleton = () => (
    <div className="container mx-auto max-w-4xl p-4 grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="md:col-span-2 space-y-4">
            <Skeleton className="w-full aspect-square rounded-lg" />
            <Skeleton className="h-24 w-full" />
        </div>
        <div className="space-y-4">
             <Skeleton className="h-8 w-1/2 mb-4" />
             <div className="grid grid-cols-2 gap-2">
                <Skeleton className="h-32 w-full" />
                <Skeleton className="h-32 w-full" />
                <Skeleton className="h-32 w-full" />
                <Skeleton className="h-32 w-full" />
             </div>
        </div>
    </div>
);

const RelatedPostGridItem = ({ post }: { post: Post }) => {
    let aspectClass = 'aspect-square';
    if (post.type === 'reel') aspectClass = 'aspect-[9/16]';

    return (
        <Link href={`/post/${post.id}`} className="relative group block w-full h-full overflow-hidden rounded-lg">
             <Image
                src={post.imageUrl || `https://picsum.photos/seed/${post.id}/300`}
                alt={post.textContent || `Post by ${post.authorUsername}`}
                fill
                className="object-cover transition-transform duration-300 group-hover:scale-105"
            />
             <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                <div className="flex items-center gap-4 text-white text-lg font-bold">
                    <div className="flex items-center gap-1.5">
                        <Heart className="w-5 h-5" />
                        <span>{post.likesCount || 0}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                        <MessageCircle className="w-5 h-5" />
                        <span>{post.commentsCount || 0}</span>
                    </div>
                </div>
            </div>
        </Link>
    )
}

export default function PostPage() {
    const params = useParams();
    const router = useRouter();
    const postId = params.postId as string;
    
    const [post, setPost] = useState<Post | null>(null);
    const [relatedPosts, setRelatedPosts] = useState<Post[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!postId) return;

        setLoading(true);

        const postRef = doc(db, 'posts', postId);
        const unsubPost = onSnapshot(postRef, async (docSnap) => {
            if (docSnap.exists()) {
                const postData = { id: docSnap.id, ...docSnap.data() } as Post;
                
                if (postData.type === 'long-video') {
                    router.replace(`/watch/${postId}`);
                    return;
                }
                 if (postData.type === 'reel') {
                    router.replace(`/reels`);
                    return;
                }


                setPost(postData);

                // Fetch related posts
                let fetchedRelatedPosts: Post[] = [];
                // 1. By tags
                if (postData.tags && postData.tags.length > 0) {
                    const relatedQuery = query(
                        collection(db, 'posts'),
                        where('tags', 'array-contains-any', postData.tags),
                        where('__name__', '!=', postId),
                        where('type', 'in', ['image', 'text']),
                        limit(10)
                    );
                    const relatedSnapshot = await getDocs(relatedQuery);
                    fetchedRelatedPosts = relatedSnapshot.docs.map(d => ({ id: d.id, ...d.data() } as Post));
                }

                // 2. Fallback to same author if not enough tag-related posts
                if (fetchedRelatedPosts.length < 10) {
                    const authorPostsQuery = query(
                        collection(db, 'posts'),
                        where('authorId', '==', postData.authorId),
                        where('__name__', '!=', postId),
                        where('type', 'in', ['image', 'text']),
                        limit(10)
                    );
                    const authorPostsSnapshot = await getDocs(authorPostsQuery);
                    const authorPosts = authorPostsSnapshot.docs.map(d => ({ id: d.id, ...d.data() } as Post));
                    
                    const allRelated = [...fetchedRelatedPosts, ...authorPosts];
                    const uniqueRelated = Array.from(new Map(allRelated.map(p => [p.id, p])).values());
                    setRelatedPosts(uniqueRelated.filter(p => p.id !== postId));
                } else {
                     setRelatedPosts(fetchedRelatedPosts.filter(p => p.id !== postId));
                }

                setLoading(false);
            } else {
                setLoading(false);
            }
        });

        return () => unsubPost();
    }, [postId, router]);

    if (loading) {
        return <PostPageSkeleton />;
    }

    if (!post) {
        return <div className="text-center p-8">Post not found.</div>;
    }

    return (
        <main className="container mx-auto max-w-6xl p-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-start">
                <div className="md:col-span-2 flex flex-col gap-4">
                    <PostCard post={post} isDetailedView />
                     <Card className="h-[500px] flex flex-col">
                         <CommentSection postId={postId} />
                    </Card>
                </div>

                <div className="space-y-4">
                    <h2 className="text-xl font-bold">More like this</h2>
                    {relatedPosts.length > 0 ? (
                        <div className="grid grid-cols-2 gap-2">
                            {relatedPosts.map(related => (
                                <RelatedPostGridItem key={related.id} post={related} />
                            ))}
                        </div>
                    ) : (
                        <p className="text-muted-foreground">No related posts found.</p>
                    )}
                </div>
            </div>
        </main>
    )
}
