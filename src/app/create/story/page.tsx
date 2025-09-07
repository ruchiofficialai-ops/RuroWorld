
'use client';

import { useState, useEffect, useRef, ChangeEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Loader2, Camera as CameraIcon, ArrowLeft, ImageUp, Check, X, RotateCw, Users, Star } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useUser } from '@/hooks/use-user';
import { useRouter } from 'next/navigation';
import { addStory } from '@/lib/firebase-actions';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { cn } from '@/lib/utils';
import Image from 'next/image';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { uploadFile } from '@/lib/storage-service';


const cameraFilters = [
    { name: 'None', className: '', css: 'none' },
    { name: 'Glow', className: 'filter-glow', css: 'saturate(1.1) contrast(1.1) brightness(1.1)' },
    { name: 'Vivid', className: 'filter-vivid', css: 'saturate(1.4) contrast(1.2)' },
    { name: 'Classic', className: 'filter-classic', css: 'grayscale(100%)' },
    { name: 'Vintage', className: 'filter-vintage', css: 'sepia(0.6) brightness(0.9) contrast(1.1)' },
    { name: 'Cool', className: 'filter-cool', css: 'contrast(1.1) brightness(1.05) hue-rotate(-15deg)' },
    { name: 'Dreamy', className: 'filter-dreamy', css: 'none' }, // Overlay, handled by class
    { name: 'Rainbow', className: 'filter-rainbow', css: 'none' }, // Overlay, handled by class
];


