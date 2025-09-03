
'use client';

import { useState, ChangeEvent, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, Video, X, ArrowLeft } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useUser } from '@/hooks/use-user';
import { useRouter } from 'next/navigation';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { uploadFile } from '@/lib/storage-service';
import Image from 'next/image';
import { CreatorAgreementDialog } from '@/components/creator-agreement-dialog';

const extractHashtags = (text: string): string[] => {
  const regex = /#(\w+)/g;
  const matches = text.match(regex);
  if (!matches) return [];
  return [...new Set(matches.map(tag => tag.substring(1)))];
};

export default function CreateReelPage() {
  const [caption, setCaption] = useState('');
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isPosting, setIsPosting] = useState(false);
  const { toast } = useToast();
  const { user, userData } = useUser();
  const router = useRouter();
  const videoInputRef = useRef<HTMLInputElement>(null);
  const [showAgreement, setShowAgreement] = useState(true);

  const handleVideoChange = async (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const url = URL.createObjectURL(file);

      // Validate video duration and aspect ratio
      const videoElement = document.createElement('video');
      videoElement.src = url;

      videoElement.onloadedmetadata = () => {
        const duration = videoElement.duration;
        if (duration > 90) { // Max 90 seconds
          toast({
            title: "Video Too Long",
            description: "Reels cannot be longer than 1 minute and 30 seconds.",
            variant: "destructive",
          });
          // Reset the input
          if(videoInputRef.current) videoInputRef.current.value = "";
          return;
        }

        const aspectRatio = videoElement.videoWidth / videoElement.videoHeight;
        // Allow for some tolerance, e.g., 9:16 is ~0.56. We can allow anything less than 1 (portrait).
        if (aspectRatio > 1.1) {
            toast({
                title: "Invalid Aspect Ratio",
                description: "Please upload a vertical video (e.g., 9:16).",
                variant: "destructive",
            });
             if(videoInputRef.current) videoInputRef.current.value = "";
            return;
        }
        
        // If validation passes
        setVideoFile(file);
        setPreviewUrl(url);
      };
    }
  };

  const handlePost = async () => {
    if (!videoFile || !user || !userData) {
      toast({
        title: 'Cannot create reel',
        description: 'You must be logged in and select a video to post.',
        variant: 'destructive',
      });
      return;
    }

    setIsPosting(true);
    try {
      // 1. Upload video to Firebase Storage
      const videoPath = `posts/${user.uid}/reels/${Date.now()}_${videoFile.name}`;
      const videoUrl = await uploadFile(videoFile, videoPath);

      // We won't generate a thumbnail for reels to keep it simple, 
      // but in a real app you might generate one on the server.
      
      const tags = extractHashtags(caption);

      await addDoc(collection(db, 'posts'), {
        authorId: user.uid,
        authorUsername: userData.username,
        authorAvatarUrl: userData.photoURL,
        type: 'reel',
        textContent: caption,
        videoUrl: videoUrl,
        imageUrl: null, // No separate thumbnail for now
        tags: tags,
        likes: {},
        likesCount: 0,
        commentsCount: 0,
        createdAt: serverTimestamp(),
      });

      toast({
        title: 'Reel Posted!',
        description: 'Your reel has been shared.',
      });
      router.push('/reels');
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

  if (showAgreement) {
      return (
          <CreatorAgreementDialog
              onAccept={() => setShowAgreement(false)}
              onCancel={() => router.back()}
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
            <CardTitle>Create a New Reel</CardTitle>
          </div>
          <CardDescription className="ml-14">
            Upload a short video (max 1:30 min) and share it with your friends.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div 
                className="aspect-[9/16] w-full max-w-sm mx-auto rounded-lg border-2 border-dashed flex items-center justify-center relative bg-muted/30"
                onClick={() => videoInputRef.current?.click()}
            >
              {previewUrl ? (
                <>
                  <video src={previewUrl} className="object-contain h-full w-full rounded-lg" autoPlay loop muted />
                   <Button 
                        size="icon" 
                        variant="destructive" 
                        className="absolute top-2 right-2 z-10"
                        onClick={(e) => {
                            e.stopPropagation();
                            setPreviewUrl(null);
                            setVideoFile(null);
                            if(videoInputRef.current) videoInputRef.current.value = "";
                        }}
                    >
                        <X className="h-4 w-4" />
                   </Button>
                </>
              ) : (
                <div className="cursor-pointer text-center p-8">
                  <Video className="mx-auto h-12 w-12 text-muted-foreground" />
                  <p className="mt-2 text-sm text-muted-foreground">Click to upload a video</p>
                </div>
              )}
               <input ref={videoInputRef} id="video-upload" type="file" className="hidden" accept="video/mp4,video/quicktime,video/x-matroska,video/webm" onChange={handleVideoChange} />
            </div>

            <Textarea
              placeholder="Write a caption... (use #hashtags!)"
              className="min-h-[100px]"
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
            />
          </div>

          <div className="mt-6">
            <Button
              onClick={handlePost}
              disabled={isPosting || !videoFile}
              className="w-full bg-accent hover:bg-accent/90 text-accent-foreground"
              size="lg"
            >
              {isPosting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Post Reel'}
            </Button>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
