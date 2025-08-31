

import { CheckCircle2, ShieldAlert, ShieldCheck } from 'lucide-react';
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
            <span className="golden-tick-container">
                <CheckCircle2 
                    className={cn("h-5 w-5 text-yellow-400 fill-yellow-200", className)} 
                    aria-label="Owner"
                />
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
    return <ShieldCheck className={cn("mr-2 h-4 w-4", className)} aria-label="Grant Golden Tick" />;
}

export function GoldenTickRevokeIcon({className}: {className?: string}) {
    return <ShieldAlert className={cn("mr-2 h-4 w-4", className)} aria-label="Revoke Golden Tick" />;
}
