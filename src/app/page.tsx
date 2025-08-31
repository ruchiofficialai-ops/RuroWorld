
'use client';

import { PostCard } from "@/components/post-card";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { dummyUser, posts as dummyPosts, stories as dummyStories } from "@/lib/dummy-data";
import { Search, Bell, Send } from "lucide-react";
import { StoriesBar } from "@/components/stories-bar";
import { Input } from "@/components/ui/input";
import { Logo } from "@/components/logo";
import { useEffect, useState } from "react";
import { Post, Story } from "@/types";
import { collection, onSnapshot, orderBy, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Skeleton } from "@/components/ui/skeleton";
import { NotificationsPanel } from "@/components/layout/app-layout";
import { Button } from "@/components/ui/button";


const PostFeedSkeleton = () => (
  <div className="space-y-4 sm:space-y-6 mt-4 md:max-w-xl lg:max-w-2xl mx-auto px-0 sm:px-4 lg:px-6">
    <Skeleton className="w-full h-96 rounded-none sm:rounded-2xl" />
    <Skeleton className="w-full h-80 rounded-none sm:rounded-2xl" />
  </div>
);

export default function Home() {
  const [feedPosts, setFeedPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [stories, setStories] = useState<Story[]>([]);

  useEffect(() => {
    // In a real app, you would fetch stories from Firebase
    // For now, we'll use dummy data
    setStories(dummyStories);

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
      }).filter(post => post.type !== 'reel'); // Filter out reels on the client
      
      if (postsData.length === 0) {
        setFeedPosts(dummyPosts.filter(p => p.type !== 'reel'));
      } else {
        setFeedPosts(postsData);
      }

      setLoading(false);
    });

    return () => unsubscribe();
  }, []);


  return (
    <div>
      <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background/80 px-4 backdrop-blur-md sm:h-16">
        <div>
          <Logo className="h-8 w-auto" />
        </div>
        <div className="flex items-center gap-2">
            <NotificationsPanel />
            <Button variant="ghost" size="icon">
                <Send className="h-5 w-5" />
                <span className="sr-only">Messages</span>
            </Button>
        </div>
      </header>
      <main className="flex flex-col items-center">
        <div className="w-full">
          <StoriesBar stories={stories} currentUser={dummyUser} />
           {loading ? (
            <PostFeedSkeleton />
           ) : (
            <div className="space-y-4 sm:space-y-6 mt-4 md:max-w-xl lg:max-w-2xl mx-auto px-2 sm:px-4 lg:px-6">
                {feedPosts.map((post) => (
                <PostCard key={post.id} post={post} />
                ))}
            </div>
           )}
        </div>
      </main>
    </div>
  );
}
