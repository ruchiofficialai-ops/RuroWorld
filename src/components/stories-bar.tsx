

'use client';

import type { Story, UserData, Post, StoryElement } from '@/types';
import type { User as FirebaseUser } from 'firebase/auth';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { PlusCircle, X, Send, Save, MoreVertical, VolumeX, Eye, Heart, Trash2, PlayCircle, Music } from 'lucide-react';
import { ScrollArea, ScrollBar } from './ui/scroll-area';
import { useState, useEffect, useRef, memo } from 'react';
import { Dialog, DialogContent, DialogTitle, DialogHeader, DialogDescription } from './ui/dialog';
import Image from 'next/image';
import { Progress } from './ui/progress';
import { useUser } from '@/hooks/use-user';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { useToast } from '@/hooks/use-toast';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from './ui/dropdown-menu';
import { sendStoryComment, saveStoryAndNotify, viewStory, deleteStory, likeStory, unlikeStory } from '@/lib/firebase-actions';
import { useRouter } from 'next/navigation';
import { UserCard } from './user-card';
import Confetti from 'react-confetti';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import { Card, CardHeader, CardContent, CardDescription } from '@/components/ui/card';


interface StoryViewerProps {
  storiesGroupedByUser: Story[][];
  initialUserIndex: number;
  onClose: () => void;
}

const SharedPostInStory = memo(({ post }: { post: Partial<Post> }) => {
    const router = useRouter();

    if (!post) return null;

    let linkHref = `/post/${post.id}`;
    if (post.type === 'long-video') linkHref = `/watch/${post.id}`;
    if (post.type === 'reel') linkHref = `/reels`;

    const handleClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        router.push(linkHref);
    };

    const mediaUrl = post.imageUrl || post.videoUrl;

    return (
        <div className="w-full h-full flex items-center justify-center p-4" onClick={handleClick}>
             <div className="relative w-full h-full max-w-sm max-h-[80%] flex items-center justify-center">
                 {/* Blurred Background */}
                 {mediaUrl && <Image src={mediaUrl} alt="background" layout="fill" className="object-cover filter blur-lg opacity-30"/>}
                 
                 <Card className="w-full max-w-xs glass-card shadow-2xl transform hover:scale-105 transition-transform duration-300 z-10">
                    <CardHeader className="p-3 flex-row items-center gap-3">
                        <Avatar className="h-10 w-10">
                            <AvatarImage src={post.authorAvatarUrl || undefined} />
                            <AvatarFallback>{post.authorUsername?.charAt(0)}</AvatarFallback>
                        </Avatar>
                        <div>
                            <p className="font-bold">{post.authorUsername}</p>
                            <p className="text-xs text-muted-foreground capitalize">{post.type?.replace('-', ' ')}</p>
                        </div>
                    </CardHeader>
                    <CardContent className="p-0">
                         <div className="relative aspect-[4/3] w-full bg-muted/20">
                            {post.type === 'image' || post.type === 'long-video' || (post.type === 'reel' && !post.videoUrl) && mediaUrl ? (
                                <Image src={mediaUrl} alt={post.title || "Shared post"} layout="fill" className="object-contain"/>
                            ) : post.type === 'reel' && post.videoUrl ? (
                                <video src={post.videoUrl} className="w-full h-full object-contain" muted loop autoPlay playsInline />
                            ) : post.type === 'text' ? (
                                <div className="p-4 h-full flex items-center justify-center text-center" style={{ backgroundColor: post.style?.backgroundColor }}>
                                    <p className="whitespace-pre-wrap font-medium line-clamp-6" style={{ color: post.style?.textColor }}>{post.textContent}</p>
                                </div>
                            ) : null}
                         </div>
                    </CardContent>
                    <CardHeader className="p-3">
                        <Button className="w-full">View Post</Button>
                    </CardHeader>
                </Card>
             </div>
        </div>
    )
});
SharedPostInStory.displayName = 'SharedPostInStory';

