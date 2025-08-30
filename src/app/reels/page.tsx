
'use client';

import { PostCard } from "@/components/post-card";
import { posts } from "@/lib/dummy-data";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function ReelsPage() {
  const reelPosts = posts.filter(p => p.type === 'video');

  return (
    <div className="relative h-screen flex justify-center bg-black/90 overflow-hidden">
      <div className="absolute top-4 left-4 z-20">
          <Button variant="ghost" size="icon" className="text-white rounded-full bg-black/20 hover:bg-black/40 hover:text-white" asChild>
            <Link href="/">
              <ArrowLeft />
            </Link>
          </Button>
      </div>
      <div className="h-full w-full max-w-md snap-y snap-mandatory overflow-y-auto scrollbar-hide">
        {reelPosts.map((post, index) => (
          <div key={post.id} className="h-full w-full snap-center flex items-center justify-center relative">
            <div className="w-full h-[calc(100vh-80px)] max-h-[800px] aspect-[9/16] relative">
              <PostCard post={post} className="h-full w-full" />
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
