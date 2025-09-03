
'use client';

import { useState, ChangeEvent, FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/hooks/use-user';
import { useToast } from '@/hooks/use-toast';
import { createSeries } from '@/lib/firebase-actions';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ArrowLeft, Loader2, Image as ImageIcon } from 'lucide-react';
import Image from 'next/image';

export default function CreateSeriesPage() {
    const router = useRouter();
    const { user, userData } = useUser();
    const { toast } = useToast();

    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [coverFile, setCoverFile] = useState<File | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleCoverChange = (e: ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            setCoverFile(file);
            setPreviewUrl(URL.createObjectURL(file));
        }
    };

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        if (!user || !userData || !title || !description || !coverFile) {
            toast({
                title: "All fields are required",
                description: "Please fill out all details and upload a cover image.",
                variant: "destructive"
            });
            return;
        }

        setIsSubmitting(true);
        try {
            const newSeries = await createSeries({
                title,
                description,
                coverImageFile: coverFile,
                creatorId: user.uid,
                creatorUsername: userData.username,
                creatorPhotoURL: userData.photoURL || '',
            });

            toast({
                title: "Series Created!",
                description: "Your new series is ready for episodes."
            });
            router.push(`/series/${newSeries.id}`);

        } catch (error) {
            console.error("Error creating series:", error);
            toast({
                title: "Creation Failed",
                description: "There was an error creating your series. Please try again.",
                variant: "destructive"
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <main className="container mx-auto max-w-2xl p-4">
            <form onSubmit={handleSubmit}>
                <Card className="glass-card border-none shadow-lg">
                    <CardHeader>
                        <div className="flex items-center gap-4 mb-2">
                            <Button variant="ghost" size="icon" onClick={() => router.back()} type="button">
                                <ArrowLeft />
                            </Button>
                            <CardTitle>Create a New Series</CardTitle>
                        </div>
                        <CardDescription className="ml-14">
                            Start a new story. Fill in the details below to create your series.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="title">Series Title</Label>
                            <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., The Midnight Mysteries" required />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="description">Description</Label>
                            <Textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="A brief synopsis of your series." required />
                        </div>
                        
                        <div className="space-y-2">
                            <Label htmlFor="cover">Cover Image</Label>
                            <div className="aspect-video w-full rounded-lg border-2 border-dashed flex items-center justify-center relative bg-muted/30">
                                {previewUrl ? (
                                    <Image src={previewUrl} alt="Cover preview" fill className="object-cover rounded-lg" />
                                ) : (
                                    <label htmlFor="cover-upload" className="cursor-pointer text-center p-8">
                                        <ImageIcon className="mx-auto h-12 w-12 text-muted-foreground" />
                                        <p className="mt-2 text-sm text-muted-foreground">Click to upload a cover image</p>
                                    </label>
                                )}
                            </div>
                            <Input id="cover-upload" type="file" className="sr-only" accept="image/*" onChange={handleCoverChange} required />
                        </div>

                    </CardContent>
                    <CardFooter>
                        <Button type="submit" disabled={isSubmitting} className="w-full" size="lg">
                            {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Create Series'}
                        </Button>
                    </CardFooter>
                </Card>
            </form>
        </main>
    );
}
