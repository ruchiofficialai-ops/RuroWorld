
import { CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { UserData } from '@/types';

interface VerifiedTickProps {
    user: Pick<UserData, 'isOwner' | 'isVerified'>;
    className?: string;
}

export function VerifiedTick({ user, className }: VerifiedTickProps) {
    if (user.isOwner) {
        return (
            <CheckCircle2 
                className={cn("h-4 w-4 text-yellow-400 fill-yellow-200", className)} 
                aria-label="Owner"
            />
        );
    }
    
    if (user.isVerified) {
        return (
            <CheckCircle2 
                className={cn("h-4 w-4 text-sky-500 fill-sky-200", className)} 
                aria-label="Verified"
            />
        );
    }

    return null;
}
