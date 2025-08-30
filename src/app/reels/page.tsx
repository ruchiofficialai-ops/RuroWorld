
'use client';

import { PostCard } from "@/components/post-card";
import { posts } from "@/lib/dummy-data";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function ReelsPage() {
  const reelPosts = posts.filter(p => p.type === 'video');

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
        {reelPosts.map((post) => (
          <div key={post.id} className="h-full w-full snap-center flex items-center justify-center relative">
            <div className="h-full w-full max-w-md relative">
              <PostCard post={post} className="h-full w-full !rounded-none !border-none !shadow-none !bg-transparent" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// Add this to your globals.css or a relevant CSS file
// .scrollbar-hide::-webkit-scrollbar {
//     display: none;
// }
// .scrollbar-hide {
//     -ms-overflow-style: none;  /* IE and Edge */
//     scrollbar-width: none;  /* Firefox */
// }
