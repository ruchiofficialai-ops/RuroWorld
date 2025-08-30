
'use client';

import { PostCard } from "@/components/post-card";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { Post } from "@/types";
import { collection, onSnapshot, orderBy, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Skeleton } from "@/components/ui/skeleton";

export default function ReelsPage() {
  const [reelPosts, setReelPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(
      collection(db, "posts"), 
      where("type", "==", "reel")
    );

    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const postsData = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Post));
      // Sort on the client-side to avoid composite index requirement
      postsData.sort((a, b) => (b.likesCount || 0) - (a.likesCount || 0));
      setReelPosts(postsData);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  return (
    <div className="relative h-screen w-screen bg-black overflow-hidden">
      <div className="absolute top-4 left-4 z-20">
          <Button variant="ghost" size="icon" className="text-white rounded-full bg-black/20 hover:bg-black/40 hover:text-white" asChild>
            <Link href="/">
              <ArrowLeft />
              <span className="sr-only">Back to home</span>
            </Link>
          </Button>
      </div>
      
      <div className="h-full w-full snap-y snap-mandatory overflow-y-auto scrollbar-hide">
        {loading ? (
            <div className="h-full w-full snap-center flex items-center justify-center relative">
                <Skeleton className="h-full w-full max-w-md" />
            </div>
        ) : reelPosts.map((post) => (
          <div key={post.id} className="h-full w-full snap-center flex items-center justify-center relative">
            <div className="h-full w-full max-w-md relative">
              <PostCard post={post} className="h-full w-full !rounded-none !border-none !shadow-none !bg-transparent" />
            </div>
          </div>
        ))}
         {!loading && reelPosts.length === 0 && (
            <div className="h-full w-full snap-center flex items-center justify-center text-white">
                <p>No reels to show yet!</p>
            </div>
        )}
      </div>
    </div>
  );
}
