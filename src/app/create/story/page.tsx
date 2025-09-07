

'use client';

import { useState, useEffect, useRef, ChangeEvent, PointerEvent, TouchEvent, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Loader2, Camera as CameraIcon, ArrowLeft, ImageUp, RotateCw, Users, Star, Type, Smile, PlusCircle, X, Trash2, Music } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useUser } from '@/hooks/use-user';
import { useRouter } from 'next/navigation';
import { addStory } from '@/lib/firebase-actions';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { cn } from '@/lib/utils';
import Image from 'next/image';
import { uploadFile } from '@/lib/storage-service';
import { Input } from '@/components/ui/input';
import type { StoryElement } from '@/types';
import { Card, CardContent } from '@/components/ui/card';

// --- Helper Functions and Types ---
const getDistance = (p1: { clientX: number, clientY: number }, p2: { clientX: number, clientY: number }) => Math.sqrt(Math.pow(p2.clientX - p1.clientX, 2) + Math.pow(p2.clientY - p1.clientY, 2));
const getAngle = (p1: { clientX: number, clientY: number }, p2: { clientX: number, clientY: number }) => Math.atan2(p2.clientY - p1.clientY, p2.clientX - p1.clientX) * 180 / Math.PI;

// --- Editor Components ---

const textStyles = [
  { name: 'Simple', className: 'text-white font-bold text-shadow-md' },
  { name: 'Boxed', className: 'bg-white text-black font-bold p-2 rounded-lg' },
  { name: 'Shadow', className: 'text-white font-bold text-shadow-lg' },
  { name: 'Neon', className: 'text-yellow-300 font-bold animate-pulse' },
  { name: 'Gradient', className: 'bg-gradient-to-r from-primary to-accent text-transparent bg-clip-text font-extrabold' },
];

const stickerOptions = [
    { type: 'emoji', content: '😍' }, { type: 'emoji', content: '😂' }, { type: 'emoji', content: '🥳' },
    { type: 'emoji', content: '🤡' }, { type: 'emoji', content: '🤩' }, { type: 'emoji', content: '👻' },
    { type: 'emoji', content: '🔥' }, { type: 'emoji', content: '💯' }, { type: 'emoji', content: '🙏' },
    { type: 'emoji', content: '😎' }, { type: 'text', content: 'Happy Birthday' },
    { type: 'text', content: 'Happy Anniversary' }, { type: 'text', content: 'Congratulations!' },
    { type: 'text', content: 'OMG!' }, { type: 'text', content: 'Good Morning' }, { type: 'text', content: 'Good Night' },
];

const TextEntry = ({ onDone }: { onDone: (text: string, style: string) => void }) => {
    const [text, setText] = useState('');
    const [style, setStyle] = useState(textStyles[0].className);

    return (
        <div className="w-full h-full flex flex-col items-center justify-center gap-4 bg-black/70">
            <Input 
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Type something..."
                className={cn("text-center text-3xl h-auto p-2 bg-transparent border-none focus-visible:ring-0 w-full", style)}
            />
            <div className="flex gap-2 bg-black/50 p-2 rounded-full">
                {textStyles.map(s => (
                    <button key={s.name} onClick={() => setStyle(s.className)} className={cn("h-8 w-8 rounded-full border-2 text-white font-bold", s.className === style ? 'border-white' : 'border-transparent')} style={{backgroundColor: s.name === 'Boxed' ? 'white' : 'transparent'}}>Aa</button>
                ))}
            </div>
            <Button onClick={() => text.trim() && onDone(text, style)} className="mt-4">Done</Button>
        </div>
    )
}

const StickerPanel = ({ onSelect }: { onSelect: (sticker: any) => void }) => (
    <Card className="glass-card absolute bottom-24 left-4 right-4 z-30">
        <CardContent className="p-4 grid grid-cols-5 gap-4">
            {stickerOptions.map((sticker, i) => (
                 <button key={i} onClick={() => onSelect(sticker)} className="text-4xl hover:scale-125 transition-transform">
                    {sticker.type === 'emoji' ? sticker.content : <span className="text-sm font-bold bg-white text-black p-2 rounded-lg">{sticker.content}</span>}
                </button>
            ))}
        </CardContent>
    </Card>
)

