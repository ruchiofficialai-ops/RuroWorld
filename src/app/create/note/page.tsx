
'use client';

import { useState, useRef, ChangeEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, ArrowLeft, Music, Play, Pause, Wand2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useUser } from '@/hooks/use-user';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { uploadFile } from '@/lib/storage-service';
import { postNote } from '@/lib/firebase-actions';

const colorOptions = [
    { bg: '#1a2a6c', text: '#ffffff' }, // Deep Blue
    { bg: '#2c3e50', text: '#ffffff' }, // Charcoal
    { bg: '#fd746c', text: '#2A2A72' }, // Coral
    { bg: '#000000', text: '#F8FFAE' }, // Black & Yellow
    { bg: '#ff4e50', text: '#F9D423' }, // Red & Yellow
    { bg: '#8E2DE2', text: '#ffffff' }, // Purple
    { bg: '#1A2980', text: '#26D0CE' }, // Blue & Teal
    { bg: '#FF0084', text: '#000000' }, // Pink & Black
];

export default function CreateNotePage() {
  const [text, setText] = useState('');
  const [isPosting, setIsPosting] = useState(false);
  const [backgroundColor, setBackgroundColor] = useState(colorOptions[0].bg);
  const [textColor, setTextColor] = useState(colorOptions[0].text);
  const [musicFile, setMusicFile] = useState<File | null>(null);
  const [musicPreviewUrl, setMusicPreviewUrl] = useState<string | null>(null);
  const { toast } = useToast();
  const { user } = useUser();
  const router = useRouter();

  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);


  const handlePost = async () => {
    if (!text.trim() || !user) {
      toast({
        title: 'Cannot create note',
        description: 'You must be logged in and have some content to post.',
        variant: 'destructive',
      });
      return;
    }

    setIsPosting(true);
    try {
      await postNote({
        userId: user.uid,
        text,
        musicFile,
        backgroundColor,
        textColor,
      });

      toast({
        title: 'Note Posted!',
        description: 'Your note is now live for 24 hours.',
      });
      router.push('/inbox');
    } catch (error) {
       console.error('Error creating note:', error);
       const errorMessage = error instanceof Error ? error.message : 'Something went wrong. Please try again.';
       toast({
        title: 'Note Creation Failed',
        description: errorMessage,
        variant: 'destructive',
      });
    } finally {
      setIsPosting(false);
    }
  };
  
  const handleColorSelect = (bg: string, text: string) => {
    setBackgroundColor(bg);
    setTextColor(text);
  }

  const handleMusicChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
        const file = e.target.files[0];
        if (file.size > 10 * 1024 * 1024) { // 10MB limit
            toast({ title: "Music file too large", description: "Please select a file smaller than 10MB.", variant: "destructive" });
            return;
        }
        setMusicFile(file);
        setMusicPreviewUrl(URL.createObjectURL(file));
        setIsPlaying(false);
    }
  };
  
  const togglePlay = () => {
    if (audioRef.current) {
        if (isPlaying) {
            audioRef.current.pause();
        } else {
            audioRef.current.play();
        }
        setIsPlaying(!isPlaying);
    }
  }

  return (
    <main className="container mx-auto max-w-2xl p-4 flex items-center justify-center min-h-screen">
       <div className="w-full">
        <Card className="w-full glass-card border-none shadow-lg">
           <CardHeader>
            <div className="flex items-center gap-4 mb-2">
                <Button variant="ghost" size="icon" onClick={() => router.back()}>
                    <ArrowLeft />
                </Button>
                <CardTitle>Create a Note</CardTitle>
            </div>
            <CardDescription className="ml-14">
                Share a thought, a song, or a feeling for 24 hours.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
                <Textarea
                  placeholder="Leave a note..."
                  className="h-48 text-2xl text-center flex items-center justify-center transition-colors duration-300"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  style={{ backgroundColor, color: textColor }}
                  maxLength={140}
                />

                <div className="space-y-2">
                    <Label>Background Style</Label>
                    <div className="flex gap-2 flex-wrap">
                        {colorOptions.map((color, index) => (
                            <button
                                key={index}
                                onClick={() => handleColorSelect(color.bg, color.text)}
                                className={cn(
                                    "h-8 w-8 rounded-full border-2 transition-transform",
                                    backgroundColor === color.bg ? 'border-ring scale-110' : 'border-transparent'
                                )}
                                style={{ backgroundColor: color.bg }}
                                aria-label={`Select color ${color.bg}`}
                            />
                        ))}
                    </div>
                </div>

                <div>
                    <Label htmlFor="music-upload">Add Music (optional)</Label>
                    <div className="flex items-center gap-2 mt-2">
                        <Input id="music-upload" type="file" accept="audio/*" onChange={handleMusicChange} className="flex-1"/>
                        {musicPreviewUrl && (
                            <>
                             <audio ref={audioRef} src={musicPreviewUrl} onEnded={() => setIsPlaying(false)} />
                             <Button type="button" size="icon" variant="outline" onClick={togglePlay}>
                                {isPlaying ? <Pause /> : <Play />}
                             </Button>
                            </>
                        )}
                    </div>
                </div>
            </div>
             <div className="mt-6">
                <Button
                    onClick={handlePost}
                    disabled={isPosting || !text.trim()}
                    className="w-full bg-accent hover:bg-accent/90 text-accent-foreground"
                    size="lg"
                >
                    {isPosting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Post Note'}
                </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
