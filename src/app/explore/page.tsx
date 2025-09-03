
'use client';

import Image from 'next/image';
import { useState, useEffect, useMemo, useRef } from 'react';
import type { Post, UserData } from '@/types';
import { PlayCircle, Type, Heart, MessageCircle, Search, Store, Film, LifeBuoy, Wrench } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Skeleton } from '@/components/ui/skeleton';
import { UserCard } from '@/components/user-card';
import Link from 'next/link';
import { posts as dummyPosts, cartoonPosts } from '@/lib/dummy-data';
import { useRouter } from 'next/navigation';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from '@/components/ui/button';

const ExploreGridItem = ({ post, className }: { post: Post; className?: string }) => {
    let icon = null;
    let linkHref = `/post/${post.id}`;

    switch (post.type) {
        case 'reel':
            icon = <PlayCircle className="h-8 w-8 text-white" />;
            linkHref = '/reels'; // Simplified link for now
            break;
        case 'long-video':
             icon = <PlayCircle className="h-8 w-8 text-white" />;
             linkHref = `/watch/${post.id}`;
            break;
        case 'text':
             icon = <Type className="h-8 w-8" style={{ color: post.style?.textColor }}/>;
            break;
    }

    return (
        <Link href={linkHref} className={cn("relative block w-full h-full overflow-hidden rounded-lg group cursor-pointer", className)}>
            {(post.type === 'image' || post.type === 'reel' || post.type === 'long-video') && post.imageUrl && (
                <Image
                    src={post.imageUrl}
                    alt={post.textContent || `Post by ${post.authorUsername}`}
                    fill
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                />
            )}
            {post.type === 'text' && (
                <div
                    className="flex h-full w-full items-center justify-center p-4 transition-colors group-hover:brightness-110"
                    style={{ backgroundColor: post.style?.backgroundColor, color: post.style?.textColor }}
                >
                    <p className="text-center font-bold text-lg line-clamp-4">{post.textContent}</p>
                </div>
            )}
            {icon && <div className="absolute top-2 right-2 z-10">{icon}</div>}
            <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                <div className="flex items-center gap-4 text-white text-lg font-bold">
                    <div className="flex items-center gap-1.5">
                        <Heart className="w-6 h-6" />
                        <span>{post.likesCount || 0}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                        <MessageCircle className="w-6 h-6" />
                        <span>{post.commentsCount || 0}</span>
                    </div>
                </div>
            </div>
        </Link>
    );
};

const ExploreGridSkeleton = () => (
  <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
    {[...Array(9)].map((_, i) => <Skeleton key={i} className="w-full aspect-square rounded-lg" />)}
  </div>
);

const UserListSkeleton = () => (
    <div className="space-y-4 p-4">
        {[...Array(5)].map((_, i) => <Skeleton key={i} className="w-full h-20 rounded-lg" />)}
    </div>
);

const MasonryLayout = ({ posts }: { posts: Post[] }) => {
    const layout = useMemo(() => {
        const longVideos = posts.filter(p => p.type === 'long-video');
        const reels = posts.filter(p => p.type === 'reel');
        let others = posts.filter(p => p.type !== 'long-video' && p.type !== 'reel');
        
        const result: React.ReactNode[] = [];
        let keyIndex = 0;

        while (longVideos.length > 0 || reels.length > 0 || others.length > 0) {
            // Pattern 1: Long video + 3 others
            if (longVideos.length > 0) {
                const video = longVideos.shift()!;
                result.push(<ExploreGridItem key={`${video.id}-${keyIndex++}`} post={video} className="col-span-3 aspect-video" />);
            }
            if (others.length >= 3) {
                const threePosts = others.splice(0, 3);
                threePosts.forEach(p => result.push(<ExploreGridItem key={`${p.id}-${keyIndex++}`} post={p} className="col-span-1 aspect-square" />));
            }

            // Pattern 2: Reel + 2 others
            if (reels.length > 0) {
                const reel = reels.shift()!;
                // This div will act as a container for the reel and 2 posts
                result.push(
                    <div key={`pattern2-${keyIndex++}`} className="col-span-3 grid grid-cols-3 gap-1">
                        <ExploreGridItem post={reel} className="col-span-1 aspect-[9/16]" />
                        <div className="col-span-2 grid grid-rows-2 gap-1">
                            {others.length > 0 && <ExploreGridItem post={others.shift()!} className="row-span-1 aspect-square" />}
                            {others.length > 0 && <ExploreGridItem post={others.shift()!} className="row-span-1 aspect-square" />}
                        </div>
                    </div>
                );
            }
            
            // Add remaining posts in a standard grid to avoid empty spaces
            if (longVideos.length === 0 && reels.length === 0 && others.length > 0) {
                 others.forEach(p => result.push(<ExploreGridItem key={`${p.id}-${keyIndex++}`} post={p} className="col-span-1 aspect-square" />));
                 others = []; // Clear the array
            }
        }
        return result;
    }, [posts]);

    return <div className="grid grid-cols-3 gap-1">{layout}</div>;
}


