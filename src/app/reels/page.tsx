
'use client';

import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { collection, query, where, orderBy, getDocs, limit, startAfter, doc, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Post, AppNotification, UserData, Episode } from '@/types';
import { Heart, MessageCircle, Send, MoreVertical, Music, Play, Pause, Volume2, VolumeX, ArrowLeft, Users, User, Video, Repeat, Flag, Save, UserPlus, UserCheck } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useInView } from 'react-intersection-observer';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useUser } from '@/hooks/use-user';
import { getFollowing, likePost, unlikePost, downloadFileWithWatermark, followUser, unfollowUser } from '@/lib/firebase-actions';
import { cn } from '@/lib/utils';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from '@/hooks/use-toast';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { CommentSection } from '@/components/comment-section';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { SharePostDialog } from '@/components/share-post-dialog';


const ReelSkeleton = () => (
    <div className="h-full w-full snap-center flex-shrink-0 relative bg-black">
        <div className="absolute bottom-4 left-4 space-y-2 w-3/4">
            <div className="flex items-center gap-2">
                 <Skeleton className="h-10 w-10 rounded-full" />
                 <Skeleton className="h-4 w-24" />
            </div>
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-1/2" />
        </div>
        <div className="absolute bottom-4 right-4 flex flex-col items-center gap-4">
             <Skeleton className="h-10 w-10 rounded-full" />
             <Skeleton className="h-10 w-10 rounded-full" />
             <Skeleton className="h-10 w-10 rounded-full" />
        </div>
    </div>
)

const ReelVideo = ({ post, isVisible }: { post: Post, isVisible: boolean }) => {
    const videoRef = useRef<HTMLVideoElement>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [isMuted, setIsMuted] = useState(false);
    const [showVolumeIcon, setShowVolumeIcon] = useState(false);
    const volumeTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    useEffect(() => {
        if (isVisible) {
            videoRef.current?.play().catch(e => console.error("Autoplay failed", e));
            setIsPlaying(true);
        } else {
            videoRef.current?.pause();
            setIsPlaying(false);
        }
    }, [isVisible]);

    const handleVideoClick = () => {
        if (videoRef.current) {
            const newMutedState = !videoRef.current.muted;
            videoRef.current.muted = newMutedState;
            setIsMuted(newMutedState);
            
            setShowVolumeIcon(true);
            if (volumeTimeoutRef.current) {
                clearTimeout(volumeTimeoutRef.current);
            }
            volumeTimeoutRef.current = setTimeout(() => {
                setShowVolumeIcon(false);
            }, 1000);
        }
    };
    
    useEffect(() => {
        return () => {
            if (volumeTimeoutRef.current) {
                clearTimeout(volumeTimeoutRef.current);
            }
        }
    }, []);

    if (!post.videoUrl) {
        return (
            <div className="h-full w-full bg-black flex items-center justify-center text-white">
                Video not available
            </div>
        );
    }
    
    return (
        <div className="relative h-full w-full bg-black" onClick={handleVideoClick}>
             <video
                ref={videoRef}
                src={post.videoUrl}
                loop
                muted={isMuted}
                playsInline
                autoPlay
                className="h-full w-full object-contain"
             />
             <div className={cn(
                "absolute inset-0 flex items-center justify-center bg-black/20 pointer-events-none transition-opacity duration-300",
                 showVolumeIcon ? "opacity-100" : "opacity-0"
             )}>
                {isMuted ? <VolumeX className="h-16 w-16 text-white/70" /> : <Volume2 className="h-16 w-16 text-white/70" />}
             </div>
        </div>
    )
}

