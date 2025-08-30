
'use client';

import { useState, useEffect } from 'react';
import { db } from '@/lib/firebase';
import { collection, getDocs, doc, getDoc } from 'firebase/firestore';
import type { UserData } from '@/types';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from './ui/dialog';
import { ScrollArea } from './ui/scroll-area';
import { UserCard } from './user-card';
import { Skeleton } from './ui/skeleton';

interface UserListDialogProps {
    userId: string;
    type: 'followers' | 'following';
    onClose: () => void;
}

const UserListSkeleton = () => (
    <div className="space-y-4 p-4">
        {[...Array(5)].map((_, i) => <Skeleton key={i} className="w-full h-20 rounded-lg" />)}
    </div>
);

export function UserListDialog({ userId, type, onClose }: UserListDialogProps) {
    const [users, setUsers] = useState<UserData[]>([]);
    const [loading, setLoading] = useState(true);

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
                    setUsers(usersData);
                } else {
                    setUsers([]);
                }
            } catch (error) {
                console.error(`Error fetching ${type}:`, error);
                setUsers([]);
            } finally {
                setLoading(false);
            }
        };

        fetchUsers();
    }, [userId, type]);
    
    return (
        <Dialog open={true} onOpenChange={(isOpen) => !isOpen && onClose()}>
            <DialogContent className="max-w-md">
                <DialogHeader>
                    <DialogTitle className="capitalize">{type}</DialogTitle>
                </DialogHeader>
                <ScrollArea className="h-80 pr-6 -mr-6">
                    <div className="space-y-3">
                        {loading && <UserListSkeleton />}
                        {!loading && users.length === 0 && (
                            <p className="text-center text-muted-foreground py-8">No users to show.</p>
                        )}
                        {!loading && users.map(user => (
                            <UserCard key={user.uid} user={user} onClick={onClose} className="border-none shadow-none p-2" />
                        ))}
                    </div>
                </ScrollArea>
            </DialogContent>
        </Dialog>
    );
}

    