

'use client';

import React, { useState, useEffect, memo } from "react";
import { useUser } from "@/hooks/use-user";
import { getNewUsers } from "@/lib/firebase-actions";
import { UserData } from "@/types";
import { Card, CardContent } from "@/components/ui/card";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import Link from "next/link";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { UserPlus } from "lucide-react";

const SuggestedUsersSkeleton = () => (
  <div className="flex space-x-4 p-1">
    {[...Array(5)].map((_, i) => (
      <div key={i} className="min-w-[150px] space-y-2">
        <Skeleton className="w-full h-24 rounded-lg" />
      </div>
    ))}
  </div>
);

const SuggestedUsersComponent = () => {
    const { user } = useUser();
    const [suggestedUsers, setSuggestedUsers] = useState<UserData[]>([]);
    const [loadingSuggestions, setLoadingSuggestions] = useState(true);

    useEffect(() => {
        const fetchSuggestions = async () => {
            if (!user) return;
            setLoadingSuggestions(true);
            const users = await getNewUsers(user.uid);
            setSuggestedUsers(users);
            setLoadingSuggestions(false);
        };
        fetchSuggestions();
    }, [user]);

    if (loadingSuggestions) return <SuggestedUsersSkeleton />;
    if (suggestedUsers.length === 0) return null;

    return (
        <Card className="my-6 glass-card border-none shadow-lg">
            <CardContent className="p-4">
                <h3 className="font-bold text-lg mb-2">Suggested for you</h3>
                <ScrollArea>
                    <div className="flex space-x-4 pb-4">
                        {suggestedUsers.map(user => (
                            <Link href={`/profile/${user.uid}`} key={user.uid} prefetch={true}>
                                <Card className="w-32 text-center p-4 flex flex-col items-center gap-2 hover:shadow-primary/10 transition-shadow">
                                     <Avatar className="h-16 w-16">
                                        <AvatarImage src={user.photoURL || undefined} alt={user.username} />
                                        <AvatarFallback>{user.username.charAt(0).toUpperCase()}</AvatarFallback>
                                    </Avatar>
                                    <p className="text-sm font-semibold truncate w-full">{user.username}</p>
                                    <Button size="sm" variant="outline" className="w-full">
                                        <UserPlus className="h-4 w-4 mr-1" /> Follow
                                    </Button>
                                </Card>
                            </Link>
                        ))}
                    </div>
                    <ScrollBar orientation="horizontal" />
                </ScrollArea>
            </CardContent>
        </Card>
    );
};

export const SuggestedUsers = memo(SuggestedUsersComponent);
