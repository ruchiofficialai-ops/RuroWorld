
'use client';

import Image from "next/image";
import { Heart, MessageCircle, Send, MoreHorizontal, Bookmark, Flag, Youtube, Download } from "lucide-react";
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
import React, { useState, useEffect } from "react";
import { formatDistanceToNow } from 'date-fns';
import { useUser } from "@/hooks/use-user";
import { likePost, unlikePost } from "@/lib/firebase-actions";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";
import Link from "next/link";
import { useToast } from "@/hooks/use-toast";
import { useRouter } from "next/navigation";
import { SharePostDialog } from "./share-post-dialog";


async function downloadFile(url: string, filename: string) {
  try {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to fetch file: ${response.statusText}`);
    }
    const blob = await response.blob();
    const objectUrl = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.style.display = 'none';
    a.href = objectUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(objectUrl);
    a.remove();
  } catch (error) {
    console.error("Download failed:", error);
    // You could show a toast message here
  }
}


export function PostCard({ post, className, isDetailedView = false }: { post: Post; className?: string; isDetailedView?: boolean }) {
  const { user } = useUser();
  const { toast } = useToast();
  const router = useRouter();

  const [isLiked, setIsLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(post.likesCount || 0);
  const [commentsCount, setCommentsCount] = useState(post.commentsCount || 0);
  const [isShareDialogOpen, setIsShareDialogOpen] = useState(false);

  useEffect(() => {
    if (!post?.id || post.id === 'big-buck-bunny') {
        if(post.id === 'big-buck-bunny') {
            setLikesCount(post.likesCount);
            setCommentsCount(post.commentsCount);
        }
        return;
    };

    const postRef = doc(db, 'posts', post.id);
    const unsubscribe = onSnapshot(postRef, (doc) => {
        if (doc.exists()) {
            const postData = doc.data();
            setLikesCount(postData.likesCount || 0);
            setCommentsCount(postData.commentsCount || 0);
            if(user) {
                setIsLiked(postData.likes && postData.likes[user.uid]);
            }
        }
    });
    return () => unsubscribe();
  }, [post?.id, user]);

  const handleLikeClick = async () => {
    if (!user || !post || post.id === 'big-buck-bunny') return; // Or prompt to login
    
    // Optimistic update
    setIsLiked(!isLiked);
    setLikesCount(prev => isLiked ? prev - 1 : prev + 1);

    if (isLiked) {
      await unlikePost(user.uid, post.id);
    } else {
      await likePost(user.uid, post.id, post.authorId, post.title);
    }
  };
  
  const handleDownload = async () => {
    let url;
    let filename;

    if ((post.type === 'reel' || post.type === 'long-video') && post.videoUrl) {
        url = post.videoUrl;
        filename = `${post.authorUsername}_${post.id}.mp4`;
    } else if (post.imageUrl) {
        url = post.imageUrl;
        filename = `${post.authorUsername}_${post.id}.jpg`;
    } else if (post.type === 'text') {
        // For text posts, we can't "download" in the same way.
        // We can copy the text to clipboard.
        if (post.textContent) {
            navigator.clipboard.writeText(post.textContent);
            toast({ title: 'Shayari Copied!'});
        }
        return;
    }


    if (url && filename) {
        toast({ title: 'Starting Download...' });
        await downloadFile(url, filename);
    } else {
        toast({ title: 'Download not available', variant: 'destructive' });
    }
  };

  const handleCommentClick = () => {
    if (post.type === 'long-video') {
        router.push(`/watch/${post.id}#comments`);
    } else if (post.type === 'reel') {
        // TODO: Open comment sheet/dialog for reels
        console.log("Open comments for reel:", post.id);
    }
     else {
        router.push(`/post/${post.id}#comments`);
    }
  };

  const isReel = post.type === 'reel';
  const isLongVideo = post.type === 'long-video';
  const hasTextContent = post.textContent && post.textContent.trim() !== '';

  const cardClasses = isReel
    ? "h-full w-full flex flex-col justify-between text-white bg-gradient-to-t from-black/60 via-transparent to-black/30"
    : "glass-card";
    
  const createdAt = post.createdAt?.toDate ? formatDistanceToNow(post.createdAt.toDate(), { addSuffix: true }) : 'just now';

  if (!post.authorUsername) {
    return null; 
  }
  
  const textPostStyle = post.type === 'text' && post.style ? { 
      backgroundColor: post.style.backgroundColor, 
      color: post.style.textColor 
  } : {};

  const PostContent = () => (
     <CardContent className="p-0 relative">
      {post.type === "image" && post.imageUrl && (
        <div className="relative aspect-square w-full">
          <Image src={post.imageUrl} alt="Post image" fill className="object-cover" data-ai-hint={post.aiHint} />
        </div>
      )}
       {isLongVideo && post.imageUrl && (
          <Link href={`/watch/${post.id}`}>
            <div className="relative aspect-video w-full cursor-pointer group">
              <Image src={post.imageUrl} alt="Post image" fill className="object-cover" data-ai-hint={post.aiHint} />
              <div className="absolute inset-0 bg-black/30 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <Youtube className="h-16 w-16 text-white" />
              </div>
            </div>
          </Link>
        )}
      {hasTextContent && !isLongVideo && (
        <div 
          className={cn('p-4', post.type === 'text' ? 'min-h-[200px] flex items-center justify-center text-center' : '')}
          style={textPostStyle}
        >
           <p className={cn(
               'whitespace-pre-wrap', 
               post.type === 'text' ? 'text-lg sm:text-xl font-headline line-clamp-5' : 'text-sm'
            )}>
            {post.textContent}
          </p>
        </div>
      )}
    </CardContent>
  )

  const PostWrapper = ({children}: {children: React.ReactNode}) => {
    if (isLongVideo) {
      return <div>{children}</div>
    }
    return <Link href={`/watch/${post.id}`}>{children}</Link>
  }


  return (
    <>
    <Card className={cn(cardClasses, className)}>
      {isReel && post.videoUrl && (
        <video 
          src={post.videoUrl}
          loop
          autoPlay
          playsInline
          muted
          className="absolute top-0 left-0 w-full h-full object-cover -z-10 rounded-lg"
        />
      )}
      
      <CardHeader className={cn("flex flex-row items-center gap-3 p-3 sm:p-4", isReel ? "bg-black/20" : "")}>
        <Link href={`/profile/${post.authorId}`} className="flex-shrink-0">
          <Avatar className="h-10 w-10">
            <AvatarImage src={post.authorAvatarUrl || undefined} alt={post.authorUsername} data-ai-hint="portrait person" />
            <AvatarFallback>{post.authorUsername.charAt(0).toUpperCase()}</AvatarFallback>
          </Avatar>
        </Link>
        <div className="flex-1">
          <Link href={`/profile/${post.authorId}`}><p className="font-bold text-sm hover:underline">{post.authorUsername}</p></Link>
          <p className="text-xs text-muted-foreground">{isLongVideo ? post.title : createdAt}</p>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8">
              <MoreHorizontal className="h-5 w-5" />
              <span className="sr-only">More options</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={handleDownload}>
              <Download className="mr-2 h-4 w-4" />
              <span>Download</span>
            </DropdownMenuItem>
            <DropdownMenuItem>
              <Flag className="mr-2 h-4 w-4" />
              <span>Report</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </CardHeader>
      
      {!isReel && <PostContent />}

      <CardFooter className={cn("flex flex-col items-start gap-2 p-3 sm:p-4", isReel ? "flex-1 justify-end" : "")}>
        <div className="flex w-full items-center gap-1">
            <Button variant="ghost" size="icon" aria-label="Like post" onClick={handleLikeClick}>
              <Heart className={cn("h-6 w-6", isLiked && "fill-destructive text-destructive")} />
            </Button>
            <Button variant="ghost" size="icon" aria-label="Comment on post" onClick={handleCommentClick}>
              <MessageCircle className="h-6 w-6" />
            </Button>
            <Button variant="ghost" size="icon" aria-label="Share post" onClick={() => setIsShareDialogOpen(true)}>
              <Send className="h-6 w-6" />
            </Button>
            <div className="flex-1"></div>
            <Button variant="ghost" size="icon" aria-label="Save post">
                <Bookmark className="h-6 w-6" />
            </Button>
        </div>
        
        <div className="px-2 w-full">
            <p className="text-sm font-semibold">
              {likesCount.toLocaleString()} likes
            </p>
             {hasTextContent && (isDetailedView || !isReel) && (
              <p className="text-sm mt-1">
                <Link href={`/profile/${post.authorId}`} className="font-bold hover:underline">{post.authorUsername}</Link>
                <span className="ml-2 whitespace-pre-wrap">{post.textContent}</span>
              </p>
            )}
            {!isDetailedView && commentsCount > 0 && 
              <button onClick={handleCommentClick} className="w-full text-left">
                <p className="text-sm text-muted-foreground mt-1 cursor-pointer hover:underline">
                  View all {commentsCount.toLocaleString()} comments
                </p>
              </button>
            }
        </div>
      </CardFooter>
    </Card>

     {isShareDialogOpen && (
        <SharePostDialog
            post={post}
            onClose={() => setIsShareDialogOpen(false)}
        />
     )}
    </>
  );
}
