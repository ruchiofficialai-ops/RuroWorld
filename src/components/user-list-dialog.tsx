
'use client';

import { useState, useEffect } from 'react';
import { db } from '@/lib/firebase';
import { collection, getDocs, doc, getDoc, query, where } from 'firebase/firestore';
import type { UserData } from '@/types';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog';
import { ScrollArea } from './ui/scroll-area';
import { UserCard } from './user-card';
import { Skeleton } from './ui/skeleton';
import { Input } from './ui/input';
import { Search } from 'lucide-react';
import { useUser } from '@/hooks/use-user';
import { Button } from './ui/button';
import { followUser, unfollowUser } from '@/lib/firebase-actions';
import { useToast } from '@/hooks/use-toast';

interface UserListDialogProps {
    userId: string;
    type: 'followers' | 'following';
    onClose: () => void;
}

const UserListSkeleton = () => (
    <div className="space-y-4 p-1">
        {[...Array(5)].map((_, i) => <Skeleton key={i} className="w-full h-16 rounded-lg" />)}
    </div>
);

export function UserListDialog({ userId, type, onClose }: UserListDialogProps) {
    const { user: currentUser } = useUser();
    const { toast } = useToast();
    
    const [allUsers, setAllUsers] = useState<UserData[]>([]);
    const [filteredUsers, setFilteredUsers] = useState<UserData[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [followingSet, setFollowingSet] = useState<Set<string>>(new Set());

    useEffect(() => {
        const fetchUsersAndFollowingStatus = async () => {
            setLoading(true);
            try {
                // Fetch the list of followers/following
                const listPath = `users/${userId}/${type}`;
                const listSnapshot = await getDocs(collection(db, listPath));
                const userIds = listSnapshot.docs.map(doc => doc.id);

                if (userIds.length > 0) {
                    const userPromises = userIds.map(id => getDoc(doc(db, 'users', id)));
                    const userDocs = await Promise.all(userPromises);
                    const usersData = userDocs
                        .filter(doc => doc.exists())
                        .map(doc => doc.data() as UserData);
                    setAllUsers(usersData);
                    setFilteredUsers(usersData);
                } else {
                    setAllUsers([]);
                    setFilteredUsers([]);
                }

                // Fetch the current user's following list to determine button states
                if (currentUser) {
                    const followingPath = `users/${currentUser.uid}/following`;
                    const followingSnapshot = await getDocs(collection(db, followingPath));
                    const currentlyFollowingIds = new Set(followingSnapshot.docs.map(d => d.id));
                    setFollowingSet(currentlyFollowingIds);
                }

            } catch (error) {
                console.error(`Error fetching ${type}:`, error);
                setAllUsers([]);
                setFilteredUsers([]);
            } finally {
                setLoading(false);
            }
        };

        fetchUsersAndFollowingStatus();
    }, [userId, type, currentUser]);

    useEffect(() => {
        const lowercasedQuery = searchQuery.toLowerCase();
        const filtered = allUsers.filter(user => 
            user.username.toLowerCase().includes(lowercasedQuery) ||
            (user.displayName && user.displayName.toLowerCase().includes(lowercasedQuery))
        );
        setFilteredUsers(filtered);
    }, [searchQuery, allUsers]);
    
    const handleFollowToggle = async (targetUser: UserData) => {
        if (!currentUser) {
            toast({ title: "Please login to follow users.", variant: "destructive" });
            return;
        }

        const isFollowing = followingSet.has(targetUser.uid);
        
        // Optimistic UI update
        const newFollowingSet = new Set(followingSet);
        if (isFollowing) {
            newFollowingSet.delete(targetUser.uid);
        } else {
            newFollowingSet.add(targetUser.uid);
        }
        setFollowingSet(newFollowingSet);

        try {
            if (isFollowing) {
                await unfollowUser(currentUser.uid, targetUser.uid);
            } else {
                await followUser(currentUser.uid, targetUser.uid, targetUser.isPrivate || false);
            }
        } catch (error) {
            toast({ title: "Action failed", description: "Please try again.", variant: "destructive"});
            // Revert optimistic update on error
            setFollowingSet(followingSet);
        }
    };


    return (
        <Dialog open={true} onOpenChange={(isOpen) => !isOpen && onClose()}>
            <DialogContent className="max-w-md glass-card border-none">
                <DialogHeader>
                    <DialogTitle className="capitalize">{type}</DialogTitle>
                </DialogHeader>
                <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder={`Search in ${type}...`}
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-10"
                    />
                </div>
                <ScrollArea className="h-80 pr-4 -mr-4">
                    <div className="space-y-2">
                        {loading && <UserListSkeleton />}
                        {!loading && filteredUsers.length === 0 && (
                            <p className="text-center text-muted-foreground py-8">
                                {searchQuery ? 'No users found.' : 'No users to show.'}
                            </p>
                        )}
                        {!loading && filteredUsers.map(user => (
                             <div key={user.uid} className="flex items-center gap-2 p-1 rounded-lg">
                                <UserCard user={user} className="border-none shadow-none p-2 flex-1" onClick={onClose} />
                                {currentUser && currentUser.uid !== user.uid && (
                                    <Button
                                        size="sm"
                                        variant={followingSet.has(user.uid) ? 'secondary' : 'default'}
                                        onClick={() => handleFollowToggle(user)}
                                    >
                                        {followingSet.has(user.uid) ? 'Following' : 'Follow'}
                                    </Button>
                                )}
                            </div>
                        ))}
                    </div>
                </ScrollArea>
            </DialogContent>
        </Dialog>
    );
}
