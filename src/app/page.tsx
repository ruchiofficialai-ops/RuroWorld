

'use client';

import { PostCard } from "@/components/post-card";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { dummyUser, posts as dummyPosts } from "@/lib/dummy-data";
import { Search, Bell, Send, Mic, ListFilter, VideoIcon, Clapperboard, UserPlus, Bot, Dices, Languages } from "lucide-react";
import { StoriesBar } from "@/components/stories-bar";
import { Input } from "@/components/ui/input";
import { Logo } from "@/components/logo";
import { useEffect, useState, useRef, useMemo, Fragment } from "react";
import { Post, Story, UserData } from "@/types";
import { collection, onSnapshot, orderBy, query, where, Timestamp, limit } from "firebase/firestore";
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
import { getNewUsers, getFollowing } from "@/lib/firebase-actions";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { differenceInDays } from "date-fns";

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
                            <Link href={`/profile/${user.uid}`} key={user.uid} prefetch={true}>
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
    <div className="space-y-4 max-w-lg mx-auto">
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

const GenericFeed = ({ posts }: { posts: Post[] }) => {
    if (posts.length === 0) {
        return <p className="text-center text-muted-foreground p-8">No posts to show in this category yet.</p>;
    }
    return (
        <div className="space-y-4 max-w-lg mx-auto">
            {posts.map((post) => (
                <PostCard key={post.id} post={post} />
            ))}
        </div>
    );
};


