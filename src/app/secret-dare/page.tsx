
'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Users, Loader2, PlayCircle, RotateCcw, ThumbsUp } from 'lucide-react';
import Image from 'next/image';
import Confetti from 'react-confetti';
import { useUser } from '@/hooks/use-user';
import { useToast } from '@/hooks/use-toast';
import type { UserData, DareGame } from '@/types';
import { doc, onSnapshot, writeBatch, serverTimestamp, runTransaction, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';

export default function DareGamePage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { user: currentUser } = useUser();
    const { toast } = useToast();
    const chatId = searchParams.get('chatId');

    const [gameState, setGameState] = useState<DareGame | null>(null);
    const [players, setPlayers] = useState<UserData[]>([]);
    const [isSpinning, setIsSpinning] = useState(false);
    const [rotation, setRotation] = useState(0);

    const winAudioRef = useRef<HTMLAudioElement | null>(null);
    const tickAudioRef = useRef<HTMLAudioElement | null>(null);

    useEffect(() => {
        if (!chatId) {
            toast({ title: "Invalid Game", description: "No chat ID provided.", variant: "destructive" });
            router.back();
            return;
        }

        const gameRef = doc(db, 'dareGames', chatId);
        const unsubscribe = onSnapshot(gameRef, async (docSnap) => {
            if (docSnap.exists()) {
                const data = docSnap.data() as DareGame;
                setGameState(data);

                const playerPromises = data.players.map(p => getDoc(doc(db, 'users', p.uid)));
                const playerDocs = await Promise.all(playerPromises);
                setPlayers(playerDocs.filter(d => d.exists()).map(d => d.data() as UserData));

                if (data.isSpinning) {
                    const finalRotation = data.finalRotation || rotation;
                    if (finalRotation !== rotation) {
                        setRotation(finalRotation);
                        setIsSpinning(true);
                        tickAudioRef.current?.play().catch(e => console.log(e));

                        setTimeout(() => {
                             setIsSpinning(false);
                             tickAudioRef.current?.pause();
                             winAudioRef.current?.play().catch(e => console.log(e));
                        }, 5000);
                    }
                } else {
                     setIsSpinning(false);
                }

            } else {
                // Initialize game state if it doesn't exist
                const chatRef = doc(db, 'chats', chatId);
                const chatSnap = await getDoc(chatRef);
                if (chatSnap.exists()) {
                    const initialPlayers = chatSnap.data().participants.map((uid: string) => ({ uid, dareTitle: 'none' }));
                    const batch = writeBatch(db);
                    batch.set(gameRef, {
                        chatId,
                        players: initialPlayers,
                        status: 'waiting',
                        isSpinning: false,
                    });
                    await batch.commit();
                }
            }
        });
        
        return () => unsubscribe();

    }, [chatId, router, toast, rotation]);
    
    useEffect(() => {
        tickAudioRef.current = new Audio('https://actions.google.com/sounds/v1/alarms/digital_watch_alarm.ogg');
        winAudioRef.current = new Audio('https://actions.google.com/sounds/v1/human_actions/human_chatter.ogg');
    }, []);

    const handleSpin = async () => {
        if (!chatId || isSpinning || (players?.length ?? 0) < 2) return;

        const totalSpins = 5;
        const winnerIndex = Math.floor(Math.random() * players.length);
        const segmentAngle = 360 / players.length;
        const winnerAngle = winnerIndex * segmentAngle;
        const randomOffset = (Math.random() - 0.5) * segmentAngle * 0.8;
        const finalAngle = rotation + (totalSpins * 360) + winnerAngle + randomOffset;
        
        const winner = players[winnerIndex];

        const gameRef = doc(db, 'dareGames', chatId);
        await runTransaction(db, async (transaction) => {
            transaction.update(gameRef, {
                isSpinning: true,
                status: 'spinning',
                winner: { uid: winner.uid, username: winner.username },
                finalRotation: finalAngle,
                dareGiver: null,
                dareText: null,
                dareClaimed: false,
            });
        });
    };

    const handleClaimDare = async () => {
        if (!chatId || !currentUser || gameState?.dareClaimed) return;
        
        const gameRef = doc(db, 'dareGames', chatId);
        try {
            await runTransaction(db, async (transaction) => {
                const gameDoc = await transaction.get(gameRef);
                if (gameDoc.exists() && !gameDoc.data().dareClaimed) {
                    transaction.update(gameRef, {
                        dareClaimed: true,
                        dareGiver: { uid: currentUser.uid, username: currentUser.displayName || 'Unknown' },
                        status: 'dare_pending',
                    });
                } else {
                    throw new Error("Dare already claimed!");
                }
            });
        } catch (error) {
            toast({ title: "Too Slow!", description: "Someone else claimed it first.", variant: "destructive" });
        }
    };

    const handleSendDare = async (e: React.FormEvent) => {
        e.preventDefault();
        const dareText = (e.target as any).elements.dare.value;
        if (!chatId || !dareText) return;

        const gameRef = doc(db, 'dareGames', chatId);
        await runTransaction(db, async (transaction) => {
            transaction.update(gameRef, {
                dareText,
                status: 'dare_given',
            });
        });
    };
    
    const handleReset = async () => {
         if (!chatId) return;
         const gameRef = doc(db, 'dareGames', chatId);
         await runTransaction(db, async (transaction) => {
             transaction.update(gameRef, {
                status: 'waiting',
                winner: null,
                isSpinning: false,
                dareGiver: null,
                dareText: null,
                dareClaimed: false,
             })
         });
    }

    const colors = ['#FFC107', '#FF5722', '#4CAF50', '#2196F3', '#9C27B0', '#E91E63', '#00BCD4', '#8BC34A'];
    const segmentAngle = 360 / Math.max(players.length, 1);
    
    const { winner, status, dareGiver, dareText } = gameState || {};
    const iAmWinner = currentUser?.uid === winner?.uid;
    const iAmDareGiver = currentUser?.uid === dareGiver?.uid;

    const renderGameState = () => {
        switch (status) {
            case 'dare_given':
                return (
                     <div className="p-4 text-center space-y-2">
                        <p className="text-lg animate-pulse">🎉 Challenge Issued! 🎉</p>
                        <p className="text-xl font-bold">
                          <span className="text-muted-foreground">Dare for</span>
                          <span className="text-primary"> @{winner?.username}:</span>
                        </p>
                        <p className="text-2xl font-extrabold text-accent">{dareText}</p>
                        <p className="text-sm text-muted-foreground">from @{dareGiver?.username}</p>
                         <p className="text-lg">😂 हा हा हा! 😂</p>
                        <Button onClick={handleReset} variant="outline" className="mt-4">
                            <RotateCcw className="mr-2 h-4 w-4" /> Spin Again
                        </Button>
                    </div>
                )
            case 'spinning':
            case 'dare_pending':
                return (
                     <div className="p-4 text-center">
                        <p className="text-lg">The wheel has chosen:</p>
                        <p className="text-3xl font-extrabold text-primary animate-pulse">{winner?.username}</p>
                        {iAmWinner ? (
                             <p className="text-muted-foreground mt-2">Waiting for someone to give you a dare...</p>
                        ) : iAmDareGiver ? (
                           <form className="mt-4 space-y-2" onSubmit={handleSendDare}>
                               <Input name="dare" placeholder="Type your dare here..." className="text-center"/>
                               <Button type="submit">Send Dare</Button>
                           </form>
                        ) : !gameState?.dareClaimed ? (
                            <Button onClick={handleClaimDare} className="mt-4 animate-bounce">
                                <ThumbsUp className="mr-2 h-4 w-4" /> Dare Dene Ka Mauka!
                            </Button>
                        ) : (
                             <p className="text-muted-foreground mt-2">@{dareGiver?.username} is giving the dare...</p>
                        )}
                    </div>
                );
            case 'waiting':
            default:
                 if (players.length < 2) {
                    return (
                        <div className="p-4 text-center space-y-2 animate-pulse">
                            <Users className="mx-auto h-8 w-8 text-muted-foreground" />
                            <p className="text-muted-foreground font-semibold">
                                Waiting for other players to join...
                            </p>
                        </div>
                    )
                }
                 return (
                    <Button onClick={handleSpin} disabled={isSpinning} size="lg" className="mt-4">
                        {isSpinning ? <Loader2 className="animate-spin" /> : (
                            <>
                                <PlayCircle className="mr-2 h-5 w-5" /> Spin
                            </>
                        )}
                    </Button>
                 );
        }
    }


    return (
        <main className="fixed inset-0 z-50 bg-gray-900 flex flex-col items-center justify-center p-4 overflow-hidden">
            {status === 'dare_given' && <Confetti recycle={false} />}
             <Image
                src="https://picsum.photos/seed/darebg/1200/1200"
                alt="Dare background"
                layout="fill"
                className="object-cover opacity-20 filter blur-sm"
                data-ai-hint="dark playful pattern"
            />
             <div className="absolute top-4 left-4 z-20">
                <Button variant="ghost" size="icon" onClick={() => router.back()} className="text-white hover:bg-white/20 hover:text-white">
                    <ArrowLeft />
                </Button>
            </div>
            
            <div className="relative z-10 w-full max-w-md text-center">
                <Card className="glass-card border-none shadow-2xl">
                     <CardHeader>
                        <CardTitle className="text-3xl font-bold flex items-center justify-center gap-2 cursor-pointer">
                           <span className="text-4xl">🎡</span> Spin The Wheel
                        </CardTitle>
                        <CardDescription>
                          Spin to see who gets a dare! ({players.length} players)
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4 flex flex-col items-center">
                        <div className="relative w-72 h-72 rounded-full overflow-hidden border-4 border-white shadow-2xl">
                             <div className="absolute inset-0 transition-transform duration-[5000ms] ease-out" style={{ transform: `rotate(${rotation}deg)`}}>
                                {players.map((player, i) => (
                                    <div key={player.uid} className="absolute w-1/2 h-1/2 origin-bottom-right" style={{ transform: `rotate(${i * segmentAngle}deg)`}}>
                                        <div className="absolute w-full h-full clip-path-triangle" style={{ backgroundColor: colors[i % colors.length] }}>
                                            <span className="absolute text-white font-bold text-sm transform -rotate-90 translate-y-8 -translate-x-4 w-24 truncate">{player.username}</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                            <div className="absolute inset-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-4 bg-white rounded-full border-2 border-gray-700"></div>
                            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-0 h-0 border-x-8 border-x-transparent border-t-[16px] border-t-red-600 z-10"></div>
                        </div>

                        {renderGameState()}
                    </CardContent>
                </Card>
            </div>
            
            <style jsx>{`
                .clip-path-triangle {
                    clip-path: polygon(100% 0, 50% 100%, 0 0);
                    -webkit-clip-path: polygon(100% 0, 50% 100%, 0 0);
                }
            `}</style>
        </main>
    );
}
