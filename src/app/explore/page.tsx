
'use client';

import Image from 'next/image';
import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { PostCard } from '@/components/post-card';
import type { Post } from '@/types';
import { PlayCircle, Type, Heart, MessageCircle, Search } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Skeleton } from '@/components/ui/skeleton';

const ExploreGridItem = ({ post, onPostClick, className }: { post: Post, onPostClick: (post: Post) => void, className?: string }) => {
  return (
    <div 
      className={cn("relative w-full overflow-hidden rounded-md group cursor-pointer", className)}
      onClick={() => onPostClick(post)}
    >
      {post.type === 'image' && post.imageUrl && (
        <Image
          src={post.imageUrl}
          alt={post.textContent || `Post by ${post.author?.username}`}
          fill
          className="object-cover transition-transform duration-300 group-hover:scale-105"
        />
      )}
      {post.type === 'video' && post.imageUrl && (
        <>
          <Image
            src={post.imageUrl}
            alt={post.textContent || `Reel by ${post.author?.username}`}
            fill
            className="object-cover transition-transform duration-300 group-hover:scale-105"
          />
           <div className="absolute top-2 right-2">
            <PlayCircle className="h-4 w-4 sm:h-6 sm:w-6 text-white drop-shadow-lg" />
          </div>
        </>
      )}
      {post.type === 'text' && (
        <div className="flex h-full w-full items-center justify-center bg-primary/10 p-4 transition-colors group-hover:bg-primary/20">
          <Type className="h-6 w-6 sm:h-8 sm:w-8 text-primary" />
        </div>
      )}
      <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
        <div className="flex items-center gap-2 sm:gap-4 text-white">
          <div className="flex items-center gap-1 text-xs sm:text-sm">
            <Heart className="w-4 h-4 sm:w-5 sm:h-5" />
            <span>{post.likes.toLocaleString()}</span>
          </div>
          <div className="flex items-center gap-1 text-xs sm:text-sm">
            <MessageCircle className="w-4 h-4 sm:w-5 sm:h-5" />
            <span>{post.comments.toLocaleString()}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

const ExploreGridSkeleton = () => (
  <div className="grid grid-cols-3 auto-rows-[100px] sm:auto-rows-[150px] md:auto-rows-[200px] gap-0.5 sm:gap-1">
    {[...Array(12)].map((_, i) => <Skeleton key={i} className="w-full h-full" />)}
  </div>
);


export default function ExplorePage() {
  const [allPosts, setAllPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredPosts, setFilteredPosts] = useState<Post[]>([]);

  useEffect(() => {
    const q = query(collection(db, "posts"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const postsData = querySnapshot.docs.map(doc => {
        const data = doc.data();
        return { 
          id: doc.id,
          ...data,
          author: {
            id: data.authorId,
            username: data.authorUsername,
            avatarUrl: data.authorAvatarUrl
          }
        } as Post
      });
      setAllPosts(postsData);
      setFilteredPosts(postsData);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const lowercasedQuery = searchQuery.toLowerCase();
    const newFilteredPosts = allPosts.filter(post => 
      post.author?.username?.toLowerCase().includes(lowercasedQuery) ||
      (post.textContent && post.textContent.toLowerCase().includes(lowercasedQuery))
    );
    setFilteredPosts(newFilteredPosts);
  }, [searchQuery, allPosts]);

  const handlePostClick = (post: Post) => {
    setSelectedPost(post);
  };

  const handleClose = () => {
    setSelectedPost(null);
  };
  
  const relatedPosts = selectedPost ? filteredPosts.filter(p => p.id !== selectedPost.id) : [];

  const getGridItemClass = (index: number) => {
    const pattern = index % 10;
    switch (pattern) {
      case 0: return "col-span-1 row-span-2 aspect-[9/16]";
      case 1: return "aspect-square";
      case 2: return "aspect-square";
      case 3: return "col-span-2 row-span-2 aspect-square";
      case 4: return "aspect-square";
      case 5: return "aspect-square";
      case 6: return "col-span-1 row-span-2 aspect-[9/16]";
      case 7: return "aspect-square";
      case 8: return "aspect-square";
      case 9: return "col-span-2 aspect-video";
      default: return "aspect-square";
    }
  }

  return (
    <main className="p-2 sm:p-4 lg:p-6">
      <div className="flex flex-col sm:flex-row justify-between items-center mb-4 sm:mb-8 gap-4">
        <h1 className="text-3xl sm:text-4xl font-bold font-headline text-primary">Explore</h1>
        <div className="relative w-full max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 sm:h-5 sm:w-5 text-muted-foreground" />
          <Input 
            placeholder="Search posts, #shayari..." 
            className="pl-10" 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      <Card className="glass-card border-none shadow-lg overflow-hidden">
        <CardContent className="p-0.5 sm:p-1">
          {loading ? (
            <ExploreGridSkeleton />
          ) : filteredPosts.length > 0 ? (
            <div className="grid grid-cols-3 auto-rows-[100px] sm:auto-rows-[150px] md:auto-rows-[200px] gap-0.5 sm:gap-1">
              {filteredPosts.map((post, index) => (
                <ExploreGridItem 
                  key={post.id} 
                  post={post} 
                  onPostClick={handlePostClick} 
                  className={getGridItemClass(index)}
                />
              ))}
            </div>
          ) : (
             <div className="text-center py-20">
              <p className="text-muted-foreground">
                {searchQuery ? `No posts found for "${searchQuery}".` : "No posts to explore yet."}
              </p>
            </div>
          )}
        </CardContent>
      </Card>
      
      <Dialog open={!!selectedPost} onOpenChange={(isOpen) => !isOpen && handleClose()}>
        <DialogContent className="max-w-4xl p-0 h-screen sm:h-[90vh] sm:max-h-[800px] w-screen sm:w-full">
          {selectedPost && (
            <div className="grid md:grid-cols-2 h-full">
              <div className="relative hidden md:flex items-center justify-center bg-black">
                {selectedPost.type === 'image' && selectedPost.imageUrl && (
                  <Image src={selectedPost.imageUrl} alt="Selected post" fill className="object-contain" />
                )}
                {selectedPost.type === 'video' && selectedPost.imageUrl && (
                  <div className="relative w-full aspect-[9/16]">
                    <Image src={selectedPost.imageUrl} alt="Selected post thumbnail" fill className="object-contain" />
                    <div className="absolute inset-0 flex items-center justify-center">
                        <PlayCircle className="h-16 w-16 text-white/80 drop-shadow-lg" />
                    </div>
                  </div>
                )}
                 {selectedPost.type === 'text' && (
                  <div className="p-8">
                    <p className="text-xl sm:text-2xl text-white whitespace-pre-wrap text-center">{selectedPost.textContent}</p>
                  </div>
                )}
              </div>
              <div className="flex flex-col h-full">
                <DialogHeader className="p-4 border-b">
                   <DialogTitle className="sr-only">Post Details</DialogTitle>
                </DialogHeader>
                <ScrollArea className="flex-1">
                  <div className="p-2 sm:p-4 lg:p-6 space-y-4">
                    <PostCard post={selectedPost} />
                    <h2 className="text-lg sm:text-xl font-bold pt-6 px-2">More posts</h2>
                    {relatedPosts.map(p => <PostCard key={p.id} post={p} />)}
                  </div>
                </ScrollArea>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </main>
  );
}
