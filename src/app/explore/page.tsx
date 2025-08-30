
'use client';

import Image from 'next/image';
import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { PostCard } from '@/components/post-card';
import { posts } from '@/lib/dummy-data';
import type { Post } from '@/types';
import { PlayCircle, Type } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';

const ExploreGridItem = ({ post, onPostClick }: { post: Post, onPostClick: (post: Post) => void }) => {
  return (
    <div 
      className="relative aspect-square w-full overflow-hidden rounded-md md:rounded-xl group cursor-pointer"
      onClick={() => onPostClick(post)}
    >
      {post.type === 'image' && post.imageUrl && (
        <Image
          src={post.imageUrl}
          alt={post.textContent || `Post by ${post.author.username}`}
          fill
          className="object-cover transition-transform duration-300 group-hover:scale-105"
          data-ai-hint={post.aiHint || 'fashion style'}
        />
      )}
      {post.type === 'video' && post.imageUrl && (
        <>
          <Image
            src={post.imageUrl}
            alt={post.textContent || `Reel by ${post.author.username}`}
            fill
            className="object-cover transition-transform duration-300 group-hover:scale-105"
            data-ai-hint={post.aiHint || 'video content'}
          />
          <div className="absolute bottom-2 right-2">
            <PlayCircle className="h-6 w-6 text-white drop-shadow-lg" />
          </div>
        </>
      )}
      {post.type === 'text' && (
        <div className="flex h-full w-full items-center justify-center bg-primary/10 p-4 transition-colors group-hover:bg-primary/20">
          <Type className="h-8 w-8 text-primary" />
        </div>
      )}
    </div>
  );
};

export default function ExplorePage() {
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);

  const handlePostClick = (post: Post) => {
    setSelectedPost(post);
  };

  const handleClose = () => {
    setSelectedPost(null);
  };
  
  const relatedPosts = selectedPost ? posts.filter(p => p.id !== selectedPost.id) : [];

  return (
    <main className="p-4 sm:p-6 lg:p-8">
      <h1 className="text-4xl font-bold font-headline mb-8 text-primary">Explore</h1>
      <div className="grid grid-cols-3 gap-1 sm:gap-2 md:gap-4">
        {posts.map((post) => (
          <ExploreGridItem key={post.id} post={post} onPostClick={handlePostClick} />
        ))}
      </div>
      
      <Dialog open={!!selectedPost} onOpenChange={(isOpen) => !isOpen && handleClose()}>
        <DialogContent className="max-w-4xl p-0 h-[90vh]">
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
                    <p className="text-2xl text-white whitespace-pre-wrap text-center">{selectedPost.textContent}</p>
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
                    <h2 className="text-xl font-bold pt-6 px-2">More posts</h2>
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
