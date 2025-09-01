
'use client';

import { PostCard } from "@/components/post-card";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { dummyUser, posts as dummyPosts } from "@/lib/dummy-data";
import { Search, Bell, Send, Mic, ListFilter, VideoIcon, Clapperboard } from "lucide-react";
import { StoriesBar } from "@/components/stories-bar";
import { Input } from "@/components/ui/input";
import { Logo } from "@/components/logo";
import { useEffect, useState, useRef, useMemo } from "react";
import { Post, Story, UserData } from "@/types";
import { collection, onSnapshot, orderBy, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Skeleton } from "@/components/ui/skeleton";
import { NotificationsPanel } from "@/components/layout/app-layout";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Carousel, CarouselContent, CarouselItem } from "@/components/ui/carousel";
import Image from "next/image";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { useUser } from "@/hooks/use-user";

const PostFeedSkeleton = () => (
    <div className="space-y-4">
        {[...Array(3)].map((_, i) => (
             <div key={i} className="space-y-3">
                <div className="flex items-center gap-3">
                    <Skeleton className="w-10 h-10 rounded-full"/>
                    <Skeleton className="h-4 w-32"/>
                </div>
                <Skeleton className="w-full aspect-square rounded-lg"/>
             </div>
        ))}
    </div>
);

const AllFeed = ({ posts }: { posts: Post[] }) => (
    <div className="space-y-4">
        {posts.map(post => <PostCard key={post.id} post={post} />)}
    </div>
);


const PhotoFeed = ({ posts }: { posts: Post[] }) => {
    const photoPosts = posts.filter(p => p.type === 'image');
    return (
         <div className="grid grid-cols-3 gap-1">
            {photoPosts.map(post => (
                <Link href={`/post/${post.id}`} key={post.id}>
                    <div className="relative aspect-square w-full h-full overflow-hidden rounded-md group cursor-pointer">
                        <Image
                            src={post.imageUrl!}
                            alt={post.textContent || `Post by ${post.authorUsername}`}
                            fill
                            className="object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                    </div>
                </Link>
            ))}
        </div>
    )
}

const TextFeed = ({ posts }: { posts: Post[] }) => {
    const textPosts = posts.filter(p => p.type === 'text');
    return (
         <div className="space-y-2">
            {textPosts.map(post => (
                <Link href={`/post/${post.id}`} key={post.id}>
                    <div
                        className="w-full rounded-lg p-4 h-32 flex items-center justify-center text-center transition-colors group-hover:brightness-110"
                        style={{ backgroundColor: post.style?.backgroundColor, color: post.style?.textColor }}
                    >
                        <p className="font-bold text-sm line-clamp-4">{post.textContent}</p>
                    </div>
                </Link>
            ))}
        </div>
    )
}

const VideoFeed = ({ posts }: { posts: Post[] }) => {
    const videoPosts = posts.filter(p => p.type === 'long-video');
    return (
        <div className="space-y-2">
             {videoPosts.map(post => (
                <Link href={`/watch/${post.id}`} key={post.id} className="flex gap-3 hover:bg-muted/50 p-2 rounded-lg">
                    <div className="w-32 aspect-video rounded-lg overflow-hidden flex-shrink-0 relative bg-muted">
                        {post.imageUrl && <Image src={post.imageUrl} alt={post.title || ''} fill className="object-cover"/>}
                    </div>
                    <div className="flex-1">
                        <h3 className="font-bold text-sm line-clamp-2">{post.title}</h3>
                        <p className="text-xs text-muted-foreground">{post.authorUsername}</p>
                    </div>
                </Link>
             ))}
        </div>
    )
}

const ReelsFeed = ({ posts }: { posts: Post[] }) => {
    const reels = posts.filter(p => p.type === 'reel');
    const router = useRouter();
    if (reels.length > 0) {
        return <PhotoFeed posts={reels} />;
    }
    return <p className="text-center text-muted-foreground p-8">No reels to show.</p>;
}


export default function Home() {
  const [feedPosts, setFeedPosts] = useState<Post[]>([]);
  const [stories, setStories] = useState<Story[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const { user: currentUser } = useUser();
  const [logoClickCount, setLogoClickCount] = useState(0);
  const clickTimeoutRef = useRef<NodeJS.Timeout | null>(null);


  useEffect(() => {
    const q = query(
      collection(db, "posts"),
      orderBy("createdAt", "desc")
    );
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const postsData = querySnapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          ...data,
        } as Post
      });
      
      setFeedPosts(postsData);
      setLoading(false);
    });
    
    // For now, stories are empty until the feature is fully built
    setStories([]);

    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (logoClickCount > 0) {
        if (clickTimeoutRef.current) {
            clearTimeout(clickTimeoutRef.current);
        }
        clickTimeoutRef.current = setTimeout(() => {
            setLogoClickCount(0);
        }, 1000); // Reset after 1 second
    }
    return () => {
        if (clickTimeoutRef.current) {
            clearTimeout(clickTimeoutRef.current);
        }
    };
  }, [logoClickCount]);
  
  const handleLogoClick = () => {
    const newCount = logoClickCount + 1;
    setLogoClickCount(newCount);
    if (newCount === 3) {
        router.push('/ai-friend');
        setLogoClickCount(0);
    }
  };
  
  const [activeTab, setActiveTab] = useState('all');

  const filteredPosts = useMemo(() => {
      if (activeTab === 'all') return feedPosts;
      if (activeTab === 'photos') return feedPosts.filter(p => p.type === 'image');
      if (activeTab === 'shayari') return feedPosts.filter(p => p.type === 'text');
      if (activeTab === 'long-videos') return feedPosts.filter(p => p.type === 'long-video');
      if (activeTab === 'reels') return feedPosts.filter(p => p.type === 'reel');
      return [];
  }, [activeTab, feedPosts]);

  return (
    <div className="w-full max-w-2xl mx-auto">
      <header className="sticky top-0 z-10 flex items-center justify-between p-3 border-b bg-background/95 backdrop-blur-sm">
        <div onClick={handleLogoClick} className="cursor-pointer">
            <Logo className="h-8" />
        </div>
        <div className="flex items-center gap-2">
            <NotificationsPanel />
            <Button variant="ghost" size="icon" onClick={() => router.push('/inbox')}>
                <Send className="h-6 w-6"/>
                <span className="sr-only">Messages</span>
            </Button>
        </div>
      </header>

      <main className="p-4 space-y-6">
        <StoriesBar stories={stories} currentUser={currentUser} />

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="photos">Photos</TabsTrigger>
            <TabsTrigger value="shayari">Shayari</TabsTrigger>
            <TabsTrigger value="long-videos">Videos</TabsTrigger>
            <TabsTrigger value="reels">Reels</TabsTrigger>
          </TabsList>
          
          <div className="mt-4">
            {loading ? <PostFeedSkeleton /> : (
                <>
                  <TabsContent value="all"><AllFeed posts={filteredPosts} /></TabsContent>
                  <TabsContent value="photos"><PhotoFeed posts={filteredPosts} /></TabsContent>
                  <TabsContent value="shayari"><TextFeed posts={filteredPosts} /></TabsContent>
                  <TabsContent value="long-videos"><VideoFeed posts={filteredPosts} /></TabsContent>
                  <TabsContent value="reels"><ReelsFeed posts={filteredPosts} /></TabsContent>
                </>
            )}
           </div>

        </Tabs>
      </main>
    </div>
  );
}
