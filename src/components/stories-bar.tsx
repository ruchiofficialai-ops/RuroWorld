
'use client';

import type { Story, UserData } from '@/types';
import type { User as FirebaseUser } from 'firebase/auth';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { PlusCircle, X, Send, Save, MoreVertical, VolumeX } from 'lucide-react';
import { ScrollArea, ScrollBar } from './ui/scroll-area';
import { useState, useEffect, useRef } from 'react';
import { Dialog, DialogContent, DialogTitle } from './ui/dialog';
import Image from 'next/image';
import { Progress } from './ui/progress';
import { useUser } from '@/hooks/use-user';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { useToast } from '@/hooks/use-toast';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from './ui/dropdown-menu';
import { sendStoryComment, saveStoryAndNotify } from '@/lib/firebase-actions';
import { useRouter } from 'next/navigation';

interface StoryViewerProps {
  stories: Story[];
  initialStoryIndex: number;
  onClose: () => void;
}

const StoryViewer = ({ stories, initialStoryIndex, onClose }: StoryViewerProps) => {
  const { user: currentUser } = useUser();
  const { toast } = useToast();
  const [currentStoryIndex, setCurrentStoryIndex] = useState(initialStoryIndex);
  const [progress, setProgress] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [comment, setComment] = useState('');

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const resetTimer = () => {
    if (timerRef.current) {
        clearInterval(timerRef.current);
    }
    setProgress(0);
  }

  const handleNextStory = () => {
    if (currentStoryIndex < stories.length - 1) {
      setCurrentStoryIndex(prev => prev + 1);
    } else {
      onClose(); // Close when last story finishes
    }
  };

  useEffect(() => {
    resetTimer();

    if (isPaused) return;

    timerRef.current = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) {
          handleNextStory();
          return 0;
        }
        return prev + 2; // ~5 seconds per story
      });
    }, 100);

    return () => {
        if (timerRef.current) clearInterval(timerRef.current)
    };
  }, [currentStoryIndex, isPaused]);
  
  const handlePrevStory = () => {
    if (currentStoryIndex > 0) {
      setCurrentStoryIndex(prev => prev - 1);
    }
  };
  
  const currentStory = stories[currentStoryIndex];

  const handleCommentSend = async () => {
    if (!comment.trim() || !currentUser || !currentStory) return;
    try {
      await sendStoryComment(currentUser.uid, currentStory.user.uid, currentStory.id, comment);
      toast({ title: "Reply sent!" });
      setComment('');
    } catch (e) {
      toast({ title: "Failed to send reply", variant: "destructive" });
    }
  };

  const handleSaveStory = async () => {
    if (!currentUser || !currentStory) return;
     try {
      await saveStoryAndNotify(currentUser.uid, currentStory.user.uid, currentStory.id);
      toast({ title: "Story saved!", description: `${currentStory.user.username} will be notified.` });
    } catch (e) {
      toast({ title: "Failed to save story", variant: "destructive" });
    }
  };

  const handleMute = () => {
    if (!currentStory) return;
    toast({ title: `Muted ${currentStory.user.username}`, description: "You won't see their stories anymore."})
  }

  if (!currentStory) return null;

  return (
     <Dialog open={true} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent 
        className="p-0 m-0 bg-black/90 border-none max-w-full h-screen sm:max-w-md sm:h-[95vh] sm:rounded-lg flex items-center justify-center"
        onPointerDown={() => setIsPaused(true)}
        onPointerUp={() => setIsPaused(false)}
        onPointerLeave={() => setIsPaused(false)}
      >
        <DialogTitle className="sr-only">Story by {currentStory.user.username}</DialogTitle>
        <div className="relative w-full h-full rounded-lg overflow-hidden flex flex-col justify-between">
           <div className="absolute inset-0">
             <Image src={currentStory.imageUrl} alt={`Story by ${currentStory.user.username}`} fill className="object-contain" />
           </div>
          
          <div className="relative z-10 p-4 bg-gradient-to-b from-black/50 to-transparent">
            <div className="flex items-center gap-1 mb-2">
                {stories.map((_, index) => (
                    <div key={index} className="flex-1 h-1 bg-white/30 rounded-full overflow-hidden">
                        {index < currentStoryIndex && <div className="h-full bg-white rounded-full" />}
                        {index === currentStoryIndex && <Progress value={progress} className="h-1 bg-white/20 [&>div]:bg-white" />}
                    </div>
                ))}
            </div>
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <Avatar className="h-8 w-8">
                        <AvatarImage src={currentStory.user.avatarUrl} />
                        <AvatarFallback>{currentStory.user.username.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <p className="text-white text-sm font-bold">{currentStory.user.username}</p>
                    <p className="text-white/70 text-xs">{currentStory.createdAt}</p>
                </div>
                <div className="flex items-center">
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="text-white"><MoreVertical/></Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent>
                        <DropdownMenuItem onClick={handleMute}>
                          <VolumeX className="mr-2 h-4 w-4"/> Mute {currentStory.user.username}
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                    <Button variant="ghost" size="icon" onClick={onClose} className="text-white"><X className="h-5 w-5"/></Button>
                 </div>
            </div>
          </div>

          {/* Navigation controls */}
          <div className="absolute inset-y-0 left-0 w-1/3 z-0" onClick={handlePrevStory}></div>
          <div className="absolute inset-y-0 right-0 w-2/3 z-0" onClick={handleNextStory}></div>

          <div className="relative z-10 p-4 flex items-center gap-2 bg-gradient-to-t from-black/50 to-transparent">
              <Input 
                placeholder={`Reply to ${currentStory.user.username}...`}
                className="bg-black/30 border-white/50 text-white placeholder:text-white/70"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />
              <Button variant="ghost" size="icon" className="text-white" onClick={handleCommentSend} disabled={!comment.trim()}>
                <Send />
              </Button>
               <Button variant="ghost" size="icon" className="text-white" onClick={handleSaveStory}>
                <Save />
              </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}


interface StoryCircleProps {
  story?: Story;
  isCurrentUser?: boolean;
  currentUser?: FirebaseUser | null;
  onClick?: () => void;
}

const StoryCircle = ({ story, isCurrentUser, currentUser, onClick }: StoryCircleProps) => {
  const user = story?.user || (isCurrentUser ? currentUser : null);
  const userProfile = story?.user || (isCurrentUser ? useUser().userData : null);
  
  if (!user || !userProfile) return null;

  const hasStory = !isCurrentUser && story;

  return (
    <div className="flex flex-col items-center space-y-1.5 cursor-pointer group w-20" onClick={onClick}>
      <div 
        className={`
          relative rounded-full p-0.5
          ${hasStory ? 'bg-gradient-to-tr from-yellow-400 via-red-500 to-purple-500' : ''}
        `}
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
        {isCurrentUser ? 'Your Story' : userProfile.displayName}
      </p>
    </div>
  );
};


interface StoriesBarProps {
  stories: Story[];
  currentUser: FirebaseUser | null;
}

export const StoriesBar = ({ stories, currentUser }: StoriesBarProps) => {
  const [viewingStoryIndex, setViewingStoryIndex] = useState<number | null>(null);
  const router = useRouter();

  const handleStoryClick = (index: number) => {
    setViewingStoryIndex(index);
  };

  const handleCloseViewer = () => {
    setViewingStoryIndex(null);
  }
  
  const handleAddStoryClick = () => {
    router.push('/create/story');
  }

  return (
    <>
      <div className="w-full">
        <ScrollArea className="w-full whitespace-nowrap">
          <div className="flex w-max space-x-4 px-4">
            <StoryCircle isCurrentUser currentUser={currentUser} onClick={handleAddStoryClick} />
            {stories.map((story, index) => (
              <StoryCircle key={story.id} story={story} onClick={() => handleStoryClick(index)} />
            ))}
          </div>
          <ScrollBar orientation="horizontal" className="h-2" />
        </ScrollArea>
      </div>

      {viewingStoryIndex !== null && (
        <StoryViewer 
          stories={stories}
          initialStoryIndex={viewingStoryIndex}
          onClose={handleCloseViewer}
        />
      )}
    </>
  );
};
