

'use client';

import Image from "next/image";
import { Heart, MessageCircle, Send, MoreHorizontal, Bookmark, Flag, Download, Play, Pause, Trash2, Archive, Gift, UserPlus, UserCheck, Pin, Edit, ArchiveRestore, MonitorDown, Music } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"

import type { Post, UserData } from "@/types";
import { cn } from "@/lib/utils";
import React, { useState, useEffect, useRef, memo } from "react";
import { formatDistanceToNow } from 'date-fns';
import { useUser } from "@/hooks/use-user";
import { 
    likePost, 
    unlikePost, 
    downloadOriginalFile, 
    deletePost, 
    convertTextPostToImage, 
    followUser, 
    unfollowUser, 
    savePost, 
    unsavePost,
    pinPost,
    unpinPost,
    archivePost,
    unarchivePost
} from "@/lib/firebase-actions";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";
import Link from "next/link";
import { useToast } from "@/hooks/use-toast";
import { useRouter } from "next/navigation";
import { saveVideoForOffline, isVideoOffline } from "@/lib/indexeddb";
import { SharePostDialog } from "./share-post-dialog";
import { cartoonPosts } from "@/lib/dummy-data";
import { VerifiedTick } from "./verified-tick";


const MentionedText = ({ text }: { text: string }) => {
    const parts = text.split(/(@\w+)/g);
    return (
        <>
            {parts.map((part, i) =>
                part.startsWith('@') ? (
                    <Link key={i} href={`/profile/${part.substring(1)}`} className="text-primary font-semibold hover:underline" prefetch={true}>
                        {part}
                    </Link>
                ) : (
                    <span key={i}>{part}</span>
                )
            )}
        </>
    );
};


