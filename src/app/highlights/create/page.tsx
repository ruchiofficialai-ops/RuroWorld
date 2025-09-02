
'use client';

import { useState, useEffect, ChangeEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/hooks/use-user';
import { useToast } from '@/hooks/use-toast';
import { db } from '@/lib/firebase';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { createHighlight } from '@/lib/firebase-actions';
import type { Post } from '@/types';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ArrowLeft, Loader2, PlusCircle, Image as ImageIcon, CheckCircle } from 'lucide-react';
import Image from 'next/image';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';

const PostGridSkeleton = () => (
    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
        {[...Array(6)].map((_, i) => <Skeleton key={i} className="w-full aspect-square" />)}
    </div>
);


export default function CreateHighlightPage() {
    const router = useRouter();
    const { user, userData } = useUser();
    const { toast } = useToast();

    const [title, setTitle] = useState('');
    const [coverImageFile, setCoverImageFile] = useState<File | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [userPosts, setUserPosts] = useState<Post[]>([]);
    const [selectedPostIds, setSelectedPostIds] = useState<string[]>([]);
    const [loadingPosts, setLoadingPosts] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        if (!user) return;
        setLoadingPosts(true);
        const postsQuery = query(collection(db, "posts"), where("authorId", "==", user.uid));
        const unsubscribe = onSnapshot(postsQuery, (snapshot) => {
            const postsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Post));
            setUserPosts(postsData);
            setLoadingPosts(false);
        });
        return () => unsubscribe();
    }, [user]);

    const handleCoverImageChange = (e: ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            setCoverImageFile(file);
            setPreviewUrl(URL.createObjectURL(file));
        }
    };

    const handleTogglePost = (postId: string) => {
        setSelectedPostIds(prev => 
            prev.includes(postId) ? prev.filter(id => id !== postId) : [...prev, postId]
        );
    };

    const handleSubmit = async () => {
        if (!user || !title || !coverImageFile || selectedPostIds.length === 0) {
            toast({
                title: "Information missing",
                description: "Please provide a title, cover image, and select at least one post.",
                variant: "destructive"
            });
            return;
        }

        setIsSubmitting(true);
        try {
            await createHighlight({
                userId: user.uid,
                title,
                coverImageFile,
                postIds: selectedPostIds,
            });
            toast({
                title: "Highlight Created!",
                description: "Your new highlight is now on your profile."
            });
            router.push(`/profile/${user.uid}`);
        } catch (error) {
            console.error("Error creating highlight:", error);
            toast({ title: "Failed to create highlight", variant: "destructive" });
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <main className="container mx-auto max-w-2xl p-4">
            <Card className="glass-card border-none shadow-lg">
                <CardHeader>
                    <div className="flex items-center gap-4 mb-2">
                        <Button variant="ghost" size="icon" onClick={() => router.back()} type="button">
                            <ArrowLeft />
                        </Button>
                        <CardTitle>New Highlight</CardTitle>
                    </div>
                    <CardDescription className="ml-14">
                        Create a collection of your favorite moments to feature on your profile.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="flex flex-col items-center gap-4">
                        <label htmlFor="cover-image-upload" className="cursor-pointer">
                            <div className="w-24 h-24 rounded-full border-2 border-dashed flex items-center justify-center relative bg-muted/30">
                                {previewUrl ? (
                                    <Image src={previewUrl} alt="Cover preview" fill className="object-cover rounded-full" />
                                ) : (
                                    <ImageIcon className="h-10 w-10 text-muted-foreground" />
                                )}
                            </div>
                        </label>
                        <Input id="cover-image-upload" type="file" className="sr-only" accept="image/*" onChange={handleCoverImageChange} required />
                         <div className="w-full">
                            <Label htmlFor="title">Title</Label>
                            <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., Memories, Shayari, Art" required />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label>Select Posts</Label>
                        <ScrollArea className="h-80 border rounded-lg">
                            <div className="p-4">
                                {loadingPosts ? <PostGridSkeleton /> : (
                                    userPosts.length > 0 ? (
                                        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                                            {userPosts.map(post => (
                                                <div 
                                                    key={post.id} 
                                                    className="relative aspect-square group cursor-pointer"
                                                    onClick={() => handleTogglePost(post.id)}
                                                >
                                                    {post.imageUrl ? (
                                                        <Image src={post.imageUrl} alt={post.textContent || ''} fill className="object-cover rounded-md" />
                                                    ) : (
                                                        <div className="bg-muted h-full w-full rounded-md flex items-center justify-center p-1 text-xs text-center">
                                                            {post.textContent?.substring(0, 30)}...
                                                        </div>
                                                    )}
                                                    {selectedPostIds.includes(post.id) && (
                                                        <div className="absolute inset-0 bg-black/60 flex items-center justify-center rounded-md">
                                                            <CheckCircle className="h-8 w-8 text-white" />
                                                        </div>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    ) : <p className="text-muted-foreground text-center">No posts to add.</p>
                                )}
                            </div>
                        </ScrollArea>
                    </div>
                </CardContent>
                <CardFooter>
                     <Button onClick={handleSubmit} disabled={isSubmitting} className="w-full" size="lg">
                        {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <PlusCircle className="mr-2 h-4 w-4" />}
                        Create Highlight
                    </Button>
                </CardFooter>
            </Card>
        </main>
    );
}
