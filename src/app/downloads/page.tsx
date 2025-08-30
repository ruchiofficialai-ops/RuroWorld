
'use client';

import { useState, useEffect, useMemo } from 'react';
import { getOfflineVideos } from '@/lib/indexeddb';
import type { OfflineVideo } from '@/types';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { PlayCircle, WifiOff } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { Dialog, DialogContent } from '@/components/ui/dialog';

const OFFLINE_CACHE_KEY = 'offline-videos-cache';

const DownloadsPageSkeleton = () => (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {[...Array(8)].map((_, i) => (
            <div key={i} className="space-y-2">
                <Skeleton className="w-full aspect-video rounded-lg" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-3 w-1/2" />
            </div>
        ))}
    </div>
)

export default function DownloadsPage() {
    const [downloadedVideos, setDownloadedVideos] = useState<OfflineVideo[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedVideoUrl, setSelectedVideoUrl] = useState<string | null>(null);

    useEffect(() => {
        // Try to load from localStorage first for instant offline access
        try {
            const cachedVideos = localStorage.getItem(OFFLINE_CACHE_KEY);
            if (cachedVideos) {
                const parsedVideos: OfflineVideo[] = JSON.parse(cachedVideos).map((v: any) => ({
                    ...v,
                    downloadedAt: new Date(v.downloadedAt), // Deserialize date
                }));
                setDownloadedVideos(parsedVideos);
                setLoading(false);
            }
        } catch (error) {
            console.error("Failed to load cached videos:", error);
        }

        // Then, fetch from IndexedDB to get the actual blobs and update cache
        getOfflineVideos()
            .then(videos => {
                videos.sort((a, b) => b.downloadedAt.getTime() - a.downloadedAt.getTime());
                setDownloadedVideos(videos);

                // Cache serializable data (without blob) in localStorage
                const serializableVideos = videos.map(({ videoBlob, ...rest }) => rest);
                localStorage.setItem(OFFLINE_CACHE_KEY, JSON.stringify(serializableVideos));
            })
            .catch(err => {
                console.error("Failed to load offline videos", err);
                if (downloadedVideos.length === 0) { // Only show error if no cache exists
                    setLoading(false);
                }
            })
            .finally(() => setLoading(false));
    }, []);

    const videoUrls = useMemo(() => {
        const urls = new Map<string, string>();
        downloadedVideos.forEach(video => {
            if (video.videoBlob) {
                try {
                    urls.set(video.id, URL.createObjectURL(video.videoBlob));
                } catch (e) {
                    console.error("Error creating object URL", e);
                }
            }
        });
        return urls;
    }, [downloadedVideos]);

    // Cleanup object URLs on unmount
    useEffect(() => {
        return () => {
            videoUrls.forEach(url => URL.revokeObjectURL(url));
        }
    }, [videoUrls]);

    const handleVideoClick = (videoId: string) => {
        const url = videoUrls.get(videoId);
        if (url) {
            setSelectedVideoUrl(url);
        } else {
            // This might happen if the blob is not available (e.g., from cache)
            // Ideally, you'd show a message asking the user to go online to play
            console.warn("Video blob not available for playback.");
        }
    };

    if (loading) {
        return (
            <main className="container mx-auto p-4">
                <h1 className="text-3xl font-bold mb-6">Your Downloads</h1>
                <DownloadsPageSkeleton />
            </main>
        )
    }

    return (
        <>
        <main className="container mx-auto p-4">
            <h1 className="text-3xl font-bold mb-6">Your Downloads</h1>
            {downloadedVideos.length > 0 ? (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                    {downloadedVideos.map(video => (
                        <Card 
                            key={video.id} 
                            className="overflow-hidden cursor-pointer group"
                            onClick={() => handleVideoClick(video.id)}
                        >
                            <div className="relative aspect-video">
                                {video.postData.imageUrl && (
                                    <Image
                                        src={video.postData.imageUrl}
                                        alt={video.postData.title || "video thumbnail"}
                                        width={400}
                                        height={225}
                                        className="w-full h-full object-cover"
                                    />
                                )}
                                <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                    <PlayCircle className="h-12 w-12 text-white" />
                                </div>
                            </div>
                            <CardContent className="p-3">
                                <h3 className="font-bold truncate">{video.postData.title}</h3>
                                <p className="text-sm text-muted-foreground truncate">@{video.postData.authorUsername}</p>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            ) : (
                <div className="flex flex-col items-center justify-center text-center h-96 border-2 border-dashed rounded-lg">
                    <WifiOff className="h-16 w-16 text-muted-foreground mb-4" />
                    <h2 className="text-xl font-semibold">No Downloads Yet</h2>
                    <p className="text-muted-foreground">Videos you save for offline will appear here.</p>
                </div>
            )}
        </main>

        <Dialog open={!!selectedVideoUrl} onOpenChange={(isOpen) => !isOpen && setSelectedVideoUrl(null)}>
            <DialogContent className="max-w-4xl p-0">
                {selectedVideoUrl && (
                    <video src={selectedVideoUrl} controls autoPlay className="w-full aspect-video" />
                )}
            </DialogContent>
        </Dialog>
        </>
    )
}
