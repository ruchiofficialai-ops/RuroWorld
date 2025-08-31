
'use client';

import Image from 'next/image';
import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { PostCard } from '@/components/post-card';
import type { Post, UserData } from '@/types';
import { PlayCircle, Type, Heart, MessageCircle, Search, Youtube } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { UserCard } from '@/components/user-card';
import { CommentSection } from '@/components/comment-section';
import Link from 'next/link';
import { posts as dummyPosts } from '@/lib/dummy-data';

const getGridItemClass = (index: number) => {
    // This pattern repeats every 8 items to create a varied but consistent layout
    const pattern = [
        'col-span-4 row-span-4', // big (4x4)
        'col-span-2 row-span-2', // small (2x2)
        'col-span-2 row-span-2', // small (2x2)
        'col-span-4 row-span-2', // wide (4x2)
        'col-span-2 row-span-4', // tall (2x4)
        'col-span-2 row-span-2', // small (2x2)
        'col-span-2 row-span-2', // small (2x2)
        'col-span-4 row-span-2', // wide (4x2)
    ];
    return pattern[index % pattern.length];
};


const ExploreGridItem = ({ post, onPostClick, className }: { post: Post, onPostClick: (post: Post) => void, className?: string }) => {
  const isVideo = post.type === 'reel' || post.type === 'long-video';
  
  const Wrapper = ({ children }: { children: React.ReactNode }) => {
    if (post.type === 'long-video') {
      return <Link href={`/watch/${post.id}`}>{children}</Link>
    }
    return <div onClick={() => onPostClick(post)}>{children}</div>
  }

  return (
    <Wrapper>
      <div 
        className={cn(
            "relative w-full h-full overflow-hidden rounded-lg group cursor-pointer", 
            className
        )}
      >
        {(post.type === 'image' || isVideo) && post.imageUrl && (
          <Image
            src={post.imageUrl}
            alt={post.textContent || `Post by ${post.authorUsername}`}
            fill
            className="object-cover transition-transform duration-300 group-hover:scale-105"
          />
        )}
        {post.type === 'reel' && (
             <div className="absolute top-2 right-2">
              <PlayCircle className="h-4 w-4 sm:h-6 sm:w-6 text-white drop-shadow-lg" />
            </div>
        )}
        {post.type === 'long-video' && (
             <div className="absolute top-2 right-2">
              <Youtube className="h-4 w-4 sm:h-6 sm:w-6 text-white drop-shadow-lg" />
            </div>
        )}
        {post.type === 'text' && (
          <div 
            className="flex h-full w-full items-center justify-center p-4 transition-colors group-hover:bg-primary/20"
            style={{ backgroundColor: post.style?.backgroundColor, color: post.style?.textColor}}
          >
            <Type className="h-6 w-6 sm:h-8 sm:w-8" />
          </div>
        )}
        <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <div className="flex items-center gap-2 sm:gap-4 text-white">
            <div className="flex items-center gap-1 text-xs sm:text-sm">
              <Heart className="w-4 h-4 sm:w-5 sm:w-5" />
              <span>{post.likesCount || 0}</span>
            </div>
            <div className="flex items-center gap-1 text-xs sm:text-sm">
              <MessageCircle className="w-4 h-4 sm:w-5 sm:w-5" />
              <span>{post.commentsCount || 0}</span>
            </div>
          </div>
        </div>
      </div>
    </Wrapper>
  );
};

const ExploreGridSkeleton = () => (
  <div className="grid grid-cols-8 auto-rows-[100px] gap-2">
    {[...Array(8)].map((_, i) => <Skeleton key={i} className={cn("w-full h-full rounded-lg", getGridItemClass(i))} />)}
  </div>
);

const UserListSkeleton = () => (
    <div className="space-y-4 p-4">
        {[...Array(5)].map((_, i) => <Skeleton key={i} className="w-full h-20 rounded-lg" />)}
    </div>
)