const Reel = ({ post, isFollowing: initialIsFollowing, onFollowToggle }: { post: Post, isFollowing: boolean, onFollowToggle: (authorId: string, isFollowing: boolean) => void }) => {
    const { ref, inView } = useInView({ threshold: 0.5 });
    const { user, getUser } = useUser();
    const { toast } = useToast();

    const [isLiked, setIsLiked] = useState(false);
    const [likesCount, setLikesCount] = useState(post.likesCount || 0);
    const [commentsCount, setCommentsCount] = useState(post.commentsCount || 0);
    const [isCommentSheetOpen, setIsCommentSheetOpen] = useState(false);
    const [isShareDialogOpen, setIsShareDialogOpen] = useState(false);
    const [author, setAuthor] = useState<UserData | null>(null);

    const isOwnProfile = user?.uid === post.authorId;

    useEffect(() => {
      const fetchAuthor = async () => {
        const authorData = await getUser(post.authorId);
        setAuthor(authorData);
      }
      fetchAuthor();
    }, [post.authorId, getUser]);

    
    useEffect(() => {
        if (!post.id) return;

        const postRef = doc(db, 'posts', post.id);
        const unsubscribe = onSnapshot(postRef, (doc) => {
            if (doc.exists()) {
                const data = doc.data();
                setLikesCount(data.likesCount || 0);
                setCommentsCount(data.commentsCount || 0);
                if (user) {
                    setIsLiked(!!data.likes?.[user.uid]);
                }
            }
        });
        return () => unsubscribe();
    }, [post.id, user]);
    

    const handleLikeClick = async () => {
        if (!user) {
            toast({ title: "Please login to like reels", variant: "destructive" });
            return;
        }
        setIsLiked(!isLiked);
        setLikesCount(prev => isLiked ? prev - 1 : prev + 1);
        if (isLiked) {
            await unlikePost(user.uid, post.id);
        } else {
            await likePost(user.uid, post.id, post.authorId, post.title);
        }
    };

    const handleSaveReel = async () => {
        if (post.type === 'reel' && post.videoUrl) {
            toast({ title: 'Preparing download...' });
            await downloadFileWithWatermark(post.videoUrl, `${post.authorUsername}_${post.id}.mp4`, post.authorUsername);
        } else {
            toast({ title: 'Could not download reel', variant: 'destructive'});
        }
    };

    const handleFollowClick = async () => {
        if (!user || !author) return;
        const newFollowState = !initialIsFollowing;
        if (newFollowState) {
            await followUser(user.uid, author.uid, author.isPrivate || false);
        } else {
            await unfollowUser(user.uid, author.uid);
        }
        onFollowToggle(author.uid, newFollowState);
    };
    
    const handleComingSoon = (feature: string) => {
        toast({ title: `${feature} is coming soon!`});
    }

    return (
        <>
            <div ref={ref} className="h-full w-full snap-center flex-shrink-0 relative group" >
                <ReelVideo post={post} isVisible={inView} />
                <div className="absolute bottom-4 left-4 text-white z-10 w-3/4">
                    <div className="flex items-center gap-2 mb-2">
                        <Link href={`/profile/${post.authorId}`}>
                            <Avatar className="h-10 w-10 border-2 border-white">
                                <AvatarImage src={post.authorAvatarUrl || undefined} />
                                <AvatarFallback>{post.authorUsername.charAt(0)}</AvatarFallback>
                            </Avatar>
                        </Link>
                        <div className="flex items-center gap-2">
                            <Link href={`/profile/${post.authorId}`}>
                                <p className="font-bold text-sm">{post.authorUsername}</p>
                            </Link>
                            {!isOwnProfile && (
                                <button onClick={handleFollowClick} className="text-xs font-bold border-l-2 border-white/50 pl-2 ml-2 hover:underline">
                                    {initialIsFollowing ? 'Following' : 'Follow'}
                                </button>
                            )}
                        </div>
                    </div>
                    <p className="text-sm line-clamp-2">{post.textContent}</p>
                    <div className="flex items-center gap-2 mt-2">
                        <Music className="h-4 w-4" />
                        <p className="text-xs">Original Audio - {post.authorUsername}</p>
                    </div>
                </div>
                <div className="absolute bottom-4 right-4 flex flex-col items-center gap-4 text-white z-10">
                    <Button variant="ghost" className="flex-col h-auto p-2 gap-1 bg-black/30 hover:bg-black/50" onClick={handleLikeClick}>
                        <Heart className={cn("h-8 w-8", isLiked && "fill-destructive text-destructive")} />
                        <span className="text-xs">{likesCount}</span>
                    </Button>
                    <Button variant="ghost" className="flex-col h-auto p-2 gap-1 bg-black/30 hover:bg-black/50" onClick={() => setIsCommentSheetOpen(true)}>
                        <MessageCircle className="h-8 w-8" />
                        <span className="text-xs">{commentsCount}</span>
                    </Button>
                     <Button variant="ghost" className="flex-col h-auto p-2 gap-1 bg-black/30 hover:bg-black/50" onClick={() => handleComingSoon('Remix')}>
                        <Repeat className="h-8 w-8" />
                        <span className="text-xs">Remix</span>
                    </Button>
                    <Button variant="ghost" className="flex-col h-auto p-2 gap-1 bg-black/30 hover:bg-black/50" onClick={() => setIsShareDialogOpen(true)}>
                        <Send className="h-8 w-8" />
                    </Button>
                    <DropdownMenu>
                         <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="p-2 bg-black/30 hover:bg-black/50">
                                <MoreVertical className="h-6 w-6" />
                            </Button>
                         </DropdownMenuTrigger>
                         <DropdownMenuContent className="bg-black/70 text-white border-white/30">
                            <DropdownMenuItem onClick={() => handleComingSoon('Use this sound')}>
                                <Music className="mr-2 h-4 w-4" /> Use this sound
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={handleSaveReel}>
                                <Save className="mr-2 h-4 w-4" /> Save Reel
                            </DropdownMenuItem>
                             <DropdownMenuItem onClick={() => handleComingSoon('Report this reel')}>
                                <Flag className="mr-2 h-4 w-4" /> Report
                            </DropdownMenuItem>
                         </DropdownMenuContent>
                    </DropdownMenu>
                </div>
            </div>
            
            <Sheet open={isCommentSheetOpen} onOpenChange={setIsCommentSheetOpen}>
                <SheetContent side="bottom" className="h-[80vh] flex flex-col glass-card">
                    <SheetHeader className="text-center">
                        <SheetTitle>Comments</SheetTitle>
                    </SheetHeader>
                    <div className="flex-1 overflow-y-auto">
                        <CommentSection postId={post.id} />
                    </div>
                </SheetContent>
            </Sheet>

            {isShareDialogOpen && (
                <SharePostDialog
                    post={post}
                    onClose={() => setIsShareDialogOpen(false)}
                />
            )}
        </>
    )
}

