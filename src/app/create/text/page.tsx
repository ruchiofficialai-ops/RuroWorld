
'use client';

import { useState, ChangeEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import { Loader2, Wand2, Image as ImageIcon, Upload } from 'lucide-react';
import { generateImage, GenerateImageOutput } from '@/ai/flows/generate-image-flow';
import { useToast } from '@/hooks/use-toast';
import Image from 'next/image';
import { useUser } from '@/hooks/use-user';
import { useRouter } from 'next/navigation';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db, storage } from '@/lib/firebase';
import { ref, uploadBytes, getDownloadURL, uploadString } from 'firebase/storage';
import { Label } from '@/components/ui/label';

const extractHashtags = (text: string): string[] => {
  const regex = /#(\w+)/g;
  const matches = text.match(regex);
  if (!matches) return [];
  // Return unique tags without the '#' symbol
  return [...new Set(matches.map(tag => tag.substring(1)))];
};

export default function CreateTextPostPage() {
  const [text, setText] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedImage, setGeneratedImage] = useState<GenerateImageOutput | null>(null);
  const [localImageFile, setLocalImageFile] = useState<File | null>(null);
  const [localImagePreview, setLocalImagePreview] = useState<string | null>(null);

  const [isPosting, setIsPosting] = useState(false);
  const { toast } = useToast();
  const { user, userData } = useUser();
  const router = useRouter();

  const handleGenerateImage = async () => {
    if (!text.trim()) {
      toast({
        title: 'Text is empty',
        description: 'Please write some Shayari or text to generate an image.',
        variant: 'destructive',
      });
      return;
    }
    setIsGenerating(true);
    setLocalImageFile(null);
    setLocalImagePreview(null);
    try {
      const result = await generateImage({ prompt: text });
      setGeneratedImage(result);
    } catch (error) {
      console.error('Failed to generate image:', error);
      toast({
        title: 'Image Generation Failed',
        description: 'Could not generate an image. Please try again.',
        variant: 'destructive',
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleImageUpload = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.type.startsWith('image/')) {
        setLocalImageFile(file);
        setLocalImagePreview(URL.createObjectURL(file));
        setGeneratedImage(null); // Clear AI image if user uploads their own
      } else {
        toast({ title: "Invalid file type", description: "Please select an image file.", variant: "destructive" });
      }
    }
  }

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
      let finalImageUrl: string | null = null;

      if (localImageFile) {
        // User uploaded their own image
        const storageRef = ref(storage, `posts/${user.uid}/images/${Date.now()}_${localImageFile.name}`);
        const uploadResult = await uploadBytes(storageRef, localImageFile);
        finalImageUrl = await getDownloadURL(uploadResult.ref);
      } else if (generatedImage?.imageUrl) {
        // AI generated image exists
        const storageRef = ref(storage, `posts/${user.uid}/images/${Date.now()}.jpg`);
        const uploadResult = await uploadString(storageRef, generatedImage.imageUrl, 'data_url');
        finalImageUrl = await getDownloadURL(uploadResult.ref);
      }

      await addDoc(collection(db, 'posts'), {
        authorId: user.uid,
        authorUsername: userData.username,
        authorAvatarUrl: userData.photoURL,
        type: finalImageUrl ? 'image' : 'text',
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
        description: 'Your Shayari has been shared with the world.',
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

  return (
    <main className="container mx-auto max-w-2xl p-4 sm:p-6 lg:p-8">
       <div className="flex flex-col items-center space-y-6 sm:space-y-8">
        <div className="text-center">
          <h1 className="text-3xl sm:text-4xl font-bold font-headline text-primary">Create Post</h1>
          <p className="mt-2 text-base sm:text-lg text-muted-foreground">
            Write your heart out. Let AI create a visual masterpiece or upload your own.
          </p>
        </div>
        <Card className="w-full glass-card border-none shadow-lg">
          <CardContent className="p-4 sm:p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
              <div className="space-y-4">
                <Textarea
                  placeholder="Type your Shayari, poem, or thoughts with #hashtags..."
                  className="min-h-[250px] sm:min-h-[300px] text-base bg-background/50"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                />
                 <Button
                  onClick={handleGenerateImage}
                  disabled={isGenerating || !text.trim()}
                  className="w-full"
                  size="lg"
                >
                  {isGenerating ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Wand2 className="mr-2 h-4 w-4" />
                  )}
                  Generate Background
                </Button>
              </div>

              <Card className="aspect-square w-full bg-background/50 flex items-center justify-center relative overflow-hidden">
                 <Label htmlFor="image-upload" className="absolute top-2 right-2 z-10 bg-background/70 p-2 rounded-full cursor-pointer hover:bg-background">
                  <Upload className="h-5 w-5 text-foreground" />
                  <input id="image-upload" type="file" className="sr-only" accept="image/*" onChange={handleImageUpload} />
                </Label>

                {isGenerating && (
                   <div className="flex flex-col items-center justify-center space-y-4 text-center">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    <p className="text-muted-foreground text-sm">Generating visual poetry...</p>
                  </div>
                )}
                {!isGenerating && (localImagePreview || generatedImage?.imageUrl) && (
                  <Image
                    src={localImagePreview || generatedImage!.imageUrl}
                    alt="Post background"
                    fill
                    className="object-cover"
                  />
                )}
                 {!isGenerating && !localImagePreview && !generatedImage && (
                   <div className="flex flex-col items-center justify-center space-y-4 text-center p-4">
                      <ImageIcon className="h-10 w-10 text-muted-foreground" />
                      <p className="text-muted-foreground text-sm">
                        Generate an AI image or upload your own.
                      </p>
                  </div>
                 )}
              </Card>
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
