
'use client';

import React, { useState, useRef } from 'react';
import { useRouter }from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Users, LogIn } from 'lucide-react';
import Image from 'next/image';

export default function SecretDareHubPage() {
    const router = useRouter();
    const [clickCount, setClickCount] = useState(0);
    const clickTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    const handleTitleClick = () => {
        if (clickTimeoutRef.current) {
            clearTimeout(clickTimeoutRef.current);
        }

        const newCount = clickCount + 1;
        setClickCount(newCount);

        if (newCount === 3) {
            router.push('/love-meter');
            setClickCount(0); // Reset after navigation
        } else {
            clickTimeoutRef.current = setTimeout(() => {
                setClickCount(0);
            }, 1500); // Reset after 1.5 seconds
        }
    };


    return (
        <main className="fixed inset-0 z-50 bg-gray-900 flex flex-col items-center justify-center p-4">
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
                        <CardTitle 
                            className="text-3xl font-bold flex items-center justify-center gap-2 cursor-pointer"
                            onClick={handleTitleClick}
                        >
                           <span className="text-4xl">🤡</span> Dare Game
                        </CardTitle>
                        <CardDescription>
                            Create a private group with your friends and give each other fun dares!
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <p className="text-muted-foreground">
                            Once you create a group, you can chat, give dares, and share photos or videos of you completing them.
                        </p>
                        <Button 
                            size="lg" 
                            className="w-full bg-accent hover:bg-accent/90 text-accent-foreground"
                            onClick={() => router.push('/inbox/create-group?source=dare')}
                        >
                            <Users className="mr-2 h-5 w-5" />
                            Create Dare Group
                        </Button>
                        <Button 
                            size="lg" 
                            variant="outline" 
                            className="w-full"
                            onClick={() => router.push('/inbox')}
                        >
                             <LogIn className="mr-2 h-5 w-5" />
                            Join Existing Group
                        </Button>
                    </CardContent>
                </Card>
            </div>
        </main>
    );
}
