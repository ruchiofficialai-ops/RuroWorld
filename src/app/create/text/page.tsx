
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, ArrowLeft } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useUser } from '@/hooks/use-user';
import { useRouter } from 'next/navigation';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { cn } from '@/lib/utils';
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
  const { toast } = useToast();
  const { user, userData } = useUser();
  const router = useRouter();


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

      await addDoc(collection(db, 'posts'), {
        authorId: user.uid,
        authorUsername: userData.username,
        authorAvatarUrl: userData.photoURL,
        type: 'text',
        textContent: text,
        imageUrl: null,
        tags: tags,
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
                <div className="space-y-2">
                    <label className="text-sm font-medium">Background Color</label>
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
