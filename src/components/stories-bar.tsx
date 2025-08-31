
'use client';

import type { Story, User } from '@/types';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { PlusCircle, X } from 'lucide-react';
import { ScrollArea, ScrollBar } from './ui/scroll-area';
import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogTitle } from './ui/dialog';
import Image from 'next/image';
import { Progress } from './ui/progress';

interface StoryViewerProps {
  stories: Story[];
  initialStoryIndex: number;
  onClose: () => void;
}

const StoryViewer = ({ stories, initialStoryIndex, onClose }: StoryViewerProps) => {
  const [currentStoryIndex, setCurrentStoryIndex] = useState(initialStoryIndex);
  const [progress, setProgress] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    setProgress(0); // Reset progress when story changes
    
    if (isPaused) return;

    const timer = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) {
          handleNextStory();
          return 0;
        }
        return prev + 2; // ~5 seconds per story
      });
    }, 100);

    return () => clearInterval(timer);
  }, [currentStoryIndex, isPaused]);

  const handleNextStory = () => {
    if (currentStoryIndex < stories.length - 1) {
      setCurrentStoryIndex(prev => prev + 1);
    } else {
      onClose(); // Close when last story finishes
    }
  };

  const handlePrevStory = () => {
    if (currentStoryIndex > 0) {
      setCurrentStoryIndex(prev => prev - 1);
    }
  };
  
  const currentStory = stories[currentStoryIndex];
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
        <div className="relative w-full h-full rounded-lg overflow-hidden">
           <Image src={currentStory.imageUrl} alt={`Story by ${currentStory.user.username}`} fill className="object-contain" />
          
          <div className="absolute top-0 left-0 right-0 p-4 bg-gradient-to-b from-black/50 to-transparent">
            <div className="flex items-center gap-1 mb-2">
                <Progress value={progress} className="h-1 bg-white/20 [&>div]:bg-white" />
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
                 <button onClick={onClose} className="text-white p-2 z-20">
                    <X className="h-5 w-5"/>
                 </button>
            </div>
          </div>

          {/* Navigation controls */}
          <div className="absolute inset-y-0 left-0 w-1/3 z-10" onClick={handlePrevStory}></div>
          <div className="absolute inset-y-0 right-0 w-2/3 z-10" onClick={handleNextStory}></div>
        </div>
      </DialogContent>
    </Dialog>
  )
}


interface StoryCircleProps {
  story?: Story;
  isCurrentUser?: boolean;
  currentUser?: User;
  onClick?: () => void;
}

const StoryCircle = ({ story, isCurrentUser, currentUser, onClick }: StoryCircleProps) => {
  const user = story?.user || currentUser;
  if (!user) return null;

  const hasStory = !isCurrentUser && story;

  return (
    <div className="flex flex-col items-center space-y-2 cursor-pointer group w-24 sm:w-28" onClick={onClick}>
      <div 
        className={`
          relative rounded-full p-1
          ${hasStory ? 'bg-gradient-to-tr from-primary to-accent' : ''}
        `}
      >
        <div className="p-0.5 bg-background rounded-full">
            <Avatar className="h-18 w-18 sm:h-20 sm:w-20 transition-transform group-hover:scale-95 duration-300">
                <AvatarImage src={user.avatarUrl} alt={user.username} data-ai-hint="portrait person" />
                <AvatarFallback>{user.username.charAt(0).toUpperCase()}</AvatarFallback>
            </Avatar>
        </div>
        {isCurrentUser && (
            <div className="absolute bottom-1 right-1 bg-background rounded-full p-0.5">
                <PlusCircle className="h-6 w-6 text-primary" />
            </div>
        )}
      </div>
      <p className="text-sm font-medium truncate w-full text-center">
        {isCurrentUser ? 'Your Story' : user.username}
      </p>
    </div>
  );
};


interface StoriesBarProps {
  stories: Story[];
  currentUser: User;
}

export const StoriesBar = ({ stories, currentUser }: StoriesBarProps) => {
  const [viewingStoryIndex, setViewingStoryIndex] = useState<number | null>(null);

  const handleStoryClick = (index: number) => {
    setViewingStoryIndex(index);
  };

  const handleCloseViewer = () => {
    setViewingStoryIndex(null);
  }

  return (
    <>
      <div className="w-full py-2 sm:py-4 border-b border-border/50 bg-background/50 sm:rounded-lg">
        <ScrollArea className="w-full whitespace-nowrap">
          <div className="flex w-max space-x-4 px-4">
            <StoryCircle isCurrentUser currentUser={currentUser} onClick={() => alert('Add to your story')} />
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
