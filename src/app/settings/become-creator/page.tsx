
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/hooks/use-user';
import { getUserByUsername, sendMessage } from '@/lib/firebase-actions';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, CheckCircle, Clapperboard, Loader2, Star } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';

const plans = [
    { title: "Monthly", price: 79, duration: "/ month", tag: "Basic" },
    { title: "4 Months", price: 299, duration: "/ 4 months", popular: true, tag: "Saver" },
    { title: "Yearly", price: 949, duration: "/ year", tag: "Best Value" },
]

export default function BecomeCreatorPage() {
    const router = useRouter();
    const { user } = useUser();
    const { toast } = useToast();
    const [selectedPlan, setSelectedPlan] = useState(plans[1]); // Default to popular
    const [isRedirecting, setIsRedirecting] = useState(false);

    const handleSelectPlan = async () => {
        if (!user) {
            toast({ title: "Please login first", variant: "destructive" });
            return;
        }

        setIsRedirecting(true);
        try {
            const adminUser = await getUserByUsername('ruroworld');
            if (adminUser) {
                const chatId = [user.uid, adminUser.uid].sort().join('_');
                const messageText = `नमस्ते, मैं RuroWorld क्रिएटर बनना चाहता हूँ और मैंने ₹${selectedPlan.price} ${selectedPlan.duration} वाला प्लान चुना है।`;
                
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
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {plans.map(plan => (
                            <Card 
                                key={plan.title} 
                                className={cn(
                                    "text-center p-4 cursor-pointer transition-all",
                                    selectedPlan.title === plan.title ? "ring-2 ring-primary bg-primary/10" : "hover:bg-muted/50"
                                )}
                                onClick={() => setSelectedPlan(plan)}
                            >
                                {plan.popular && <Badge variant="secondary" className="absolute -top-2 right-2">Popular</Badge>}
                                <CardHeader className="p-0">
                                    <CardTitle className="text-lg">{plan.title}</CardTitle>
                                </CardHeader>
                                <CardContent className="p-0 mt-2">
                                    <p className="text-3xl font-bold">₹{plan.price}</p>
                                    <p className="text-sm text-muted-foreground">{plan.duration}</p>
                                </CardContent>
                            </Card>
                        ))}
                    </div>

                    <ul className="space-y-2 text-sm text-muted-foreground">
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
                    
                    <Button onClick={handleSelectPlan} disabled={isRedirecting} className="w-full" size="lg">
                        {isRedirecting ? <Loader2 className="animate-spin" /> : `Continue with ₹${selectedPlan.price} Plan`}
                    </Button>

                </CardContent>
            </Card>
        </main>
    );
}
