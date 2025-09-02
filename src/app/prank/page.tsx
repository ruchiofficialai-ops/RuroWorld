
'use client';

import { useState, useEffect, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import { AlertTriangle, Banknote, Heart } from 'lucide-react';
import Confetti from 'react-confetti';

const prankAlerts = [
  {
    icon: AlertTriangle,
    text: "Virus detected! App uninstalling in 3...2...1...",
    color: "text-destructive",
  },
  {
    icon: Banknote,
    text: "Your account has been debited ₹50,000",
    color: "text-destructive",
  },
  {
    icon: Heart,
    text: "Your crush just sent 'I love you'",
    color: "text-pink-500",
  },
];

const EmojiRain = ({ emojis }: { emojis: string[] }) => (
    <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
        {Array.from({ length: 30 }).map((_, i) => (
            <div
                key={i}
                className="absolute text-2xl md:text-4xl opacity-70 animate-emoji-rain"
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

export default function PrankPage() {
    const router = useRouter();
    const [step, setStep] = useState(0); // 0: initial, 1: revealed
    const [showAlert, setShowAlert] = useState(true);
    const [showConfetti, setShowConfetti] = useState(false);
    
    // Select one prank randomly and keep it for the component's lifetime
    const selectedPrank = useMemo(() => prankAlerts[Math.floor(Math.random() * prankAlerts.length)], []);
    
    const { icon: Icon, text: alertText, color: alertColor } = selectedPrank;

    useEffect(() => {
        // Vibrate on load if supported
        if (navigator.vibrate) {
            navigator.vibrate([100, 50, 100, 50, 200]);
        }

        const timer = setTimeout(() => {
            setShowAlert(false);
            setStep(1);
            setShowConfetti(true);
            
            // Play a sound effect
            const audio = new Audio('https://actions.google.com/sounds/v1/cartoon/boing.ogg');
            audio.play().catch(e => console.error("Audio play failed:", e));

        }, 5000);

        return () => clearTimeout(timer);
    }, []);

    return (
        <main className="container mx-auto max-w-xl p-4 min-h-screen flex flex-col justify-center items-center relative overflow-hidden bg-background">
            <EmojiRain emojis={['😂', '🤣', '😱', '😜', '🤡']} />
            {showConfetti && <Confetti recycle={false} onConfettiComplete={() => setShowConfetti(false)} />}
            
            <Card className={cn(
                "glass-card w-full text-center transition-all duration-700 relative overflow-hidden z-10",
                "transform-gpu",
                showAlert ? 'scale-100 opacity-100' : 'scale-0 opacity-0'
            )}>
                 <CardContent className="p-6 sm:p-10 flex flex-col items-center justify-center space-y-4">
                     <Icon className={cn("h-16 w-16 animate-pulse", alertColor)} />
                     <p className="text-xl sm:text-2xl font-bold">{alertText}</p>
                 </CardContent>
            </Card>

            {step === 1 && (
                 <Card className={cn(
                    "glass-card w-full text-center transition-all duration-700 relative overflow-hidden z-10 mt-8",
                     "animate-pop-in"
                )}>
                     <CardContent className="p-6 sm:p-10 flex flex-col items-center justify-center space-y-4">
                         <p className="text-4xl sm:text-6xl">🤣</p>
                         <h2 className="text-xl sm:text-2xl font-bold">Relax yaar! Ye sirf Ruro Prank Mode tha 😉🔥</h2>
                         <p className="text-lg text-muted-foreground mt-4">
                           RuroWorld = Entertainment + Surprise + Masti 💕😂🔥
                         </p>
                         <Button onClick={() => router.push('/')} className="mt-6">Go back to fun</Button>
                     </CardContent>
                </Card>
            )}
        </main>
    );
}
