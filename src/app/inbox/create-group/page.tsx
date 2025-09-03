
'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useUser } from '@/hooks/use-user';
import { getFollowers, sendMessage } from '@/lib/firebase-actions';
import type { UserData } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Loader2, Users } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { UserCard } from '@/components/user-card';
import { Skeleton } from '@/components/ui/skeleton';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import { collection, doc } from 'firebase/firestore';
import { db } from '@/lib/firebase';

const UserListSkeleton = () => (
    <div className="space-y-4">
        {[...Array(5)].map((_, i) => (
            <div key={i} className="flex items-center gap-4 p-2">
                <Skeleton className="h-12 w-12 rounded-full" />
                <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-1/2" />
                    <Skeleton className="h-3 w-3/4" />
                </div>
                <Skeleton className="h-6 w-6 rounded-sm" />
            </div>
        ))}
    </div>
);

export default function CreateGroupPage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { user: currentUser, userData: currentUserData } = useUser();
    const { toast } = useToast();
    
    const [followers, setFollowers] = useState<UserData[]>([]);
    const [selectedUsers, setSelectedUsers] = useState<string[]>([]);
    const [groupName, setGroupName] = useState('');
    const [loading, setLoading] = useState(true);
    const [isCreating, setIsCreating] = useState(false);

    useEffect(() => {
        const source = searchParams.get('source');
        if (source === 'dare') {
            setGroupName('Dare Game');
        }
    }, [searchParams]);

    useEffect(() => {
        if (!currentUser) return;
        setLoading(true);
        getFollowers(currentUser.uid)
            .then(setFollowers)
            .finally(() => setLoading(false));
    }, [currentUser]);

    const handleToggleUser = (uid: string) => {
        setSelectedUsers(prev =>
            prev.includes(uid) ? prev.filter(id => id !== uid) : [...prev, uid]
        );
    };

    const handleCreateGroup = async () => {
        if (!currentUser || !currentUserData || selectedUsers.length < 1 || !groupName.trim()) {
            toast({
                title: "Invalid Details",
                description: "Please select at least one member and provide a group name.",
                variant: "destructive"
            });
            return;
        }

        setIsCreating(true);
        try {
            const participantIds = [currentUser.uid, ...selectedUsers];
            const newChatRef = doc(collection(db, 'chats')); // Generate a new chat ID
            const chatId = newChatRef.id;

            await sendMessage({
                chatId,
                senderId: currentUser.uid,
                participantIds,
                text: `${currentUserData.displayName || currentUserData.username} created the group "${groupName}"`,
                isGroupChat: true,
                isSystemMessage: true,
                groupName,
            });

            toast({
                title: "Group Created!",
                description: `You can now chat with your new group.`
            });
            
            if(groupName === 'Dare Game') {
                router.push(`/secret-dare?chatId=${chatId}`);
            } else {
                router.push(`/chat/${chatId}`);
            }

        } catch (error) {
            console.error("Failed to create group: ", error);
            toast({ title: "Failed to create group", variant: "destructive" });
        } finally {
            setIsCreating(false);
        }
    };

    return (
        <main className="container mx-auto max-w-2xl p-4">
            <Card className="glass-card border-none shadow-lg">
                <CardHeader>
                    <div className="flex items-center gap-4 mb-2">
                        <Button variant="ghost" size="icon" onClick={() => router.back()}>
                            <ArrowLeft />
                        </Button>
                        <CardTitle>Create New Group</CardTitle>
                    </div>
                    <CardDescription className="ml-14">
                        Select members and give your group a name.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="space-y-2">
                        <Input
                            placeholder="Group Name"
                            value={groupName}
                            onChange={(e) => setGroupName(e.target.value)}
                        />
                    </div>
                    
                    <h3 className="font-semibold">Select Members (Followers)</h3>
                    <ScrollArea className="h-64 border rounded-lg">
                        {loading ? (
                            <UserListSkeleton />
                        ) : followers.length > 0 ? (
                            followers.map(follower => (
                                <div
                                    key={follower.uid}
                                    onClick={() => handleToggleUser(follower.uid)}
                                    className="flex items-center gap-4 p-2 cursor-pointer hover:bg-muted/50"
                                >
                                    <UserCard user={follower} className="flex-1 border-none shadow-none !p-0" />
                                    <Checkbox
                                        checked={selectedUsers.includes(follower.uid)}
                                        onCheckedChange={() => handleToggleUser(follower.uid)}
                                    />
                                </div>
                            ))
                        ) : (
                            <p className="text-center text-muted-foreground p-8">You have no followers to add.</p>
                        )}
                    </ScrollArea>

                    <Button
                        onClick={handleCreateGroup}
                        disabled={isCreating || selectedUsers.length < 1 || !groupName.trim()}
                        className="w-full"
                    >
                        {isCreating ? <Loader2 className="animate-spin" /> : <Users className="mr-2 h-4 w-4" />}
                        Create Group ({selectedUsers.length} members)
                    </Button>
                </CardContent>
            </Card>
        </main>
    );
}