const DraggableElement = ({ element, index, onUpdate, onSelect, isSelected, onDragStart, onDragEnd, setDeleteHover }: { 
    element: StoryElement, index: number, onUpdate: (index: number, newElement: StoryElement) => void, onSelect: (index: number | null) => void, 
    isSelected: boolean, onDragStart: () => void, onDragEnd: (shouldDelete: boolean) => void, setDeleteHover: (isHovering: boolean) => void 
}) => {
    const elRef = useRef<HTMLDivElement>(null);
    const pointers = useRef<{ [key: number]: PointerEvent }>({}).current;
    const isDraggingToDelete = useRef(false);

    const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
        e.preventDefault();
        (e.target as HTMLElement).setPointerCapture(e.pointerId);
        pointers[e.pointerId] = e;
        onSelect(index);
        onDragStart();
    };

    const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
        if (!pointers[e.pointerId]) return;

        const prevPointers = { ...pointers };
        pointers[e.pointerId] = e;

        const pointerIds = Object.keys(pointers);
        if (pointerIds.length === 1) { // Pan
            const dx = e.clientX - prevPointers[e.pointerId].clientX;
            const dy = e.clientY - prevPointers[e.pointerId].clientY;
            onUpdate(index, { ...element, x: element.x + (dx / window.innerWidth * 100), y: element.y + (dy / window.innerHeight * 100) });
            
            // Check if dragging over delete zone
            const deleteZone = document.getElementById('delete-zone');
            if (deleteZone) {
                const rect = deleteZone.getBoundingClientRect();
                isDraggingToDelete.current = e.clientX >= rect.left && e.clientX <= rect.right && e.clientY >= rect.top && e.clientY <= rect.bottom;
                setDeleteHover(isDraggingToDelete.current);
            }

        } else if (pointerIds.length === 2) { // Pinch & Rotate
            const p1 = pointers[pointerIds[0]];
            const p2 = pointers[pointerIds[1]];
            const prevP1 = prevPointers[pointerIds[0]];
            const prevP2 = prevPointers[pointerIds[1]];
            
            const dist = getDistance(p1, p2);
            const prevDist = getDistance(prevP1, prevP2);
            const scale = element.scale * (dist / prevDist);

            const angle = getAngle(p1, p2);
            const prevAngle = getAngle(prevP1, prevP2);
            const rotation = element.rotation + (angle - prevAngle);
            
            onUpdate(index, { ...element, scale, rotation });
        }
    };
    
    const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
        delete pointers[e.pointerId];
        onDragEnd(isDraggingToDelete.current);
        setDeleteHover(false);
        isDraggingToDelete.current = false;
    };
    
    return (
        <div
            ref={elRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className={cn("absolute touch-none p-2", isSelected ? "border-2 border-dashed border-white" : "")}
            style={{ 
                left: `${element.x}%`, top: `${element.y}%`, 
                transform: `translate(-50%, -50%) scale(${element.scale}) rotate(${element.rotation}deg)`,
                transition: isDraggingToDelete.current ? 'transform 0.2s ease-out' : 'none'
            }}
        >
             {element.type === 'text' && <span className={cn('text-2xl', element.style)}>{element.content}</span>}
             {element.type === 'emoji' && <span className="text-6xl cursor-move">{element.content}</span>}
             {element.type === 'sticker' && <span className="text-xl font-bold bg-white/80 text-black p-2 rounded-lg cursor-move">{element.content}</span>}
             {element.type === 'image' && element.content && <Image src={element.content} width={150} height={150} alt="story element" className="object-contain" />}
        </div>
    );
};

