
'use client';

import { useState, useEffect, useRef, ChangeEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Loader2, Camera as CameraIcon, ArrowLeft, ImageUp, Check, X, RotateCw, Users, Star, Type, Smile, Wand2, ZoomIn, ZoomOut } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useUser } from '@/hooks/use-user';
import { useRouter } from 'next/navigation';
import { addStory } from '@/lib/firebase-actions';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { cn } from '@/lib/utils';
import Image from 'next/image';
import { uploadFile } from '@/lib/storage-service';
import { Input } from '@/components/ui/input';
import type { StoryTextElement } from '@/types';
import { Slider } from '@/components/ui/slider';
import { Card, CardContent } from '@/components/ui/card';

// New Story Editor Components

const textStyles = [
  { name: 'Simple', className: 'text-white font-bold text-shadow-md' },
  { name: 'Boxed', className: 'bg-white text-black font-bold p-2 rounded-lg' },
  { name: 'Shadow', className: 'text-white font-bold text-shadow-lg' },
  { name: 'Neon', className: 'text-yellow-300 font-bold animate-pulse' },
  { name: 'Gradient', className: 'bg-gradient-to-r from-primary to-accent text-transparent bg-clip-text font-extrabold' },
];

const stickerOptions = [
    { type: 'emoji', content: '😍' },
    { type: 'emoji', content: '😂' },
    { type: 'emoji', content: '🥳' },
    { type: 'emoji', content: '🤡' },
    { type: 'emoji', content: '🤩' },
    { type: 'emoji', content: '👻' },
    { type: 'text', content: 'Happy Birthday' },
    { type: 'text', content: 'Happy Anniversary' },
    { type: 'text', content: 'Congratulations!' },
    { type: 'text', content: 'OMG!' },
];

const EditorOverlay = ({ children, onPostStory }: { children: React.ReactNode, onPostStory: (visibility: 'public' | 'close_friends', elements: StoryTextElement[]) => void }) => {
    const [elements, setElements] = useState<StoryTextElement[]>([]);
    const [isAddingText, setIsAddingText] = useState(false);
    const [isAddingSticker, setIsAddingSticker] = useState(false);
    const [isPosting, setIsPosting] = useState(false);

    const handleAddText = () => {
        setIsAddingText(true);
        setIsAddingSticker(false);
    };
    
    const handleAddSticker = () => {
        setIsAddingSticker(true);
        setIsAddingText(false);
    }
    
    const onTextSubmit = (text: string, style: string) => {
        setElements([...elements, { type: 'text', content: text, style, x: 50, y: 50, scale: 1, rotation: 0 }]);
        setIsAddingText(false);
    }

    const onStickerSelect = (sticker: { type: string, content: string }) => {
        setElements([...elements, { type: 'emoji', content: sticker.content, style: 'default', x: 50, y: 50, scale: 1, rotation: 0 }]);
        setIsAddingSticker(false);
    }
    
    const handlePost = async (visibility: 'public' | 'close_friends') => {
        setIsPosting(true);
        await onPostStory(visibility, elements);
        setIsPosting(false);
    }

    return (
        <div className="absolute inset-0 z-10 flex flex-col justify-between p-4 pointer-events-none">
            <div className="flex justify-end gap-2 pointer-events-auto">
                <Button variant="ghost" size="icon" className="bg-black/50 text-white" onClick={handleAddText}><Type /></Button>
                <Button variant="ghost" size="icon" className="bg-black/50 text-white" onClick={handleAddSticker}><Smile /></Button>
            </div>
            
            <div className="flex-1 relative">
                {/* Render the actual media */}
                {children}
                {/* Render draggable text/sticker elements over the media */}
                {elements.map((el, index) => (
                    <div key={index} className="absolute" style={{ left: `${el.x}%`, top: `${el.y}%`, transform: `translate(-50%, -50%) scale(${el.scale}) rotate(${el.rotation}deg)`}}>
                        {el.type === 'text' && <span className={cn('text-2xl', el.style)}>{el.content}</span>}
                        {el.type === 'emoji' && <span className="text-6xl animate-pulse">{el.content}</span>}
                    </div>
                ))}
            </div>

            <div className="flex justify-between items-center gap-2 pointer-events-auto">
                <Button onClick={() => handlePost('public')} size="lg" disabled={isPosting} className="flex-1 bg-accent hover:bg-accent/90 text-accent-foreground rounded-full">
                    {isPosting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Users className="mr-2 h-4 w-4" />} Your Story
                </Button>
                <Button onClick={() => handlePost('close_friends')} size="lg" disabled={isPosting} className="flex-1 bg-green-500 hover:bg-green-600 text-white rounded-full">
                    {isPosting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Star className="mr-2 h-4 w-4" />} Close Friends
                </Button>
            </div>
            
             {isAddingText && (
                <div className="absolute inset-0 bg-black/70 flex flex-col justify-center items-center pointer-events-auto">
                    <TextEntry onDone={onTextSubmit} onCancel={() => setIsAddingText(false)} />
                </div>
            )}
             {isAddingSticker && (
                <div className="absolute bottom-20 left-0 right-0 p-4 pointer-events-auto">
                    <StickerPanel onSelect={onStickerSelect} onCancel={() => setIsAddingSticker(false)}/>
                </div>
            )}
        </div>
    )
}

