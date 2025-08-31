
'use client';

import { useState, useRef, FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import { Loader2, Upload, Film, TriangleAlert } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useUser } from '@/hooks/use-user';
import { useRouter } from 'next/navigation';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { uploadFile } from '@/lib/storage-service';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Input } from '@/components/ui/input';

const extractHashtags = (text: string): string[] => {
  const regex = /#(\w+)/g;
  const matches = text.match(regex);
  if (!matches) return [];
  // Return unique tags without the '#' symbol
  return [...new Set(matches.map(tag => tag.substring(1)))];
};


export default function CreateReelPage() {
  const [description, setDescription] = useState('');
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [isPosting, setIsPosting] = useState(false);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const { toast } = useToast();
  const { user, userData } = useUser();
  const router = useRouter();

  const handleVideoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.type.startsWith('video/')) {
        setVideoFile(file);
        const url = URL.createObjectURL(file);
        if (videoRef.current) {
          videoRef.current.src = url;
        }
      } else {
        toast({ title: "Invalid file type", description: "Please select a video file.", variant: "destructive" });
      }
    }
  };

  const generateThumbnail = () => {
    return new Promise<Blob | null>((resolve) => {
        const video = videoRef.current;
        if (!video) {
            resolve(null);
            return;
        }
        
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext('2d');

        if (!ctx) {
            resolve(null);
            return;
        }
        
        video.currentTime = 1; // Capture frame at 1 second
        
        video.onseeked = () => {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            canvas.toBlob(resolve, 'image/jpeg');
        };
    });
  };


  const handlePost = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!videoFile || !user || !userData) {
      toast({
        title: 'Missing information',
        description: 'Please provide a video file to create a Reel.',
        variant: 'destructive',
      });
      return;
    }

    setIsPosting(true);
    try {
      // 1. Generate thumbnail
      const thumbnailBlob = await generateThumbnail();
      if (!thumbnailBlob) {
          throw new Error('Could not generate thumbnail.');
      }
      
      const thumbnailFile = new File([thumbnailBlob], `thumb_${Date.now()}.jpg`, { type: 'image/jpeg' });

      // 2. Upload Video
      const videoPath = `posts/${user.uid}/reels/videos/${Date.now()}_${videoFile.name}`;
      const videoFormData = new FormData();
      videoFormData.append('file', videoFile);
      videoFormData.append('path', videoPath);
      const videoUrl = await uploadFile(videoFormData);

      // 3. Upload Thumbnail
      const thumbnailPath = `posts/${user.uid}/reels/thumbnails/${thumbnailFile.name}`;
      const thumbnailFormData = new FormData();
      thumbnailFormData.append('file', thumbnailFile);
      thumbnailFormData.append('path', thumbnailPath);
      const imageUrl = await uploadFile(thumbnailFormData);

      // 4. Extract hashtags
      const tags = extractHashtags(description);

      // 5. Create Post Document
      await addDoc(collection(db, 'posts'), {
        authorId: user.uid,
        authorUsername: userData.username,
        authorAvatarUrl: userData.photoURL,
        type: 'reel',
        textContent: description,
        videoUrl: videoUrl,
        imageUrl: imageUrl, // For thumbnail
        tags: tags,
        likes: {},
        likesCount: 0,
        commentsCount: 0,
        createdAt: serverTimestamp(),
      });

      toast({
        title: 'Reel Posted!',
        description: 'Your reel is now live.',
      });
      router.push('/reels');
    } catch (error) {
       console.error('Error creating reel:', error);
       toast({
        title: 'Post Creation Failed',
        description: 'Something went wrong. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsPosting(false);
    }
  };

  return (
    <main className="container mx-auto max-w-2xl p-4 sm:p-6 lg:p-8">
       <div className="flex flex-col items-center space-y-6 sm:space-y-8">
        <div className="text-center">
          <h1 className="text-3xl sm:text-4xl font-bold font-headline text-primary">Create a Reel</h1>
          <p className="mt-2 text-base sm:text-lg text-muted-foreground">
            Upload a short video and share it with everyone.
          </p>
        </div>
        <Card className="w-full glass-card border-none shadow-lg">
          <CardContent className="p-4 sm:p-6">
            <form onSubmit={handlePost} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                  <div className="space-y-4">
                     <Textarea
                      placeholder="Add a caption with #hashtags..."
                      className="min-h-[150px] sm:min-h-[200px] text-base bg-background/50"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                    />
                     <div className="flex items-center justify-center w-full">
                      <label htmlFor="video-upload" className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-lg cursor-pointer hover:bg-muted/50">
                        <div className="flex flex-col items-center justify-center pt-5 pb-6">
                          <Upload className="w-8 h-8 mb-2 text-muted-foreground" />
                          <p className="mb-2 text-sm text-muted-foreground text-center">{videoFile ? videoFile.name : "Click to upload video"}</p>
                        </div>
                        <Input id="video-upload" type="file" className="hidden" accept="video/*" onChange={handleVideoFileChange} />
                      </label>
                    </div> 
                  </div>

                  <Card className="aspect-[9/16] w-full bg-background/50 flex items-center justify-center relative overflow-hidden">
                    <video ref={videoRef} className="w-full h-full object-cover" playsInline muted loop />
                     {!videoFile && (
                       <div className="flex flex-col items-center justify-center space-y-4 text-center p-4">
                          <Film className="h-10 w-10 text-muted-foreground" />
                          <p className="text-muted-foreground text-sm">
                            Your video preview will appear here.
                          </p>
                      </div>
                     )}
                  </Card>
                </div>
                 
                 <Alert variant="destructive" className="bg-destructive/10 border-destructive/50 text-destructive">
                  <TriangleAlert className="h-4 w-4 !text-destructive" />
                  <AlertTitle>Copyright Warning</AlertTitle>
                  <AlertDescription>
                    Using copyrighted songs or videos is prohibited. You are solely responsible for the content you upload. Any copyright infringement may result in legal action against you. The app and its creators are not responsible for user-generated content.
                  </AlertDescription>
                </Alert>

                 <div className="mt-6">
                    <Button
                        type="submit"
                        disabled={isPosting || !videoFile}
                        className="w-full bg-accent hover:bg-accent/90 text-accent-foreground"
                        size="lg"
                    >
                        {isPosting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Post Reel'}
                    </Button>
                </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