const shuffleArray = (array: any[]) => {
  let currentIndex = array.length, randomIndex;
  while (currentIndex !== 0) {
    randomIndex = Math.floor(Math.random() * currentIndex);
    currentIndex--;
    [array[currentIndex], array[randomIndex]] = [
      array[randomIndex], array[currentIndex]];
  }
  return array;
};

const ReelFeed = ({ reels, isLoading, followingState, onFollowToggle }: { reels: Post[], isLoading: boolean, followingState: Map<string, boolean>, onFollowToggle: (authorId: string, isFollowing: boolean) => void }) => {
    if (isLoading) {
        return <ReelSkeleton />;
    }
    if (reels.length === 0) {
        return (
            <div className="h-full w-full flex flex-col items-center justify-center text-white text-center p-8">
                <Video className="h-16 w-16 mb-4 text-muted-foreground" />
                <h3 className="font-bold text-lg">No Reels Here</h3>
                <p className="text-muted-foreground">This feed is empty. Try switching to the other tab!</p>
            </div>
        )
    }
    return (
        <div className="h-full w-full snap-y snap-mandatory overflow-y-auto">
             {reels.map(reel => (
                <Reel 
                    key={reel.id} 
                    post={reel} 
                    isFollowing={followingState.get(reel.authorId) || false}
                    onFollowToggle={onFollowToggle}
                />
             ))}
        </div>
    );
};


