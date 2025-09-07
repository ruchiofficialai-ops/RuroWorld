'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/hooks/use-user';
import { chatWithAIFriend, type ChatMessage } from '@/ai/flows/ai-roleplay-flow';
import { convertTextToSpeech } from '@/ai/flows/text-to-speech-flow';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Send, Bot, Loader2, ArrowLeft, Mic, Square } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

const TypingIndicator = () => (
    <div className="flex items-center space-x-1">
        <span className="h-2 w-2 bg-muted-foreground rounded-full animate-bounce [animation-delay:-0.3s]"></span>
        <span className="h-2 w-2 bg-muted-foreground rounded-full animate-bounce [animation-delay:-0.15s]"></span>
        <span className="h-2 w-2 bg-muted-foreground rounded-full animate-bounce"></span>
    </div>
);

export default function AIFriendPage() {
    const { user, userData } = useUser();
    const router = useRouter();
    const { toast } = useToast();

    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [currentMessage, setCurrentMessage] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [audioUrl, setAudioUrl] = useState<string | null>(null);
    const [isListening, setIsListening] = useState(false);

    const audioRef = useRef<HTMLAudioElement>(null);
    const scrollAreaRef = useRef<HTMLDivElement>(null);
    const recognitionRef = useRef<any>(null);


    const scrollToBottom = () => {
        const scrollEl = scrollAreaRef.current?.querySelector('div');
        if (scrollEl) {
            scrollEl.scrollTo({
                top: scrollEl.scrollHeight,
                behavior: 'smooth'
            });
        }
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const handleSendMessage = async () => {
        if (!currentMessage.trim() || isLoading) return;

        const userMessage = { role: 'user' as const, content: currentMessage };
        setMessages(prev => [...prev, userMessage]);
        setCurrentMessage('');
        setIsLoading(true);
        setAudioUrl(null);

        try {
            const aiResponse = await chatWithAIFriend({
                message: userMessage.content,
                history: messages,
            });

            const modelMessage = { role: 'model' as const, content: aiResponse.response };
            setMessages(prev => [...prev, modelMessage]);

            convertTextToSpeech({ text: aiResponse.response })
                .then(({ audioDataUri }) => {
                    setAudioUrl(audioDataUri);
                })
                .catch(err => {
                    console.error("Audio generation failed:", err);
                    toast({ title: "Audio generation failed", variant: "destructive" });
                });

        } catch (error) {
            console.error("AI chat failed:", error);
            toast({ title: "AI is sleeping, try again later.", variant: "destructive" });
        } finally {
            setIsLoading(false);
        }
    };
    
    useEffect(() => {
        if (audioUrl && audioRef.current) {
            audioRef.current.play().catch(e => console.log("Audio autoplay was interrupted."));
        }
    }, [audioUrl]);

    const handleVoiceInput = () => {
        if (isListening) {
            recognitionRef.current?.stop();
            setIsListening(false);
            return;
        }

        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) {
            toast({ title: "Voice recognition not supported", description: "Your browser does not support this feature.", variant: "destructive" });
            return;
        }

        recognitionRef.current = new SpeechRecognition();
        recognitionRef.current.continuous = false;
        recognitionRef.current.interimResults = false;
        recognitionRef.current.lang = 'en-US';

        recognitionRef.current.onstart = () => setIsListening(true);
        recognitionRef.current.onend = () => setIsListening(false);
        recognitionRef.current.onerror = (event: any) => {
            console.error("Speech recognition error", event.error);
            toast({ title: "Voice recognition error", variant: "destructive" });
        };
        recognitionRef.current.onresult = (event: any) => {
            const transcript = event.results[0][0].transcript;
            setCurrentMessage(transcript);
        };
        
        recognitionRef.current.start();
    }


    return (
        <main className="container mx-auto max-w-2xl p-4 h-[calc(100vh-2rem)] flex flex-col">
            <Card className="glass-card border-none shadow-lg w-full flex-1 flex flex-col">
                <CardHeader className="flex flex-row items-center gap-4">
                    <Button variant="ghost" size="icon" onClick={() => router.back()}>
                        <ArrowLeft />
                    </Button>
                    <Avatar className="h-12 w-12 border-2 border-primary">
                        <AvatarFallback><Bot /></AvatarFallback>
                    </Avatar>
                    <div>
                        <CardTitle>AI Dost</CardTitle>
                        <CardDescription>Your friendly AI companion</CardDescription>
                    </div>
                </CardHeader>
                <CardContent className="flex-1 flex flex-col p-0">
                    <ScrollArea className="flex-1 p-4" ref={scrollAreaRef}>
                        <div className="space-y-4">
                            {messages.map((msg, index) => (
                                <div key={index} className={cn("flex items-end gap-2", msg.role === 'user' ? 'justify-end' : 'justify-start')}>
                                    {msg.role === 'model' && (
                                        <Avatar className="h-8 w-8">
                                            <AvatarFallback><Bot /></AvatarFallback>
                                        </Avatar>
                                    )}
                                    <div className={cn(
                                        "p-3 rounded-2xl max-w-sm sm:max-w-md",
                                        "animated-gradient-background text-primary-foreground",
                                        msg.role === 'user' ? "rounded-br-none bg-primary text-primary-foreground" : "rounded-bl-none bg-muted text-muted-foreground"
                                    )}>
                                        <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                                    </div>
                                    {msg.role === 'user' && (
                                        <Avatar className="h-8 w-8">
                                            <AvatarImage src={userData?.photoURL || undefined} />
                                            <AvatarFallback>{userData?.username?.charAt(0)}</AvatarFallback>
                                        </Avatar>
                                    )}
                                </div>
                            ))}
                            {isLoading && (
                                <div className="flex items-end gap-2 justify-start">
                                    <Avatar className="h-8 w-8">
                                        <AvatarFallback><Bot /></AvatarFallback>
                                    </Avatar>
                                    <div className="p-3 rounded-2xl max-w-sm sm:max-w-md bg-muted rounded-bl-none">
                                        <TypingIndicator />
                                    </div>
                                </div>
                            )}
                        </div>
                    </ScrollArea>
                    <div className="p-4 border-t">
                        {audioUrl && (
                             <div className="mb-2">
                                <audio ref={audioRef} src={audioUrl} controls className="w-full h-10" />
                            </div>
                        )}
                        <div className="flex items-center gap-2">
                            <Input
                                placeholder="Type a message to your AI Dost..."
                                value={currentMessage}
                                onChange={(e) => setCurrentMessage(e.target.value)}
                                onKeyDown={(e) => { if (e.key === 'Enter') handleSendMessage() }}
                                disabled={isLoading}
                            />
                             <Button size="icon" variant={isListening ? "destructive" : "outline"} onClick={handleVoiceInput} disabled={isLoading}>
                                {isListening ? <Square /> : <Mic />}
                            </Button>
                            <Button size="icon" onClick={handleSendMessage} disabled={isLoading || !currentMessage.trim()}>
                                {isLoading ? <Loader2 className="animate-spin" /> : <Send />}
                            </Button>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </main>
    );
}