export default function CreateStoryPage() {
    const { toast } = useToast();
    const { user, userData } = useUser();
    const router = useRouter();

    // Media State
    const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
    const [mediaFile, setMediaFile] = useState<File | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [mediaType, setMediaType] = useState<'image' | 'video'>('image');
    
    // Camera Controls
    const [isRecording, setIsRecording] = useState(false);
    const [facingMode, setFacingMode] = useState<'user' | 'environment'>('user');
    const [trackCapabilities, setTrackCapabilities] = useState<any>(null);
    const [zoom, setZoom] = useState(1);
    const zoomDragStartY = useRef<number | null>(null);
    
    // Refs
    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const imageStickerInputRef = useRef<HTMLInputElement>(null);
    const musicInputRef = useRef<HTMLInputElement>(null);
    const mediaRecorderRef = useRef<MediaRecorder | null>(null);
    const streamRef = useRef<MediaStream | null>(null);
    
    // Editor State
    const [elements, setElements] = useState<StoryElement[]>([]);
    const [musicFile, setMusicFile] = useState<File | null>(null);
    const [isAddingText, setIsAddingText] = useState(false);
    const [isAddingSticker, setIsAddingSticker] = useState(false);
    const [isPosting, setIsPosting] = useState(false);
    const [selectedElementIndex, setSelectedElementIndex] = useState<number | null>(null);
    const [mainMediaTransform, setMainMediaTransform] = useState({ scale: 1, x: 0, y: 0 });
    const [isDraggingElement, setIsDraggingElement] = useState(false);
    const [isDeleteHover, setIsDeleteHover] = useState(false);

    const getCameraPermission = async (mode: 'user' | 'environment') => {
        if (streamRef.current) streamRef.current.getTracks().forEach(track => track.stop());
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: mode }, audio: true });
            streamRef.current = stream;
            setHasCameraPermission(true);
            if (videoRef.current) videoRef.current.srcObject = stream;
            
            const videoTrack = stream.getVideoTracks()[0];
            if (videoTrack && 'getCapabilities' in videoTrack) {
                const capabilities = videoTrack.getCapabilities();
                setTrackCapabilities(capabilities.zoom ? capabilities : null);
                setZoom(1); // Reset zoom
            }
        } catch (error) {
            console.error('Error accessing camera:', error);
            setHasCameraPermission(false);
        }
    };

    useEffect(() => { getCameraPermission(facingMode); }, [facingMode]);

     useEffect(() => {
        if (!streamRef.current || !trackCapabilities?.zoom) return;
        const videoTrack = streamRef.current.getVideoTracks()[0];
        videoTrack.applyConstraints({ advanced: [{ zoom: zoom }] }).catch(() => {});
    }, [zoom, trackCapabilities]);
    
    const handleToggleCamera = () => setFacingMode(prev => prev === 'user' ? 'environment' : 'user');

    const capturePhoto = () => {
        if (!videoRef.current || !canvasRef.current) return;
        const video = videoRef.current;
        const canvas = canvasRef.current;
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        if (facingMode === 'user') { ctx.translate(canvas.width, 0); ctx.scale(-1, 1); }
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(blob => {
            if (blob) {
                const file = new File([blob], "story.jpg", { type: "image/jpeg" });
                setMediaFile(file); setPreviewUrl(URL.createObjectURL(file)); setMediaType('image');
            }
        }, 'image/jpeg');
    };

    const startRecording = () => {
        if (!streamRef.current) return;
        setIsRecording(true);
        mediaRecorderRef.current = new MediaRecorder(streamRef.current);
        const chunks: Blob[] = [];
        mediaRecorderRef.current.ondataavailable = (event) => chunks.push(event.data);
        mediaRecorderRef.current.onstop = () => {
            const blob = new Blob(chunks, { type: 'video/webm' });
            const file = new File([blob], 'story.webm', { type: 'video/webm' });
            setMediaFile(file); setPreviewUrl(URL.createObjectURL(file)); setMediaType('video'); setIsRecording(false);
        };
        mediaRecorderRef.current.start();
        setTimeout(stopRecording, 90000);
    };

    const stopRecording = () => mediaRecorderRef.current?.state === "recording" && mediaRecorderRef.current.stop();
    
    const handleCapturePointerDown = (e: PointerEvent<HTMLButtonElement>) => {
        (e.target as HTMLElement).setPointerCapture(e.pointerId);
        if (isRecording) {
            stopRecording();
        } else {
             zoomDragStartY.current = e.clientY;
        }
    };
    
    const handleCapturePointerMove = (e: PointerEvent<HTMLButtonElement>) => {
        if (zoomDragStartY.current !== null && trackCapabilities?.zoom) {
            const deltaY = zoomDragStartY.current - e.clientY;
            const zoomChange = (deltaY / 200); // Sensitivity
            const newZoom = Math.max(trackCapabilities.zoom.min, Math.min(trackCapabilities.zoom.max, zoom + zoomChange));
            setZoom(newZoom);
        }
    };

    const handleCapturePointerUp = (e: PointerEvent<HTMLButtonElement>) => {
        (e.target as HTMLElement).releasePointerCapture(e.pointerId);
        if (zoomDragStartY.current !== null) { // It was a zoom drag or a tap
            const deltaY = Math.abs(e.clientY - zoomDragStartY.current);
            if (deltaY < 10) { // Consider it a tap if moved less than 10px
                capturePhoto();
            }
        }
        zoomDragStartY.current = null;
    };
    
    const handleFileSelect = (e: ChangeEvent<HTMLInputElement>, isSticker: boolean) => {
        if (!e.target.files?.[0]) return;
        const file = e.target.files[0];
        const url = URL.createObjectURL(file);
        
        if (isSticker) {
            setElements([...elements, { type: 'image', content: url, x: 50, y: 50, scale: 0.5, rotation: 0 }]);
        } else {
            setMediaFile(file); setPreviewUrl(url); setMediaType(file.type.startsWith('video') ? 'video' : 'image');
        }
    };

    const handleMusicSelect = (e: ChangeEvent<HTMLInputElement>) => {
        if (e.target.files?.[0]) {
            const file = e.target.files[0];
            setMusicFile(file);
            toast({ title: "Music added!", description: file.name });
        }
    }

    const handlePostStory = async (visibility: 'public' | 'close_friends') => {
        if (!mediaFile || !user || !userData) return;
        setIsPosting(true);
        try {
            let musicUrl = null;
            if (musicFile) {
                const musicPath = `stories/${user.uid}/music/${Date.now()}_${musicFile.name}`;
                musicUrl = await uploadFile(musicFile, musicPath);
            }

            const filePath = `stories/${user.uid}/${Date.now()}_${mediaFile.name}`;
            const mediaUrl = await uploadFile(mediaFile, filePath);
            await addStory({
                userId: user.uid, username: userData.username, authorAvatarUrl: userData.photoURL || '',
                mediaUrl: mediaUrl, type: mediaType, visibility: visibility,
                elements: elements,
                mediaTransform: mainMediaTransform,
                musicUrl: musicUrl,
            });
            toast({ title: "Story posted!" });
            router.push('/');
        } catch (error) {
            toast({ title: "Story Creation Failed", variant: "destructive" });
        } finally {
            setIsPosting(false);
        }
    };

    // Editor functions
    const onTextDone = (text: string, style: string) => {
        setElements([...elements, { type: 'text', content: text, style, x: 50, y: 50, scale: 1, rotation: 0 }]);
        setIsAddingText(false);
    }

    const onStickerSelect = (sticker: { type: 'emoji' | 'text', content: string }) => {
        setElements([...elements, { type: sticker.type === 'emoji' ? 'emoji' : 'sticker', content: sticker.content, x: 50, y: 50, scale: 1, rotation: 0 }]);
        setIsAddingSticker(false);
    }
    
    const updateElement = (index: number, newElement: StoryElement) => {
        setElements(prev => prev.map((el, i) => i === index ? newElement : el));
    };
    
    const handleDragEnd = (shouldDelete: boolean) => {
        setIsDraggingElement(false);
        if (shouldDelete && selectedElementIndex !== null) {
            setElements(prev => prev.filter((_, i) => i !== selectedElementIndex));
        }
        setSelectedElementIndex(null);
    };

    const renderPreview = () => (
        <div className="relative w-full h-full rounded-lg overflow-hidden bg-black flex items-center justify-center" onClick={() => setSelectedElementIndex(null)}>
            <div className="absolute inset-0 overflow-hidden">
                <div className="absolute inset-0" style={{ transform: `translate(${mainMediaTransform.x}px, ${mainMediaTransform.y}px) scale(${mainMediaTransform.scale})` }}>
                     {mediaType === 'image' ? (
                        <Image src={previewUrl!} alt="Story preview" layout="fill" className="object-contain" />
                     ) : (
                        <video src={previewUrl!} className="w-full h-full object-contain" autoPlay controls loop />
                     )}
                </div>
            </div>
             {elements.map((el, index) => (
                <DraggableElement 
                    key={index} 
                    element={el} 
                    index={index} 
                    onUpdate={updateElement} 
                    onSelect={setSelectedElementIndex} 
                    isSelected={selectedElementIndex === index}
                    onDragStart={() => setIsDraggingElement(true)}
                    onDragEnd={handleDragEnd}
                    setDeleteHover={setIsDeleteHover}
                />
            ))}
            {isAddingText && <div className="absolute inset-0 z-30"><TextEntry onDone={onTextDone} /></div>}
            {isAddingSticker && <div className="absolute bottom-0 left-0 right-0 z-30"><StickerPanel onSelect={onStickerSelect} /></div>}
            
            <div className="absolute inset-0 z-20 flex flex-col justify-between p-4">
                <div className="flex justify-between pointer-events-auto">
                   <Button variant="ghost" size="icon" onClick={() => { setPreviewUrl(null); setMediaFile(null); setElements([]); }} className="bg-black/50 text-white hover:bg-black/70">
                        <X className="h-5 w-5" />
                    </Button>
                   <div className="flex gap-2">
                        <Button variant="ghost" size="icon" className="bg-black/50 text-white" onClick={() => setIsAddingText(true)}><Type /></Button>
                        <Button variant="ghost" size="icon" className="bg-black/50 text-white" onClick={() => setIsAddingSticker(true)}><Smile /></Button>
                        <Button variant="ghost" size="icon" className="bg-black/50 text-white" onClick={() => imageStickerInputRef.current?.click()}><ImageUp /></Button>
                        <Button variant="ghost" size="icon" className="bg-black/50 text-white" onClick={() => musicInputRef.current?.click()}><Music /></Button>
                   </div>
                </div>
                 <div className="flex justify-between items-end gap-2 pointer-events-auto">
                    <Button onClick={() => handlePostStory('public')} size="lg" disabled={isPosting} className="flex-1 bg-accent hover:bg-accent/90 text-accent-foreground rounded-full h-12 text-base">
                        {isPosting ? <Loader2 className="animate-spin" /> : <><Users className="mr-2 h-5 w-5" /> Your Story</>}
                    </Button>
                    <div id="delete-zone" className={cn(
                        "transition-all duration-300 pointer-events-auto",
                        isDraggingElement ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-10',
                        isDeleteHover ? 'scale-125' : 'scale-100'
                    )}>
                        <Trash2 className="h-10 w-10 text-white bg-red-500/80 p-2 rounded-full"/>
                    </div>
                    <Button onClick={() => handlePostStory('close_friends')} size="lg" disabled={isPosting} className="flex-1 bg-green-500 hover:bg-green-600 text-white rounded-full h-12 text-base">
                        {isPosting ? <Loader2 className="animate-spin" /> : <><Star className="mr-2 h-5 w-5" /> Close Friends</>}
                    </Button>
                </div>
            </div>
        </div>
    );

    const renderCamera = () => (
         <div className="w-full h-full rounded-lg overflow-hidden bg-black flex flex-col justify-end">
            <div className={cn("absolute inset-0")}>
                <video ref={videoRef} className={cn("w-full h-full object-cover transform-gpu", facingMode === 'user' ? 'scale-x-[-1]' : '')} autoPlay muted playsInline />
            </div>
            <canvas ref={canvasRef} className="hidden" />
            <div className="relative z-10 bottom-4 left-4 right-4 flex justify-between items-center px-4">
                <Button onClick={() => fileInputRef.current?.click()} size="icon" variant="secondary" className="rounded-full">
                    <ImageUp />
                </Button>
                 <button
                    onPointerDown={handleCapturePointerDown}
                    onPointerUp={handleCapturePointerUp}
                    onPointerMove={handleCapturePointerMove}
                    onTouchStart={startRecording}
                    onTouchEnd={stopRecording}
                    className={cn(
                        "w-20 h-20 rounded-full border-4 border-white bg-transparent transition-all duration-200 touch-none",
                        isRecording && "scale-125 bg-red-500/50 animate-pulse"
                    )}
                 />
                 <Button size="icon" variant="secondary" className="rounded-full" onClick={handleToggleCamera}>
                    <RotateCw />
                </Button>
            </div>
        </div>
    );

    const renderContent = () => {
        if (hasCameraPermission === false) return <Alert variant="destructive"><CameraIcon className="h-4 w-4" /><AlertTitle>Camera Access Required</AlertTitle><AlertDescription>Please allow camera access in your browser settings.</AlertDescription></Alert>;
        if (hasCameraPermission === null) return <div className="flex justify-center items-center h-full"><Loader2 className="h-8 w-8 animate-spin text-white" /></div>;
        if (previewUrl) return renderPreview();
        return renderCamera();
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
            <input type="file" ref={fileInputRef} className="hidden" accept="image/*,video/*" onChange={(e) => handleFileSelect(e, false)} />
            <input type="file" ref={imageStickerInputRef} className="hidden" accept="image/*" onChange={(e) => handleFileSelect(e, true)} />
            <input type="file" ref={musicInputRef} className="hidden" accept="audio/*" onChange={handleMusicSelect} />
        </main>
    );
}