const MemoizedPostCard = ({ post, className, isDetailedView = false }: { post: Post; className?: string; isDetailedView?: boolean }) => {
  const { user, userData } = useUser();
  const { toast } = useToast();
  const router = useRouter();

  const [isLiked, setIsLiked] = useState(false);
  const [likesCount, setLikesCount] = useState(post.likesCount || 0);
  const [commentsCount, setCommentsCount] = useState(post.commentsCount || 0);
  const [isVideoDownloaded, setIsVideoDownloaded] = useState(false);
  const [isShareDialogOpen, setIsShareDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isFollowing, setIsFollowing] = useState<boolean | null>(null);
  const [isSaved, setIsSaved] = useState(false);
  const [showLikeHeart, setShowLikeHeart] = useState(false);
  const [showFlyingHearts, setShowFlyingHearts] = useState(false);
  const [flyingHearts, setFlyingHearts] = useState<any[]>([]);
  const [isPlayingMusic, setIsPlayingMusic] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);


  const isDummyPost = cartoonPosts.some(p => p.id === post.id);
  const isOwner = user?.uid === post.authorId;
  const isPinned = userData?.pinnedPostId === post.id;
  
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user || isDummyPost || isOwner) {
      setIsFollowing(null);
      return;
    }
    const unsub = onSnapshot(doc(db, "users", user.uid, "following", post.authorId), (doc) => {
        setIsFollowing(doc.exists());
    });
    return () => unsub();
  }, [user, post.authorId, isDummyPost, isOwner]);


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
    
    let unsubscribeSaved: () => void = () => {};
    if (user) {
      const savedPostRef = doc(db, `users/${user.uid}/savedPosts`, post.id);
      unsubscribeSaved = onSnapshot(savedPostRef, (doc) => {
        setIsSaved(doc.exists());
      });
    }

    if (post.type === 'long-video') { // Only long-videos are saved for offline now
        isVideoOffline(post.id).then(setIsVideoDownloaded);
    }

    return () => {
        unsubscribe();
        unsubscribeSaved();
    }
  }, [post?.id, user, isDummyPost]);
  

  const handleLikeClick = (event?: React.MouseEvent<HTMLButtonElement>) => {
    if (!user || !post || isDummyPost) return;
    
    if (!isLiked) {
        setShowFlyingHearts(true);
        setTimeout(() => setShowFlyingHearts(false), 4000);
    }
    
    setIsLiked(!isLiked);
    setLikesCount(prev => isLiked ? prev - 1 : prev + 1);

    if (isLiked) {
      unlikePost(user.uid, post.id);
    } else {
      likePost(user.uid, post.id, post.authorId, post.title);
    }
  };
  
  const handleDownload = async (e: React.MouseEvent) => {
    e.stopPropagation();
    toast({ title: 'Preparing download...' });

    let urlToDownload: string | undefined;
    let fileName: string;

    switch(post.type) {
        case 'reel':
        case 'long-video':
            urlToDownload = post.videoUrl;
            fileName = `${post.authorUsername}_${post.id}.mp4`;
            break;
        case 'image':
            urlToDownload = post.imageUrl;
            fileName = `${post.authorUsername}_${post.id}.jpg`;
            break;
        case 'text':
            fileName = `${post.authorUsername}_${post.id}.jpg`;
             try {
                urlToDownload = await convertTextPostToImage(post);
            } catch(error) {
                toast({ title: 'Failed to generate image from text', variant: 'destructive'});
                return;
            }
            break;
        default:
            toast({ title: 'Download not supported for this post type', variant: 'destructive'});
            return;
    }

    if (urlToDownload) {
        await downloadOriginalFile(urlToDownload, fileName);
    }
  };

  const handleSaveOffline = async () => {
    if (post.type !== 'long-video') {
         toast({ title: 'Offline saving only available for long videos', variant: 'default' });
         return;
    }
    toast({ title: 'Saving for Offline...' });
    try {
        await saveVideoForOffline(post);
        setIsVideoDownloaded(true);
        toast({ title: 'Video saved!', description: 'You can watch this video from your Downloads.' });
    } catch (error) {
        console.error(error);
        toast({ title: 'Failed to save video', variant: 'destructive' });
    }
  };

  const handleDownloadToDevice = async () => {
    if (post.type !== 'long-video' || !post.videoUrl) return;
     if (!userData?.isPremium) {
        toast({ title: "Premium feature", description: "You need to be a premium member to download to device.", variant: "destructive" });
        return;
    }
    toast({ title: "Starting download..."});
    try {
        await downloadOriginalFile(post.videoUrl, `${post.authorUsername}-${post.title || post.id}.mp4`);
    } catch (error) {
        console.error(error);
        toast({ title: 'Failed to download video', variant: 'destructive' });
    }
  };


  const handleCommentClick = () => {
    if(isDummyPost) return;
    if (post.type === 'long-video') {
         router.push(`/watch/${post.id}`);
    } else {
         router.push(`/post/${post.id}`);
    }
  };
  
  const handleShareClick = () => {
      setIsShareDialogOpen(true)
  }

  const handleDeletePost = async () => {
    if (!isOwner || isDummyPost) return;
    try {
      await deletePost(post.id, user.uid);
      toast({ title: "Post deleted successfully" });
      setIsDeleteDialogOpen(false);
      if (isDetailedView) {
        router.push(`/profile/${user.uid}`);
      }
    } catch(error) {
      console.error(error);
      toast({ title: "Failed to delete post", variant: "destructive" });
    }
  }

  const handleFollowToggle = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!user || !userData || isOwner || isDummyPost) return;
    if (isFollowing) {
        await unfollowUser(user.uid, post.authorId);
        toast({ title: `Unfollowed @${post.authorUsername}`});
    } else {
        await followUser(user.uid, post.authorId, false);
        toast({ title: `Followed @${post.authorUsername}`});
    }
  };
  
  const handleTogglePin = async () => {
    if (!isOwner || !user) return;
    try {
        if(isPinned) {
            await unpinPost(user.uid);
            toast({ title: "Post unpinned from profile" });
        } else {
            await pinPost(user.uid, post.id);
            toast({ title: "Post pinned to profile!" });
        }
    } catch(error) {
      toast({ title: "Failed to pin post", variant: "destructive" });
    }
  }
  
  const handleToggleArchive = async () => {
    if(!isOwner) return;
    try {
        if(post.isArchived) {
            await unarchivePost(post.id);
            toast({ title: "Post restored to profile" });
        } else {
            await archivePost(post.id);
            toast({ title: "Post archived" });
        }
    } catch (error) {
        toast({ title: "Failed to archive post", variant: "destructive" });
    }
  }

  const handleEdit = () => {
      if(!isOwner) return;
      router.push(`/post/${post.id}/edit`);
  }


    const handleSaveClick = async () => {
        if (!user || isDummyPost) return;
        try {
            if (isSaved) {
                await unsavePost(user.uid, post.id);
                toast({ title: "Post removed from saved" });
            } else {
                await savePost(user.uid, post.id);
                toast({ title: "Post saved!" });
            }
        } catch (error) {
            console.error("Failed to save/unsave post:", error);
            toast({ title: "Action failed", variant: "destructive" });
        }
    };
    
    const handleDoubleClickLike = () => {
        if (!user || isDummyPost || isLiked) return;
        setShowLikeHeart(true);
        setTimeout(() => setShowLikeHeart(false), 1000);
        handleLikeClick();
    }
    
     const handleMusicToggle = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (audioRef.current) {
            if (isPlayingMusic) {
                audioRef.current.pause();
            } else {
                audioRef.current.play().catch(error => console.log("Audio play interrupted."));
            }
            setIsPlayingMusic(!isPlayingMusic);
        }
    };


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
     <div className="relative" onDoubleClick={handleDoubleClickLike}>
        {showLikeHeart && (
            <div className="absolute inset-0 flex items-center justify-center z-10 pointer-events-none">
                <Heart className="w-24 h-24 text-white/90 drop-shadow-lg like-heart-animation" fill="currentColor"/>
            </div>
        )}
        <CardContent className="p-0 relative">
              {isPinned && !post.isArchived && <div className="absolute top-2 left-2 z-10 bg-black/50 text-white text-xs font-bold p-1 rounded-md flex items-center gap-1"><Pin className="h-3 w-3"/> Pinned</div>}
              {post.isArchived && <div className="absolute top-2 left-2 z-10 bg-black/50 text-white text-xs font-bold p-1 rounded-md flex items-center gap-1"><Archive className="h-3 w-3"/> Archived</div>}
              
              {post.musicUrl && (
                    <div className="absolute bottom-2 right-2 z-10">
                        <audio ref={audioRef} src={post.musicUrl} loop onPlay={() => setIsPlayingMusic(true)} onPause={() => setIsPlayingMusic(false)} onEnded={() => setIsPlayingMusic(false)} />
                        <Button variant="secondary" size="icon" className="h-8 w-8 rounded-full" onClick={handleMusicToggle}>
                            {isPlayingMusic ? <Pause className="h-4 w-4"/> : <Music className="h-4 w-4"/>}
                        </Button>
                    </div>
                )}

              {post.type === "image" && post.imageUrl && (
                 <Link href={`/post/${post.id}`} prefetch={true}>
                  <div className="relative aspect-square w-full">
                    <Image src={post.imageUrl} alt="Post image" fill className="object-cover" data-ai-hint={post.aiHint} />
                  </div>
                </Link>
              )}
               {post.type === "long-video" && (
                 <div className="relative aspect-video w-full bg-black">
                    {post.imageUrl ? (
                         <Link href={`/watch/${post.id}`} prefetch={true}>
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
               {post.type === 'reel' && (
                 <Link href={`/reels`} prefetch={true}>
                  <div className="relative aspect-square w-full">
                    {post.videoUrl ? (
                        <video src={post.videoUrl} className="h-full w-full object-cover" muted loop autoPlay playsInline/>
                    ) : post.imageUrl ? (
                      <Image src={post.imageUrl} alt="Reel thumbnail" fill className="object-cover" data-ai-hint={post.aiHint} />
                    ) : null}
                    <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                      <Play className="h-12 w-12 text-white/80" />
                    </div>
                  </div>
                 </Link>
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
                    {post.textContent && <MentionedText text={post.textContent} />}
                  </p>
                </div>
              )}
        </CardContent>
    </div>
  )


  return (
    <>
    <div className="perspective-container">
        <Card ref={cardRef} className={cn("glass-card relative overflow-hidden transition-transform duration-300 ease-out will-change-transform card-3d-effect", className)} style={{ transformStyle: "preserve-3d" }}>
          
          <CardHeader className={cn("flex flex-row items-center gap-3 p-3 relative z-10")}>
            <Link href={`/profile/${post.authorId}`} className="flex-shrink-0" prefetch={true}>
              <Avatar className="h-10 w-10">
                <AvatarImage src={post.authorAvatarUrl || undefined} alt={post.authorUsername} data-ai-hint="portrait person" />
                <AvatarFallback>{post.authorUsername.charAt(0).toUpperCase()}</AvatarFallback>
              </Avatar>
            </Link>
            <div className="flex-1">
              <Link href={`/profile/${post.authorId}`} className="flex items-center gap-1.5" prefetch={true}>
                <p className="font-bold text-sm hover:underline">{post.authorUsername}</p>
                 <VerifiedTick user={post} />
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
                {isOwner ? (
                    <>
                        <DropdownMenuItem onSelect={handleTogglePin} disabled={post.isArchived}>
                            <Pin className="mr-2 h-4 w-4" />
                            <span>{isPinned ? "Unpin from profile" : "Pin to profile"}</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem onSelect={handleEdit}>
                            <Edit className="mr-2 h-4 w-4" />
                            <span>Edit</span>
                        </DropdownMenuItem>
                        <DropdownMenuItem onSelect={handleToggleArchive}>
                            {post.isArchived ? <ArchiveRestore className="mr-2 h-4 w-4" /> : <Archive className="mr-2 h-4 w-4" />}
                            <span>{post.isArchived ? "Show on profile" : "Archive"}</span>
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onSelect={() => setIsDeleteDialogOpen(true)} className="text-destructive">
                            <Trash2 className="mr-2 h-4 w-4" />
                            <span>Delete Post</span>
                        </DropdownMenuItem>
                    </>
                ) : (
                     isFollowing !== null && (
                        <DropdownMenuItem onSelect={handleFollowToggle}>
                            {isFollowing ? <UserCheck className="mr-2 h-4 w-4" /> : <UserPlus className="mr-2 h-4 w-4" />}
                            <span>{isFollowing ? `Unfollow @${post.authorUsername}`: `Follow @${post.authorUsername}`}</span>
                        </DropdownMenuItem>
                     )
                )}
                
                {!isOwner && <DropdownMenuSeparator />}
                
                {post.type === 'long-video' ? (
                    <>
                        <DropdownMenuItem onSelect={handleSaveOffline} disabled={isVideoDownloaded}>
                            <Download className="mr-2 h-4 w-4" />
                            <span>{isVideoDownloaded ? 'Saved Offline' : 'Save for Offline'}</span>
                        </DropdownMenuItem>
                         {userData?.isPremium && (
                            <DropdownMenuItem onSelect={handleDownloadToDevice}>
                                <MonitorDown className="mr-2 h-4 w-4" />
                                <span>Download to Device</span>
                            </DropdownMenuItem>
                        )}
                    </>
                ) : (
                     <DropdownMenuItem onSelect={(e) => handleDownload(e)}>
                        <Download className="mr-2 h-4 w-4" />
                        <span>Download</span>
                     </DropdownMenuItem>
                )}
    
                <DropdownMenuItem disabled={isDummyPost}>
                  <Flag className="mr-2 h-4 w-4" />
                  <span>Report</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </CardHeader>
          
          <PostContent />
    
          <CardFooter className={cn("flex flex-col items-start gap-2 p-3 relative z-10")}>
            <div className="relative flex w-full items-center gap-1">
                <Button variant="ghost" size="icon" aria-label="Like post" onClick={handleLikeClick} disabled={isDummyPost}>
                  <Heart className={cn("h-6 w-6", isLiked && "fill-destructive text-destructive")} />
                </Button>
                <Button variant="ghost" size="icon" aria-label="Comment on post" onClick={handleCommentClick} disabled={isDummyPost}>
                  <MessageCircle className="h-6 w-6" />
                </Button>
                <Button variant="ghost" size="icon" aria-label="Share post" onClick={handleShareClick} disabled={isDummyPost}>
                  <Send className="h-6 w-6" />
                </Button>
                <div className="flex-1"></div>
                <Button variant="ghost" size="icon" aria-label="Save post" onClick={handleSaveClick} disabled={isDummyPost}>
                    <Bookmark className={cn("h-6 w-6", isSaved && "fill-foreground text-foreground")} />
                </Button>
                {showFlyingHearts && (
                    <div className="absolute bottom-full left-0 pointer-events-none">
                        {Array.from({ length: 20 }).map((_, i) => {
                            const colors = ['#FF9933', '#FFFFFF', '#138808']; // Saffron, White, Green
                            const color = colors[i % colors.length];
                            return (
                                <div
                                    key={i}
                                    className="flying-heart"
                                    style={{
                                        color: color,
                                        left: `${Math.random() * 40 - 10}px`,
                                        animationDelay: `${i * 0.1}s`,
                                        animationDuration: '3s',
                                        fontSize: `${Math.random() * 12 + 8}px`,
                                        '--rotation': `${Math.random() * 90 - 45}deg`
                                    } as React.CSSProperties}
                                >
                                    ♥
                                </div>
                            )
                        })}
                    </div>
                )}
            </div>
            
            <div className="px-2 w-full">
                <p className="text-sm font-semibold">
                  {likesCount.toLocaleString()} likes
                </p>
                 {hasTextContent && !isDetailedView && (
                    <p className="text-sm mt-1 line-clamp-2">
                        <Link href={`/profile/${post.authorId}`} className="font-bold hover:underline inline-flex items-center gap-1" prefetch={true}>
                            {post.authorUsername}
                        </Link>
                        <span className="ml-2 whitespace-pre-wrap">{post.textContent && <MentionedText text={post.textContent} />}</span>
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
    </div>
    
    <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Are you sure?</AlertDialogTitle>
          <AlertDialogDescription>
            This action cannot be undone. This will permanently delete your post from our servers.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={handleDeletePost} className="bg-destructive hover:bg-destructive/90">
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>


     {isShareDialogOpen && (
        <SharePostDialog
            post={post}
            onClose={() => setIsShareDialogOpen(false)}
        />
     )}
    </>
  );
}

export const PostCard = memo(MemoizedPostCard);
