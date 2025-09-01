
'use client';

import { useState, useEffect } from 'react';
import { collection, query, orderBy, onSnapshot, doc, getDoc, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useUser } from '@/hooks/use-user';
import type { Comment as CommentType, UserData } from '@/types';
import { Avatar, AvatarFallback, AvatarImage } from './ui/avatar';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Send, Heart, MessageSquare } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { addComment } from '@/lib/firebase-actions';
import { useToast } from '@/hooks/use-toast';
import { Skeleton } from './ui/skeleton';
import { ScrollArea } from './ui/scroll-area';

const Comment = ({ comment, postId }: { comment: CommentType, postId: string }) => {
    const [showReplyInput, setShowReplyInput] = useState(false);

    return (
        <div className="flex flex-col space-y-2">
            <div className="flex items-start space-x-3">
                <Avatar className="h-8 w-8">
                    <AvatarImage src={comment.author?.photoURL || undefined} />
                    <AvatarFallback>{comment.author?.username?.[0].toUpperCase()}</AvatarFallback>
                </Avatar>
                <div className="flex-1">
                    <p className="text-sm">
                        <span className="font-bold">{comment.author?.username}</span>
                        <span className="ml-2">{comment.text}</span>
                    </p>
                    <div className="flex items-center space-x-3 text-xs text-muted-foreground mt-1">
                        <span>{comment.createdAt ? formatDistanceToNow(comment.createdAt.toDate()) : ''}</span>
                        <button className="font-semibold">Like</button>
                        <button onClick={() => setShowReplyInput(!showReplyInput)} className="font-semibold">Reply</button>
                    </div>
                </div>
                <Button variant="ghost" size="icon" className="h-6 w-6">
                    <Heart className="h-4 w-4" />
                </Button>
            </div>
            
            {showReplyInput && (
                <div className="pl-11">
                    <CommentInput postId={postId} parentId={comment.id} onCommentPosted={() => setShowReplyInput(false)} />
                </div>
            )}
        </div>
    );
};

const CommentInput = ({ postId, parentId = null, onCommentPosted }: { postId: string, parentId?: string | null, onCommentPosted?: () => void }) => {
    const { user, userData } = useUser();
    const [commentText, setCommentText] = useState('');
    const [isPosting, setIsPosting] = useState(false);
    const { toast } = useToast();

    const handlePostComment = async () => {
        if (!user || !commentText.trim()) return;
        setIsPosting(true);
        try {
            const postRef = doc(db, 'posts', postId);
            const postSnap = await getDoc(postRef);
            if (!postSnap.exists()) throw new Error("Post not found");

            const postAuthorId = postSnap.data().authorId;

            await addComment(postId, user.uid, commentText, postAuthorId, parentId);
            setCommentText('');
            toast({ title: "Comment posted!" });
            if (onCommentPosted) onCommentPosted();
        } catch (error) {
            console.error(error);
            toast({ title: 'Failed to post comment', variant: 'destructive' });
        } finally {
            setIsPosting(false);
        }
    };

    return (
        <div className="flex items-center space-x-2">
            <Avatar className="h-8 w-8">
                <AvatarImage src={userData?.photoURL || undefined} />
                <AvatarFallback>{userData?.username?.[0].toUpperCase()}</AvatarFallback>
            </Avatar>
            <Input
                placeholder="Add a comment..."
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handlePostComment()}
            />
            <Button size="icon" onClick={handlePostComment} disabled={isPosting || !commentText.trim()}>
                <Send className="h-4 w-4" />
            </Button>
        </div>
    );
}


const CommentSkeleton = () => (
    <div className="flex items-start space-x-3">
        <Skeleton className="h-8 w-8 rounded-full" />
        <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
        </div>
    </div>
)


export const CommentSection = ({ postId }: { postId: string }) => {
    const { getUser } = useUser();
    const [comments, setComments] = useState<CommentType[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const q = query(collection(db, 'posts', postId, 'comments'), where('parentId', '==', null));
        
        const unsubscribe = onSnapshot(q, async (querySnapshot) => {
            setLoading(true);
            let commentsData = await Promise.all(
                querySnapshot.docs.map(async (docSnap) => {
                    const data = docSnap.data();
                    // Fetch user data using the optimized hook
                    const authorData = await getUser(data.authorId);
                    return {
                        id: docSnap.id,
                        ...data,
                        author: authorData,
                    } as CommentType;
                })
            );
            // Sort comments by creation date client-side
            commentsData.sort((a, b) => (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0));
            setComments(commentsData);
            setLoading(false);
        });

        return () => unsubscribe();
    }, [postId, getUser]);

    return (
        <div className="flex flex-col h-full pt-4">
            <h3 className="font-bold px-4">Comments</h3>
            <ScrollArea className="flex-1 my-4 px-4">
                <div className="space-y-4">
                    {loading && (
                        <>
                            <CommentSkeleton />
                            <CommentSkeleton />
                        </>
                    )}
                    {!loading && comments.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">No comments yet. Be the first to comment!</p>}
                    {!loading && comments.map(comment => <Comment key={comment.id} comment={comment} postId={postId} />)}
                </div>
            </ScrollArea>
            <div className="px-4 py-2 border-t bg-background">
                <CommentInput postId={postId} />
            </div>
        </div>
    );
};
