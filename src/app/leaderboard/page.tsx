
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getTopUsers } from '@/lib/firebase-actions';
import type { UserData } from '@/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Crown, Trophy } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { VerifiedTick } from '@/components/verified-tick';
import Link from 'next/link';

const LeaderboardSkeleton = () => (
    <div className="space-y-4">
        {[...Array(10)].map((_, i) => (
            <div key={i} className="flex items-center gap-4 p-2">
                <Skeleton className="h-6 w-6" />
                <Skeleton className="h-12 w-12 rounded-full" />
                <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-1/2" />
                    <Skeleton className="h-3 w-1/4" />
                </div>
            </div>
        ))}
    </div>
);

const LeaderboardRow = ({ user, rank }: { user: UserData, rank: number }) => {
    let RankIcon = Trophy;
    let rankColor = "text-muted-foreground";

    if (rank === 1) {
        RankIcon = Crown;
        rankColor = "text-yellow-500";
    } else if (rank === 2) {
        rankColor = "text-gray-400";
    } else if (rank === 3) {
        rankColor = "text-orange-400";
    }

    return (
        <Link href={`/profile/${user.uid}`} className="block">
            <Card className="hover:bg-muted/50 transition-colors cursor-pointer">
                <CardContent className="p-3 flex items-center gap-4">
                    <div className={`w-8 text-center flex-shrink-0 ${rankColor}`}>
                        <RankIcon className="h-6 w-6 mx-auto" />
                        <span className="font-bold text-sm">{rank}</span>
                    </div>
                    <Avatar className="h-14 w-14 border-2 border-primary">
                        <AvatarImage src={user.photoURL || undefined} />
                        <AvatarFallback>{user.username.charAt(0).toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 overflow-hidden">
                        <div className="flex items-center gap-1.5">
                            <p className="font-bold truncate">{user.username}</p>
                            <VerifiedTick user={user} />
                        </div>
                        <p className="text-sm text-muted-foreground">{user.followersCount.toLocaleString()} followers</p>
                    </div>
                </CardContent>
            </Card>
        </Link>
    );
};

export default function LeaderboardPage() {
    const router = useRouter();
    const [topUsers, setTopUsers] = useState<UserData[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        setLoading(true);
        getTopUsers()
            .then(users => {
                setTopUsers(users);
            })
            .catch(err => {
                console.error("Failed to load top users:", err);
            })
            .finally(() => setLoading(false));
    }, []);

    return (
        <main className="container mx-auto max-w-2xl p-4 sm:p-6">
            <Card className="glass-card border-none shadow-lg">
                <CardHeader>
                    <div className="flex items-center gap-4 mb-2">
                        <Button variant="ghost" size="icon" onClick={() => router.back()}>
                            <ArrowLeft />
                        </Button>
                        <CardTitle className="text-2xl sm:text-3xl flex items-center gap-2">
                            <Trophy className="h-7 w-7 text-primary" /> Top Creators
                        </CardTitle>
                    </div>
                    <CardDescription className="ml-14">
                        Meet the most followed creators on RuroWorld.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    {loading ? (
                        <LeaderboardSkeleton />
                    ) : (
                        <div className="space-y-3">
                            {topUsers.map((user, index) => (
                                <LeaderboardRow key={user.uid} user={user} rank={index + 1} />
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>
        </main>
    );
}
