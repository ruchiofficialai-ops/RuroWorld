

'use client';

import { useState, useRef, ChangeEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, ArrowLeft, Music, Play, Pause } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useUser } from '@/hooks/use-user';
import { useRouter } from 'next/navigation';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { cn } from '@/lib/utils';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { shayariCategories } from '@/lib/shayari-data';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { uploadFile } from '@/lib/storage-service';


const extractHashtags = (text: string): string[] => {
  const regex = /#(\w+)/g;
  const matches = text.match(regex);
  if (!matches) return [];
  return [...new Set(matches.map(tag => tag.substring(1)))];
};

const colorOptions = {
    background: ['#0d0c22', '#2c3e50', '#fd746c', '#000000', '#ff4e50', '#1A2980', '#000000'],
    text: ['#FFFFFF', '#FFFFFF', '#2A2A72', '#F8FFAE', '#F9D423', '#26D0CE', '#FF0084']
}

export default function CreateTextPostPage() {
  const [text, setText] = useState('');
  const [isPosting, setIsPosting] = useState(false);
  const [backgroundColor, setBackgroundColor] = useState(colorOptions.background[0]);
  const [textColor, setTextColor] = useState(colorOptions.text[0]);
  const [shayariCategory, setShayariCategory] = useState<string | undefined>(undefined);
  const [musicFile, setMusicFile] = useState<File | null>(null);
  const [musicPreviewUrl, setMusicPreviewUrl] = useState<string | null>(null);
  const { toast } = useToast();
  const { user, userData } = useUser();
  const router = useRouter();

  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);


  const handlePost = async () => {
    if (!text.trim() || !user || !userData) {
      toast({
        title: 'Cannot create post',
        description: 'You must be logged in and have some content to post.',
        variant: 'destructive',
      });
      return;
    }

    setIsPosting(true);
    try {
      const tags = extractHashtags(text);
      let musicUrl = null;
      if (musicFile) {
        const musicPath = `posts/${user.uid}/music/${Date.now()}_${musicFile.name}`;
        musicUrl = await uploadFile(musicFile, musicPath);
      }

      await addDoc(collection(db, 'posts'), {
        authorId: user.uid,
        authorUsername: userData.username,
        authorAvatarUrl: userData.photoURL,
        type: 'text',
        textContent: text,
        imageUrl: null,
        musicUrl: musicUrl,
        tags: tags,
        shayariCategory: shayariCategory,
        likes: {},
        likesCount: 0,
        commentsCount: 0,
        createdAt: serverTimestamp(),
        style: {
            backgroundColor,
            textColor,
        }
      });

      toast({
        title: 'Post Created!',
        description: 'Your thoughts have been shared with the world.',
      });
      router.push('/');
    } catch (error) {
       console.error('Error creating post:', error);
       const errorMessage = error instanceof Error ? error.message : 'Something went wrong. Please try again.';
       toast({
        title: 'Post Creation Failed',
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
    <main className="container mx-auto max-w-2xl p-4">
       <div className="flex flex-col items-center space-y-6">
        <Card className="w-full glass-card border-none shadow-lg">
           <CardHeader>
            <div className="flex items-center gap-4 mb-2">
                <Button variant="ghost" size="icon" onClick={() => router.back()}>
                    <ArrowLeft />
                </Button>
                <CardTitle>Create a Text Post</CardTitle>
            </div>
            <CardDescription className="ml-14">
                Write your heart out. Share a poem, a thought, or a story. Use #hashtags to get discovered.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
                <Textarea
                  placeholder="Type your Shayari, poem, or thoughts with #hashtags..."
                  className="min-h-[250px] sm:min-h-[300px] text-lg sm:text-sm transition-colors duration-300"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  style={{ backgroundColor, color: textColor, textShadow: `0 0 5px ${textColor}` }}
                />

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                        <Label>Background Style</Label>
                        <div className="flex gap-2 flex-wrap">
                            {colorOptions.background.map((bg, index) => (
                                <button
                                    key={bg}
                                    onClick={() => handleColorSelect(bg, colorOptions.text[index])}
                                    className={cn(
                                        "h-8 w-8 rounded-full border-2 transition-transform",
                                        backgroundColor === bg ? 'border-ring scale-110' : 'border-transparent'
                                    )}
                                    style={{ backgroundColor: bg }}
                                    aria-label={`Select color ${bg}`}
                                />
                            ))}
                        </div>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="category">Shayari Category</Label>
                         <Select onValueChange={setShayariCategory} value={shayariCategory}>
                            <SelectTrigger id="category">
                                <SelectValue placeholder="Select a category (optional)" />
                            </SelectTrigger>
                            <SelectContent>
                                {shayariCategories.map((cat) => (
                                    <SelectItem key={cat.slug} value={cat.slug}>
                                        <div className="flex items-center gap-2">
                                            <cat.icon className="h-4 w-4" />
                                            {cat.name}
                                        </div>
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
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
                    {isPosting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Post to RuroWorld'}
                </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
