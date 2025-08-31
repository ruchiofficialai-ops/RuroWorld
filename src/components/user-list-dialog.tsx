
'use client';

import { useState, useEffect } from 'react';
import { db } from '@/lib/firebase';
import { collection, getDocs, doc, getDoc } from 'firebase/firestore';
import type { UserData } from '@/types';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog';
import { ScrollArea } from './ui/scroll-area';
import { UserCard } from './user-card';
import { Skeleton } from './ui/skeleton';
import { Input } from './ui/input';
import { Search } from 'lucide-react';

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
    const [allUsers, setAllUsers] = useState<UserData[]>([]);
    const [filteredUsers, setFilteredUsers] = useState<UserData[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');

    useEffect(() => {
        const fetchUsers = async () => {
            setLoading(true);
            try {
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
            } catch (error) {
                console.error(`Error fetching ${type}:`, error);
                setAllUsers([]);
                setFilteredUsers([]);
            } finally {
                setLoading(false);
            }
        };

        fetchUsers();
    }, [userId, type]);

    useEffect(() => {
        const lowercasedQuery = searchQuery.toLowerCase();
        const filtered = allUsers.filter(user => 
            user.username.toLowerCase().includes(lowercasedQuery) ||
            (user.displayName && user.displayName.toLowerCase().includes(lowercasedQuery))
        );
        setFilteredUsers(filtered);
    }, [searchQuery, allUsers]);
    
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
                            <div key={user.uid} onClick={onClose}>
                                <UserCard user={user} className="border-none shadow-none p-2" />
                            </div>
                        ))}
                    </div>
                </ScrollArea>
            </DialogContent>
        </Dialog>
    );
}
