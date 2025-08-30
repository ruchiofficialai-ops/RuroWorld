
import Link from 'next/link';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card } from '@/components/ui/card';
import type { UserData } from '@/types';

export function UserCard({ user }: { user: UserData }) {
  return (
    <Link href={`/profile/${user.uid}`}>
      <Card className="p-4 hover:bg-muted/50 transition-colors cursor-pointer">
        <div className="flex items-center gap-4">
          <Avatar className="h-12 w-12">
            <AvatarImage src={user.photoURL || undefined} alt={user.username} />
            <AvatarFallback>{user.username.charAt(0).toUpperCase()}</AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <p className="font-bold">{user.username}</p>
            <p className="text-sm text-muted-foreground">{user.displayName}</p>
          </div>
        </div>
      </Card>
    </Link>
  );
}

    