const StoryViewer = ({ storiesGroupedByUser, initialUserIndex, onClose }: StoryViewerProps) => {
  const { user: currentUser, getUser } = useUser();
  const { toast } = useToast();
  
  const [currentUserGroupIndex, setCurrentUserGroupIndex] = useState(initialUserIndex);
  const [currentStoryIndexInGroup, setCurrentStoryIndexInGroup] = useState(0);

  const [progress, setProgress] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [comment, setComment] = useState('');
  const [showViewers, setShowViewers] = useState(false);
  const [viewersList, setViewersList] = useState<UserData[]>([]);
  const [showLikeConfetti, setShowLikeConfetti] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);


  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);

  const storiesForCurrentUserGroup = storiesGroupedByUser[currentUserGroupIndex] || [];
  const currentStory = storiesForCurrentUserGroup[currentStoryIndexInGroup];
  
  const [isLiked, setIsLiked] = useState(false);

  useEffect(() => {
    if (currentStory && currentUser) {
        setIsLiked(!!currentStory.likes?.[currentUser.uid]);
    }
  }, [currentStory, currentUser]);


  const resetTimer = () => {
    if (timerRef.current) {
        clearInterval(timerRef.current);
    }
    setProgress(0);
  }

  const handleNextStory = () => {
    setZoomLevel(1);
    if (currentStoryIndexInGroup < storiesForCurrentUserGroup.length - 1) {
      setCurrentStoryIndexInGroup(prev => prev + 1);
    } 
    else if (currentUserGroupIndex < storiesGroupedByUser.length - 1) {
      setCurrentUserGroupIndex(prev => prev + 1);
      setCurrentStoryIndexInGroup(0);
    } 
    else {
      onClose();
    }
  };

  const handlePrevStory = () => {
    setZoomLevel(1);
    if (currentStoryIndexInGroup > 0) {
      setCurrentStoryIndexInGroup(prev => prev - 1);
    }
    else if (currentUserGroupIndex > 0) {
      const prevUserGroupIndex = currentUserGroupIndex - 1;
      setCurrentUserGroupIndex(prevUserGroupIndex);
       const prevUserStories = storiesGroupedByUser[prevUserGroupIndex];
       setCurrentStoryIndexInGroup(prevUserStories.length - 1);
    }
  };
  
   useEffect(() => {
    if (currentStory && currentUser && currentUser.uid !== currentStory.authorId) {
        viewStory(currentStory.id, currentUser.uid);
    }
    
     if (isLiked) {
        setShowLikeConfetti(true);
        const timer = setTimeout(() => setShowLikeConfetti(false), 3000);
        return () => clearTimeout(timer);
    }

  }, [currentStory, currentUser, isLiked]);


  useEffect(() => {
    resetTimer();
    if (isPaused || !currentStory) {
        audioRef.current?.pause();
        return;
    };

    audioRef.current?.play().catch(e=>console.log(e));

    if (currentStory.type === 'video' && videoRef.current) {
        const video = videoRef.current;
        const handleTimeUpdate = () => {
            if (video.duration && !isNaN(video.duration)) {
                setProgress((video.currentTime / video.duration) * 100);
            }
        };
        const handleEnded = () => { handleNextStory(); };
        video.addEventListener('timeupdate', handleTimeUpdate);
        video.addEventListener('ended', handleEnded);
        
        video.play().catch(e => { if (e.name !== 'AbortError') console.error("Video autoplay failed", e) });
        
        return () => {
            video.removeEventListener('timeupdate', handleTimeUpdate);
            video.removeEventListener('ended', handleEnded);
            video.pause();
            audioRef.current?.pause();
        };
    } else {
        const storyDuration = 5000;
        timerRef.current = setInterval(() => {
            setProgress(prev => {
                if (prev >= 100) { handleNextStory(); return 0; }
                return prev + (100 / (storyDuration / 100));
            });
        }, 100);
    }

    return () => { 
        if (timerRef.current) clearInterval(timerRef.current);
        audioRef.current?.pause();
    };
  }, [currentStory, currentStoryIndexInGroup, currentUserGroupIndex, isPaused]);
  
  const handleMediaDoubleClick = () => setZoomLevel(prev => prev > 1 ? 1 : 2);

  if (!currentStory || !currentStory.user) return null;

  const handleCommentSend = async () => {
    if (!comment.trim() || !currentUser) return;
    try {
      await sendStoryComment(currentUser.uid, currentStory.user.uid, currentStory.id, comment);
      toast({ title: "Reply sent!" });
      setComment('');
    } catch (e) {
      toast({ title: "Failed to send reply", variant: "destructive" });
    }
  };

  const handleSaveStory = async () => {
    if (!currentUser) return;
     try {
      await saveStoryAndNotify(currentUser.uid, currentStory.user.uid, currentStory.id);
      toast({ title: "Story saved!", description: `${currentStory.user.username} will be notified.` });
    } catch (e) {
      toast({ title: "Failed to save story", variant: "destructive" });
    }
  };
  
   const handleDeleteStory = async () => {
        if (!currentUser || currentUser.uid !== currentStory.authorId) return;
        onClose();
        await deleteStory(currentStory.id, currentUser.uid);
        toast({ title: "Story Deleted" });
    };

    const handleLikeToggle = async () => {
        if (!currentUser) return;
        const newLikedState = !isLiked;
        setIsLiked(newLikedState); // Optimistic update
        try {
            if (newLikedState) await likeStory(currentStory.id, currentUser.uid);
            else await unlikeStory(currentStory.id, currentUser.uid);
        } catch (error) {
            setIsLiked(!newLikedState);
            toast({ title: "Action failed", variant: "destructive" });
        }
    };

  const handleMute = () => toast({ title: `Muted ${currentStory.user.username}`, description: "You won't see their stories anymore."})

  const handleShowViewers = async () => {
    if (!currentStory.viewers) return;
    const viewerPromises = currentStory.viewers.map(uid => getUser(uid));
    const resolvedViewers = (await Promise.all(viewerPromises)).filter(Boolean) as UserData[];
    resolvedViewers.sort((a, b) => (currentStory.likes?.[b.uid] ? 1 : 0) - (currentStory.likes?.[a.uid] ? 1 : 0));
    setViewersList(resolvedViewers);
    setShowViewers(true);
  };

  const isOwnStory = currentUser?.uid === currentStory.authorId;

  return (
     <Dialog open={true} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent 
        className="p-0 m-0 bg-black/90 border-none max-w-full h-screen sm:max-w-md sm:h-[95vh] sm:rounded-lg flex items-center justify-center"
        onPointerDown={() => setIsPaused(true)} onPointerUp={() => setIsPaused(false)} onPointerLeave={() => setIsPaused(false)}
      >
        {showLikeConfetti && <Confetti width={window.innerWidth} height={window.innerHeight} recycle={false} numberOfPieces={200} />}
        {currentStory.musicUrl && <audio ref={audioRef} src={currentStory.musicUrl} loop />}
        <DialogTitle className="sr-only">Story by {currentStory.user.username}</DialogTitle>
        <div className="relative w-full h-full rounded-lg overflow-hidden flex flex-col justify-between">
           <div className="absolute inset-0 overflow-hidden" onDoubleClick={handleMediaDoubleClick}>
             <div className="transition-transform duration-300 w-full h-full" style={{ transform: `scale(${zoomLevel})`}}>
                 <div className="absolute inset-0" style={{ transform: `translate(${currentStory.mediaTransform?.x || 0}px, ${currentStory.mediaTransform?.y || 0}px) scale(${currentStory.mediaTransform?.scale || 1})` }}>
                     {currentStory.type === 'video' ? (
                        <video ref={videoRef} src={currentStory.mediaUrl} playsInline className="w-full h-full object-contain" />
                      ) : currentStory.type === 'image' ? (
                        <Image src={currentStory.mediaUrl} alt={`Story by ${currentStory.user.username}`} layout="fill" className="object-contain" />
                      ) : currentStory.type === 'shared_post' && currentStory.sharedPost ? (
                        <SharedPostInStory post={currentStory.sharedPost} />
                      ) : null}
                 </div>
             </div>
           </div>
          <div className="relative z-10 p-4 bg-gradient-to-b from-black/50 to-transparent">
            <div className="flex items-center gap-1 mb-2">
                {storiesForCurrentUserGroup.map((_, index) => (
                    <div key={index} className="flex-1 h-1 bg-white/30 rounded-full overflow-hidden">
                        {index < currentStoryIndexInGroup && <div className="h-full bg-white rounded-full" />}
                        {index === currentStoryIndexInGroup && <Progress value={progress} className="h-1 bg-white/20 [&>div]:bg-white" />}
                    </div>
                ))}
            </div>
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <Avatar className="h-8 w-8"><AvatarImage src={currentStory.user.photoURL || undefined} /><AvatarFallback>{currentStory.user.username.charAt(0)}</AvatarFallback></Avatar>
                    <p className="text-white text-sm font-bold">{currentStory.user.username}</p>
                    <p className="text-white/70 text-xs">{typeof currentStory.createdAt === 'string' ? currentStory.createdAt : ''}</p>
                </div>
                <div className="flex items-center">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" className="text-white"><MoreVertical/></Button></DropdownMenuTrigger>
                      <DropdownMenuContent>
                        {isOwnStory ? (
                             <DropdownMenuItem onClick={handleDeleteStory} className="text-destructive"><Trash2 className="mr-2 h-4 w-4"/> Delete Story</DropdownMenuItem>
                        ) : (
                             <DropdownMenuItem onClick={handleMute}><VolumeX className="mr-2 h-4 w-4"/> Mute {currentStory.user.username}</DropdownMenuItem>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                    <Button variant="ghost" size="icon" onClick={onClose} className="text-white"><X className="h-5 w-5"/></Button>
                 </div>
            </div>
          </div>
           <div className="absolute inset-0 pointer-events-none">
                {currentStory.elements?.map((el, index) => (
                    <div key={index} className="absolute" style={{ left: `${el.x}%`, top: `${el.y}%`, transform: `translate(-50%, -50%) scale(${el.scale}) rotate(${el.rotation}deg)`}}>
                        {el.type === 'text' && <span className={cn('text-2xl', el.style)}>{el.content}</span>}
                        {(el.type === 'emoji' || el.type === 'sticker') && <span className={el.type === 'emoji' ? 'text-6xl' : 'text-xl font-bold bg-white/80 text-black p-2 rounded-lg'}>{el.content}</span>}
                        {el.type === 'image' && el.content && <Image src={el.content} width={150} height={150} alt="story element" className="object-contain" />}
                    </div>
                ))}
            </div>
          <div className="absolute inset-y-0 left-0 w-1/3 z-0" onClick={handlePrevStory}></div>
          <div className="absolute inset-y-0 right-0 w-2/3 z-0" onClick={handleNextStory}></div>
          <div className="relative z-10 p-4 flex items-center gap-2 bg-gradient-to-t from-black/50 to-transparent">
            {isOwnStory ? (
                <Button variant="ghost" className="text-white" onClick={handleShowViewers}><Eye className="mr-2 h-4 w-4"/> {currentStory.viewers?.length || 0} Views</Button>
            ) : (
                <>
                  <Input placeholder={`Reply to ${currentStory.user.username}...`} className="bg-black/30 border-white/50 text-white placeholder:text-white/70" value={comment} onChange={(e) => setComment(e.target.value)} />
                   <Button variant="ghost" size="icon" className="text-white" onClick={handleLikeToggle}><Heart className={isLiked ? "fill-red-500 text-red-500" : ""} /></Button>
                  <Button variant="ghost" size="icon" className="text-white" onClick={handleCommentSend} disabled={!comment.trim()}><Send /></Button>
                   <Button variant="ghost" size="icon" className="text-white" onClick={handleSaveStory}><Save /></Button>
                </>
            )}
          </div>
        </div>
        <Dialog open={showViewers} onOpenChange={setShowViewers}>
            <DialogContent>
                <DialogHeader><DialogTitle>Viewers</DialogTitle><DialogDescription>{viewersList.length} people have viewed your story.</DialogDescription></DialogHeader>
                <ScrollArea className="h-64">
                    <div className="space-y-2">
                        {viewersList.map(viewer => (
                          <div key={viewer.uid} className="flex items-center justify-between">
                            <UserCard user={viewer} />
                            {currentStory.likes?.[viewer.uid] && <Heart className="h-5 w-5 text-red-500 fill-red-500" />}
                          </div>
                        ))}
                    </div>
                </ScrollArea>
            </DialogContent>
        </Dialog>
      </DialogContent>
    </Dialog>
  )
}


interface StoryCircleProps {
  storyGroup?: Story[];
  isCurrentUser?: boolean;
  currentUser?: FirebaseUser | null;
  onClick?: () => void;
}

const StoryCircle = memo(({ storyGroup, isCurrentUser, currentUser, onClick }: StoryCircleProps) => {
    const { userData } = useUser();
    const userProfile = storyGroup ? storyGroup[0]?.user : (isCurrentUser ? userData : null);

    if (!userProfile) return null;

    const hasStory = storyGroup && storyGroup.length > 0 && !isCurrentUser;

  return (
    <div className="flex flex-col items-center space-y-1.5 cursor-pointer group w-20" onClick={onClick}>
      <div 
        className={cn(
          "relative rounded-full p-0.5",
          hasStory ? 'bg-gradient-to-tr from-yellow-400 via-red-500 to-purple-500' : ''
        )}
      >
        <div className="p-0.5 bg-background rounded-full">
            <Avatar className="h-16 w-16">
                <AvatarImage src={userProfile.photoURL || undefined} alt={userProfile.displayName || 'User'} data-ai-hint="portrait person" />
                <AvatarFallback>{userProfile.displayName?.charAt(0).toUpperCase()}</AvatarFallback>
            </Avatar>
        </div>
        {isCurrentUser && (
            <div className="absolute bottom-0 right-0 bg-background rounded-full p-0.5">
                <PlusCircle className="h-5 w-5 text-primary" />
            </div>
        )}
      </div>
      <p className="text-xs font-medium truncate w-full text-center">
        {isCurrentUser ? 'Your Story' : userProfile.username}
      </p>
    </div>
  );
});
StoryCircle.displayName = 'StoryCircle';


interface StoriesBarProps {
  storiesGroupedByUser: Story[][];
  currentUser: FirebaseUser | null;
}

export const StoriesBar = memo(({ storiesGroupedByUser, currentUser }: StoriesBarProps) => {
  const [viewingUserIndex, setViewingUserIndex] = useState<number | null>(null);
  const router = useRouter();

  const handleStoryClick = (index: number) => {
    setViewingUserIndex(index);
  };

  const handleCloseViewer = () => {
    setViewingUserIndex(null);
  }
  
  const handleAddStoryClick = () => {
    router.push('/create/story');
  }

  if (!storiesGroupedByUser) {
    return null; // Or a loading skeleton
  }

  return (
    <>
      <div className="w-full">
        <ScrollArea className="w-full whitespace-nowrap">
          <div className="flex w-max space-x-4 px-4">
            <StoryCircle isCurrentUser currentUser={currentUser} onClick={handleAddStoryClick} />
            {storiesGroupedByUser.map((storyGroup, index) => (
              <StoryCircle key={storyGroup[0].authorId} storyGroup={storyGroup} onClick={() => handleStoryClick(index)} />
            ))}
          </div>
          <ScrollBar orientation="horizontal" className="h-2" />
        </ScrollArea>
      </div>

      {viewingUserIndex !== null && (
        <StoryViewer 
          storiesGroupedByUser={storiesGroupedByUser}
          initialUserIndex={viewingUserIndex}
          onClose={handleCloseViewer}
        />
      )}
    </>
  );
});
StoriesBar.displayName = 'StoriesBar';
