

'use client';

import { useState, useEffect, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { doc, onSnapshot, collection, query, orderBy, getDoc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Series, Episode, Post } from '@/types';
import { useUser } from '@/hooks/use-user';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { ArrowLeft, PlusCircle, PlayCircle, Lock, Coins } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { VerifiedTick } from '@/components/verified-tick';
import { useToast } from '@/hooks/use-toast';
import { unlockEpisode, incrementVideoView } from '@/lib/firebase-actions';
import { cn } from '@/lib/utils';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const EPISODE_COST = 2;

const SeriesPageSkeleton = () => (
    <div className="space-y-6">
        <div className="relative h-64 w-full">
            <Skeleton className="w-full h-full" />
        </div>
        <div className="p-4 space-y-4">
            <Skeleton className="h-8 w-3/4" />
            <div className="flex items-center gap-3">
                <Skeleton className="h-12 w-12 rounded-full" />
                <div className="space-y-2">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-3 w-16" />
                </div>
            </div>
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-10 w-32" />
        </div>
    </div>
);

export default function SeriesDetailPage() {
    const params = useParams();
    const router = useRouter();
    const { seriesId } = params;
    const { user, userData } = useUser();
    const { toast } = useToast();

    const [series, setSeries] = useState<Series | null>(null);
    const [episodes, setEpisodes] = useState<Episode[]>([]);
    const [loading, setLoading] = useState(true);
    const [currentEpisode, setCurrentEpisode] = useState<Episode | null>(null);
    const [currentPost, setCurrentPost] = useState<Post | null>(null);
    const [isUnlocking, setIsUnlocking] = useState(false);
    const [showUnlockAlert, setShowUnlockAlert] = useState(false);
    const [episodeToUnlock, setEpisodeToUnlock] = useState<Episode | null>(null);
    const videoViewedRef = useRef(false);

    useEffect(() => {
        if (!seriesId) return;

        const seriesRef = doc(db, 'series', seriesId as string);
        const unsubSeries = onSnapshot(seriesRef, (docSnap) => {
            if (docSnap.exists()) {
                const seriesData = { id: docSnap.id, ...docSnap.data() } as Series;
                setSeries(seriesData);
                 if (seriesData.seriesType === 'reel') {
                    router.replace(`/reels?seriesId=${seriesId}`);
                    return;
                }
            } else {
                setSeries(null);
            }
            setLoading(false);
        });

        const episodesQuery = query(collection(db, 'series', seriesId as string, 'episodes'), orderBy('episodeNumber', 'asc'));
        const unsubEpisodes = onSnapshot(episodesQuery, async (snapshot) => {
            const episodesData = await Promise.all(snapshot.docs.map(async (docSnap) => {
                const episode = { id: docSnap.id, ...docSnap.data() } as Episode;
                if (episode.postId) {
                    const postRef = doc(db, 'posts', episode.postId);
                    const postSnap = await getDoc(postRef);
                    if(postSnap.exists()) episode.post = postSnap.data() as Post;
                }
                return episode;
            }));

            setEpisodes(episodesData);
            if (episodesData.length > 0 && !currentEpisode) {
                const firstEpisode = episodesData[0];
                handleEpisodeSelect(firstEpisode, true);
            }
        });

        return () => {
            unsubSeries();
            unsubEpisodes();
        };
    }, [seriesId, user, router, currentEpisode]);
    
    const isOwner = user?.uid === series?.creatorId;
    
    const handleEpisodeSelect = (episode: Episode, isInitialLoad = false) => {
        setCurrentEpisode(episode);
        videoViewedRef.current = false;
        if(isOwner || episode.unlockedBy?.includes(user?.uid || '')) {
            setCurrentPost(episode.post || null);
        } else {
            setCurrentPost(null);
            if (!isInitialLoad) {
                setEpisodeToUnlock(episode);
                setShowUnlockAlert(true);
            }
        }
    }

    const handleVideoPlay = () => {
        if (!videoViewedRef.current && currentPost && user && currentPost.seriesId) {
            incrementVideoView(currentPost.id, user.uid, currentPost.type, currentPost.seriesId);
            videoViewedRef.current = true;
        }
    };
    
    const handleUnlockEpisode = async () => {
        if(!user || !episodeToUnlock || !userData) {
            toast({ title: "You must be logged in to unlock episodes.", variant: "destructive" });
            return;
        }
        if (userData.coinsBalance === undefined || userData.coinsBalance < EPISODE_COST) {
            toast({ title: "Not enough coins!", description: "Watch ads or buy coins from settings.", variant: "destructive" });
            setShowUnlockAlert(false);
            return;
        }

        setIsUnlocking(true);
        try {
            await unlockEpisode(user.uid, seriesId as string, episodeToUnlock.id);
            toast({ title: "Episode Unlocked!", description: "You can now watch this episode." });
            setCurrentPost(episodeToUnlock.post || null); // Show the post immediately
        } catch (error: any) {
            toast({ title: "Unlock Failed", description: error.message, variant: "destructive" });
        } finally {
            setIsUnlocking(false);
            setShowUnlockAlert(false);
        }
    };


    if (loading) {
        return <SeriesPageSkeleton />;
    }

    if (!series) {
        return <div className="text-center p-8">Series not found.</div>;
    }
    
     if (series.seriesType === 'reel') {
        // This is a fallback while the redirect happens
        return <div className="flex items-center justify-center h-screen">Redirecting to reels...</div>;
    }


    return (
        <>
        <main className="container mx-auto max-w-4xl p-0 sm:p-4">
            <Card className="glass-card shadow-lg border-none overflow-hidden">
                <CardHeader className="p-4 sm:p-6 relative">
                    <div className="absolute top-4 left-4 z-10">
                        <Button variant="ghost" size="icon" onClick={() => router.push('/series')} className="bg-black/50 text-white hover:bg-black/70">
                            <ArrowLeft />
                        </Button>
                    </div>
                    {currentPost?.videoUrl ? (
                         <div className="aspect-video w-full bg-black rounded-lg overflow-hidden secure-video-content">
                            <video src={currentPost.videoUrl} controls autoPlay className="w-full h-full" key={currentPost.id} onPlay={handleVideoPlay}/>
                        </div>
                    ) : (
                        <div className="aspect-video w-full relative">
                            <Image src={series.coverImageUrl} alt={series.title} fill className="object-cover" />
                             <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent flex items-center justify-center">
                               {currentEpisode && !isOwner && <Lock className="h-16 w-16 text-white/70" />}
                             </div>
                        </div>
                    )}
                </CardHeader>
                <CardContent className="p-4 sm:p-6">
                    <h1 className="text-2xl sm:text-3xl font-bold">{currentEpisode ? `${series.title} - E${currentEpisode.episodeNumber}: ${currentEpisode.title}` : series.title}</h1>
                     <p className="text-sm text-muted-foreground mt-1">{series.totalViews || 0} views</p>
                    
                    <div className="flex items-center gap-3 my-4">
                        <Link href={`/profile/${series.creatorId}`} className="flex-shrink-0">
                            <Avatar className="h-12 w-12">
                                <AvatarImage src={series.creatorPhotoURL || undefined} alt={series.creatorUsername} />
                                <AvatarFallback>{series.creatorUsername.charAt(0).toUpperCase()}</AvatarFallback>
                            </Avatar>
                        </Link>
                        <div>
                            <Link href={`/profile/${series.creatorId}`} className="font-bold flex items-center gap-1.5 hover:underline">
                                {series.creatorUsername} <VerifiedTick user={{ isOwner: false, isVerified: false }} />
                            </Link>
                            <p className="text-sm text-muted-foreground">{series.episodesCount} episodes</p>
                        </div>
                    </div>
                    
                     <Accordion type="single" collapsible defaultValue="item-1">
                        <AccordionItem value="item-1">
                          <AccordionTrigger>Description</AccordionTrigger>
                          <AccordionContent>
                            {currentEpisode?.description || series.description}
                          </AccordionContent>
                        </AccordionItem>
                      </Accordion>

                    <div className="mt-6">
                         <div className="flex justify-between items-center mb-4">
                            <h2 className="text-xl font-bold">Episodes ({series.episodesCount})</h2>
                            {isOwner && (
                                <Button asChild size="sm">
                                    <Link href={`/series/${seriesId}/add-episode`}>
                                        <PlusCircle className="mr-2 h-4 w-4" /> Add Episode
                                    </Link>
                                </Button>
                            )}
                        </div>
                        {episodes.length > 0 ? (
                            <div className="space-y-2 max-h-80 overflow-y-auto pr-2">
                                {episodes.map(episode => {
                                    const isUnlocked = isOwner || episode.unlockedBy?.includes(user?.uid || '');
                                    return (
                                     <div 
                                        key={episode.id} 
                                        onClick={() => handleEpisodeSelect(episode)}
                                        className={cn(
                                            "flex items-center gap-4 p-2 rounded-lg hover:bg-muted/50 cursor-pointer",
                                            currentEpisode?.id === episode.id && "bg-muted/70"
                                        )}
                                    >
                                        <div className="relative w-24 aspect-video rounded-md bg-muted flex-shrink-0 overflow-hidden">
                                            {episode.post?.imageUrl ? (
                                                <Image src={episode.post.imageUrl} alt={episode.title} fill className="object-cover" />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center">
                                                    <PlayCircle className="h-8 w-8 text-muted-foreground" />
                                                </div>
                                            )}
                                             {!isUnlocked && <div className="absolute inset-0 bg-black/60 flex items-center justify-center"><Lock className="h-6 w-6 text-white"/></div>}
                                        </div>
                                        <div className="flex-1">
                                            <h3 className="font-semibold line-clamp-1">E{episode.episodeNumber}: {episode.title}</h3>
                                            <p className="text-sm text-muted-foreground line-clamp-2">{episode.description}</p>
                                        </div>
                                    </div>
                                )})}
                            </div>
                        ) : (
                             isOwner && (
                                <div className="text-center p-8 border-2 border-dashed rounded-lg">
                                    <h3 className="text-lg font-semibold">Your series is empty!</h3>
                                    <p className="text-muted-foreground mb-4">Click the button below to add your first episode.</p>
                                    <Button asChild>
                                        <Link href={`/series/${seriesId}/add-episode`}>
                                            <PlusCircle className="mr-2 h-4 w-4" /> Add First Episode
                                        </Link>
                                    </Button>
                                </div>
                            )
                        )}
                    </div>
                </CardContent>
            </Card>
        </main>
        
        <AlertDialog open={showUnlockAlert} onOpenChange={setShowUnlockAlert}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Unlock Episode {episodeToUnlock?.episodeNumber}: {episodeToUnlock?.title}?</AlertDialogTitle>
                    <AlertDialogDescription>
                        This episode costs {EPISODE_COST} coins to watch. Your current balance is {userData?.coinsBalance || 0} coins. This purchase is final.
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={handleUnlockEpisode} disabled={isUnlocking}>
                        <Coins className="mr-2 h-4 w-4" /> Unlock for {EPISODE_COST} Coins
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </>
    );
}
