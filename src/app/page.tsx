
'use client';

import { PostCard } from "@/components/post-card";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { stories, dummyUser } from "@/lib/dummy-data";
import { Bell, Search, Send } from "lucide-react";
import { StoriesBar } from "@/components/stories-bar";
import { Input } from "@/components/ui/input";
import { Logo } from "@/components/logo";
import { useEffect, useState } from "react";
import { Post } from "@/types";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Skeleton } from "@/components/ui/skeleton";


const PostFeedSkeleton = () => (
  <div className="space-y-4 sm:space-y-6 mt-4">
    <Skeleton className="w-full h-96 rounded-2xl" />
    <Skeleton className="w-full h-80 rounded-2xl" />
  </div>
);

export default function Home() {
  const [feedPosts, setFeedPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);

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
      setFeedPosts(postsData.filter(post => post.type !== 'video'));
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
        <div className="flex items-center gap-1 sm:gap-2">
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon">
                <Bell className="h-5 w-5" />
                <span className="sr-only">Notifications</span>
              </Button>
            </SheetTrigger>
            <SheetContent>
              <SheetHeader>
                <SheetTitle>Notifications</SheetTitle>
              </SheetHeader>
              <div className="py-4">
                 <p className="text-center text-muted-foreground">No new notifications.</p>
              </div>
            </SheetContent>
          </Sheet>
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon">
                <Send className="h-5 w-5" />
                <span className="sr-only">Messages</span>
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-full max-w-full sm:max-w-md">
              <SheetHeader>
                <SheetTitle>Messages</SheetTitle>
              </SheetHeader>
              <div className="py-4">
                <div className="relative px-4">
                  <Search className="absolute left-6 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input placeholder="Search messages..." className="pl-8" />
                </div>
                 <p className="mt-4 text-center text-muted-foreground">No new messages.</p>
              </div>
            </SheetContent>
          </Sheet>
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
