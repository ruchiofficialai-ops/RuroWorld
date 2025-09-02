
'use client';

import { useState, useEffect, useRef, ChangeEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Loader2, Camera as CameraIcon, ArrowLeft, ImageUp, Check, X, RotateCw, RefreshCw } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useUser } from '@/hooks/use-user';
import { useRouter } from 'next/navigation';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { cn } from '@/lib/utils';
import Image from 'next/image';
import { dareList } from '@/lib/dummy-data';

const getRandomDare = () => dareList[Math.floor(Math.random() * dareList.length)];

export default function SecretDarePage() {
    const { toast } = useToast();
    const router = useRouter();

    const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
    const [mediaFile, setMediaFile] = useState<File | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    
    const [isPosting, setIsPosting] = useState(false);
    const [isRecording, setIsRecording] = useState(false);
    const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
    const [currentDare, setCurrentDare] = useState(getRandomDare());

    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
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
        
        if (facingMode === 'user') {
            ctx.translate(canvas.width, 0);
            ctx.scale(-1, 1);
        }

        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        canvas.toBlob(blob => {
            if (blob) {
                const file = new File([blob], "dare.jpg", { type: "image/jpeg" });
                setMediaFile(file);
                setPreviewUrl(URL.createObjectURL(file));
            }
        }, 'image/jpeg');
    };

    const handlePost = async () => {
        toast({ title: 'Dare Complete!', description: 'Great job! This is just for fun for now.' });
        handleReset();
    };

    const handleReset = () => {
        setMediaFile(null);
        setPreviewUrl(null);
    }
    
    const handleNewDare = () => {
        setCurrentDare(getRandomDare());
    }

    const renderContent = () => {
        if (previewUrl) {
            return (
                 <div className="relative w-full h-full rounded-lg overflow-hidden bg-black flex items-center justify-center">
                     <Image src={previewUrl} alt="Dare preview" fill className="object-contain" />
                     <div className="absolute top-4 left-4 right-4 z-10 flex justify-end">
                        <Button onClick={handleReset} variant="ghost" size="icon" className="bg-black/50 text-white hover:bg-black/70">
                           <X className="h-5 w-5" />
                        </Button>
                     </div>
                     <div className="absolute bottom-4 left-4 right-4 z-10">
                        <Button onClick={handlePost} size="lg" disabled={isPosting} className="w-full bg-accent hover:bg-accent/90 text-accent-foreground rounded-full">
                            {isPosting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Check className="mr-2 h-4 w-4" />} I did it!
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
                    <AlertDescription>Please allow camera access in your browser settings to use this feature.</AlertDescription>
                </Alert>
            );
        }
        
        return (
             <div className="w-full h-full rounded-lg overflow-hidden bg-black flex flex-col">
                <div className="absolute top-16 left-4 right-4 z-20 text-center">
                    <div className="bg-black/50 text-white p-4 rounded-xl shadow-lg">
                        <h3 className="text-lg font-bold">Your Dare:</h3>
                        <p className="text-2xl font-light">{currentDare}</p>
                    </div>
                </div>

                <div className="flex-1 relative">
                     <video ref={videoRef} className={cn("w-full h-full object-cover transform-gpu", facingMode === 'user' ? 'scale-x-[-1]' : '')} autoPlay muted playsInline />
                </div>
                <canvas ref={canvasRef} className="hidden" />
                
                <div className="relative z-10 p-4 flex justify-between items-center">
                     <Button variant="secondary" className="rounded-full" onClick={handleNewDare}>
                        <RefreshCw className="mr-2 h-4 w-4"/> New Dare
                    </Button>
                     <button
                        onClick={capturePhoto}
                        className={cn(
                            "w-20 h-20 rounded-full border-4 border-white bg-transparent transition-all duration-200"
                        )}
                     />
                     <Button size="icon" variant="secondary" className="rounded-full" onClick={handleToggleCamera}>
                        <RotateCw />
                    </Button>
                </div>
            </div>
        )
    }

    return (
        <main className="fixed inset-0 z-50 bg-black flex flex-col">
             <header className="p-2 flex items-center z-20">
                <Button variant="ghost" size="icon" onClick={() => router.back()} className="text-white hover:bg-white/20 hover:text-white">
                    <ArrowLeft />
                </Button>
                 <h2 className="text-white font-bold ml-2">Ruro Secret Dare Camera 📸🤡</h2>
            </header>
            <div className="flex-1 relative flex items-center justify-center -mt-12">
                 {renderContent()}
            </div>
        </main>
    )
}
