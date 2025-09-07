
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/hooks/use-user';
import { getUserByUsername, sendMessage } from '@/lib/firebase-actions';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, CheckCircle, Clapperboard, Loader2 } from 'lucide-react';

export default function BecomeCreatorPage() {
    const router = useRouter();
    const { user } = useUser();
    const { toast } = useToast();
    const [isActionLoading, setIsActionLoading] = useState(false);

    const handleBecomeCreator = async () => {
        if (!user) {
            toast({ title: "Please login first", variant: "destructive" });
            return;
        }

        setIsActionLoading(true);
        try {
            const adminUser = await getUserByUsername('ruroworld');
            if (adminUser) {
                const chatId = [user.uid, adminUser.uid].sort().join('_');
                const messageText = `नमस्ते! मैं एक क्रिएटर बनना चाहता हूँ और ₹199/वर्ष का भुगतान करने के लिए तैयार हूँ।`;
                await sendMessage({
                    chatId,
                    senderId: user.uid,
                    receiverId: adminUser.uid,
                    text: messageText,
                });
                toast({ title: "Redirecting to admin chat", description: "Please complete the payment process with the admin." });
                router.push(`/chat/${chatId}`);
            } else {
                toast({ title: "Admin user not found", description: "Please try again later.", variant: "destructive" });
            }
        } catch (error: any) {
            toast({ title: "Failed to start process", description: error.message, variant: "destructive" });
        } finally {
            setIsActionLoading(false);
        }
    };

    return (
        <main className="container mx-auto max-w-2xl p-4">
            <Card className="glass-card border-none shadow-lg">
                <CardHeader className="text-center">
                     <div className="flex items-center gap-2 absolute top-4 left-4">
                        <Button variant="ghost" size="icon" onClick={() => router.back()}>
                            <ArrowLeft />
                        </Button>
                    </div>
                    <Clapperboard className="h-12 w-12 mx-auto text-primary" />
                    <CardTitle className="text-3xl">Become a Creator</CardTitle>
                    <CardDescription>
                        Unlock the ability to upload long videos and create your own web series.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="text-center">
                        <p className="text-4xl font-bold">₹199 <span className="text-lg font-normal text-muted-foreground">/ year</span></p>
                    </div>

                    <ul className="space-y-2 text-sm text-muted-foreground p-4 bg-muted/50 rounded-lg">
                        <li className="flex items-center gap-2">
                            <CheckCircle className="h-4 w-4 text-green-500" />
                            Upload Long-Form Videos
                        </li>
                         <li className="flex items-center gap-2">
                            <CheckCircle className="h-4 w-4 text-green-500" />
                            Create and Manage Web Series
                        </li>
                         <li className="flex items-center gap-2">
                            <CheckCircle className="h-4 w-4 text-green-500" />
                            Monetize your content through views
                        </li>
                         <li className="flex items-center gap-2">
                            <CheckCircle className="h-4 w-4 text-green-500" />
                            Get a "Creator" badge on your profile
                        </li>
                    </ul>
                    
                    <Button onClick={handleBecomeCreator} disabled={isActionLoading} className="w-full" size="lg">
                        {isActionLoading ? <Loader2 className="animate-spin" /> : 'Continue to Payment'}
                    </Button>

                </CardContent>
            </Card>
        </main>
    );
}
