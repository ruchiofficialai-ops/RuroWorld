
'use client';

import { PostCard } from "@/components/post-card";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { dummyUser } from "@/lib/dummy-data";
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
  <div className="space-y-4 sm:space-y-6 mt-4">
    <Skeleton className="w-full h-96 rounded-2xl" />
    <Skeleton className="w-full h-80 rounded-2xl" />
  </div>
);

export default function Home() {
  const [feedPosts, setFeedPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [stories, setStories] = useState<Story[]>([]);

  useEffect(() => {
    // In a real app, you would fetch stories from Firebase
    // For now, we'll keep it empty as requested
    setStories([]);

    const q = query(
      collection(db, "posts"),
      where("type", "in", ["text", "image", "long-video"])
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
      postsData.sort((a, b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));
      setFeedPosts(postsData);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);


  return (
    <div>
      <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background/80 px-4 backdrop-blur-md sm:h-16 sm:px-6">
        <div className="md:hidden">
          <Logo className="h-8 w-auto" />
        </div>
        <h1 className="text-xl font-semibold hidden md:block">Home</h1>
        <div className="flex items-center gap-2">
            <NotificationsPanel />
            <Button variant="ghost" size="icon">
                <Send className="h-5 w-5" />
                <span className="sr-only">Messages</span>
            </Button>
        </div>
      </header>
      <main className="flex flex-col items-center p-0 sm:p-4 lg:p-6">
        <div className="w-full max-w-xl">
          <StoriesBar stories={stories} currentUser={dummyUser} />
           {loading ? (
            <PostFeedSkeleton />
           ) : (
            <div className="space-y-4 sm:space-y-6 mt-4">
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
