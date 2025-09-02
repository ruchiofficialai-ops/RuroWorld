
'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ArrowLeft, Heart } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';

const dialogues: { [key: number]: string } = {
  0: 'Looks like the only spark here is from a faulty wire. Strictly Friendzone Pack! 😂',
  10: 'Less chemistry than a glass of water. Better luck next time! 😱',
  20: 'You might be better off as just friends. Like, really good friends.',
  30: 'There\'s a tiny spark. Maybe. If you squint really hard. 🤔',
  40: 'Hmm, potential for a "just friends" movie night.',
  50: 'A solid 50/50. Could go either way! The suspense is killing us!',
  60: 'Okay, we see something here. It\'s a start! 😉',
  70: 'Getting warmer! There\'s definitely a connection. 🔥',
  80: 'This is looking good! We\'re sensing some serious vibes. 😍',
  90: 'It\'s a match made in heaven! Almost... 99% of the time. ❤️',
  100: 'Soulmates! The stars have aligned for you two! 💖',
  110: 'Off the charts! This is a once-in-a-lifetime connection! 🚀💕',
};

const getDialogueForScore = (score: number): string => {
  const closestScore = Math.floor(score / 10) * 10;
  return dialogues[closestScore] || 'Calculating...';
};

const EmojiRain = ({ emojis }: { emojis: string[] }) => (
    <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
        {Array.from({ length: 20 }).map((_, i) => (
            <div
                key={i}
                className="absolute text-2xl md:text-4xl opacity-50 animate-emoji-rain"
                style={{
                    left: `${Math.random() * 100}%`,
                    animationDuration: `${Math.random() * 2 + 3}s`,
                    animationDelay: `${Math.random() * 5}s`,
                }}
            >
                {emojis[i % emojis.length]}
            </div>
        ))}
    </div>
);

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

const LolSticker = () => (
    <div className="absolute inset-0 pointer-events-none flex items-center justify-center z-0">
        <div className="text-7xl md:text-9xl font-extrabold text-primary/20 animate-lol-blink">
            LOL
        </div>
    </div>
)


export default function LoveMeterPage() {
    const router = useRouter();
    const [name1, setName1] = useState('');
    const [name2, setName2] = useState('');
    const [result, setResult] = useState<number | null>(null);
    const [dialogue, setDialogue] = useState('');
    const [showResult, setShowResult] = useState(false);

    const handleCalculate = () => {
        if (!name1.trim() || !name2.trim()) return;

        // Simple hash to make the result consistent for the same names
        const combined = (name1.toLowerCase() + name2.toLowerCase()).split('').sort().join('');
        let hash = 0;
        for (let i = 0; i < combined.length; i++) {
            const char = combined.charCodeAt(i);
            hash = ((hash << 5) - hash) + char;
            hash |= 0; // Convert to 32bit integer
        }

        const randomPercentage = (Math.abs(hash) % 111); // 0-110
        setResult(randomPercentage);
        setDialogue(getDialogueForScore(randomPercentage));
        setShowResult(true);
    };
    
    const handleReset = () => {
        setShowResult(false);
        setResult(null);
        setDialogue('');
        setName1('');
        setName2('');
    }

    const renderResultAnimation = () => {
        if (result === null) return null;
        if (result >= 90) return <FlyingHearts />;
        if (result >= 50) return <EmojiRain emojis={['😂', '🤣', '🤔', '😉']} />;
        return <LolSticker />;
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
                 {showResult && renderResultAnimation()}
                 <div className="relative z-10">
                    <CardHeader>
                        <CardTitle className="text-3xl font-bold bg-gradient-to-r from-primary to-accent text-transparent bg-clip-text">
                            Love Meter 💖 Friendship Test
                        </CardTitle>
                        <CardDescription>
                           Find out your love or friendship score!
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {!showResult ? (
                            <>
                                <Input 
                                    placeholder="Your Name" 
                                    value={name1}
                                    onChange={(e) => setName1(e.target.value)}
                                    className="text-center h-12 text-lg"
                                />
                                <Heart className="mx-auto text-primary animate-pulse" />
                                <Input 
                                    placeholder="Partner / Friend's Name" 
                                    value={name2}
                                    onChange={(e) => setName2(e.target.value)}
                                    className="text-center h-12 text-lg"
                                />
                                <Button onClick={handleCalculate} size="lg" className="w-full mt-4" disabled={!name1 || !name2}>
                                    Calculate Score
                                </Button>
                            </>
                        ) : (
                            <div className="flex flex-col items-center justify-center h-48">
                                <p className="text-6xl md:text-8xl font-extrabold text-primary animate-pop-in">{result}%</p>
                                <p className="mt-4 text-lg font-medium animate-fade-in">{dialogue}</p>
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

