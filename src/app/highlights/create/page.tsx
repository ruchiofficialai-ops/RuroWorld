
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/hooks/use-user';
import { getArchivedStories, createHighlight } from '@/lib/firebase-actions';
import type { Story } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, ArrowLeft, CheckCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import { Label } from '@/components/ui/label';

const StoryGridItem = ({ story, onSelect, isSelected }: { story: Story; onSelect: (storyId: string, mediaUrl: string) => void; isSelected: boolean }) => {
    return (
        <div 
            className="relative aspect-[9/16] w-full overflow-hidden rounded-md group cursor-pointer"
            onClick={() => onSelect(story.id, story.mediaUrl)}
        >
            <Image 
                src={story.mediaUrl}
                alt="Archived story"
                fill
                className="object-cover transition-transform duration-200 group-hover:scale-105"
            />
            {isSelected && (
                <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                    <CheckCircle className="h-12 w-12 text-white" />
                </div>
            )}
             <div className="absolute top-1 right-1">
                {isSelected && <CheckCircle className="h-6 w-6 text-white fill-primary" />}
            </div>
        </div>
    )
}

const CreateHighlightSkeleton = () => (
    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
        {[...Array(8)].map((_, i) => (
            <div key={i} className="relative aspect-[9/16] w-full bg-muted rounded-md shimmer" />
        ))}
    </div>
)


export default function CreateHighlightPage() {
    const { user, loading: userLoading } = useUser();
    const router = useRouter();
    const { toast } = useToast();

    const [archivedStories, setArchivedStories] = useState<Story[]>([]);
    const [selectedStories, setSelectedStories] = useState<string[]>([]);
    const [highlightTitle, setHighlightTitle] = useState('');
    const [loadingStories, setLoadingStories] = useState(true);
    const [isCreating, setIsCreating] = useState(false);

    useEffect(() => {
        if (user) {
            getArchivedStories(user.uid)
                .then(setArchivedStories)
                .finally(() => setLoadingStories(false));
        }
    }, [user]);

    const handleSelectStory = (storyId: string) => {
        setSelectedStories(prev => 
            prev.includes(storyId) 
            ? prev.filter(id => id !== storyId)
            : [...prev, storyId]
        );
    }
    
    const handleCreateHighlight = async () => {
        if (!user || !highlightTitle.trim() || selectedStories.length === 0) {
            toast({
                title: "Incomplete Information",
                description: "Please provide a title and select at least one story.",
                variant: "destructive",
            });
            return;
        }

        setIsCreating(true);
        try {
            // Use the first selected story's media as the cover
            const firstStoryId = selectedStories[0];
            const coverStory = archivedStories.find(s => s.id === firstStoryId);
            if (!coverStory) throw new Error("Cover story not found.");

            await createHighlight({
                userId: user.uid,
                title: highlightTitle,
                storyIds: selectedStories,
                coverUrl: coverStory.mediaUrl,
            });

            toast({
                title: "Highlight Created!",
                description: `Your new highlight "${highlightTitle}" is now on your profile.`,
            });
            router.push(`/profile/${user.uid}`);
        } catch (error) {
            console.error("Failed to create highlight:", error);
            toast({ title: "Creation Failed", variant: "destructive" });
        } finally {
            setIsCreating(false);
        }
    };


    if (userLoading) {
        return <div className="flex items-center justify-center h-screen"><Loader2 className="animate-spin" /></div>;
    }


    return (
        <main className="container mx-auto max-w-4xl p-4">
            <Card className="glass-card border-none shadow-lg">
                <CardHeader>
                    <div className="flex items-center gap-4 mb-2">
                        <Button variant="ghost" size="icon" onClick={() => router.back()}>
                            <ArrowLeft />
                        </Button>
                        <CardTitle>Create New Highlight</CardTitle>
                    </div>
                    <CardDescription className="ml-14">
                        Select stories from your archive to create a new highlight on your profile.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="space-y-2">
                        <Label htmlFor="title">Highlight Title</Label>
                        <Input 
                            id="title"
                            placeholder="e.g., Travel, Food, Friends"
                            value={highlightTitle}
                            onChange={(e) => setHighlightTitle(e.target.value)}
                        />
                    </div>

                    <div>
                        <h3 className="font-semibold mb-2">Select Stories</h3>
                        {loadingStories ? (
                            <CreateHighlightSkeleton />
                        ) : archivedStories.length > 0 ? (
                             <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                                {archivedStories.map(story => (
                                    <StoryGridItem 
                                        key={story.id}
                                        story={story}
                                        isSelected={selectedStories.includes(story.id)}
                                        onSelect={() => handleSelectStory(story.id)}
                                    />
                                ))}
                            </div>
                        ) : (
                            <p className="text-center text-muted-foreground p-8 border-2 border-dashed rounded-lg">
                                You have no archived stories yet.
                            </p>
                        )}
                       
                    </div>

                    <Button 
                        onClick={handleCreateHighlight}
                        disabled={isCreating || selectedStories.length === 0 || !highlightTitle.trim()}
                        className="w-full"
                        size="lg"
                    >
                         {isCreating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Create Highlight'}
                    </Button>
                </CardContent>
            </Card>
        </main>
    )
}
