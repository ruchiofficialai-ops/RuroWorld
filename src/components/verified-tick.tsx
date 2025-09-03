

import { CheckCircle2, Heart, ShieldAlert, Star, Store } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { UserData, Post } from '@/types';

type Verifiable = Partial<Pick<UserData, 'isOwner' | 'isVerified' | 'isPremium' | 'isSeller'>> | Partial<Pick<Post, 'isOwner' | 'isVerified'>>;


interface VerifiedTickProps {
    user: Verifiable;
    className?: string;
}

export function VerifiedTick({ user, className }: VerifiedTickProps) {
    if (user.isOwner) {
        return (
            <span className={cn("inline-flex items-center gap-1", className)}>
                <span className="golden-tick-container">
                    <CheckCircle2
                        className="h-5 w-5 text-yellow-500 fill-yellow-300 golden-tick-icon"
                        aria-label="Owner"
                    />
                </span>
                 {user.isVerified && (
                     <CheckCircle2 
                        className="h-4 w-4 text-sky-500 fill-sky-200" 
                        aria-label="Verified"
                    />
                 )}
                 {user.isSeller && (
                     <Store 
                        className="h-4 w-4 text-indigo-500 fill-indigo-300"
                        aria-label="Verified Seller"
                     />
                 )}
                 {user.isPremium && (
                     <Star 
                        className="h-4 w-4 text-pink-500 fill-pink-300"
                        aria-label="Premium Member"
                     />
                 )}
            </span>
        );
    }
    
    return (
        <span className={cn("inline-flex items-center gap-1.5", className)}>
            {user.isVerified && (
                <CheckCircle2 
                    className="h-4 w-4 text-sky-500 fill-sky-200" 
                    aria-label="Verified"
                />
            )}
             {user.isSeller && (
                <Store 
                    className="h-4 w-4 text-indigo-500 fill-indigo-300"
                    aria-label="Verified Seller"
                />
            )}
            {user.isPremium && (
                 <Star 
                    className="h-4 w-4 text-pink-500 fill-pink-300"
                    aria-label="Premium Member"
                 />
            )}
        </span>
    )
}

export function GoldenTickGrantIcon({className}: {className?: string}) {
    return <Heart className={cn("mr-2 h-4 w-4 text-yellow-500", className)} aria-label="Grant Golden Tick" />;
}

export function GoldenTickRevokeIcon({className}: {className?: string}) {
    return <ShieldAlert className={cn("mr-2 h-4 w-4", className)} aria-label="Revoke Golden Tick" />;
}
