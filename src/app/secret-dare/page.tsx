
'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter }from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Users, LogIn, Repeat, Flame, Sparkles } from 'lucide-react';
import Image from 'next/image';
import { dareList } from '@/lib/dummy-data';
import Confetti from 'react-confetti';
import { useUser } from '@/hooks/use-user';
import { useToast } from '@/hooks/use-toast';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogFooter,
  AlertDialogAction,
} from "@/components/ui/alert-dialog";
import { cn } from '@/lib/utils';

interface DareState {
    dare: string;
    completed: boolean;
    date: string; // YYYY-MM-DD
}

interface UserDareData {
    streak: number;
    lastCompletionDate: string | null;
    dareTitle?: 'Dare King' | 'Dare Queen' | 'Noob Panda';
    pandaExpiry?: string;
}

const getTodayString = () => new Date().toISOString().split('T')[0];

export default function SecretDareHubPage() {
    const router = useRouter();
    const { user, userData } = useUser();
    const { toast } = useToast();

    const [dailyDare, setDailyDare] = useState<DareState | null>(null);
    const [userDareData, setUserDareData] = useState<UserDareData | null>(null);
    const [showConfetti, setShowConfetti] = useState(false);
    const [showFattuPopup, setShowFattuPopup] = useState(false);
    const [isLoading, setIsLoading] = useState(true);

    const getDailyDare = (userId: string): DareState => {
        const today = getTodayString();
        const dayIndex = new Date().getDate() % dareList.length;
        const dareText = dareList[dayIndex];
        return { dare: dareText, completed: false, date: today };
    };

    useEffect(() => {
        if (!user) return;
        setIsLoading(true);

        const dareStateKey = `dare_state_${user.uid}`;
        const dareDataKey = `dare_data_${user.uid}`;

        let storedDare = JSON.parse(localStorage.getItem(dareStateKey) || 'null');
        let storedDareData = JSON.parse(localStorage.getItem(dareDataKey) || 'null');
        
        const today = getTodayString();

        if (!storedDare || storedDare.date !== today) {
            // New day, new dare
            storedDare = getDailyDare(user.uid);
            localStorage.setItem(dareStateKey, JSON.stringify(storedDare));
            
            // Check if streak should be broken
            if (storedDareData && storedDareData.lastCompletionDate) {
                const lastDate = new Date(storedDareData.lastCompletionDate);
                const yesterday = new Date();
                yesterday.setDate(yesterday.getDate() - 1);
                
                if (lastDate.toISOString().split('T')[0] !== yesterday.toISOString().split('T')[0]) {
                     // Streak broken
                    storedDareData.streak = 0;
                    storedDareData.dareTitle = 'Noob Panda';
                    const expiry = new Date();
                    expiry.setHours(expiry.getHours() + 24);
                    storedDareData.pandaExpiry = expiry.toISOString();
                    setShowFattuPopup(true);
                }
            } else if (storedDareData) {
                // If there's data but no completion date, reset streak
                storedDareData.streak = 0;
            }
             localStorage.setItem(dareDataKey, JSON.stringify(storedDareData));
        }

        // Check if panda title expired
        if (storedDareData?.dareTitle === 'Noob Panda' && storedDareData.pandaExpiry) {
            if (new Date() > new Date(storedDareData.pandaExpiry)) {
                delete storedDareData.dareTitle;
                delete storedDareData.pandaExpiry;
                localStorage.setItem(dareDataKey, JSON.stringify(storedDareData));
            }
        }
        
        setDailyDare(storedDare);
        setUserDareData(storedDareData || { streak: 0, lastCompletionDate: null });
        setIsLoading(false);
    }, [user]);

    const handleCompleteDare = () => {
        if (!user || !dailyDare || !userDareData) return;
        
        const today = getTodayString();
        const newStreak = (userDareData.lastCompletionDate === getYesterdayString()) ? userDareData.streak + 1 : 1;
        
        const newDareData: UserDareData = {
            ...userDareData,
            streak: newStreak,
            lastCompletionDate: today
        };

        if (newStreak >= 7) {
            newDareData.dareTitle = 'Dare King'; // Gender can be adapted later
        } else {
             delete newDareData.dareTitle; // Remove any previous titles if streak is less than 7
        }
        
        const newDareState = { ...dailyDare, completed: true };
        
        localStorage.setItem(`dare_state_${user.uid}`, JSON.stringify(newDareState));
        localStorage.setItem(`dare_data_${user.uid}`, JSON.stringify(newDareData));

        setDailyDare(newDareState);
        setUserDareData(newDareData);

        setShowConfetti(true);
        const audio = new Audio('https://actions.google.com/sounds/v1/human_actions/human_chatter.ogg');
        audio.play().catch(e => console.error("Audio play failed:", e));
        
        toast({ title: "Dare Completed!", description: "Great job! Keep the streak going." });
    };
    
    const getYesterdayString = () => {
        const d = new Date();
        d.setDate(d.getDate() - 1);
        return d.toISOString().split('T')[0];
    }

    return (
        <>
        <main className="fixed inset-0 z-50 bg-gray-900 flex flex-col items-center justify-center p-4">
             {showConfetti && <Confetti recycle={false} onConfettiComplete={() => setShowConfetti(false)} />}
             <Image
                src="https://picsum.photos/seed/darebg/1200/1200"
                alt="Dare background"
                layout="fill"
                className="object-cover opacity-20 filter blur-sm"
                data-ai-hint="dark playful pattern"
            />
            <div className="absolute top-4 left-4">
                <Button variant="ghost" size="icon" onClick={() => router.back()} className="text-white hover:bg-white/20 hover:text-white">
                    <ArrowLeft />
                </Button>
            </div>
            
            <div className="relative z-10 w-full max-w-md text-center">
                <Card className="glass-card border-none shadow-2xl">
                    <CardHeader>
                        <CardTitle className="text-3xl font-bold flex items-center justify-center gap-2 cursor-pointer">
                           <span className="text-4xl">🤡</span> Daily Dare
                        </CardTitle>
                        <CardDescription>
                           Complete daily challenges to earn titles and rewards!
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {isLoading ? <p>Loading dare...</p> : (
                            dailyDare && userDareData && (
                                <>
                                  <Card className="bg-primary/10 border-primary/20">
                                    <CardContent className="p-4">
                                       <p className="text-lg font-semibold">{dailyDare.dare}</p>
                                    </CardContent>
                                  </Card>
                                  <div className="flex justify-center items-center gap-2 text-lg font-bold text-orange-400">
                                    <Flame />
                                    <span>Streak: {userDareData.streak}</span>
                                  </div>
                                  <Button 
                                    size="lg" 
                                    className="w-full bg-accent hover:bg-accent/90 text-accent-foreground"
                                    onClick={handleCompleteDare}
                                    disabled={dailyDare.completed}
                                >
                                    <Sparkles className="mr-2 h-5 w-5" />
                                    {dailyDare.completed ? 'Completed!' : 'I Completed This Dare!'}
                                </Button>
                                </>
                            )
                        )}
                        <Button 
                            size="lg" 
                            variant="outline" 
                            className="w-full"
                             onClick={() => router.push('/love-meter')}
                        >
                             <span className="text-lg mr-2">💖</span>
                            Love Meter
                        </Button>
                    </CardContent>
                </Card>
            </div>
        </main>
        
         <AlertDialog open={showFattuPopup} onOpenChange={setShowFattuPopup}>
            <AlertDialogContent className="max-w-xs">
                <AlertDialogHeader>
                    <AlertDialogTitle className="text-center text-3xl">😜</AlertDialogTitle>
                    <AlertDialogDescription className="text-center text-lg font-bold">
                       Arreey yaar, tu to fattu nikla!
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogAction onClick={() => setShowFattuPopup(false)}>Haha, Ok!</AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
        </>
    );
}

