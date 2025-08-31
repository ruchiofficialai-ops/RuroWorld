
'use client';

import { useState, useEffect, useRef } from 'react';
import { collection, query, where, orderBy, getDocs, limit, startAfter } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Post } from '@/types';
import { Heart, MessageCircle, Send, MoreVertical, Music, Play, Pause, Volume2, VolumeX, ArrowLeft } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useInView } from 'react-intersection-observer';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

const ReelSkeleton = () => (
    <div className="h-full w-full snap-center flex-shrink-0 relative bg-black">
        <div className="absolute bottom-4 left-4 space-y-2">
            <div className="flex items-center gap-2">
                 <Skeleton className="h-10 w-10 rounded-full" />
                 <Skeleton className="h-4 w-24" />
            </div>
            <Skeleton className="h-4 w-48" />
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
    const [isMuted, setIsMuted] = useState(true);

    useEffect(() => {
        if (isVisible) {
            videoRef.current?.play();
            setIsPlaying(true);
        } else {
            videoRef.current?.pause();
            setIsPlaying(false);
        }
    }, [isVisible]);

    const handleVideoClick = () => {
        if (isPlaying) {
            videoRef.current?.pause();
            setIsPlaying(false);
        } else {
            videoRef.current?.play();
            setIsPlaying(true);
        }
    };
    
    return (
        <div className="relative h-full w-full bg-black">
             <video
                ref={videoRef}
                src={post.videoUrl}
                loop
                muted={isMuted}
                playsInline
                className="h-full w-full object-contain"
                onClick={handleVideoClick}
             />
             {!isPlaying && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/20 pointer-events-none">
                    <Play className="h-16 w-16 text-white/50" />
                </div>
             )}
             <div className="absolute top-4 right-4">
                <Button size="icon" variant="ghost" className="bg-black/30 hover:bg-black/50" onClick={() => setIsMuted(!isMuted)}>
                    {isMuted ? <VolumeX className="h-6 w-6 text-white" /> : <Volume2 className="h-6 w-6 text-white" />}
                </Button>
             </div>
        </div>
    )
}

const Reel = ({ post }: { post: Post }) => {
    const { ref, inView } = useInView({
        threshold: 0.5,
    });

    return (
        <div ref={ref} className="h-full w-full snap-center flex-shrink-0 relative" >
            <ReelVideo post={post} isVisible={inView} />
            <div className="absolute bottom-4 left-4 text-white z-10 w-3/4">
                <div className="flex items-center gap-2 mb-2">
                    <Link href={`/profile/${post.authorId}`}>
                        <Avatar className="h-10 w-10 border-2 border-white">
                            <AvatarImage src={post.authorAvatarUrl || undefined} />
                            <AvatarFallback>{post.authorUsername.charAt(0)}</AvatarFallback>
                        </Avatar>
                    </Link>
                    <Link href={`/profile/${post.authorId}`}>
                        <p className="font-bold text-sm">{post.authorUsername}</p>
                    </Link>
                </div>
                <p className="text-sm line-clamp-2">{post.textContent}</p>
                <div className="flex items-center gap-2 mt-2">
                    <Music className="h-4 w-4" />
                    <p className="text-xs">Original Audio - {post.authorUsername}</p>
                </div>
            </div>
            <div className="absolute bottom-4 right-4 flex flex-col items-center gap-4 text-white z-10">
                <Button variant="ghost" className="flex-col h-auto p-2 gap-1 bg-black/30 hover:bg-black/50">
                    <Heart className="h-8 w-8" />
                    <span className="text-xs">{post.likesCount}</span>
                </Button>
                <Button variant="ghost" className="flex-col h-auto p-2 gap-1 bg-black/30 hover:bg-black/50">
                    <MessageCircle className="h-8 w-8" />
                    <span className="text-xs">{post.commentsCount}</span>
                </Button>
                <Button variant="ghost" className="flex-col h-auto p-2 gap-1 bg-black/30 hover:bg-black/50">
                    <Send className="h-8 w-8" />
                </Button>
                 <Button variant="ghost" className="p-2 bg-black/30 hover:bg-black/50">
                     <MoreVertical className="h-6 w-6" />
                </Button>
            </div>
        </div>
    )
}

// Fisher-Yates (aka Knuth) Shuffle algorithm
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

export default function ReelsPage() {
    const [reels, setReels] = useState<Post[]>([]);
    const [loading, setLoading] = useState(true);
    const [lastVisible, setLastVisible] = useState<any>(null);
    const router = useRouter();

    const fetchReels = async () => {
        setLoading(true);
        try {
            const q = query(
                collection(db, 'posts'),
                where('type', '==', 'reel'),
                orderBy('createdAt', 'desc'),
                limit(20) // Fetch more reels to shuffle
            );
            const documentSnapshots = await getDocs(q);
            const newReels = documentSnapshots.docs.map(doc => ({ id: doc.id, ...doc.data() } as Post));
            setReels(shuffleArray(newReels)); // Shuffle the fetched reels
            setLastVisible(documentSnapshots.docs[documentSnapshots.docs.length-1]);
        } catch (error) {
            console.error("Error fetching reels: ", error);
        }
        setLoading(false);
    };

    useEffect(() => {
        fetchReels();
    }, []);

    return (
        <div className="h-screen w-screen bg-black overflow-hidden relative">
           <header className="absolute top-0 left-0 z-20 p-4">
                <Button variant="ghost" size="icon" onClick={() => router.back()} className="bg-black/30 hover:bg-black/50 text-white">
                    <ArrowLeft className="h-6 w-6" />
                </Button>
           </header>
           <div className="h-full w-full snap-y snap-mandatory overflow-y-auto">
             {reels.map(reel => (
                <Reel key={reel.id} post={reel} />
             ))}
             {loading && <ReelSkeleton />}
           </div>
        </div>
    );
}
