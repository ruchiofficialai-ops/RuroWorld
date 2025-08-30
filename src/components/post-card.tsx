
'use client';

import Image from "next/image";
import { Heart, MessageCircle, Send, MoreHorizontal, PlayCircle, Bookmark, Flag } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { Post } from "@/types";
import { cn } from "@/lib/utils";
import React, { useState } from "react";
import { formatDistanceToNow } from 'date-fns';

export function PostCard({ post, className }: { post: Post; className?: string }) {
  const [isLiked, setIsLiked] = useState(false);

  const handleLikeClick = () => {
    setIsLiked(!isLiked);
  };

  const isReel = post.type === 'video';
  const hasTextContent = post.textContent && post.textContent.trim() !== '';

  const cardClasses = isReel
    ? "h-full w-full flex flex-col justify-between text-white bg-gradient-to-t from-black/60 via-transparent to-black/30"
    : "rounded-none sm:rounded-2xl border-none shadow-lg glass-card";
    
  const createdAt = post.createdAt?.toDate ? formatDistanceToNow(post.createdAt.toDate(), { addSuffix: true }) : 'just now';

  if (!post.author) {
    return null; // Or a loading/error state
  }

  return (
    <Card
      className={cn(cardClasses, className)}
    >
      {isReel && post.imageUrl && (
        <Image 
          src={post.imageUrl} 
          alt={post.aiHint || 'Reel background'} 
          fill 
          className="object-cover -z-10" 
          data-ai-hint={post.aiHint} 
        />
      )}
      
      <div>
        <CardHeader className={cn("flex flex-row items-center gap-3 p-3 sm:p-4", isReel ? "bg-black/20" : "")}>
          <Avatar className="h-10 w-10">
            <AvatarImage src={post.author.avatarUrl || undefined} alt={post.author.username} data-ai-hint="portrait person" />
            <AvatarFallback>{post.author.username.charAt(0).toUpperCase()}</AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <p className="font-bold text-sm sm:text-base">{post.author.username}</p>
            <p className="text-xs text-muted-foreground">{createdAt}</p>
          </div>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8">
                <MoreHorizontal className="h-5 w-5" />
                <span className="sr-only">More options</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem>
                <Flag className="mr-2 h-4 w-4" />
                <span>Report</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </CardHeader>
        
        {!isReel && (
          <CardContent className="p-0 relative">
            {post.type === "image" && post.imageUrl && (
              <div className="relative aspect-square w-full">
                <Image src={post.imageUrl} alt="Post image" fill className="object-cover" data-ai-hint={post.aiHint} />
              </div>
            )}
            {hasTextContent && (
              <div className={`p-4 ${post.type === 'text' ? 'min-h-[200px] bg-primary/10 flex items-center justify-center text-center' : ''}`}>
                 <p className={`whitespace-pre-wrap ${post.type === 'text' ? 'text-lg sm:text-xl font-headline' : 'text-sm'}`}>
                  {post.textContent}
                </p>
              </div>
            )}
          </CardContent>
        )}

        {isReel && (
          <div className="flex-1 flex items-center justify-center">
            <PlayCircle className="h-16 w-16 sm:h-20 sm:w-20 text-white/70 drop-shadow-lg" />
          </div>
        )}

        <CardFooter className={cn("flex items-end p-3 sm:p-4", isReel ? "flex-row" : "flex-col items-start gap-2")}>
          {!isReel && hasTextContent && post.type !== 'text' &&(
             <p className="text-sm pb-2">{post.textContent}</p>
          )}
          <div className={cn("flex w-full items-center", isReel ? "gap-4" : "gap-1")}>
            <div className="flex-1 space-y-1">
              {isReel && hasTextContent && (
                <p className="font-semibold text-sm">{post.textContent}</p>
              )}
              <p className="text-sm font-semibold">
                {(post.likes + (isLiked ? 1 : 0)).toLocaleString()} likes
              </p>
              {post.comments > 0 && !isReel && <p className="text-xs sm:text-sm text-muted-foreground">View all {post.comments.toLocaleString()} comments</p>}
            </div>

            <div className={cn("flex", isReel ? "flex-col gap-4" : "gap-1")}>
              <Button variant="ghost" size="icon" aria-label="Like post" onClick={handleLikeClick} className={cn(isReel && 'w-12 h-12 flex flex-col gap-1 text-xs')}>
                <Heart className={cn("h-6 w-6", isLiked && "fill-destructive text-destructive")} />
                {isReel && <span>{post.likes.toLocaleString()}</span>}
              </Button>
              <Button variant="ghost" size="icon" aria-label="Comment on post" className={cn(isReel && 'w-12 h-12 flex flex-col gap-1 text-xs')}>
                <MessageCircle className="h-6 w-6" />
                 {isReel && <span>{post.comments.toLocaleString()}</span>}
              </Button>
              <Button variant="ghost" size="icon" aria-label="Share post" className={cn(isReel && 'w-12 h-12 flex flex-col gap-1 text-xs')}>
                <Send className="h-6 w-6" />
                 {isReel && <span>Share</span>}
              </Button>
               <Button variant="ghost" size="icon" aria-label="Save post" className={cn(isReel && 'w-12 h-12 flex flex-col gap-1 text-xs')}>
                  <Bookmark className="h-6 w-6" />
                  {isReel && <span>Save</span>}
              </Button>
            </div>
          </div>
        </CardFooter>
      </div>
    </Card>
  );
}
