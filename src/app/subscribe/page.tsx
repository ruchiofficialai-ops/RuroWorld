
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/hooks/use-user';
import { getUserByUsername, sendMessage } from '@/lib/firebase-actions';
import { useToast } from '@/hooks/use-toast';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, Star, LogOut } from 'lucide-react';
import { Logo } from '@/components/logo';
import { auth } from '@/lib/firebase';


export default function SubscribePage() {
    const router = useRouter();
    const { user, userData } = useUser();
    const { toast } = useToast();
    const [isRedirecting, setIsRedirecting] = useState(false);

    const handleSubscribeClick = async () => {
        if (!user) {
            toast({ title: "Please login to subscribe", variant: "destructive" });
            return;
        }

        setIsRedirecting(true);
        toast({ title: 'Redirecting to payment chat...' });
        
        try {
            const adminUser = await getUserByUsername('ruroworld');
            if (adminUser) {
                const chatId = [user.uid, adminUser.uid].sort().join('_');
                const messageText = "Namaste, I would like to subscribe to RuroWorld for ₹9 per month.";
                
                await sendMessage({
                    chatId,
                    senderId: user.uid,
                    receiverId: adminUser.uid,
                    text: messageText,
                });

                router.push(`/chat/${adminUser.uid}`);
            } else {
                 toast({ title: "Admin user not found", description: "Please try again later.", variant: "destructive" });
                 setIsRedirecting(false);
            }
        } catch (error) {
            toast({ title: "Could not open chat", variant: "destructive" });
            setIsRedirecting(false);
        }
    };

    const handleLogout = async () => {
        await auth.signOut();
        router.push('/login');
    }

    return (
        <main className="flex min-h-screen flex-col items-center justify-center p-4 bg-background">
            <Card className="w-full max-w-md text-center glass-card p-6 sm:p-8">
                <CardHeader>
                    <div className="flex justify-center mb-4">
                        <Logo />
                    </div>
                    <CardTitle className="text-3xl font-bold">Subscription Required</CardTitle>
                    <CardDescription className="text-muted-foreground pt-2">
                        To continue using RuroWorld, a monthly subscription of ₹9 is required.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="text-5xl font-extrabold text-primary">₹9<span className="text-lg font-medium text-muted-foreground">/month</span></div>
                    <ul className="text-sm text-left space-y-2 text-muted-foreground list-disc list-inside">
                        <li>Access all features like posts, reels, and stories.</li>
                        <li>Connect with friends and creators.</li>
                        <li>Participate in fun games and dares.</li>
                        <li>Cancel anytime.</li>
                    </ul>
                </CardContent>
                <CardFooter className="flex-col gap-4">
                    <Button onClick={handleSubscribeClick} disabled={isRedirecting} className="w-full" size="lg">
                        {isRedirecting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Star className="mr-2 h-4 w-4" />}
                        Subscribe Now
                    </Button>
                    <Button onClick={handleLogout} variant="ghost" className="text-muted-foreground">
                        <LogOut className="mr-2 h-4 w-4"/> Logout
                    </Button>
                </CardFooter>
            </Card>
        </main>
    );
}

