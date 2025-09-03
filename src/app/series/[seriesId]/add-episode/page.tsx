
'use client';

import { useState, ChangeEvent, useRef, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useUser } from '@/hooks/use-user';
import { useToast } from '@/hooks/use-toast';
import { addEpisodeToSeries } from '@/lib/firebase-actions';
import type { Series } from '@/types';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ArrowLeft, Loader2, Video as VideoIcon } from 'lucide-react';

export default function AddEpisodePage() {
    const router = useRouter();
    const params = useParams();
    const { seriesId } = params;
    const { user } = useUser();
    const { toast } = useToast();

    const [series, setSeries] = useState<Series | null>(null);
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [videoFile, setVideoFile] = useState<File | null>(null);
    const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    
    const videoInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (!seriesId) return;
        const fetchSeries = async () => {
            const seriesRef = doc(db, 'series', seriesId as string);
            const seriesSnap = await getDoc(seriesRef);
            if (seriesSnap.exists()) {
                const seriesData = seriesSnap.data() as Series;
                if (seriesData.creatorId !== user?.uid) {
                    toast({ title: "Unauthorized", description: "You can only add episodes to your own series.", variant: "destructive" });
                    router.push(`/series/${seriesId}`);
                    return;
                }
                setSeries(seriesData);
            } else {
                toast({ title: "Series not found", variant: "destructive" });
                router.push('/series');
            }
        };
        fetchSeries();
    }, [seriesId, user, router, toast]);

    const handleVideoChange = (e: ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            setVideoFile(file);
            setVideoPreviewUrl(URL.createObjectURL(file));
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user || !seriesId || !title || !videoFile) {
            toast({ title: "Title and video file are required.", variant: "destructive" });
            return;
        }

        setIsSubmitting(true);
        try {
            await addEpisodeToSeries({
                seriesId: seriesId as string,
                title,
                description,
                videoFile,
            });

            toast({ title: "Episode Added!", description: `A new episode has been added to "${series?.title}".` });
            router.push(`/series/${seriesId}`);

        } catch (error) {
            console.error("Error adding episode:", error);
            toast({ title: "Failed to add episode", variant: "destructive" });
        } finally {
            setIsSubmitting(false);
        }
    };

    if (!series) {
        return (
            <main className="container mx-auto max-w-2xl p-4">
                <Loader2 className="animate-spin" /> Loading series info...
            </main>
        )
    }

    return (
        <main className="container mx-auto max-w-2xl p-4">
            <form onSubmit={handleSubmit}>
                <Card className="glass-card border-none shadow-lg">
                    <CardHeader>
                        <div className="flex items-center gap-4 mb-2">
                            <Button variant="ghost" size="icon" onClick={() => router.back()} type="button">
                                <ArrowLeft />
                            </Button>
                            <div>
                                <CardTitle>Add Episode</CardTitle>
                                <CardDescription>For series: {series.title}</CardDescription>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="title">Episode Title</Label>
                            <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., Chapter 1: The Beginning" required />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="description">Episode Description (optional)</Label>
                            <Textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="A short summary of this episode." />
                        </div>
                        
                        <div className="space-y-2">
                            <Label>Video File</Label>
                            <div 
                                className="aspect-video w-full rounded-lg border-2 border-dashed flex items-center justify-center relative bg-muted/30 cursor-pointer"
                                onClick={() => videoInputRef.current?.click()}
                            >
                                {videoPreviewUrl ? (
                                     <video src={videoPreviewUrl} className="w-full h-full object-cover rounded-lg" />
                                ) : (
                                    <div className="text-center p-4">
                                        <VideoIcon className="mx-auto h-12 w-12 text-muted-foreground" />
                                        <p className="mt-2 text-sm text-muted-foreground">Click to upload video</p>
                                    </div>
                                )}
                            </div>
                             <input ref={videoInputRef} id="video-upload" type="file" className="hidden" accept="video/*" onChange={handleVideoChange} />
                        </div>
                    </CardContent>
                    <CardFooter>
                        <Button type="submit" disabled={isSubmitting} className="w-full" size="lg">
                            {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Add Episode to Series'}
                        </Button>
                    </CardFooter>
                </Card>
            </form>
        </main>
    );
}