export default function ExplorePage() {
  const [allPosts, setAllPosts] = useState<Post[]>([]);
  const [allUsers, setAllUsers] = useState<UserData[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filteredPosts, setFilteredPosts] = useState<Post[]>([]);
  const [filteredUsers, setFilteredUsers] = useState<UserData[]>([]);
  const [activeTab, setActiveTab] = useState("posts");

  useEffect(() => {
    const postsQuery = query(collection(db, "posts"), orderBy("likesCount", "desc"));
    const usersQuery = query(collection(db, "users"));

    const unsubPosts = onSnapshot(postsQuery, (querySnapshot) => {
      const postsData = querySnapshot.docs.map(doc => {
        const data = doc.data();
        return { 
          id: doc.id,
          ...data,
          authorUsername: data.authorUsername || 'unknown',
          authorAvatarUrl: data.authorAvatarUrl,
        } as Post
      });
      
      let combinedPosts = [...postsData];
      // If DB is empty, fill with dummy posts for demo
      if (postsData.length < 8) {
        const needed = 16 - postsData.length;
        combinedPosts.push(...dummyPosts.slice(0, needed));
      }


      setAllPosts(combinedPosts);
      setFilteredPosts(combinedPosts);
      if(loading) setLoading(false);
    });

     const unsubUsers = onSnapshot(usersQuery, (querySnapshot) => {
        const usersData = querySnapshot.docs.map(doc => doc.data() as UserData);
        setAllUsers(usersData);
        setFilteredUsers(usersData);
        if(loading) setLoading(false);
    });

    return () => {
        unsubPosts();
        unsubUsers();
    }
  }, []);

  useEffect(() => {
    const lowercasedQuery = searchQuery.toLowerCase().trim();
    if (!lowercasedQuery) {
        setFilteredPosts(allPosts);
        setFilteredUsers([]); // Don't show users unless searching
        return;
    }

    const newFilteredPosts = allPosts.filter(post => 
      post.authorUsername?.toLowerCase().includes(lowercasedQuery) ||
      (post.textContent && post.textContent.toLowerCase().includes(lowercasedQuery)) ||
      (post.title && post.title.toLowerCase().includes(lowercasedQuery))
    );
    setFilteredPosts(newFilteredPosts);
    
    const newFilteredUsers = allUsers.filter(user =>
        user.username?.toLowerCase().includes(lowercasedQuery) ||
        user.displayName?.toLowerCase().includes(lowercasedQuery)
    );
    setFilteredUsers(newFilteredUsers);

  }, [searchQuery, allPosts, allUsers]);

  const handlePostClick = (post: Post) => {
    if (post.type === 'long-video') {
      // Handled by Link component now
      return;
    }
    setSelectedPost(post);
  };

  const handleClose = () => {
    setSelectedPost(null);
  };
  
  const relatedPosts = selectedPost ? filteredPosts.filter(p => p.id !== selectedPost.id) : [];

  const showTabs = searchQuery.length > 0;

  return (
    <main className="container mx-auto p-4">
      <div className="flex flex-col sm:flex-row justify-between items-center mb-4 sm:mb-8 gap-4">
        <h1 className="text-3xl sm:text-4xl font-bold font-headline text-primary">Explore</h1>
        <div className="relative w-full max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 sm:h-5 sm:w-5 text-muted-foreground" />
          <Input 
            placeholder="Search posts or users..." 
            className="pl-10" 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

       <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            {showTabs && (
                <TabsList className="grid w-full grid-cols-2 mb-4">
                    <TabsTrigger value="posts">Posts ({filteredPosts.length})</TabsTrigger>
                    <TabsTrigger value="users">Users ({filteredUsers.length})</TabsTrigger>
                </TabsList>
            )}

            <TabsContent value="posts">
              <div className="w-full">
                {loading ? (
                    <ExploreGridSkeleton />
                ) : filteredPosts.length > 0 ? (
                    <div className="grid grid-cols-8 auto-rows-[100px] gap-2">
                    {filteredPosts.map((post, index) => (
                        <ExploreGridItem 
                          key={`${post.id}-${index}`} 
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
              </div>
            </TabsContent>
            
            <TabsContent value="users">
                <Card className="glass-card border-none shadow-lg overflow-hidden">
                    <CardContent className="p-2 sm:p-4">
                        {loading ? (
                           <UserListSkeleton />
                        ) : filteredUsers.length > 0 ? (
                            <div className="space-y-3">
                                {filteredUsers.map(user => (
                                    <UserCard key={user.uid} user={user} />
                                ))}
                            </div>
                        ) : (
                            <div className="text-center py-20">
                                <p className="text-muted-foreground">
                                    No users found for "{searchQuery}".
                                </p>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </TabsContent>
       </Tabs>
      
      <Dialog open={!!selectedPost} onOpenChange={(isOpen) => !isOpen && handleClose()}>
        <DialogContent className="max-w-4xl p-0 h-screen sm:h-[90vh] sm:max-h-[800px] w-screen sm:w-full">
          {selectedPost && (
            <div className="grid md:grid-cols-2 h-full">
              <div className="relative hidden md:flex items-center justify-center bg-black">
                {selectedPost.type === 'image' && selectedPost.imageUrl && (
                  <Image src={selectedPost.imageUrl} alt="Selected post" fill className="object-contain" />
                )}
                {selectedPost.type === 'reel' && selectedPost.videoUrl && (
                  <video src={selectedPost.videoUrl} autoPlay loop muted playsInline className="w-full h-full object-contain" />
                )}
                 {selectedPost.type === 'text' && (
                  <div className="p-8" style={{ backgroundColor: selectedPost.style?.backgroundColor, color: selectedPost.style?.textColor }}>
                    <p className="text-xl sm:text-2xl whitespace-pre-wrap text-center">{selectedPost.textContent}</p>
                  </div>
                )}
              </div>
              <div className="flex flex-col h-full bg-background">
                <DialogHeader className="p-4 border-b">
                   <DialogTitle className="sr-only">Post Details</DialogTitle>
                </DialogHeader>
                <ScrollArea className="flex-1">
                    <div className="p-2 sm:p-4 lg:p-6 space-y-4">
                        <PostCard post={selectedPost} isDetailedView />
                        <CommentSection postId={selectedPost.id} />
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

    