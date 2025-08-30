'use client';

import type { Story, User } from '@/types';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { PlusCircle } from 'lucide-react';
import { ScrollArea, ScrollBar } from './ui/scroll-area';

interface StoryCircleProps {
  story?: Story;
  isCurrentUser?: boolean;
  currentUser?: User;
  onClick?: () => void;
}

const StoryCircle = ({ story, isCurrentUser, currentUser, onClick }: StoryCircleProps) => {
  const user = story?.user || currentUser;

  if (!user) return null;

  return (
    <div className="flex flex-col items-center space-y-1.5 cursor-pointer group w-16 sm:w-20" onClick={onClick}>
      <div className="relative">
        <Avatar className="h-14 w-14 sm:h-16 sm:w-16 border-2 border-transparent group-hover:border-primary transition-all duration-300">
          <AvatarImage src={user.avatarUrl} alt={user.username} data-ai-hint="portrait person" />
          <AvatarFallback>{user.username.charAt(0).toUpperCase()}</AvatarFallback>
        </Avatar>
        {isCurrentUser && (
          <div className="absolute bottom-0 right-0 bg-background rounded-full">
            <PlusCircle className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
          </div>
        )}
        {!isCurrentUser && story && (
            <div className="absolute inset-0 rounded-full ring-2 ring-offset-2 ring-offset-background ring-accent group-hover:ring-primary transition-all duration-300" />
        )}
      </div>
      <p className="text-xs font-medium truncate w-full text-center">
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
  return (
    <div className="w-full py-2 sm:py-4 border-b border-border/50 glass-card sm:rounded-lg">
      <ScrollArea className="w-full whitespace-nowrap">
        <div className="flex w-max space-x-4 px-4">
          <StoryCircle isCurrentUser currentUser={currentUser} onClick={() => alert('Add to your story')} />
          {stories.map((story) => (
            <StoryCircle key={story.id} story={story} onClick={() => alert(`Viewing ${story.user.username}'s story`)} />
          ))}
        </div>
        <ScrollBar orientation="horizontal" className="h-2" />
      </ScrollArea>
    </div>
  );
};
