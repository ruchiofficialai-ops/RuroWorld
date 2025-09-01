

'use client';

import { useState, useEffect } from 'react';
import { useUser } from '@/hooks/use-user';
import { db } from '@/lib/firebase';
import { collection, query, where, onSnapshot, orderBy } from 'firebase/firestore';
import type { Post } from '@/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Archive, VideoIcon } from 'lucide-react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import { PostCard } from '@/components/post-card';

const ArchiveGridSkeleton = () => (
  <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
    {[...Array(9)].map((_, i) => <Skeleton key={i} className="w-full aspect-square rounded-lg" />)}
  </div>
);

export default function ArchivePage() {
    const { user, loading: userLoading } = useUser();
    const router = useRouter();
    const [archivedPosts, setArchivedPosts] = useState<Post[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (userLoading) return;
        if (!user) {
            router.push('/login');
            return;
        }

        setLoading(true);
        const postsQuery = query(
            collection(db, "posts"),
            where("authorId", "==", user.uid),
            where("isArchived", "==", true)
        );

        const unsubscribe = onSnapshot(postsQuery, (snapshot) => {
            const postsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Post));
            // Sort client-side to avoid composite index requirement
            postsData.sort((a, b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));
            setArchivedPosts(postsData);
            setLoading(false);
        }, (error) => {
            console.error("Error fetching archived posts: ", error);
            setLoading(false);
        });

        return () => unsubscribe();
    }, [user, userLoading, router]);

    return (
        <main className="container mx-auto max-w-4xl p-4">
            <Card className="glass-card border-none shadow-lg">
                <CardHeader>
                    <div className="flex items-center gap-4">
                        <Button variant="ghost" size="icon" onClick={() => router.back()}>
                            <ArrowLeft />
                        </Button>
                        <div className='flex items-center gap-2'>
                           <Archive className="h-6 w-6"/>
                           <CardTitle>Archived Posts</CardTitle>
                        </div>
                    </div>
                    <CardDescription className="ml-14">
                        Only you can see these posts. You can restore them to your profile from the post options.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {loading ? (
                        <ArchiveGridSkeleton />
                    ) : archivedPosts.length > 0 ? (
                         <div className="space-y-4">
                           {archivedPosts.map(post => <PostCard key={post.id} post={post} />)}
                        </div>
                    ) : (
                        <div className="text-center py-20 flex flex-col items-center">
                            <Archive className="h-12 w-12 text-muted-foreground mb-4"/>
                            <h2 className="font-bold text-xl">No Archived Posts</h2>
                            <p className="text-muted-foreground">Posts you archive will appear here.</p>
                        </div>
                    )}
                </CardContent>
            </Card>
        </main>
    );
}
