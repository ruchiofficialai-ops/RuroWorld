

'use client';

import { useState, useEffect, useRef, ChangeEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Loader2, Camera as CameraIcon, ArrowLeft, ImageUp, Check, X, RotateCw, Send } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useUser } from '@/hooks/use-user';
import { useRouter, useParams } from 'next/navigation';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { cn } from '@/lib/utils';
import Image from 'next/image';
import { uploadFile } from '@/lib/storage-service';
import { sendMessage } from '@/lib/firebase-actions';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';

const cameraFilters = [
    { name: 'None', className: '', css: 'none' },
    { name: 'Vivid', className: 'filter-vivid', css: 'saturate(1.4) contrast(1.2)' },
    { name: 'Classic', className: 'filter-classic', css: 'grayscale(100%)' },
    { name: 'Vintage', className: 'filter-vintage', css: 'sepia(0.6) brightness(0.9) contrast(1.1)' },
    { name: 'Cool', className: 'filter-cool', css: 'contrast(1.1) brightness(1.05) hue-rotate(-15deg)' },
    { name: 'Dreamy', className: 'filter-dreamy', css: 'none' }, // Overlay, handled by class
    { name: 'Rainbow', className: 'filter-rainbow', css: 'none' }, // Overlay, handled by class
];

export default function ChatCameraPage() {
    const { toast } = useToast();
    const { user, userData } = useUser();
    const router = useRouter();
    const { chatId } = useParams();

    const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
    const [mediaFile, setMediaFile] = useState<File | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [mediaType, setMediaType] = useState<'image' | 'video'>('image');
    
    const [isSending, setIsSending] = useState(false);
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

    const capturePhoto = () => {
        if (!videoRef.current || !canvasRef.current) return;
        const video = videoRef.current;
        const canvas = canvasRef.current;
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        
        // Apply filter to canvas
        if (selectedFilter.css !== 'none') {
            ctx.filter = selectedFilter.css;
        }
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        canvas.toBlob(blob => {
            if (blob) {
                const file = new File([blob], "capture.jpg", { type: "image/jpeg" });
                setMediaFile(file);
                // For overlays, we need to manually draw them on the canvas if possible, or handle on server.
                // For simplicity, overlays won't be in the final saved image for now.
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

        mediaRecorderRef.current.ondataavailable = (event) => chunks.push(event.data);

        mediaRecorderRef.current.onstop = () => {
            const blob = new Blob(chunks, { type: 'video/webm' });
            // Note: CSS filters are not applied to recorded video blobs on the client-side.
            // This would require server-side processing with tools like FFMPEG.
            const file = new File([blob], 'capture.webm', { type: 'video/webm' });
            setMediaFile(file);
            setPreviewUrl(URL.createObjectURL(file));
            setMediaType('video');
            setIsRecording(false);
        };

        mediaRecorderRef.current.start();
        setTimeout(stopRecording, 90000); // Max 90 seconds
    };

    const stopRecording = () => {
        if (mediaRecorderRef.current?.state === "recording") {
            mediaRecorderRef.current.stop();
        }
    };
    
    const handlePointerDown = () => {
        setIsHolding(true);
        holdTimeoutRef.current = setTimeout(() => {
            if (isHolding) startRecording();
        }, 200);
    };

    const handlePointerUp = () => {
        setIsHolding(false);
        if (holdTimeoutRef.current) clearTimeout(holdTimeoutRef.current);
    };

    const handleCaptureClick = () => {
        if (isRecording) stopRecording();
        else capturePhoto();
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
    };

    const handleSendMedia = async () => {
        if (!mediaFile || !user || !chatId) return;

        setIsSending(true);
        try {
            const otherUserId = (chatId as string).replace(user.uid, '').replace('_', '');
            const chatDocId = [user.uid, otherUserId].sort().join('_');
            
            const mediaPath = `chats/${chatDocId}/media/${Date.now()}_${mediaFile.name}`;
            const url = await uploadFile(mediaFile, mediaPath);

            await sendMessage({
                chatId: chatDocId,
                senderId: user.uid,
                receiverId: otherUserId,
                mediaUrl: url,
                mediaType: mediaType,
            });

            toast({ title: "Media sent!" });
            router.back();
        } catch (error) {
            console.error("Error sending media:", error);
            toast({ title: "Failed to send media", variant: "destructive" });
        } finally {
            setIsSending(false);
        }
    };

    const renderContent = () => {
        if (previewUrl) {
            return (
                <>
                    {mediaType === 'image' ? (
                        <Image src={previewUrl} alt="Preview" fill className="object-contain" />
                    ) : (
                        <video src={previewUrl} className="w-full h-full object-contain" autoPlay controls loop />
                    )}
                    <div className="absolute bottom-4 left-4 right-4 z-10 flex justify-center items-center gap-4">
                        <Button onClick={handleReset} variant="destructive" size="lg" className="rounded-full">
                           <X className="mr-2 h-4 w-4" /> Discard
                        </Button>
                        <Button onClick={handleSendMedia} size="lg" disabled={isSending} className="rounded-full bg-accent hover:bg-accent/90 text-accent-foreground">
                            {isSending ? <Loader2 className="animate-spin" /> : <Send className="mr-2 h-4 w-4" />} Send
                        </Button>
                    </div>
                </>
            );
        }

        if (hasCameraPermission === null) return <div className="flex items-center justify-center h-full"><Loader2 className="h-8 w-8 animate-spin" /></div>;
        if (hasCameraPermission === false) return (
            <Alert variant="destructive" className="m-4">
                <CameraIcon className="h-4 w-4" />
                <AlertTitle>Camera Access Required</AlertTitle>
                <AlertDescription>Please allow camera access in your browser settings.</AlertDescription>
            </Alert>
        );
        
        return (
             <>
                <div className={cn("relative w-full h-full overflow-hidden", selectedFilter.className)}>
                    <video ref={videoRef} className={cn("w-full h-full object-cover", selectedFilter.css === 'none' ? '' : selectedFilter.className)} autoPlay muted playsInline />
                </div>
                <canvas ref={canvasRef} className="hidden" />
                
                <div className="absolute bottom-24 left-0 right-0 z-20">
                    <ScrollArea className="w-full whitespace-nowrap">
                        <div className="flex w-max space-x-4 px-4">
                            {cameraFilters.map(filter => (
                                <button key={filter.name} onClick={() => setSelectedFilter(filter)} className="flex flex-col items-center gap-1.5 text-white">
                                    <div className={cn("w-12 h-12 rounded-full border-2 bg-black overflow-hidden", selectedFilter.name === filter.name ? "border-primary" : "border-white/50")}>
                                         <div className={cn("w-full h-full bg-cover bg-center", filter.className)} style={{backgroundImage: `url(https://picsum.photos/seed/filterpreview/50)`}}></div>
                                    </div>
                                    <span className="text-xs font-semibold">{filter.name}</span>
                                </button>
                            ))}
                        </div>
                        <ScrollBar orientation="horizontal" />
                    </ScrollArea>
                </div>

                <div className="absolute bottom-4 left-4 right-4 z-10 flex justify-between items-center">
                    <Button onClick={() => fileInputRef.current?.click()} size="icon" variant="secondary" className="rounded-full">
                        <ImageUp />
                    </Button>
                    <button
                        onPointerDown={handlePointerDown}
                        onPointerUp={handlePointerUp}
                        onClick={handleCaptureClick}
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
            </>
        );
    }

    return (
        <main className="fixed inset-0 z-50 bg-black flex flex-col">
            <header className="p-2 flex items-center">
                <Button variant="ghost" size="icon" onClick={() => router.back()} className="text-white hover:bg-white/20 hover:text-white">
                    <ArrowLeft />
                </Button>
            </header>
            <div className="flex-1 relative flex items-center justify-center">
                {renderContent()}
            </div>
        </main>
    );
}
