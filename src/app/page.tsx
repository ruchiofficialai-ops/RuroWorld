
'use client';

import { PostCard } from "@/components/post-card";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { dummyUser, posts as dummyPosts, stories as dummyStories } from "@/lib/dummy-data";
import { Search, Bell, Send } from "lucide-react";
import { StoriesBar } from "@/components/stories-bar";
import { Input } from "@/components/ui/input";
import { Logo } from "@/components/logo";
import { useEffect, useState, useRef } from "react";
import { Post, Story } from "@/types";
import { collection, onSnapshot, orderBy, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Skeleton } from "@/components/ui/skeleton";
import { NotificationsPanel } from "@/components/layout/app-layout";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { useRouter } from "next/navigation";


const PostFeedSkeleton = () => (
  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 md:gap-4 mt-4">
    <Skeleton className="w-full h-96 rounded-lg" />
    <Skeleton className="w-full h-96 rounded-lg" />
    <Skeleton className="w-full h-80 rounded-lg" />
    <Skeleton className="w-full h-80 rounded-lg" />
  </div>
);

// Fisher-Yates (aka Knuth) Shuffle algorithm
const shuffleArray = (array: any[]) => {
  let currentIndex = array.length, randomIndex;
  while (currentIndex !== 0) {
    randomIndex = Math.floor(Math.random() * currentIndex);
    currentIndex--;
    [array[currentIndex], array[randomIndex]] = [
      array[randomIndex], array[currentIndex]];
  }
  return array;
};

export default function Home() {
  const [feedPosts, setFeedPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [stories, setStories] = useState<Story[]>([]);
  const router = useRouter();

  const [logoClickCount, setLogoClickCount] = useState(0);
  const logoClickTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handleLogoClick = () => {
    if (logoClickTimeoutRef.current) {
      clearTimeout(logoClickTimeoutRef.current);
    }
    const newCount = logoClickCount + 1;
    setLogoClickCount(newCount);
    if (newCount === 3) {
      router.push('/ai-friend');
      setLogoClickCount(0);
    } else {
      logoClickTimeoutRef.current = setTimeout(() => {
        setLogoClickCount(0);
      }, 1000); // Reset after 1 second
    }
  };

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
      }).filter(post => post.type === 'image' || post.type === 'text'); // Only show image and text posts
      
      if (postsData.length === 0) {
        setFeedPosts(shuffleArray([...dummyPosts.filter(p => p.type === 'image' || p.type === 'text')]));
      } else {
        setFeedPosts(shuffleArray(postsData));
      }

      setLoading(false);
    });

    return () => {
      unsubscribe();
      if (logoClickTimeoutRef.current) {
        clearTimeout(logoClickTimeoutRef.current);
      }
    }
  }, []);


  return (
    <div className="w-full">
      <header className="sticky top-0 z-10 flex h-16 items-center justify-between gap-4 border-b bg-background/80 px-4 backdrop-blur-md">
        <div onClick={handleLogoClick} className="cursor-pointer">
          <Logo className="h-9 w-auto" />
        </div>
        <div className="flex items-center gap-2">
            <NotificationsPanel />
            <Button variant="ghost" size="icon" asChild>
                <Link href="/inbox">
                    <Send className="h-6 w-6 icon-hover-effect" />
                    <span className="sr-only">Messages</span>
                </Link>
            </Button>
        </div>
      </header>
      <main className="flex flex-col items-center p-2 md:p-6">
        <div className="w-full max-w-4xl mx-auto">
          <StoriesBar stories={stories} currentUser={dummyUser} />
           {loading ? (
            <PostFeedSkeleton />
           ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 md:gap-4 mt-4">
                {feedPosts.map((post) => (
                   <div key={post.id} className="glow-effect rounded-lg">
                     <PostCard post={post} />
                   </div>
                ))}
            </div>
           )}
        </div>
      </main>
    </div>
  );
}
