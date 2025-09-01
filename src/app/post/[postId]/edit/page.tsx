
'use client';

import { useState, useEffect, FormEvent } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { doc, getDoc } from 'firebase/firestore';
import { useUser } from '@/hooks/use-user';
import { db } from '@/lib/firebase';
import { updatePost } from '@/lib/firebase-actions';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';
import { Loader2, ArrowLeft } from 'lucide-react';
import type { Post } from '@/types';
import { Skeleton } from '@/components/ui/skeleton';

const extractHashtags = (text: string): string[] => {
  const regex = /#(\w+)/g;
  const matches = text.match(regex);
  if (!matches) return [];
  return [...new Set(matches.map(tag => tag.substring(1)))];
};

export default function EditPostPage() {
  const { user } = useUser();
  const router = useRouter();
  const params = useParams();
  const postId = params.postId as string;
  const { toast } = useToast();

  const [post, setPost] = useState<Post | null>(null);
  const [textContent, setTextContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (!postId) return;

    const fetchPost = async () => {
      setLoading(true);
      const postRef = doc(db, 'posts', postId);
      const postSnap = await getDoc(postRef);

      if (postSnap.exists()) {
        const postData = postSnap.data() as Post;
        if (postData.authorId !== user?.uid) {
          toast({ title: "Unauthorized", description: "You can only edit your own posts.", variant: "destructive" });
          router.back();
          return;
        }
        setPost(postData);
        setTextContent(postData.textContent || '');
      } else {
        toast({ title: "Post not found", variant: "destructive" });
        router.push('/');
      }
      setLoading(false);
    };

    fetchPost();
  }, [postId, user?.uid, router, toast]);

  const handleSaveChanges = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!post) return;

    setIsSaving(true);
    try {
      const tags = extractHashtags(textContent);
      await updatePost(post.id, textContent, tags);

      toast({ title: 'Post updated successfully!' });
      router.push(`/post/${post.id}`);
    } catch (error) {
      console.error('Error updating post:', error);
      toast({
        title: 'Failed to update post',
        description: 'An error occurred. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsSaving(false);
    }
  };
  
  if (loading) {
      return (
        <main className="container mx-auto max-w-2xl p-4">
            <Card>
                <CardHeader>
                    <Skeleton className="h-8 w-1/2" />
                    <Skeleton className="h-4 w-3/4" />
                </CardHeader>
                <CardContent>
                    <Skeleton className="h-48 w-full" />
                    <Skeleton className="h-10 w-full mt-4" />
                </CardContent>
            </Card>
        </main>
      )
  }

  return (
    <main className="container mx-auto max-w-2xl p-4">
      <Card className="glass-card border-none shadow-lg">
        <CardHeader>
          <div className="flex items-center gap-4 mb-2">
            <Button variant="ghost" size="icon" onClick={() => router.back()}>
              <ArrowLeft />
            </Button>
            <CardTitle>Edit Post</CardTitle>
          </div>
          <CardDescription className="ml-14">
            Make changes to your post caption and hashtags.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSaveChanges} className="space-y-4">
            <Textarea
              placeholder="Write your caption..."
              className="min-h-[200px]"
              value={textContent}
              onChange={(e) => setTextContent(e.target.value)}
              style={ post?.type === 'text' ? { 
                backgroundColor: post.style?.backgroundColor, 
                color: post.style?.textColor 
              } : {}}
            />
            <Button type="submit" disabled={isSaving} className="w-full">
              {isSaving ? <Loader2 className="animate-spin" /> : 'Save Changes'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </main>
  );
}
