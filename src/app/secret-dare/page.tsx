
'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter }from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Users, Loader2, PlayCircle, RotateCcw, UserPlus } from 'lucide-react';
import Image from 'next/image';
import Confetti from 'react-confetti';
import { useUser } from '@/hooks/use-user';
import { useToast } from '@/hooks/use-toast';
import { getFollowers } from '@/lib/firebase-actions';
import type { UserData } from '@/types';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { UserCard } from '@/components/user-card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Checkbox } from '@/components/ui/checkbox';
import { cn } from '@/lib/utils';


const AddPlayersDialog = ({ onSave, initialPlayers }: { onSave: (players: UserData[]) => void, initialPlayers: UserData[] }) => {
    const { user } = useUser();
    const { toast } = useToast();
    const [followers, setFollowers] = useState<UserData[]>([]);
    const [selectedPlayers, setSelectedPlayers] = useState<UserData[]>(initialPlayers);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!user) return;
        getFollowers(user.uid)
            .then(setFollowers)
            .catch(() => toast({ title: "Could not load followers", variant: "destructive" }))
            .finally(() => setLoading(false));
    }, [user, toast]);

    const handleTogglePlayer = (player: UserData) => {
        setSelectedPlayers(prev => 
            prev.some(p => p.uid === player.uid)
            ? prev.filter(p => p.uid !== player.uid)
            : [...prev, player]
        );
    }

    const handleSave = () => {
        onSave(selectedPlayers);
    }
    
    return (
        <DialogContent className="max-w-md">
            <DialogHeader>
                <DialogTitle>Add Players</DialogTitle>
                <DialogDescription>Select followers to add to the wheel. You are included by default.</DialogDescription>
            </DialogHeader>
            <ScrollArea className="h-80 pr-4 -mr-4">
                {loading ? <p>Loading followers...</p> : (
                    followers.map(f => (
                        <div key={f.uid} onClick={() => handleTogglePlayer(f)} className="flex items-center gap-2 p-1 rounded-lg hover:bg-muted cursor-pointer">
                            <UserCard user={f} className="flex-1 border-none shadow-none !p-0" />
                            <Checkbox checked={selectedPlayers.some(p => p.uid === f.uid)} />
                        </div>
                    ))
                )}
            </ScrollArea>
             <Button onClick={handleSave}>Save Players</Button>
        </DialogContent>
    );
};


export default function SpinTheWheelPage() {
    const router = useRouter();
    const { user, userData } = useUser();
    
    const [players, setPlayers] = useState<UserData[]>([]);
    const [isSpinning, setIsSpinning] = useState(false);
    const [winner, setWinner] = useState<UserData | null>(null);
    const [rotation, setRotation] = useState(0);
    const [showConfetti, setShowConfetti] = useState(false);

    const tickAudioRef = useRef<HTMLAudioElement | null>(null);
    const winAudioRef = useRef<HTMLAudioElement | null>(null);
    
    useEffect(() => {
        if (userData) {
            setPlayers([userData]); // Add self to players by default
        }
    }, [userData]);
    
     useEffect(() => {
        // Preload audio files
        tickAudioRef.current = new Audio('https://actions.google.com/sounds/v1/alarms/digital_watch_alarm.ogg');
        winAudioRef.current = new Audio('https://actions.google.com/sounds/v1/human_actions/human_chatter.ogg');
    }, []);

    const handleSpin = () => {
        if (isSpinning || players.length < 2) return;

        setIsSpinning(true);
        setWinner(null);
        
        const totalSpins = 5; // How many full rotations
        const winnerIndex = Math.floor(Math.random() * players.length);
        const segmentAngle = 360 / players.length;
        const winnerAngle = winnerIndex * segmentAngle;
        
        // Random offset within the winner's segment to make it look more natural
        const randomOffset = (Math.random() - 0.5) * segmentAngle * 0.8;
        
        const finalAngle = (totalSpins * 360) + winnerAngle + randomOffset;
        
        setRotation(prev => prev + finalAngle);

        if (tickAudioRef.current) {
            tickAudioRef.current.loop = true;
            tickAudioRef.current.play().catch(e => console.error("Tick audio failed", e));
        }

        setTimeout(() => {
            setIsSpinning(false);
            setWinner(players[winnerIndex]);
            setShowConfetti(true);
            if (tickAudioRef.current) tickAudioRef.current.pause();
            if (winAudioRef.current) winAudioRef.current.play().catch(e => console.error("Win audio failed", e));
        }, 5000); // Must match animation duration
    };
    
    const handleReset = () => {
        setWinner(null);
    };

    const colors = ['#FFC107', '#FF5722', '#4CAF50', '#2196F3', '#9C27B0', '#E91E63', '#00BCD4', '#8BC34A'];
    const segmentAngle = 360 / Math.max(players.length, 1);

    const onPlayersSave = (newPlayers: UserData[]) => {
        if(userData) {
            const finalPlayers = Array.from(new Map([userData, ...newPlayers].map(p => [p.uid, p])).values());
            setPlayers(finalPlayers);
        }
    }

    return (
        <main className="fixed inset-0 z-50 bg-gray-900 flex flex-col items-center justify-center p-4 overflow-hidden">
            {showConfetti && winner && <Confetti recycle={false} onConfettiComplete={() => setShowConfetti(false)} />}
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
                           Add friends and spin to see who gets a dare!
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

                        {winner ? (
                            <div className="p-4 text-center">
                                <p className="text-lg">The wheel has chosen:</p>
                                <p className="text-3xl font-extrabold text-primary animate-pulse">{winner.username}</p>
                                <Button onClick={handleReset} variant="outline" className="mt-4">
                                    <RotateCcw className="mr-2 h-4 w-4" /> Spin Again
                                </Button>
                            </div>
                        ) : (
                            <Button onClick={handleSpin} disabled={isSpinning || players.length < 2} size="lg" className="mt-4">
                                {isSpinning ? <Loader2 className="animate-spin" /> : (
                                    <>
                                        <PlayCircle className="mr-2 h-5 w-5" /> Spin
                                    </>
                                )}
                            </Button>
                        )}
                         <Dialog>
                            <DialogTrigger asChild>
                                <Button variant="secondary" className="w-full">
                                    <Users className="mr-2 h-4 w-4" /> Manage Players ({players.length})
                                </Button>
                            </DialogTrigger>
                            <AddPlayersDialog onSave={onPlayersSave} initialPlayers={players} />
                         </Dialog>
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

