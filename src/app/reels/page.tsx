
'use client';

import { PostCard } from "@/components/post-card";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useEffect, useState, useRef, useCallback } from "react";
import { Post } from "@/types";
import { collection, onSnapshot, orderBy, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Skeleton } from "@/components/ui/skeleton";

export default function ReelsPage() {
  const [reelPosts, setReelPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentReelIndex, setCurrentReelIndex] = useState(0);
  const observer = useRef<IntersectionObserver | null>(null);

  useEffect(() => {
    const q = query(
      collection(db, "posts"), 
      where("type", "==", "reel"),
      orderBy("createdAt", "desc")
    );

    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const postsData = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Post));
      setReelPosts(postsData);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching reels: ", error);
      // Fallback or error handling for when index is still building
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);
  
  const lastReelElementRef = useCallback((node: HTMLDivElement) => {
    if (loading) return;
    if (observer.current) observer.current.disconnect();

    observer.current = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting) {
          const index = Number(entries[0].target.getAttribute('data-index'));
          setCurrentReelIndex(index);
          const video = entries[0].target.querySelector('video');
          if (video) {
              video.play().catch(e => console.error("Video play failed:", e));
          }
          // Pause other videos
          document.querySelectorAll('.reel-video').forEach(v => {
              if (v !== video) (v as HTMLVideoElement).pause();
          })
      }
    }, { threshold: 0.7 });

    if (node) observer.current.observe(node);
  }, [loading]);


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
        ) : reelPosts.map((post, index) => (
          <div 
            key={post.id} 
            ref={index === reelPosts.length - 1 ? lastReelElementRef : null}
            data-index={index}
            className="h-full w-full snap-center flex items-center justify-center"
          >
            <div className="h-full w-full max-w-md">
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