export default function ExplorePage() {
  const [allPosts, setAllPosts] = useState<Post[]>([]);
  const [allUsers, setAllUsers] = useState<UserData[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  
  const router = useRouter();
  const [clickCount, setClickCount] = useState(0);
  const clickTimeoutRef = useRef<NodeJS.Timeout | null>(null);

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
      
      // Combine Firebase posts with dummy video posts for a richer feed
      const combinedPosts = [...postsData, ...cartoonPosts, ...dummyPosts];

      // Simple shuffle to mix content
      combinedPosts.sort(() => Math.random() - 0.5);

      setAllPosts(combinedPosts);
      if(loading) setLoading(false);
    });

     const unsubUsers = onSnapshot(usersQuery, (querySnapshot) => {
        const usersData = querySnapshot.docs.map(doc => doc.data() as UserData);
        setAllUsers(usersData);
        if(loading) setLoading(false);
    });

    return () => {
        unsubPosts();
        unsubUsers();
    }
  }, []);
  
  const filteredPosts = allPosts.filter(post => 
      !searchQuery ||
      post.authorUsername?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (post.textContent && post.textContent.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (post.title && post.title.toLowerCase().includes(searchQuery.toLowerCase()))
  );
  
  const filteredUsers = allUsers.filter(user =>
      !searchQuery ||
      user.username?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      user.displayName?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const showSearchResults = searchQuery.length > 0;
  
  const handleTitleClick = () => {
    if (clickTimeoutRef.current) {
      clearTimeout(clickTimeoutRef.current);
    }
    
    const newCount = clickCount + 1;
    setClickCount(newCount);

    if (newCount === 3) {
      router.push('/prank');
      setClickCount(0); // Reset after navigation
    } else {
      clickTimeoutRef.current = setTimeout(() => {
        setClickCount(0);
      }, 1500); // Reset after 1.5 seconds
    }
  };

  return (
    <main className="container mx-auto p-4">
      <div className="flex flex-col sm:flex-row justify-between items-center mb-4 sm:mb-8 gap-4">
        <h1 
          className="text-3xl sm:text-4xl font-bold font-headline text-primary cursor-pointer"
          onClick={handleTitleClick}
        >
          Explore
        </h1>
        <div className="flex items-center gap-2">
            <div className="relative w-full max-w-xs">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 sm:h-5 sm:w-5 text-muted-foreground" />
              <Input 
                placeholder="Search posts or users..." 
                className="pl-10" 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
             <Button asChild variant="outline" size="icon">
                <Link href="/series">
                    <Film />
                </Link>
            </Button>
            <Button asChild variant="outline" size="icon">
                <Link href="/market">
                    <Store />
                </Link>
            </Button>
        </div>
      </div>
      
       <div className="mb-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Link href="/local-services">
                 <Card className="glass-card hover:shadow-primary/20 hover:border-primary/50 transition-all duration-300 transform hover:-translate-y-1">
                    <CardContent className="p-6 flex items-center gap-4">
                        <Wrench className="h-10 w-10 text-primary"/>
                        <div>
                            <h2 className="font-bold text-lg">Local Services</h2>
                            <p className="text-sm text-muted-foreground">Find local professionals near you.</p>
                        </div>
                    </CardContent>
                </Card>
            </Link>
             <Link href="/emergency">
                <Card className="glass-card bg-destructive/10 hover:shadow-destructive/20 hover:border-destructive/50 transition-all duration-300 transform hover:-translate-y-1">
                    <CardContent className="p-6 flex items-center gap-4">
                        <LifeBuoy className="h-10 w-10 text-destructive"/>
                        <div>
                            <h2 className="font-bold text-lg text-destructive">Emergency Help</h2>
                            <p className="text-sm text-muted-foreground">Get help quickly in an emergency.</p>
                        </div>
                    </CardContent>
                </Card>
            </Link>
        </div>

      <div className="space-y-8">
        {loading ? (
            <ExploreGridSkeleton />
        ) : showSearchResults ? (
            <Tabs defaultValue="posts" className="w-full">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="posts">Posts ({filteredPosts.length})</TabsTrigger>
                <TabsTrigger value="users">Users ({filteredUsers.length})</TabsTrigger>
              </TabsList>
              <TabsContent value="posts" className="mt-4">
                {filteredPosts.length > 0 ? (
                    <MasonryLayout posts={filteredPosts} />
                ) : (
                    <p className="text-center text-muted-foreground py-10">No posts found for &quot;{searchQuery}&quot;.</p>
                )}
              </TabsContent>
              <TabsContent value="users" className="mt-4">
                 {filteredUsers.length > 0 ? (
                     <Card className="glass-card border-none shadow-lg overflow-hidden">
                        <CardContent className="p-2 sm:p-4">
                            <div className="space-y-3">
                                {filteredUsers.map(user => (
                                    <UserCard key={user.uid} user={user} />
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                 ) : (
                     <p className="text-center text-muted-foreground py-10">No users found for &quot;{searchQuery}&quot;.</p>
                 )}
              </TabsContent>
            </Tabs>
        ) : (
            <MasonryLayout posts={allPosts} />
        )}
      </div>

    </main>
  );
}