const AllFeed = ({ posts }: { posts: Post[] }) => {
    const { user } = useUser();
    const [suggestedUsers, setSuggestedUsers] = useState<UserData[]>([]);
    const [loadingSuggestions, setLoadingSuggestions] = useState(true);

    const prioritizedPosts = useMemo(() => {
        const now = new Date();
        const goldenPosts: Post[] = [];
        const otherPosts: Post[] = [];

        posts.forEach(post => {
            const postDate = (post.createdAt as Timestamp)?.toDate();
            if (post.isOwner && postDate && differenceInDays(now, postDate) <= 20) {
                goldenPosts.push(post);
            } else {
                otherPosts.push(post);
            }
        });
        
        goldenPosts.sort((a, b) => (b.createdAt as Timestamp).toMillis() - (a.createdAt as Timestamp).toMillis());

        return [...goldenPosts, ...otherPosts];
    }, [posts]);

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
        <div className="space-y-4 max-w-lg mx-auto">
            {prioritizedPosts.map((post, index) => (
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


export default function Home() {
  const [feedPosts, setFeedPosts] = useState<Post[]>([]);
  const [stories, setStories] = useState<Story[][]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const { user: currentUser, getUser } = useUser();
  const [logoClickCount, setLogoClickCount] = useState(0);
  const [inboxClickCount, setInboxClickCount] = useState(0);
  const [allTabClickCount, setAllTabClickCount] = useState(0);

  const clickTimeoutRef = useRef<NodeJS.Timeout | null>(null);


  useEffect(() => {
    // Fetch posts
    const q = query(
      collection(db, "posts"),
      orderBy("createdAt", "desc"),
      limit(20)
    );
    const unsubscribePosts = onSnapshot(q, (querySnapshot) => {
      const postsData = querySnapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          ...data,
        } as Post
      }).filter(post => !post.isArchived);
      
      setFeedPosts(postsData);
      setLoading(false);
    });

    // Fetch stories from followed users
    let unsubscribeStories = () => {};
    if (currentUser) {
        getFollowing(currentUser.uid).then(followingUsers => {
            const followedIds = [...followingUsers.map(u => u.uid), currentUser.uid];
            if (followedIds.length === 0) {
              setStories([]);
              return;
            };

            const storiesQuery = query(
                collection(db, 'stories'),
                where('authorId', 'in', followedIds),
                where('expiresAt', '>', Timestamp.now())
            );

            unsubscribeStories = onSnapshot(storiesQuery, async (snapshot) => {
                const storiesData = await Promise.all(snapshot.docs.map(async (doc) => {
                    const story = doc.data() as Story;
                    const storyAuthorData = await getUser(story.authorId);
                    return {
                        ...story,
                        id: doc.id,
                        user: storyAuthorData || undefined, // Handle case where user might not be found
                        createdAt: (story.createdAt as Timestamp)?.toDate()?.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})
                    };
                }));
                
                const validStories = storiesData.filter(s => s.user);

                // Group stories by authorId
                const groupedStories: {[key: string]: Story[]} = {};
                for (const story of validStories) {
                    if (!groupedStories[story.authorId]) {
                        groupedStories[story.authorId] = [];
                    }
                    groupedStories[story.authorId].push(story);
                }

                // Sort stories within each group by creation date
                for (const authorId in groupedStories) {
                    groupedStories[authorId].sort((a,b) => (a.createdAt as any) - (b.createdAt as any));
                }
                
                const finalStories = Object.values(groupedStories);
                setStories(finalStories);
            });
        });
    }

    return () => {
        unsubscribePosts();
        unsubscribeStories();
    }
  }, [currentUser, getUser]);

  useEffect(() => {
    if (logoClickCount > 0 || inboxClickCount > 0 || allTabClickCount > 0) {
        if (clickTimeoutRef.current) {
            clearTimeout(clickTimeoutRef.current);
        }
        clickTimeoutRef.current = setTimeout(() => {
            setLogoClickCount(0);
            setInboxClickCount(0);
            setAllTabClickCount(0);
        }, 1000); // Reset after 1 second
    }
    return () => {
        if (clickTimeoutRef.current) {
            clearTimeout(clickTimeoutRef.current);
        }
    };
  }, [logoClickCount, inboxClickCount, allTabClickCount]);
  
  const handleLogoClick = () => {
    const newCount = logoClickCount + 1;
    setLogoClickCount(newCount);
    if (newCount === 3) {
        router.push('/ai-friend');
        setLogoClickCount(0);
    }
  };
  
  const handleInboxClick = () => {
    const newCount = inboxClickCount + 1;
    setInboxClickCount(newCount);
    if (newCount === 3) {
      router.push('/leaderboard');
      setInboxClickCount(0);
    } else {
       router.push('/inbox');
    }
  };
  
  const handleAllTabClick = () => {
    const newCount = allTabClickCount + 1;
    setAllTabClickCount(newCount);
    if (newCount === 3) {
        router.push('/inbox/create-group?source=dare');
        setAllTabClickCount(0);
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
    <div className="w-full">
      <header className="sticky top-0 z-10 flex items-center justify-between p-3 border-b bg-background/95 backdrop-blur-sm">
        <div onClick={handleLogoClick} className="cursor-pointer">
            <Logo className="h-8" />
        </div>
        <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" asChild>
                <Link href="/dictionary" prefetch={true}>
                    <Languages className="h-6 w-6"/>
                    <span className="sr-only">Dictionary</span>
                </Link>
            </Button>
            <NotificationsPanel />
            <Button variant="ghost" size="icon" onClick={handleInboxClick}>
                <Send className="h-6 w-6"/>
                <span className="sr-only">Messages</span>
            </Button>
        </div>
      </header>

      <main className="w-full">
        <div className="py-4">
            <StoriesBar storiesGroupedByUser={stories} currentUser={currentUser} />
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-5">
            <TabsTrigger value="all" onClick={handleAllTabClick}>All</TabsTrigger>
            <TabsTrigger value="photos">Photos</TabsTrigger>
            <TabsTrigger value="shayari">Shayari</TabsTrigger>
            <TabsTrigger value="long-videos">Videos</TabsTrigger>
            <TabsTrigger value="reels">Reels</TabsTrigger>
          </TabsList>
          
          <div className="mt-4 px-4">
            {loading ? <PostFeedSkeleton /> : (
                <>
                  <TabsContent value="all"><AllFeed posts={feedPosts} /></TabsContent>
                  <TabsContent value="photos"><GenericFeed posts={photoPosts} /></TabsContent>
                  <TabsContent value="shayari"><GenericFeed posts={textPosts} /></TabsContent>
                  <TabsContent value="long-videos"><GenericFeed posts={videoPosts} /></TabsContent>
                  <TabsContent value="reels"><GenericFeed posts={reelPosts} /></TabsContent>
                </>
            )}
           </div>

        </Tabs>
      </main>
    </div>
  );
}