const TextEntry = ({ onDone, onCancel }: { onDone: (text: string, style: string) => void, onCancel: () => void}) => {
    const [text, setText] = useState('');
    const [style, setStyle] = useState(textStyles[0].className);

    const handleSubmit = () => {
        if(text.trim()) onDone(text, style);
    }

    return (
        <div className="w-full max-w-sm flex flex-col items-center gap-4">
            <Input 
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Type something..."
                className={cn("text-center text-2xl h-auto p-2 bg-transparent border-none text-white focus-visible:ring-0", style)}
            />
            <div className="flex gap-2 bg-black/50 p-2 rounded-full">
                {textStyles.map(s => (
                    <button key={s.name} onClick={() => setStyle(s.className)} className={cn("h-8 w-8 rounded-full border-2", s.className === style ? 'border-white' : 'border-transparent')}>Aa</button>
                ))}
            </div>
            <div className="flex gap-2">
                 <Button onClick={onCancel} variant="outline">Cancel</Button>
                 <Button onClick={handleSubmit}>Done</Button>
            </div>
        </div>
    )
}

const StickerPanel = ({ onSelect, onCancel }: { onSelect: (sticker: any) => void, onCancel: () => void }) => (
    <Card className="glass-card">
        <CardContent className="p-4 grid grid-cols-4 gap-4">
            {stickerOptions.map((sticker, i) => (
                 <button key={i} onClick={() => onSelect(sticker)} className="text-4xl hover:scale-125 transition-transform">
                    {sticker.type === 'emoji' ? sticker.content : <span className="text-sm font-bold bg-white text-black p-2 rounded-lg">{sticker.content}</span>}
                </button>
            ))}
        </CardContent>
    </Card>
)

export default function CreateStoryPage() {
    const { toast } = useToast();
    const { user, userData } = useUser();
    const router = useRouter();

    const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
    const [mediaFile, setMediaFile] = useState<File | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [mediaType, setMediaType] = useState<'image' | 'video'>('image');
    
    const [isRecording, setIsRecording] = useState(false);
    const [isHolding, setIsHolding] = useState(false);
    const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
    
    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const holdTimeoutRef = useRef<NodeJS.Timeout | null>(null);
    const streamRef = useRef<MediaStream | null>(null);
    
    const [trackCapabilities, setTrackCapabilities] = useState<any>(null);
    const [zoom, setZoom] = useState(1);

    const getCameraPermission = async (mode: 'user' | 'environment') => {
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
        }
        setTrackCapabilities(null);
        setZoom(1);

        try {
            const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: mode }, audio: true });
            streamRef.current = stream;
            setHasCameraPermission(true);
            if (videoRef.current) {
                videoRef.current.srcObject = stream;
            }
            const videoTrack = stream.getVideoTracks()[0];
            if (videoTrack && 'getCapabilities' in videoTrack) {
                 const capabilities = videoTrack.getCapabilities();
                 if (capabilities.zoom) {
                     setTrackCapabilities(capabilities);
                 }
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
    
     useEffect(() => {
        if (!streamRef.current || !trackCapabilities?.zoom) return;
        const videoTrack = streamRef.current.getVideoTracks()[0];
        videoTrack.applyConstraints({ advanced: [{ zoom: zoom }] })
            .catch(e => console.error("Failed to apply zoom", e));
    }, [zoom, trackCapabilities]);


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
        
        if (facingMode === 'user') {
            ctx.translate(canvas.width, 0);
            ctx.scale(-1, 1);
        }

        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        
        canvas.toBlob(blob => {
            if (blob) {
                const file = new File([blob], "story.jpg", { type: "image/jpeg" });
                setMediaFile(file);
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

    const handlePostStory = async (visibility: 'public' | 'close_friends', elements: StoryTextElement[]) => {
        if (!mediaFile || !user || !userData) {
            toast({ title: "Cannot create story", description: "You must be logged in and select a file.", variant: "destructive" });
            return;
        }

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
                textElements: elements,
            });

            toast({ title: "Story posted!", description: `Your story is now live for your ${visibility === 'public' ? 'followers' : 'close friends'}.` });
            router.push('/');
        } catch (error) {
            console.error("Error creating story:", error);
            const errorMessage = error instanceof Error ? error.message : "Something went wrong.";
            toast({ title: "Story Creation Failed", description: errorMessage, variant: "destructive" });
        }
    };
    
    const renderContent = () => {
        if (previewUrl) {
            return (
                <div className="relative w-full h-full rounded-lg overflow-hidden bg-black flex items-center justify-center">
                    <EditorOverlay onPostStory={handlePostStory}>
                         {mediaType === 'image' ? (
                            <Image src={previewUrl} alt="Story preview" fill className="object-contain" />
                         ) : (
                            <video src={previewUrl} className="w-full h-full object-contain" autoPlay controls loop />
                         )}
                    </EditorOverlay>
                     <div className="absolute top-4 left-4 right-4 z-20 flex justify-between">
                        <Button variant="ghost" size="icon" onClick={() => { setPreviewUrl(null); setMediaFile(null); }} className="bg-black/50 text-white hover:bg-black/70">
                           <X className="h-5 w-5" />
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
                <div className={cn("absolute inset-0")}>
                    <video ref={videoRef} className={cn("w-full h-full object-cover transform-gpu", facingMode === 'user' ? 'scale-x-[-1]' : '')} autoPlay muted playsInline />
                </div>
                <canvas ref={canvasRef} className="hidden" />

                {trackCapabilities?.zoom && (
                    <div className="absolute bottom-36 left-4 right-4 z-20">
                         <div className="w-full max-w-xs mx-auto bg-black/30 rounded-full p-2 flex items-center gap-2">
                             <ZoomOut className="text-white h-5 w-5" />
                             <Slider 
                                min={trackCapabilities.zoom.min}
                                max={trackCapabilities.zoom.max}
                                step={trackCapabilities.zoom.step}
                                value={[zoom]}
                                onValueChange={(vals) => setZoom(vals[0])}
                             />
                             <ZoomIn className="text-white h-5 w-5" />
                         </div>
                    </div>
                )}

                <div className="relative z-10 bottom-4 left-4 right-4 flex justify-between items-center px-4">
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
