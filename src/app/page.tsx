

'use client';

import { PostCard } from "@/components/post-card";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { dummyUser, posts as dummyPosts } from "@/lib/dummy-data";
import { Search, Bell, Send, Mic, ListFilter, VideoIcon, Clapperboard, UserPlus } from "lucide-react";
import { StoriesBar } from "@/components/stories-bar";
import { Input } from "@/components/ui/input";
import { Logo } from "@/components/logo";
import { useEffect, useState, useRef, useMemo, Fragment } from "react";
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
import { getNewUsers } from "@/lib/firebase-actions";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";

const SuggestedUsersSkeleton = () => (
  <div className="flex space-x-4 p-1">
    {[...Array(5)].map((_, i) => (
      <div key={i} className="min-w-[150px] space-y-2">
        <Skeleton className="w-full h-24 rounded-lg" />
      </div>
    ))}
  </div>
)

const SuggestedUsers = ({ users }: { users: UserData[] }) => {
    if (users.length === 0) return null;
    return (
        <Card className="my-6 glass-card border-none shadow-lg">
            <CardContent className="p-4">
                <h3 className="font-bold text-lg mb-2">Suggested for you</h3>
                <ScrollArea>
                    <div className="flex space-x-4 pb-4">
                        {users.map(user => (
                            <Link href={`/profile/${user.uid}`} key={user.uid}>
                                <Card className="w-32 text-center p-4 flex flex-col items-center gap-2 hover:shadow-primary/10 transition-shadow">
                                     <Avatar className="h-16 w-16">
                                        <AvatarImage src={user.photoURL || undefined} alt={user.username} />
                                        <AvatarFallback>{user.username.charAt(0).toUpperCase()}</AvatarFallback>
                                    </Avatar>
                                    <p className="text-sm font-semibold truncate w-full">{user.username}</p>
                                    <Button size="sm" variant="outline" className="w-full">
                                        <UserPlus className="h-4 w-4 mr-1" /> Follow
                                    </Button>
                                </Card>
                            </Link>
                        ))}
                    </div>
                    <ScrollBar orientation="horizontal" />
                </ScrollArea>
            </CardContent>
        </Card>
    );
};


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

const AllFeed = ({ posts }: { posts: Post[] }) => {
    const { user } = useUser();
    const [suggestedUsers, setSuggestedUsers] = useState<UserData[]>([]);
    const [loadingSuggestions, setLoadingSuggestions] = useState(true);

    useEffect(() => {
        const fetchSuggestions = async () => {
            if (!user) return;
            setLoadingSuggestions(true);
            const users = await getNewUsers(user.uid);
            setSuggestedUsers(users);
            setLoadingSuggestions(false);
        };
        fetchSuggestions();
    }, [user]);

    return (
        <div className="space-y-4">
            {posts.map((post, index) => (
                <Fragment key={post.id}>
                    <PostCard post={post} />
                    {(index + 1) % 5 === 0 && (
                        loadingSuggestions ? <SuggestedUsersSkeleton /> : <SuggestedUsers users={suggestedUsers} />
                    )}
                </Fragment>
            ))}
        </div>
    );
};


const PhotoFeed = ({ posts }: { posts: Post[] }) => {
    return (
         <div className="grid grid-cols-3 gap-1">
            {posts.map(post => (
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
    return (
         <div className="space-y-2">
            {posts.map(post => (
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
    return (
        <div className="space-y-2">
             {posts.map(post => (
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
    if (posts.length > 0) {
        return <PhotoFeed posts={posts} />;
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
      where('isArchived', '!=', true),
      orderBy("isArchived"), // Firestore requires an orderBy when using a inequality filter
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

  const { photoPosts, textPosts, videoPosts, reelPosts } = useMemo(() => {
    return {
        photoPosts: feedPosts.filter(p => p.type === 'image'),
        textPosts: feedPosts.filter(p => p.type === 'text'),
        videoPosts: feedPosts.filter(p => p.type === 'long-video'),
        reelPosts: feedPosts.filter(p => p.type === 'reel'),
    }
  }, [feedPosts]);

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
                  <TabsContent value="all"><AllFeed posts={feedPosts} /></TabsContent>
                  <TabsContent value="photos"><PhotoFeed posts={photoPosts} /></TabsContent>
                  <TabsContent value="shayari"><TextFeed posts={textPosts} /></TabsContent>
                  <TabsContent value="long-videos"><VideoFeed posts={videoPosts} /></TabsContent>
                  <TabsContent value="reels"><ReelsFeed posts={reelPosts} /></TabsContent>
                </>
            )}
           </div>

        </Tabs>
      </main>
    </div>
  );
}