export default function CreateStoryPage() {
    const { toast } = useToast();
    const { user, userData } = useUser();
    const router = useRouter();

    const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
    const [mediaFile, setMediaFile] = useState<File | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [mediaType, setMediaType] = useState<'image' | 'video'>('image');
    
    const [isPosting, setIsPosting] = useState(false);
    const [isRecording, setIsRecording] = useState(false);
    const [isHolding, setIsHolding] = useState(false);
    const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
    const [selectedFilter, setSelectedFilter] = useState(cameraFilters[0]);
    
    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const holdTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const streamRef = useRef<MediaStream | null>(null);

    const getCameraPermission = async (mode: 'user' | 'environment') => {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
        }

        try {
            const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: mode }, audio: true });
            streamRef.current = stream;
            setHasCameraPermission(true);
            if (videoRef.current) {
                videoRef.current.srcObject = stream;
            }
        } catch (error) {
            console.error('Error accessing camera:', error);
            setHasCameraPermission(false);
            toast({
                variant: 'destructive',
                title: 'Camera Access Denied',
                description: 'Please enable camera permissions in your browser settings to use this feature.',
            });
        }
    };


    useEffect(() => {
        getCameraPermission(facingMode);
        return () => {
            if (streamRef.current) {
                streamRef.current.getTracks().forEach(track => track.stop());
            }
        }
    }, [facingMode]);

    const handleToggleCamera = () => {
        setFacingMode(prev => prev === 'user' ? 'environment' : 'user');
    };

    const handleCapture = () => {
        if (isRecording) {
            stopRecording();
        } else {
            capturePhoto();
        }
    };
    
    const capturePhoto = () => {
        if (!videoRef.current || !canvasRef.current) return;
        
        const video = videoRef.current;
        const canvas = canvasRef.current;
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        
        // Flip the image for the user-facing camera to match the preview
        if (facingMode === 'user') {
            ctx.translate(canvas.width, 0);
            ctx.scale(-1, 1);
        }

        // Apply filter to canvas before drawing
        if (selectedFilter.css !== 'none') {
            ctx.filter = selectedFilter.css;
        }
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        canvas.toBlob(blob => {
            if (blob) {
                const file = new File([blob], "story.jpg", { type: "image/jpeg" });
                setMediaFile(file);
                // Note: Overlay filters are not saved to the image blob this way.
                // This would require more complex canvas drawing. For now, they are preview-only.
                setPreviewUrl(URL.createObjectURL(file));
                setMediaType('image');
            }
        }, 'image/jpeg');
    };

    const startRecording = () => {
        if (!videoRef.current || !videoRef.current.srcObject) return;
        setIsRecording(true);
        const stream = videoRef.current.srcObject as MediaStream;
        mediaRecorderRef.current = new MediaRecorder(stream);
        const chunks: Blob[] = [];

        mediaRecorderRef.current.ondataavailable = (event) => {
            chunks.push(event.data);
        };

        mediaRecorderRef.current.onstop = () => {
            const blob = new Blob(chunks, { type: 'video/webm' });
            // Note: CSS filters are not applied to recorded video blobs on the client-side.
            // This would require server-side processing with tools like FFMPEG.
            const file = new File([blob], 'story.webm', { type: 'video/webm' });
            setMediaFile(file);
            setPreviewUrl(URL.createObjectURL(file));
            setMediaType('video');
            setIsRecording(false);
        };

        mediaRecorderRef.current.start();
        
        setTimeout(stopRecording, 90000); // Max 90 seconds
    };

    const stopRecording = () => {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state === "recording") {
            mediaRecorderRef.current.stop();
        }
    };
    
    const handlePointerDown = () => {
        setIsHolding(true);
        holdTimeoutRef.current = setTimeout(() => {
            if (isHolding) {
                startRecording();
            }
        }, 200);
    };

    const handlePointerUp = () => {
        setIsHolding(false);
        if (holdTimeoutRef.current) {
            clearTimeout(holdTimeoutRef.current);
        }
    };


    const handleFileSelect = (e: ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            setMediaFile(file);
            setPreviewUrl(URL.createObjectURL(file));
            setMediaType(file.type.startsWith('video') ? 'video' : 'image');
        }
    };
    
    const handleReset = () => {
        setMediaFile(null);
        setPreviewUrl(null);
    }

    const handlePostStory = async (visibility: 'public' | 'close_friends') => {
        if (!mediaFile || !user || !userData) {
            toast({ title: "Cannot create story", description: "You must be logged in and select a file.", variant: "destructive" });
            return;
        }

        setIsPosting(true);
        try {
            const filePath = `stories/${user.uid}/${Date.now()}_${mediaFile.name}`;
            const mediaUrl = await uploadFile(mediaFile, filePath);

            await addStory({
                userId: user.uid,
                username: userData.username,
                authorAvatarUrl: userData.photoURL || '',
                mediaUrl: mediaUrl,
                type: mediaType,
                visibility: visibility,
            });

            toast({ title: "Story posted!", description: `Your story is now live for your ${visibility === 'public' ? 'followers' : 'close friends'}.` });
            router.push('/');
        } catch (error) {
            console.error("Error creating story:", error);
            const errorMessage = error instanceof Error ? error.message : "Something went wrong.";
            toast({ title: "Story Creation Failed", description: errorMessage, variant: "destructive" });
        } finally {
            setIsPosting(false);
        }
    };
    
    const renderContent = () => {
        if (previewUrl) {
            return (
                <div className="relative w-full h-full rounded-lg overflow-hidden bg-black flex items-center justify-center">
                     {mediaType === 'image' ? (
                        <Image src={previewUrl} alt="Story preview" fill className="object-contain" />
                     ) : (
                        <video src={previewUrl} className="w-full h-full object-contain" autoPlay controls loop />
                     )}
                     <div className="absolute top-4 left-4 right-4 z-10 flex justify-end">
                        <Button onClick={handleReset} variant="ghost" size="icon" className="bg-black/50 text-white hover:bg-black/70">
                           <X className="h-5 w-5" />
                        </Button>
                     </div>
                     <div className="absolute bottom-4 left-4 right-4 z-10 flex justify-between items-center gap-2">
                        <Button onClick={() => handlePostStory('public')} size="lg" disabled={isPosting} className="flex-1 bg-accent hover:bg-accent/90 text-accent-foreground rounded-full">
                            {isPosting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Users className="mr-2 h-4 w-4" />} Your Story
                        </Button>
                         <Button onClick={() => handlePostStory('close_friends')} size="lg" disabled={isPosting} className="flex-1 bg-green-500 hover:bg-green-600 text-white rounded-full">
                            {isPosting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Star className="mr-2 h-4 w-4" />} Close Friends
                        </Button>
                     </div>
                </div>
            )
        }

        if (hasCameraPermission === null) {
            return <div className="flex justify-center items-center h-full"><Loader2 className="h-8 w-8 animate-spin text-white" /></div>;
        }

        if (hasCameraPermission === false) {
             return (
                <Alert variant="destructive">
                    <CameraIcon className="h-4 w-4" />
                    <AlertTitle>Camera Access Required</AlertTitle>
                    <AlertDescription>
                        Please allow camera access in your browser settings to use this feature.
                    </AlertDescription>
                </Alert>
            );
        }
        
        return (
             <div className="w-full h-full rounded-lg overflow-hidden bg-black flex flex-col justify-end">
                <div className={cn("absolute inset-0", selectedFilter.className)}>
                    <video ref={videoRef} className={cn("w-full h-full object-cover transform-gpu", selectedFilter.css === 'none' ? '' : selectedFilter.className, facingMode === 'user' ? 'scale-x-[-1]' : '')} autoPlay muted playsInline />
                </div>
                <canvas ref={canvasRef} className="hidden" />

                <div className="relative z-20 mb-4">
                     <ScrollArea className="w-full whitespace-nowrap">
                        <div className="flex w-max space-x-4 px-4">
                            {cameraFilters.map(filter => (
                                <button key={filter.name} onClick={() => setSelectedFilter(filter)} className="flex flex-col items-center gap-1.5 text-white">
                                    <div className={cn("w-12 h-12 rounded-lg border-2 bg-black overflow-hidden", selectedFilter.name === filter.name ? "border-primary" : "border-white/50")}>
                                         <div className={cn("w-full h-full bg-cover bg-center", filter.className)} style={{backgroundImage: `url(https://picsum.photos/seed/filterpreview/50)`}}></div>
                                    </div>
                                    <span className="text-xs font-semibold">{filter.name}</span>
                                </button>
                            ))}
                        </div>
                        <ScrollBar orientation="horizontal" />
                    </ScrollArea>
                </div>

                <div className="relative bottom-4 left-4 right-4 z-10 flex justify-between items-center px-4">
                    <Button onClick={() => fileInputRef.current?.click()} size="icon" variant="secondary" className="rounded-full">
                        <ImageUp />
                    </Button>
                     <button
                        onPointerDown={handlePointerDown}
                        onPointerUp={handlePointerUp}
                        onClick={handleCapture}
                        onTouchStart={handlePointerDown}
                        onTouchEnd={handlePointerUp}
                        className={cn(
                            "w-20 h-20 rounded-full border-4 border-white bg-transparent transition-all duration-200",
                            isRecording && "scale-125 bg-red-500/50 animate-pulse"
                        )}
                     />
                     <Button size="icon" variant="secondary" className="rounded-full" onClick={handleToggleCamera}>
                        <RotateCw />
                    </Button>
                </div>
                <input type="file" ref={fileInputRef} className="hidden" accept="image/*,video/*" onChange={handleFileSelect} />
            </div>
        )
    }

    return (
        <main className="fixed inset-0 z-50 bg-black flex flex-col">
             <header className="p-2 flex items-center z-20">
                <Button variant="ghost" size="icon" onClick={() => router.back()} className="text-white hover:bg-white/20 hover:text-white">
                    <ArrowLeft />
                </Button>
            </header>
            <div className="flex-1 relative flex items-center justify-center -mt-12">
                 {renderContent()}
            </div>
        </main>
    )
}
