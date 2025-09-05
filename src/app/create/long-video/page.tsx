

'use client';

import { useState, ChangeEvent, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, Video, X, Upload, ArrowLeft } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useUser } from '@/hooks/use-user';
import { useRouter } from 'next/navigation';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { uploadFile } from '@/lib/storage-service';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { CreatorAgreementDialog } from '@/components/creator-agreement-dialog';
import { checkCreatorStatus } from '@/lib/firebase-actions';

const extractHashtags = (text: string): string[] => {
  const regex = /#(\w+)/g;
  const matches = text.match(regex);
  if (!matches) return [];
  return [...new Set(matches.map(tag => tag.substring(1)))];
};

export default function CreateLongVideoPostPage() {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [videoPreviewUrl, setVideoPreviewUrl] = useState<string | null>(null);
  const [thumbnailPreviewUrl, setThumbnailPreviewUrl] = useState<string | null>(null);
  
  const [isPosting, setIsPosting] = useState(false);
  const { toast } = useToast();
  const { user, userData } = useUser();
  const router = useRouter();
  
  const videoInputRef = useRef<HTMLInputElement>(null);
  const thumbnailInputRef = useRef<HTMLInputElement>(null);
  const [showAgreement, setShowAgreement] = useState(false);
  const [isCreator, setIsCreator] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

   useEffect(() => {
    if (!user) return;
    setIsLoading(true);
    checkCreatorStatus(user.uid)
      .then(() => setIsCreator(true))
      .catch((error) => {
        if (error.message.startsWith('redirect_to_chat:')) {
          const chatId = error.message.split(':')[1];
          router.push(chatId);
        } else {
          toast({ title: "Verification Failed", description: "Could not verify your creator status.", variant: "destructive" });
          router.back();
        }
      })
      .finally(() => setIsLoading(false));
  }, [user, router, toast]);

  const handleVideoChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setVideoFile(file);
      setVideoPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handleThumbnailChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setThumbnailFile(file);
      setThumbnailPreviewUrl(URL.createObjectURL(file));
    }
  };

  const handlePost = async () => {
    if (!videoFile || !thumbnailFile || !title.trim() || !user || !userData) {
      toast({
        title: 'Cannot create post',
        description: 'You must provide a title, a video, and a thumbnail.',
        variant: 'destructive',
      });
      return;
    }

    setIsPosting(true);
    try {
      const videoPath = `posts/${user.uid}/videos/${Date.now()}_${videoFile.name}`;
      const videoUrl = await uploadFile(videoFile, videoPath);

      const thumbnailPath = `posts/${user.uid}/thumbnails/${Date.now()}_${thumbnailFile.name}`;
      const thumbnailUrl = await uploadFile(thumbnailFile, thumbnailPath);
      
      const tags = extractHashtags(description);

      await addDoc(collection(db, 'posts'), {
        authorId: user.uid,
        authorUsername: userData.username,
        authorAvatarUrl: userData.photoURL,
        type: 'long-video',
        title: title,
        textContent: description,
        videoUrl: videoUrl,
        imageUrl: thumbnailUrl, // Using imageUrl for thumbnail
        tags: tags,
        likes: {},
        likesCount: 0,
        commentsCount: 0,
        createdAt: serverTimestamp(),
      });

      toast({
        title: 'Video Posted!',
        description: 'Your video is now live.',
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

  if (isLoading) {
    return (
        <div className="flex flex-col items-center justify-center h-screen">
            <Loader2 className="h-8 w-8 animate-spin" />
            <p className="mt-2 text-muted-foreground">Verifying creator status...</p>
        </div>
    )
  }

  if (!isCreator) {
    return null; // Redirect is handled in useEffect
  }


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
            <CardTitle>Upload a Video</CardTitle>
          </div>
          <CardDescription className="ml-14">
            Share your knowledge, stories, or creations with the world.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          
          <div className="space-y-2">
            <Label htmlFor="title">Title</Label>
            <Input id="title" placeholder="Your amazing video title" value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              placeholder="Tell viewers about your video (use #hashtags!)"
              className="min-h-[120px]"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
             <div className="space-y-2">
                <Label>Video File</Label>
                <div 
                    className="aspect-video w-full rounded-lg border-2 border-dashed flex items-center justify-center relative bg-muted/30 cursor-pointer"
                    onClick={() => videoInputRef.current?.click()}
                >
                    {videoPreviewUrl ? (
                         <video src={videoPreviewUrl} className="w-full h-full object-cover rounded-lg" />
                    ) : (
                        <div className="text-center p-4">
                            <Video className="mx-auto h-12 w-12 text-muted-foreground" />
                            <p className="mt-2 text-sm text-muted-foreground">Click to upload video</p>
                        </div>
                    )}
                </div>
                 <input ref={videoInputRef} id="video-upload" type="file" className="hidden" accept="video/*" onChange={handleVideoChange} />
             </div>
             <div className="space-y-2">
                <Label>Thumbnail Image</Label>
                 <div 
                    className="aspect-video w-full rounded-lg border-2 border-dashed flex items-center justify-center relative bg-muted/30 cursor-pointer bg-cover bg-center"
                    style={{ backgroundImage: thumbnailPreviewUrl ? `url(${thumbnailPreviewUrl})` : 'none' }}
                     onClick={() => thumbnailInputRef.current?.click()}
                >
                    {!thumbnailPreviewUrl && (
                        <div className="text-center p-4">
                            <Upload className="mx-auto h-12 w-12 text-muted-foreground" />
                            <p className="mt-2 text-sm text-muted-foreground">Click to upload thumbnail</p>
                        </div>
                    )}
                </div>
                <input ref={thumbnailInputRef} id="thumbnail-upload" type="file" className="hidden" accept="image/*" onChange={handleThumbnailChange} />
             </div>
          </div>

          <div>
            <Button
              onClick={handlePost}
              disabled={isPosting || !videoFile || !thumbnailFile || !title}
              className="w-full bg-accent hover:bg-accent/90 text-accent-foreground"
              size="lg"
            >
              {isPosting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Post to RuroWorld'}
            </Button>
          </div>
