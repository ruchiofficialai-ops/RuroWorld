
'use client';

import { useState, ChangeEvent, FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import { Loader2, Upload } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import Image from 'next/image';
import { useUser } from '@/hooks/use-user';
import { useRouter } from 'next/navigation';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Label } from '@/components/ui/label';
import { uploadFile } from '@/lib/storage-service';
import { ImageCropper } from '@/components/image-cropper';

const extractHashtags = (text: string): string[] => {
  const regex = /#(\w+)/g;
  const matches = text.match(regex);
  if (!matches) return [];
  // Return unique tags without the '#' symbol
  return [...new Set(matches.map(tag => tag.substring(1)))];
};

export default function CreateImagePostPage() {
  const [text, setText] = useState('');
  const [imageToCrop, setImageToCrop] = useState<string | null>(null);
  const [croppedImageFile, setCroppedImageFile] = useState<File | null>(null);
  const [croppedImagePreview, setCroppedImagePreview] = useState<string | null>(null);

  const [isPosting, setIsPosting] = useState(false);
  const { toast } = useToast();
  const { user, userData } = useUser();
  const router = useRouter();


  const handleImageSelect = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.type.startsWith('image/')) {
        setImageToCrop(URL.createObjectURL(file));
      } else {
        toast({ title: "Invalid file type", description: "Please select an image file.", variant: "destructive" });
      }
    }
  }

  const onCropComplete = (blob: Blob) => {
    const file = new File([blob], 'post_image.jpg', { type: 'image/jpeg' });
    setCroppedImageFile(file);
    setCroppedImagePreview(URL.createObjectURL(file));
    setImageToCrop(null);
  }

  const handlePost = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!croppedImageFile || !user || !userData) {
      toast({
        title: 'Cannot create post',
        description: 'You must be logged in and have an image to post.',
        variant: 'destructive',
      });
      return;
    }

    setIsPosting(true);
    try {
      const tags = extractHashtags(text);
      
      const imagePath = `posts/${user.uid}/images/${Date.now()}_${croppedImageFile.name}`;

      const formData = new FormData();
      formData.append('file', croppedImageFile);
      formData.append('path', imagePath);
      
      const finalImageUrl = await uploadFile(formData);
      
      await addDoc(collection(db, 'posts'), {
        authorId: user.uid,
        authorUsername: userData.username,
        authorAvatarUrl: userData.photoURL,
        type: 'image',
        textContent: text,
        imageUrl: finalImageUrl,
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
    <main className="container mx-auto max-w-2xl p-4 sm:p-6 lg:p-8">
       <div className="flex flex-col items-center space-y-6 sm:space-y-8">
        <div className="text-center">
          <h1 className="text-3xl sm:text-4xl font-bold font-headline text-primary">Create Image Post</h1>
          <p className="mt-2 text-base sm:text-lg text-muted-foreground">
            Upload a photo and share it with your followers.
          </p>
        </div>
        <Card className="w-full glass-card border-none shadow-lg">
          <CardContent className="p-4 sm:p-6">
            <form onSubmit={handlePost} className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                  <div className="space-y-4">
                    <Textarea
                      name="text"
                      placeholder="Write a caption with #hashtags..."
                      className="min-h-[250px] sm:min-h-[300px] text-base bg-background/50"
                      value={text}
                      onChange={(e) => setText(e.target.value)}
                    />
                  </div>

                  <Card className="aspect-square w-full bg-background/50 flex items-center justify-center relative overflow-hidden">
                    {!croppedImagePreview && (
                        <Label htmlFor="image-upload" className="w-full h-full cursor-pointer flex flex-col items-center justify-center space-y-4 text-center p-4">
                            <Upload className="h-10 w-10 text-muted-foreground" />
                            <p className="text-muted-foreground text-sm">
                                Click to upload a photo.
                            </p>
                            <input id="image-upload" name="file" type="file" className="sr-only" accept="image/*" onChange={handleImageSelect} />
                        </Label>
                    )}

                    {croppedImagePreview && (
                      <>
                        <Label htmlFor="image-upload" className="absolute top-2 right-2 z-10 bg-background/70 p-2 rounded-full cursor-pointer hover:bg-background">
                            <Upload className="h-5 w-5 text-foreground" />
                            <input id="image-upload" name="file" type="file" className="sr-only" accept="image/*" onChange={handleImageSelect} />
                        </Label>
                        <Image
                            src={croppedImagePreview}
                            alt="Post preview"
                            fill
                            className="object-cover"
                        />
                     </>
                    )}
                  </Card>
                </div>
                 <div className="mt-6">
                    <Button
                        type="submit"
                        disabled={isPosting || !croppedImageFile}
                        className="w-full bg-accent hover:bg-accent/90 text-accent-foreground"
                        size="lg"
                    >
                        {isPosting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Post to RuroWorld'}
                    </Button>
                </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
