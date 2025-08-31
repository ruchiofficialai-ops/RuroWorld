
'use client';

import Image from "next/image";
import { Heart, MessageCircle, Send, MoreHorizontal, Bookmark, Flag, Download, Play, Pause } from "lucide-react";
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
import React, { useState, useEffect, useRef } from "react";
import { formatDistanceToNow } from 'date-fns';
import { useUser } from "@/hooks/use-user";
import { likePost, unlikePost, downloadFileWithWatermark } from "@/lib/firebase-actions";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";
import Link from "next/link";
import { useToast } from "@/hooks/use-toast";
import { useRouter } from "next/navigation";
import { saveVideoForOffline, isVideoOffline } from "@/lib/indexeddb";
import { SharePostDialog } from "./share-post-dialog";
import { cartoonPosts } from "@/lib/dummy-data";
import { VerifiedTick } from "./verified-tick";

interface Bubble {
  id: number;
  x: number;
  y: number;
  size: number;
  shape: 'heart' | 'circle';
  key: number;
}

export function PostCard({ post, className, isDetailedView = false }: { post: Post; className?: string; isDetailedView?: boolean }) {
  const { user } = useUser();
  const { toast } = useToast();
  const router = useRouter();

  const [isLiked, setIsLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(post.likesCount || 0);
  const [commentsCount, setCommentsCount] = useState(post.commentsCount || 0);
  const [isVideoDownloaded, setIsVideoDownloaded] = useState(false);
  const [isShareDialogOpen, setIsShareDialogOpen] = useState(false);

  const [bubbles, setBubbles] = useState<Bubble[]>([]);
  let bubbleCounter = 0;

  const isDummyPost = cartoonPosts.some(p => p.id === post.id);

  useEffect(() => {
    if (!post?.id || isDummyPost) {
        if(isDummyPost) {
            setLikesCount(post.likesCount || 0);
            setCommentsCount(post.commentsCount || 0);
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

    if (post.type === 'long-video' || post.type === 'reel') {
        isVideoOffline(post.id).then(setIsVideoDownloaded);
    }

    return () => unsubscribe();
  }, [post?.id, user, isDummyPost]);
  
  const createBubbles = (shape: 'heart' | 'circle') => {
    const newBubbles = Array.from({ length: 10 }).map(() => {
      bubbleCounter++;
      return {
        id: bubbleCounter,
        shape,
        key: Date.now() + Math.random(),
        '--x-end': `${(Math.random() - 0.5) * 60}px`,
        '--rotate-end': `${(Math.random() - 0.5) * 360}deg`
      }
    });
    setBubbles(prev => [...prev, ...newBubbles]);
    setTimeout(() => {
        setBubbles([]);
    }, 1500)
  }

  const handleLikeClick = async (event: React.MouseEvent<HTMLButtonElement>) => {
    if (!user || !post || isDummyPost) return;
    
    // Trigger heart animation only when liking, not unliking.
    if (!isLiked) {
      createBubbles('heart');
    }
    
    setIsLiked(!isLiked);
    setLikesCount(prev => isLiked ? prev - 1 : prev + 1);

    if (isLiked) {
      await unlikePost(user.uid, post.id);
    } else {
      await likePost(user.uid, post.id, post.authorId, post.title);
    }
  };
  
  const handleDownload = async () => {
     createBubbles('circle');
    if (post.type === 'long-video' || post.type === 'reel') {
        if (post.videoUrl) {
            toast({ title: 'Saving for Offline...' });
            try {
                await saveVideoForOffline(post);
                setIsVideoDownloaded(true);
                toast({ title: 'Video saved!', description: 'You can watch this video offline from your profile.' });
            } catch (error) {
                console.error(error);
                toast({ title: 'Failed to save video', variant: 'destructive' });
            }
        }
        return;
    }

    if (post.type === 'image' && post.imageUrl) {
        toast({ title: 'Preparing download...' });
        await downloadFileWithWatermark(post.imageUrl, `${post.authorUsername}_${post.id}.jpg`);
        return;
    }
    
    if (post.type === 'text' && post.textContent) {
        navigator.clipboard.writeText(post.textContent);
        toast({ title: 'Shayari Copied!'});
        return;
    }

    toast({ title: 'Download not available', variant: 'destructive' });
  };

  const handleCommentClick = () => {
    if(isDummyPost) return;
    createBubbles('circle');
    if (post.type === 'long-video') {
         router.push(`/watch/${post.id}#comments`);
    } else {
         router.push(`/post/${post.id}#comments`);
    }
  };
  
  const handleShareClick = () => {
      createBubbles('circle');
      setIsShareDialogOpen(true)
  }

  const hasTextContent = post.textContent && post.textContent.trim() !== '';
  
  const createdAt = post.createdAt?.toDate ? formatDistanceToNow(post.createdAt.toDate(), { addSuffix: true }) : 'a long time ago';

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
       {post.type === "long-video" && (
         <div className="relative aspect-video w-full bg-black">
            {post.videoUrl && post.imageUrl ? (
                 <Link href={`/watch/${post.id}`}>
                    <Image src={post.imageUrl} alt={post.title || "Video thumbnail"} fill className="object-cover brightness-75" />
                    <div className="absolute inset-0 flex items-center justify-center">
                        <Play className="h-16 w-16 text-white/80" />
                    </div>
                 </Link>
            ) : (
                <div className="h-full w-full bg-muted flex items-center justify-center">
                     <p>Video not available</p>
                </div>
            )}
        </div>
      )}
      {hasTextContent && (
        <div 
          className={cn('p-4', post.type === 'text' ? 'min-h-[200px] flex items-center justify-center text-center' : '')}
          style={textPostStyle}
        >
           <p className={cn(
               'whitespace-pre-wrap', 
               isDetailedView ? 'text-base' : 'line-clamp-5',
               post.type === 'text' ? 'text-lg sm:text-xl font-headline' : 'text-sm'
            )}>
            {post.textContent}
          </p>
        </div>
      )}
    </CardContent>
  )


  return (
    <>
    <Card className={cn("glass-card", className)}>
      
      <CardHeader className={cn("flex flex-row items-center gap-3 p-3")}>
        <Link href={`/profile/${post.authorId}`} className="flex-shrink-0">
          <Avatar className="h-10 w-10">
            <AvatarImage src={post.authorAvatarUrl || undefined} alt={post.authorUsername} data-ai-hint="portrait person" />
            <AvatarFallback>{post.authorUsername.charAt(0).toUpperCase()}</AvatarFallback>
          </Avatar>
        </Link>
        <div className="flex-1">
          <Link href={`/profile/${post.authorId}`} className="flex items-center gap-1.5">
            <p className="font-bold text-sm hover:underline">{post.authorUsername}</p>
            {/* VerifiedTick will fetch user data, but post already has some. Can't pass post author data directly.
                A small fetch is OK here for this feature. */}
          </Link>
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
              <DropdownMenuItem onClick={handleDownload}>
              <Download className="mr-2 h-4 w-4" />
              <span>{isVideoDownloaded ? 'Saved Offline' : (post.type === 'long-video' ? 'Save for Offline' : 'Download')}</span>
            </DropdownMenuItem>
            <DropdownMenuItem disabled={isDummyPost}>
              <Flag className="mr-2 h-4 w-4" />
              <span>Report</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </CardHeader>
      
      <PostContent />

      <CardFooter className={cn("flex flex-col items-start gap-2 p-3")}>
        <div className="flex w-full items-center gap-1">
            <Button variant="ghost" size="icon" aria-label="Like post" onClick={handleLikeClick} disabled={isDummyPost} className="relative">
              <Heart className={cn("h-6 w-6", isLiked && "fill-destructive text-destructive")} />
               {bubbles.filter(b => b.shape === 'heart').map(bubble => (
                  <div key={bubble.key} className="interactive-bubble heart-shape" style={bubble as any} />
                ))}
            </Button>
            <Button variant="ghost" size="icon" aria-label="Comment on post" onClick={handleCommentClick} disabled={isDummyPost} className="relative">
              <MessageCircle className="h-6 w-6" />
               {bubbles.filter(b => b.shape === 'circle').map(bubble => (
                    <div key={bubble.key} className="interactive-bubble glass-bubble" style={{width: '10px', height: '10px', ...bubble as any}} />
               ))}
            </Button>
            <Button variant="ghost" size="icon" aria-label="Share post" onClick={handleShareClick} disabled={isDummyPost} className="relative">
              <Send className="h-6 w-6" />
               {bubbles.filter(b => b.shape === 'circle').map(bubble => (
                    <div key={bubble.key} className="interactive-bubble glass-bubble" style={{width: '10px', height: '10px', ...bubble as any}} />
               ))}
            </Button>
            <div className="flex-1"></div>
            <Button variant="ghost" size="icon" aria-label="Save post" disabled={isDummyPost} onClick={() => createBubbles('circle')} className="relative">
                <Bookmark className="h-6 w-6" />
                {bubbles.filter(b => b.shape === 'circle').map(bubble => (
                    <div key={bubble.key} className="interactive-bubble glass-bubble" style={{width: '10px', height: '10px', ...bubble as any}} />
               ))}
            </Button>
        </div>
        
        <div className="px-2 w-full">
            <p className="text-sm font-semibold">
              {likesCount.toLocaleString()} likes
            </p>
             {hasTextContent && !isDetailedView && (
                <p className="text-sm mt-1 line-clamp-2">
                    <Link href={`/profile/${post.authorId}`} className="font-bold hover:underline inline-flex items-center gap-1">
                        {post.authorUsername}
                    </Link>
                    <span className="ml-2 whitespace-pre-wrap">{post.textContent}</span>
                </p>
            )}
            {!isDetailedView && commentsCount > 0 && 
              <button onClick={handleCommentClick} className="w-full text-left" disabled={isDummyPost}>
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
