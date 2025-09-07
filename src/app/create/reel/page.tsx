
'use client';

import { useState, ChangeEvent, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, Video, X, ArrowLeft, Star } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useUser } from '@/hooks/use-user';
import { useRouter } from 'next/navigation';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { uploadFile } from '@/lib/storage-service';
import { CreatorAgreementDialog } from '@/components/creator-agreement-dialog';
import { getUserByUsername, sendMessage } from '@/lib/firebase-actions';
import { Dialog, DialogHeader, DialogTitle, DialogDescription, DialogContent, DialogFooter } from '@/components/ui/dialog';

const extractHashtags = (text: string): string[] => {
  const regex = /#(\w+)/g;
  const matches = text.match(regex);
  if (!matches) return [];
  return [...new Set(matches.map(tag => tag.substring(1)))];
};

const ReelsCreatorDialog = ({ onContinue, onCancel, isRedirecting }: { onContinue: () => void, onCancel: () => void, isRedirecting: boolean }) => (
    <Dialog open={true} onOpenChange={(isOpen) => !isOpen && onCancel()}>
        <DialogContent>
            <DialogHeader>
                <DialogTitle className="flex items-center gap-2"><Star className="text-yellow-400" /> Become a Reels Creator!</DialogTitle>
                <DialogDescription>
                    To upload Reels, you need a "Reels Creator" badge. Subscribe for only ₹19 per month.
                </DialogDescription>
            </DialogHeader>
            <p className="font-bold text-center text-4xl">₹19 <span className="text-lg font-normal text-muted-foreground">/ month</span></p>
            <DialogFooter>
                <Button variant="outline" onClick={onCancel}>Cancel</Button>
                <Button onClick={onContinue} disabled={isRedirecting}>
                    {isRedirecting ? <Loader2 className="animate-spin" /> : "Continue"}
                </Button>
            </DialogFooter>
        </DialogContent>
    </Dialog>
);


export default function CreateReelPage() {
  const [caption, setCaption] = useState('');
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isPosting, setIsPosting] = useState(false);
  const { toast } = useToast();
  const { user, userData, loading: userLoading } = useUser();
  const router = useRouter();
  const videoInputRef = useRef<HTMLInputElement>(null);
  
  const [showAgreement, setShowAgreement] = useState(false);
  const [showCreatorPrompt, setShowCreatorPrompt] = useState(false);
  const [isRedirecting, setIsRedirecting] = useState(false);

  useEffect(() => {
    if (userLoading) return;
    if (!user) {
        router.push('/login');
        return;
    }
    if (userData && !userData.isCreator && !userData.isOwner) {
        setShowCreatorPrompt(true);
    } else if (userData && (userData.isCreator || userData.isOwner)) {
        setShowAgreement(true);
    }
  }, [user, userData, userLoading, router]);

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
        if (aspectRatio > 1.1) {
            toast({
                title: "Invalid Aspect Ratio",
                description: "Please upload a vertical video (e.g., 9:16).",
                variant: "destructive",
            });
             if(videoInputRef.current) videoInputRef.current.value = "";
            return;
        }
        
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
      const videoPath = `posts/${user.uid}/reels/${Date.now()}_${videoFile.name}`;
      const videoUrl = await uploadFile(videoFile, videoPath);

      const tags = extractHashtags(caption);

      await addDoc(collection(db, 'posts'), {
        authorId: user.uid,
        authorUsername: userData.username,
        authorAvatarUrl: userData.photoURL,
        type: 'reel',
        textContent: caption,
        videoUrl: videoUrl,
        imageUrl: null, 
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

  const handleReelsCreatorPrompt = async () => {
    if (!user) return;
    setIsRedirecting(true);
    try {
        const adminUser = await getUserByUsername('ruroworld');
        if (adminUser) {
            const chatId = [user.uid, adminUser.uid].sort().join('_');
            const messageText = "नमस्ते, मैं एक Reels Creator बनना चाहता हूँ और ₹19/माह की सदस्यता लेना चाहता हूँ।";
            
            await sendMessage({
                chatId,
                senderId: user.uid,
                receiverId: adminUser.uid,
                text: messageText,
            });

            toast({ title: "Redirecting to admin...", description: "Please complete the process in the chat." });
            router.push(`/chat/${chatId}`);
        } else {
             toast({ title: "Admin user not found", variant: "destructive" });
             setIsRedirecting(false);
        }
    } catch (error) {
        toast({ title: "Could not start chat", variant: "destructive" });
        setIsRedirecting(false);
    }
  };


   if (userLoading) {
    return <div className="flex items-center justify-center h-screen"><Loader2 className="animate-spin h-8 w-8" /></div>
  }

  if (showCreatorPrompt) {
    return (
        <ReelsCreatorDialog
            onContinue={handleReelsCreatorPrompt}
            onCancel={() => router.back()}
            isRedirecting={isRedirecting}
        />
    )
  }

  if (showAgreement) {
      return (
          <CreatorAgreementDialog
              onAccept={() => setShowAgreement(false)}
              onCancel={() => router.back()}
          />
      )
  }
  
  if (!userData || (!userData.isCreator && !userData.isOwner)) {
    // This view is shown while the useEffect logic decides where to redirect or what to show.
    return <div className="flex items-center justify-center h-screen"><Loader2 className="animate-spin h-8 w-8" /></div>;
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
