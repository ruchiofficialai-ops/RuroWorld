

import Link from 'next/link';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card } from '@/components/ui/card';
import type { UserData } from '@/types';
import { cn } from '@/lib/utils';
import { VerifiedTick } from './verified-tick';
import React from 'react';

const MemoizedUserCard = ({ user, className, onClick }: { user: UserData, className?: string, onClick?: (e: React.MouseEvent<HTMLDivElement>) => void }) => {
  const content = (
      <Card className={cn("p-4 hover:bg-muted/50 transition-colors cursor-pointer", className)}>
        <div className="flex items-center gap-4">
          <Avatar className="h-12 w-12">
            <AvatarImage src={user.photoURL || undefined} alt={user.username} />
            <AvatarFallback>{user.username?.charAt(0).toUpperCase()}</AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <div className="flex items-center gap-1.5">
                <p className="font-bold">{user.username}</p>
                <VerifiedTick user={user} />
            </div>
            <p className="text-sm text-muted-foreground">{user.displayName}</p>
          </div>
        </div>
      </Card>
  )

  if (onClick) {
    return <div onClick={onClick}>{content}</div>
  }
  
  return (
    <Link href={`/profile/${user.uid}`} prefetch={true}>
      {content}
    </Link>
  );
}

export const UserCard = React.memo(MemoizedUserCard);
