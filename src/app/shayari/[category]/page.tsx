
'use client';

import { useParams, useRouter } from 'next/navigation';
import { shayariData } from '@/lib/shayari-data';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Copy, Users } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useEffect, useState } from 'react';
import { collection, query, where, getDocs, orderBy } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Post } from '@/types';
import { PostCard } from '@/components/post-card';
import { Skeleton } from '@/components/ui/skeleton';

export default function ShayariCategoryPage() {
  const params = useParams();
  const router = useRouter();
  const { toast } = useToast();
  const { category: categorySlug } = params;

  const category = shayariData.find((cat) => cat.slug === categorySlug);
  
  const [userPosts, setUserPosts] = useState<Post[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(true);

  useEffect(() => {
    if (!categorySlug) return;
    
    setLoadingPosts(true);
    const fetchUserPosts = async () => {
        try {
            const postsQuery = query(
                collection(db, "posts"), 
                where("shayariCategory", "==", categorySlug)
                // NOTE: The orderBy clause below requires a composite index.
                // It has been temporarily removed to prevent crashes while the index is being built.
                // orderBy("createdAt", "desc") 
            );
            const querySnapshot = await getDocs(postsQuery);
            const posts = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Post));
            
            // Sort posts on the client-side as a temporary measure.
            posts.sort((a, b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));

            setUserPosts(posts);
        } catch (error) {
            console.error("Error fetching user posts for category:", error);
            toast({ title: "Could not load user posts", description: "Please create the required Firestore index.", variant: "destructive" });
        } finally {
            setLoadingPosts(false);
        }
    }

    fetchUserPosts();
  }, [categorySlug, toast]);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: 'Copied to clipboard!',
    });
  };

  if (!category) {
    return (
      <div className="flex flex-col items-center justify-center h-screen text-center">
        <h1 className="text-2xl font-bold">Category Not Found</h1>
        <p className="text-muted-foreground">The Shayari category you are looking for does not exist.</p>
        <Button onClick={() => router.push('/shayari')} className="mt-4">
          Back to Categories
        </Button>
      </div>
    );
  }

  return (
    <main className="container mx-auto max-w-4xl p-4 sm:p-6 lg:p-8">
      <div className="flex items-center gap-4 mb-6">
        <Button variant="ghost" size="icon" onClick={() => router.back()}>
          <ArrowLeft />
        </Button>
        <div className="flex items-center gap-3">
           {category.icon && <category.icon className="h-8 w-8 text-primary" />}
           <h1 className="text-3xl font-bold font-headline text-primary">{category.name}</h1>
        </div>
      </div>
      
      <div className="space-y-8">
        <div>
          <h2 className="text-2xl font-bold mb-4">Community Posts</h2>
           {loadingPosts ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <Skeleton className="h-48 w-full" />
                  <Skeleton className="h-48 w-full" />
                </div>
            ) : userPosts.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {userPosts.map(post => <PostCard key={post.id} post={post} />)}
                </div>
            ) : (
                <div className="text-center py-10 border border-dashed rounded-lg">
                    <p className="text-muted-foreground">No community posts in this category yet.</p>
                    <p className="text-sm text-muted-foreground">Be the first to post!</p>
                </div>
            )}
        </div>

        <div>
            <h2 className="text-2xl font-bold mb-4">Classic Shayari</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {category.shayaris.map((shayari, index) => (
              <Card key={index} className="glass-card flex flex-col relative group">
                <CardContent className="p-6 flex-1 flex items-center justify-center">
                  <p className="whitespace-pre-wrap text-center font-medium">{shayari}</p>
                </CardContent>
                <Button
                  size="icon"
                  variant="ghost"
                  className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={() => handleCopy(shayari)}
                  aria-label="Copy Shayari"
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
