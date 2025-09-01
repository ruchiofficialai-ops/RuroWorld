
'use client';

import { PostCard } from "@/components/post-card";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { dummyUser, posts as dummyPosts } from "@/lib/dummy-data";
import { Search, Bell, Send, Mic, ListFilter } from "lucide-react";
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

const PostFeedSkeleton = () => (
    <div className="grid grid-cols-3 gap-2 md:gap-4 mt-4">
        <Skeleton className="w-full aspect-square rounded-lg" />
        <Skeleton className="w-full aspect-[9/16] rounded-lg col-span-1 row-span-2" />
        <Skeleton className="w-full aspect-square rounded-lg" />
        <Skeleton className="w-full aspect-square rounded-lg" />
        <Skeleton className="w-full aspect-square rounded-lg" />
    </div>
);

const HomeGridItem = ({ post, className }: { post: Post; className?: string }) => {
    return (
        <Link href={`/post/${post.id}`} className={cn("relative block w-full h-full overflow-hidden rounded-lg group cursor-pointer", className)}>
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
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
            <div className="absolute bottom-2 left-2 text-white">
                <div className="flex items-center gap-1.5">
                    <Image src={post.authorAvatarUrl || "https://picsum.photos/32"} width={24} height={24} className="rounded-full border-2 border-white" alt={post.authorUsername} />
                    <span className="text-xs font-bold">{post.authorUsername}</span>
                </div>
            </div>
        </Link>
    );
};


const MasonryLayout = ({ posts }: { posts: Post[] }) => {
    const renderColumns = () => {
        const columns: Post[][] = [[], [], []];
        posts.forEach((post, i) => {
            columns[i % 3].push(post);
        });

        return columns.map((column, i) => (
            <div key={i} className="flex flex-col gap-2">
                {column.map(post => (
                    <HomeGridItem key={post.id} post={post} />
                ))}
            </div>
        ));
    };

    return <div className="grid grid-cols-3 gap-2">{renderColumns()}</div>;
}


export default function Home() {
  const [feedPosts, setFeedPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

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
          author: {
            id: data.authorId,
            username: data.authorUsername,
            avatarUrl: data.authorAvatarUrl
          }
        } as Post
      });
      
      setFeedPosts(postsData);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const carouselBanners = [
    { src: 'https://picsum.photos/seed/festival/800/400', alt: 'Festival Banner', dataAiHint: 'festival banner' },
    { src: 'https://picsum.photos/seed/trending/800/400', alt: 'Trending Banner', dataAiHint: 'trending banner' },
    { src: 'https://picsum.photos/seed/offer/800/400', alt: 'Offer Banner', dataAiHint: 'special offer' },
  ];

  return (
    <div className="w-full">
      <main className="p-4 space-y-6">
        {/* Top Search Bar */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
          <Input 
            placeholder="Search RuroWorld..." 
            className="pl-10 h-12 rounded-full shadow-sm"
          />
           <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2">
                <Mic className="h-5 w-5 text-muted-foreground cursor-pointer hover:text-primary" />
                <ListFilter className="h-5 w-5 text-muted-foreground cursor-pointer hover:text-primary" />
            </div>
        </div>

        {/* Carousel Banner */}
        <Carousel opts={{ loop: true }} className="w-full">
          <CarouselContent>
            {carouselBanners.map((banner, index) => (
              <CarouselItem key={index}>
                <Card className="overflow-hidden rounded-2xl shadow-lg">
                  <CardContent className="p-0 aspect-video relative">
                    <Image src={banner.src} alt={banner.alt} fill className="object-cover" data-ai-hint={banner.dataAiHint} />
                  </CardContent>
                </Card>
              </CarouselItem>
            ))}
          </CarouselContent>
        </Carousel>

        {/* Category Tabs */}
        <Tabs defaultValue="explore" className="w-full">
          <TabsList className="grid w-full grid-cols-5 bg-muted/60 rounded-full">
            <TabsTrigger value="explore" className="rounded-full">Explore</TabsTrigger>
            <TabsTrigger value="trending" className="rounded-full">Trending</TabsTrigger>
            <TabsTrigger value="indian" className="rounded-full">Indian Apps</TabsTrigger>
            <TabsTrigger value="games" className="rounded-full">Games</TabsTrigger>
            <TabsTrigger value="offers" className="rounded-full">Offers</TabsTrigger>
          </TabsList>
          <TabsContent value="explore" className="mt-4">
             {loading ? <PostFeedSkeleton /> : <MasonryLayout posts={feedPosts} />}
          </TabsContent>
          <TabsContent value="trending" className="mt-4 text-center text-muted-foreground p-8">Trending content coming soon!</TabsContent>
          <TabsContent value="indian" className="mt-4 text-center text-muted-foreground p-8">Indian apps content coming soon!</TabsContent>
          <TabsContent value="games" className="mt-4 text-center text-muted-foreground p-8">Games content coming soon!</TabsContent>
          <TabsContent value="offers" className="mt-4 text-center text-muted-foreground p-8">Offers content coming soon!</TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
