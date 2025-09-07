

'use client';

import { useState, ChangeEvent, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, Image as ImageIcon, X, ArrowLeft, Music, Play, Pause } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useUser } from '@/hooks/use-user';
import { useRouter } from 'next/navigation';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { uploadFile } from '@/lib/storage-service';
import Image from 'next/image';
import { ImageCropper } from '@/components/image-cropper';
import { Input } from '@/components/ui/input';

const extractHashtags = (text: string): string[] => {
  const regex = /#(\w+)/g;
  const matches = text.match(regex);
  if (!matches) return [];
  return [...new Set(matches.map(tag => tag.substring(1)))];
};

export default function CreateImagePostPage() {
  const [caption, setCaption] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imageToCrop, setImageToCrop] = useState<string | null>(null);
  const [musicFile, setMusicFile] = useState<File | null>(null);
  const [musicPreviewUrl, setMusicPreviewUrl] = useState<string | null>(null);

  const [isPosting, setIsPosting] = useState(false);
  const { toast } = useToast();
  const { user, userData } = useUser();
  const router = useRouter();
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  const handleImageChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setImageToCrop(URL.createObjectURL(file));
    }
  };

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
  
  const onCropComplete = (file: File) => {
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setImageToCrop(null);
  }

  const handlePost = async () => {
    if (!imageFile || !user || !userData) {
      toast({
        title: 'Cannot create post',
        description: 'You must be logged in and select an image to post.',
        variant: 'destructive',
      });
      return;
    }

    setIsPosting(true);
    try {
      // 1. Upload image to Firebase Storage
      const imagePath = `posts/${user.uid}/images/${Date.now()}_${imageFile.name}`;
      const imageUrl = await uploadFile(imageFile, imagePath);

      // 2. Upload music if selected
      let musicUrl = null;
      if (musicFile) {
        const musicPath = `posts/${user.uid}/music/${Date.now()}_${musicFile.name}`;
        musicUrl = await uploadFile(musicFile, musicPath);
      }

      // 3. Extract hashtags from caption
      const tags = extractHashtags(caption);

      // 4. Create post document in Firestore
      await addDoc(collection(db, 'posts'), {
        authorId: user.uid,
        authorUsername: userData.username,
        authorAvatarUrl: userData.photoURL,
        type: 'image',
        textContent: caption,
        imageUrl: imageUrl,
        musicUrl: musicUrl,
        tags: tags,
        likes: {},
        likesCount: 0,
        commentsCount: 0,
        createdAt: serverTimestamp(),
      });

      toast({
        title: 'Post Created!',
        description: 'Your image has been shared with the world.',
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
  
  if (imageToCrop) {
      return (
        <ImageCropper 
          imageSrc={imageToCrop}
          onCropComplete={onCropComplete}
          onCancel={() => setImageToCrop(null)}
          aspect={1}
          cropShape="rect"
        />
      )
  }

  return (
    <main className="container mx-auto max-w-2xl p-4">
      <Card className="glass-card border-none shadow-lg">
        <CardHeader>
          <div className="flex items-center gap-4 mb-2">
            <Button variant="ghost" size="icon" onClick={() => router.back()}>
              <ArrowLeft />
            </Button>
            <CardTitle>Create an Image Post</CardTitle>
          </div>
          <CardDescription className="ml-14">
            Share a moment with your followers. A picture is worth a thousand words.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="aspect-square w-full rounded-lg border-2 border-dashed flex items-center justify-center relative bg-muted/30">
              {previewUrl ? (
                <>
                  <Image src={previewUrl} alt="Image preview" fill className="object-cover rounded-lg" />
                   <Button 
                        size="icon" 
                        variant="destructive" 
                        className="absolute top-2 right-2 z-10"
                        onClick={() => {
                            setPreviewUrl(null);
                            setImageFile(null);
                        }}
                    >
                        <X className="h-4 w-4" />
                   </Button>
                </>
              ) : (
                <label htmlFor="image-upload" className="cursor-pointer text-center p-8">
                  <ImageIcon className="mx-auto h-12 w-12 text-muted-foreground" />
                  <p className="mt-2 text-sm text-muted-foreground">Click to upload an image</p>
                  <input id="image-upload" type="file" className="sr-only" accept="image/*" onChange={handleImageChange} />
                </label>
              )}
            </div>

            <Textarea
              placeholder="Write a caption... (use #hashtags!)"
              className="min-h-[120px]"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
            />
             <div>
                <label htmlFor="music-upload" className="text-sm font-medium">Add Music (optional)</label>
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
              disabled={isPosting || !imageFile}
              className="w-full bg-accent hover:bg-accent/90 text-accent-foreground"
              size="lg"
            >
              {isPosting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Post to RuroWorld'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