export default function ReelsPage() {
    const { user } = useUser();
    const router = useRouter();
    const searchParams = useSearchParams();

    const [activeTab, setActiveTab] = useState('for-you');
    const [reels, setReels] = useState<Post[]>([]);
    const [followingState, setFollowingState] = useState<Map<string, boolean>>(new Map());
    const [loading, setLoading] = useState(true);

    const seriesId = searchParams.get('seriesId');

    const handleFollowToggle = useCallback((authorId: string, isFollowing: boolean) => {
        setFollowingState(prev => new Map(prev).set(authorId, isFollowing));
    }, []);

    useEffect(() => {
        if (!user) {
            setLoading(false);
            return;
        };

        const fetchReels = async () => {
            setLoading(true);
            try {
                 // Fetch following status first
                const followedUsers = await getFollowing(user.uid);
                const followingMap = new Map<string, boolean>();
                followedUsers.forEach(u => followingMap.set(u.uid, true));
                setFollowingState(followingMap);

                let reelsQuery;
                if (seriesId) {
                    // Fetch reels for a specific series
                    reelsQuery = query(
                        collection(db, 'series', seriesId, 'episodes'),
                        orderBy('episodeNumber', 'asc')
                    );
                } else if (activeTab === 'following') {
                     // Fetch reels from followed users
                    if (followedUsers.length > 0) {
                        const followingIds = followedUsers.map(u => u.uid);
                        reelsQuery = query(
                            collection(db, 'posts'),
                            where('type', '==', 'reel'),
                            where('authorId', 'in', followingIds),
                            orderBy('createdAt', 'desc'),
                            limit(30)
                        );
                    } else {
                        setReels([]);
                        setLoading(false);
                        return;
                    }
                } else {
                     // Fetch 'For You' reels
                    reelsQuery = query(
                        collection(db, 'posts'),
                        where('type', '==', 'reel'),
                        orderBy('createdAt', 'desc'),
                        limit(30)
                    );
                }
                
                const snapshot = await getDocs(reelsQuery);

                const newReels: Post[] = [];
                for (const docSnap of snapshot.docs) {
                    if (seriesId) {
                        const episodeData = docSnap.data() as Episode;
                        // Fetch the full post object using postId from the episode
                        if (episodeData.postId) {
                            const postRef = doc(db, 'posts', episodeData.postId);
                            const postSnap = await getDoc(postRef);
                            if (postSnap.exists()) {
                                newReels.push({ id: postSnap.id, ...postSnap.data() } as Post);
                            }
                        }
                    } else {
                        newReels.push({ id: docSnap.id, ...docSnap.data() } as Post);
                    }
                }
                
                setReels(seriesId ? newReels : shuffleArray(newReels));

            } catch (error) {
                console.error("Error fetching reels:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchReels();

    }, [user, activeTab, seriesId]);

    const showTabs = !seriesId;
    
    return (
        <div className="h-screen w-screen bg-black overflow-hidden relative">
           <header className="absolute top-0 left-0 z-20 p-2 sm:p-4 flex items-center justify-between w-full">
                <Button variant="ghost" size="icon" onClick={() => router.back()} className="bg-black/30 hover:bg-black/50 text-white">
                    <ArrowLeft className="h-6 w-6" />
                </Button>
                
                 {showTabs && (
                    <Tabs value={activeTab} onValueChange={setActiveTab} className="w-[200px] mx-auto">
                        <TabsList className="grid w-full grid-cols-2 bg-black/30 text-white/80 border border-white/20">
                            <TabsTrigger value="following" className="data-[state=active]:bg-white/90 data-[state=active]:text-black">Following</TabsTrigger>
                            <TabsTrigger value="for-you" className="data-[state=active]:bg-white/90 data-[state=active]:text-black">For You</TabsTrigger>
                        </TabsList>
                    </Tabs>
                )}
                
                <div className="w-10 h-10"></div>
           </header>
           
           <ReelFeed 
                reels={reels} 
                isLoading={loading}
                followingState={followingState}
                onFollowToggle={handleFollowToggle}
           />
           
        </div>
    );
}
