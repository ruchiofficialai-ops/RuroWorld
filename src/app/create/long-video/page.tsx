
'use client';

import { useState, FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import { Loader2, Upload, Video, TriangleAlert } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useUser } from '@/hooks/use-user';
import { useRouter } from 'next/navigation';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { uploadFile } from '@/lib/storage-service';
import Image from 'next/image';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

const extractHashtags = (text: string): string[] => {
  const regex = /#(\w+)/g;
  const matches = text.match(regex);
  if (!matches) return [];
  // Return unique tags without the '#' symbol
  return [...new Set(matches.map(tag => tag.substring(1)))];
};

export default function CreateLongVideoPage() {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null);
  const [thumbnailPreview, setThumbnailPreview] = useState<string | null>(null);
  const [isPosting, setIsPosting] = useState(false);
  
  const { toast } = useToast();
  const { user, userData } = useUser();
  const router = useRouter();

  const handleVideoFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.type.startsWith('video/')) {
        setVideoFile(file);
      } else {
        toast({ title: "Invalid file type", description: "Please select a video file.", variant: "destructive" });
      }
    }
  };

  const handleThumbnailFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
       if (file.type.startsWith('image/')) {
        setThumbnailFile(file);
        setThumbnailPreview(URL.createObjectURL(file));
      } else {
        toast({ title: "Invalid file type", description: "Please select an image file for the thumbnail.", variant: "destructive" });
      }
    }
  };

  const handlePost = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!title.trim() || !videoFile || !thumbnailFile || !user || !userData) {
      toast({
        title: 'Missing information',
        description: 'Please provide a title, a video file, and a thumbnail.',
        variant: 'destructive',
      });
      return;
    }

    setIsPosting(true);
    try {
      // 1. Upload Video
      const videoPath = `posts/${user.uid}/videos/${Date.now()}_${videoFile.name}`;
      const videoFormData = new FormData();
      videoFormData.append('file', videoFile);
      videoFormData.append('path', videoPath);
      const videoUrl = await uploadFile(videoFormData);

      // 2. Upload Thumbnail
      const thumbnailPath = `posts/${user.uid}/thumbnails/${Date.now()}_${thumbnailFile.name}`;
      const thumbnailFormData = new FormData();
      thumbnailFormData.append('file', thumbnailFile);
      thumbnailFormData.append('path', thumbnailPath);
      const imageUrl = await uploadFile(thumbnailFormData);
      
      // 3. Extract hashtags
      const tags = extractHashtags(description);

      // 4. Create Post Document
      await addDoc(collection(db, 'posts'), {
        authorId: user.uid,
        authorUsername: userData.username,
        authorAvatarUrl: userData.photoURL,
        type: 'long-video',
        title: title,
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
        title: 'Video Posted!',
        description: 'Your video is now live.',
      });
      router.push('/');
    } catch (error) {
       console.error('Error creating post:', error);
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
          <h1 className="text-3xl sm:text-4xl font-bold font-headline text-primary">Upload Long Video</h1>
          <p className="mt-2 text-base sm:text-lg text-muted-foreground">
            Share your story, tutorial, or vlog with the world. Use #hashtags to reach more people.
          </p>
        </div>
        <Card className="w-full glass-card border-none shadow-lg">
          <CardContent className="p-4 sm:p-6">
            <form onSubmit={handlePost} className="space-y-6">
              <Input
                placeholder="Video Title"
                className="text-lg h-12"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />

              <Textarea
                placeholder="Video Description with #hashtags..."
                className="min-h-[150px]"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="video-upload" className="block text-sm font-medium text-foreground mb-2">Upload Video</label>
                  <div className="flex items-center justify-center w-full">
                    <label htmlFor="video-upload" className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-lg cursor-pointer hover:bg-muted/50">
                      <div className="flex flex-col items-center justify-center pt-5 pb-6">
                        <Upload className="w-8 h-8 mb-2 text-muted-foreground" />
                        <p className="mb-2 text-sm text-muted-foreground">{videoFile ? videoFile.name : "Click to upload video"}</p>
                      </div>
                      <Input id="video-upload" type="file" className="hidden" accept="video/*" onChange={handleVideoFileChange} />
                    </label>
                  </div> 
                </div>

                <div>
                  <label htmlFor="thumbnail-upload" className="block text-sm font-medium text-foreground mb-2">Upload Thumbnail</label>
                   <div className="flex items-center justify-center w-full">
                     <label htmlFor="thumbnail-upload" className="relative flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-lg cursor-pointer hover:bg-muted/50 overflow-hidden">
                       {thumbnailPreview ? (
                         <Image src={thumbnailPreview} alt="Thumbnail preview" fill className="object-cover" />
                       ) : (
                         <div className="flex flex-col items-center justify-center pt-5 pb-6">
                           <Upload className="w-8 h-8 mb-2 text-muted-foreground" />
                           <p className="mb-2 text-sm text-muted-foreground text-center">Click to upload thumbnail</p>
                         </div>
                       )}
                      <Input id="thumbnail-upload" type="file" className="hidden" accept="image/*" onChange={handleThumbnailFileChange} />
                    </label>
                  </div>
                </div>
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
                    disabled={isPosting || !videoFile || !thumbnailFile || !title}
                    className="w-full bg-accent hover:bg-accent/90 text-accent-foreground"
                    size="lg"
                >
                    {isPosting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Post Video'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
