

'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ArrowLeft, Heart, Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import { useUser } from '@/hooks/use-user';
import { getChatBetweenUsers } from '@/lib/firebase-actions';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Chat } from '@/types';

const dialogues: { [key: number]: string } = {
  10: 'Hmm, just starting out. Keep chatting! 😉',
  20: 'A spark is there. Keep the conversation going! 🔥',
  30: 'Something is brewing! You guys talk a fair bit. 😊',
  40: 'Good vibes! You are becoming good friends. 🤗',
  50: 'Half-way there! This is a solid connection. 🤝',
  60: 'Strong bond! You share a lot with each other. 💖',
  70: 'Best friends! You have a powerful connection. 😍',
  80: 'Inseparable! You two are true soulmates. 💑',
  90: 'Legendary duo! Your bond is unbreakable. 💯',
  100: 'Cosmic connection! This is a once-in-a-lifetime bond! 🚀💕',
};

const getDialogueForScore = (score: number): string => {
  const closestScore = Math.floor(score / 10) * 10;
  return dialogues[closestScore] || 'Calculating...';
};

const FlyingHearts = () => (
     <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
        {Array.from({ length: 15 }).map((_, i) => (
            <div key={i} className="absolute animate-heart-fly text-red-500"
              style={{
                left: `${Math.random() * 100}%`,
                bottom: '-10%',
                fontSize: `${Math.random() * 24 + 12}px`,
                animationDuration: `${Math.random() * 5 + 5}s`,
                animationDelay: `${Math.random() * 3}s`,
              }}
            >
                ❤️
            </div>
        ))}
    </div>
)

export default function LoveMeterPage() {
    const router = useRouter();
    const { user: currentUser } = useUser();
    const [name1, setName1] = useState('');
    const [name2, setName2] = useState('');
    const [result, setResult] = useState<number | null>(null);
    const [dialogue, setDialogue] = useState('');
    const [showResult, setShowResult] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');

    const handleCalculate = async () => {
        if (!name1.trim() || !name2.trim()) return;
        
        setIsLoading(true);
        setError('');
        setResult(null);

        try {
            const chatData = await getChatBetweenUsers(name1, name2);
            
            if (!chatData) {
                setError("No connection found. Start chatting to build your score!");
                setResult(0);
                setDialogue("No connection yet. Start a conversation!");
            } else {
                const streak = chatData.streakCount || 0;
                const messages = chatData.totalMessages || 0;

                // Calculate score based on streak and messages
                const streakScore = Math.min(streak * 2, 50); // Max 50 points from streak
                const messageScore = Math.min(Math.floor(messages / 10), 50); // Max 50 points from messages
                const totalScore = Math.min(streakScore + messageScore, 100);

                setResult(totalScore);
                setDialogue(getDialogueForScore(totalScore));
            }

        } catch (err: any) {
             setError(err.message || 'Could not calculate score. Make sure usernames are correct.');
             setResult(null);
        } finally {
            setShowResult(true);
            setIsLoading(false);
        }
    };
    
    const handleReset = () => {
        setShowResult(false);
        setResult(null);
        setDialogue('');
        setError('');
        setName1('');
        setName2('');
    }

    return (
        <main className="container mx-auto max-w-xl p-4 min-h-screen flex flex-col justify-center">
             <div className="absolute top-4 left-4">
                <Button variant="ghost" size="icon" onClick={() => router.back()}>
                    <ArrowLeft />
                </Button>
            </div>
            <Card className={cn(
                "glass-card w-full text-center transition-all duration-500 relative overflow-hidden",
                 showResult ? 'shadow-primary/20' : 'shadow-lg'
            )}>
                 {showResult && result !== null && result > 50 && <FlyingHearts />}
                 <div className="relative z-10">
                    <CardHeader>
                        <CardTitle className="text-3xl font-bold bg-gradient-to-r from-primary to-accent text-transparent bg-clip-text">
                            Love Meter 💖 Friendship Test
                        </CardTitle>
                        <CardDescription>
                           Enter two usernames to check your connection score!
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {!showResult ? (
                            <>
                                <Input 
                                    placeholder="Your Username" 
                                    value={name1}
                                    onChange={(e) => setName1(e.target.value.toLowerCase())}
                                    className="text-center h-12 text-lg"
                                    autoComplete="off"
                                />
                                <Heart className="mx-auto text-primary animate-pulse" />
                                <Input 
                                    placeholder="Partner / Friend's Username" 
                                    value={name2}
                                    onChange={(e) => setName2(e.target.value.toLowerCase())}
                                    className="text-center h-12 text-lg"
                                     autoComplete="off"
                                />
                                <Button onClick={handleCalculate} size="lg" className="w-full mt-4" disabled={!name1 || !name2 || isLoading}>
                                    {isLoading ? <Loader2 className="animate-spin" /> : 'Calculate Score'}
                                </Button>
                            </>
                        ) : (
                            <div className="flex flex-col items-center justify-center h-48">
                                {isLoading ? (
                                    <Loader2 className="animate-spin h-10 w-10 text-primary" />
                                ) : result !== null ? (
                                    <>
                                        <p className="text-6xl md:text-8xl font-extrabold text-primary animate-pop-in">{result}%</p>
                                        <p className="mt-4 text-lg font-medium animate-fade-in">{dialogue}</p>
                                    </>
                                ) : null}
                                {error && <p className="text-destructive mt-2 text-sm">{error}</p>}
                                <Button onClick={handleReset} variant="outline" className="mt-6">
                                    Try Again
                                </Button>
                            </div>
                        )}
                    </CardContent>
                 </div>
            </Card>
        </main>
    );
}
