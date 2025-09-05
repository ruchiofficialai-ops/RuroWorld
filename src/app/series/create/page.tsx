

'use client';

import { useState, ChangeEvent, FormEvent, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/hooks/use-user';
import { useToast } from '@/hooks/use-toast';
import { createSeries, checkCreatorStatus } from '@/lib/firebase-actions';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ArrowLeft, Loader2, Image as ImageIcon, Video, Clapperboard } from 'lucide-react';
import Image from 'next/image';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { cn } from '@/lib/utils';
import { CreatorAgreementDialog } from '@/components/creator-agreement-dialog';

export default function CreateSeriesPage() {
    const router = useRouter();
    const { user, userData } = useUser();
    const { toast } = useToast();

    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [coverFile, setCoverFile] = useState<File | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [seriesType, setSeriesType] = useState<'long-video' | 'reel'>('long-video');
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

        setShowAgreement(true);
    };

    const handleAgreeAndSubmit = async () => {
        setShowAgreement(false);
        setIsSubmitting(true);
        try {
            const newSeriesId = await createSeries({
                title,
                description,
                coverImageFile: coverFile!,
                creatorId: user!.uid,
                creatorUsername: userData!.username,
                creatorPhotoURL: userData!.photoURL || '',
                seriesType: seriesType,
            });

            toast({
                title: "Series Created!",
                description: "Your new series is ready for episodes."
            });
            router.push(`/series/${newSeriesId}`);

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
    }
    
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
                onAccept={handleAgreeAndSubmit}
                onCancel={() => setShowAgreement(false)}
            />
        )
    }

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
                    <CardContent className="space-y-6">
                        
                        <div className="space-y-3">
                            <Label>What kind of series is this?</Label>
                            <RadioGroup defaultValue="long-video" onValueChange={(value) => setSeriesType(value as 'long-video' | 'reel')} className="grid grid-cols-2 gap-4">
                                <Label htmlFor="r1" className={cn("border-2 rounded-lg p-4 flex flex-col items-center justify-center gap-2 cursor-pointer hover:border-primary", seriesType === 'long-video' && "border-primary bg-primary/10")}>
                                     <RadioGroupItem value="long-video" id="r1" className="sr-only" />
                                     <Clapperboard className="h-8 w-8" />
                                     <span className="font-bold">Long Video Series</span>
                                </Label>
                                <Label htmlFor="r2" className={cn("border-2 rounded-lg p-4 flex flex-col items-center justify-center gap-2 cursor-pointer hover:border-primary", seriesType === 'reel' && "border-primary bg-primary/10")}>
                                     <RadioGroupItem value="reel" id="r2" className="sr-only" />
                                     <Video className="h-8 w-8" />
                                     <span className="font-bold">Reels Series</span>
                                </Label>
                            </RadioGroup>
                        </div>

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
