

import { CheckCircle2, Heart, ShieldAlert } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { UserData, Post } from '@/types';

type Verifiable = Pick<UserData, 'isOwner' | 'isVerified'> | Pick<Post, 'isOwner' | 'isVerified'>;

interface VerifiedTickProps {
    user: Verifiable;
    className?: string;
}

export function VerifiedTick({ user, className }: VerifiedTickProps) {
    if (user.isOwner) {
        return (
            <span className={cn("golden-tick-container", className)}>
                 <div className="relative flex items-center justify-center w-5 h-5">
                    <Heart
                        className="h-[14px] w-[14px] text-yellow-500 fill-yellow-400 absolute heart-icon"
                        style={{ transform: 'rotate(-15deg) translateX(-1px) translateY(1px)', animationDelay: '0s' }}
                        aria-label="Owner"
                    />
                     <Heart
                        className="h-[14px] w-[14px] text-yellow-500 fill-yellow-400 absolute heart-icon"
                        style={{ transform: 'rotate(15deg) translateX(1px) translateY(1px)', animationDelay: '-1.25s' }}
                        aria-label="Owner"
                    />
                </div>
            </span>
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

export function GoldenTickGrantIcon({className}: {className?: string}) {
    return <Heart className={cn("mr-2 h-4 w-4 text-yellow-500", className)} aria-label="Grant Golden Tick" />;
}

export function GoldenTickRevokeIcon({className}: {className?: string}) {
    return <ShieldAlert className={cn("mr-2 h-4 w-4", className)} aria-label="Revoke Golden Tick" />;
}

