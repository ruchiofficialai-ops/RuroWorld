
'use client';

import React, { useState, useEffect, useMemo, ChangeEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/hooks/use-user';
import { getVaultSettings, saveVaultSettings, hasVaultSetup } from '@/lib/vault-storage';
import { getFollowing, getFollowers, hideChat, unhideChat, getHiddenChats, getHiddenMedia, addHiddenMedia, deleteHiddenMedia } from '@/lib/firebase-actions';
import { uploadFile } from '@/lib/storage-service';
import type { UserData, HiddenMedia } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Lock, Settings, Key, Shield, EyeOff, Camera, Video, MessageSquare, ArrowLeft, Loader2, PlusCircle, Trash2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from '@/components/ui/label';
import { UserCard } from '@/components/user-card';
import { ScrollArea } from '@/components/ui/scroll-area';
import Image from 'next/image';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

const PinInput = ({ length = 4, onComplete }: { length?: number, onComplete: (pin: string) => void }) => {
    const [pin, setPin] = useState<string[]>(new Array(length).fill(''));
    const inputRefs = React.useRef<(HTMLInputElement | null)[]>([]);

    useEffect(() => {
        inputRefs.current = inputRefs.current.slice(0, length);
    }, [length]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>, index: number) => {
        const { value } = e.target;
        if (/^[0-9]$/.test(value) || value === '') {
            const newPin = [...pin];
            newPin[index] = value;
            setPin(newPin);

            if (value !== '' && index < length - 1) {
                inputRefs.current[index + 1]?.focus();
            }

            if (newPin.every(digit => digit !== '')) {
                onComplete(newPin.join(''));
            }
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, index: number) => {
        if (e.key === 'Backspace' && pin[index] === '' && index > 0) {
            inputRefs.current[index - 1]?.focus();
        }
    }

    return (
        <div className="flex justify-center gap-2 sm:gap-4">
            {pin.map((digit, index) => (
                <Input
                    key={index}
                    ref={el => inputRefs.current[index] = el}
                    id={`pin-${index}`}
                    type="password"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleChange(e, index)}
                    onKeyDown={(e) => handleKeyDown(e, index)}
                    className="w-12 h-12 sm:w-16 sm:h-16 text-center text-2xl sm:text-3xl"
                    autoComplete="one-time-code"
                />
            ))}
        </div>
    );
};

const SetupView = ({ onSetupComplete }: { onSetupComplete: () => void }) => {
    const [step, setStep] = useState(1);
    const [pin, setPin] = useState('');
    const [error, setError] = useState('');
    const { toast } = useToast();

    const handleFirstPinComplete = (newPin: string) => {
        setPin(newPin);
        setError('');
        setStep(2);
    };
    
    const handleConfirmPinComplete = (newConfirmPin: string) => {
        if (pin === newConfirmPin) {
            saveVaultSettings({ pin: newConfirmPin, clicksToOpen: 5 });
            toast({ title: 'Vault Secured!', description: 'Your private vault has been set up.' });
            onSetupComplete();
        } else {
            setError("PINs do not match. Please try again.");
            setStep(1);
            setPin('');
        }
    };

    return (
        <div className="text-center">
            {step === 1 && (
                <>
                    <Key className="mx-auto h-12 w-12 text-primary mb-4" />
                    <h2 className="text-2xl font-bold mb-2">Create Your Vault PIN</h2>
                    <p className="text-muted-foreground mb-6">This PIN will be used to access your private files.</p>
                    <PinInput onComplete={handleFirstPinComplete} />
                    {error && <p className="text-destructive mt-4">{error}</p>}
                </>
            )}
             {step === 2 && (
                <>
                    <Shield className="mx-auto h-12 w-12 text-primary mb-4" />
                    <h2 className="text-2xl font-bold mb-2">Confirm Your PIN</h2>
                    <p className="text-muted-foreground mb-6">Please enter your PIN again to confirm.</p>
                    <PinInput onComplete={handleConfirmPinComplete} />
                </>
            )}
        </div>
    )
}

const UnlockView = ({ onUnlock }: { onUnlock: () => void }) => {
    const [error, setError] = useState('');
    const { toast } = useToast();

    const handleUnlockAttempt = (pinAttempt: string) => {
        const settings = getVaultSettings();
        if (settings.pin === pinAttempt) {
            toast({ title: 'Vault Unlocked' });
            onUnlock();
        } else {
            setError('Incorrect PIN. Please try again.');
        }
    }
    
    return (
        <div className="text-center">
            <Lock className="mx-auto h-12 w-12 text-primary mb-4" />
            <h2 className="text-2xl font-bold mb-2">Enter PIN to Unlock</h2>
            <p className="text-muted-foreground mb-6">This vault is protected. Please enter your PIN.</p>
            <PinInput onComplete={handleUnlockAttempt} />
            {error && <p className="text-destructive mt-4">{error}</p>}
        </div>
    )
}

const SettingsView = ({ onBack }: { onBack: () => void }) => {
    const [settings, setSettings] = useState(getVaultSettings());
    const [newPin, setNewPin] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const { toast } = useToast();

    const handleSave = () => {
        setIsSaving(true);
        saveVaultSettings({ 
            ...settings, 
            pin: newPin && newPin.length === 4 ? newPin : settings.pin 
        });
        setTimeout(() => {
            toast({ title: "Settings Saved!", description: "Your vault settings have been updated." });
            setIsSaving(false);
            onBack();
        }, 1000);
    };

    return (
        <div>
            <div className="flex items-center mb-6">
                <Button variant="ghost" size="icon" onClick={onBack}><ArrowLeft /></Button>
                <h2 className="text-2xl font-bold ml-4">Vault Settings</h2>
            </div>
            <div className="space-y-6">
                <div className="space-y-2">
                    <Label htmlFor="clicks">Clicks to Open</Label>
                    <Input
                        id="clicks"
                        type="number"
                        min="2"
                        max="10"
                        value={settings.clicksToOpen}
                        onChange={(e) => setSettings({ ...settings, clicksToOpen: parseInt(e.target.value, 10) })}
                    />
                    <p className="text-xs text-muted-foreground">Number of clicks on a profile tab to open the vault (2-10).</p>
                </div>
                <div className="space-y-2">
                    <Label htmlFor="pin">Change PIN (enter 4 digits)</Label>
                    <PinInput onComplete={setNewPin} />
                </div>
                <Button onClick={handleSave} disabled={isSaving}>
                     {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'Save Settings'}
                </Button>
            </div>
        </div>
    );
};


const VaultContentView = ({ onLock }: { onLock: () => void }) => {
    const { user } = useUser();
    const router = useRouter();
    const { toast } = useToast();

    const [showSettings, setShowSettings] = useState(false);
    
    const [hiddenPhotos, setHiddenPhotos] = useState<HiddenMedia[]>([]);
    const [hiddenVideos, setHiddenVideos] = useState<HiddenMedia[]>([]);
    const [isUploading, setIsUploading] = useState(false);
    const photoInputRef = React.useRef<HTMLInputElement>(null);
    const videoInputRef = React.useRef<HTMLInputElement>(null);

    const [followers, setFollowers] = useState<UserData[]>([]);
    const [following, setFollowing] = useState<UserData[]>([]);
    const [hiddenChats, setHiddenChats] = useState<UserData[]>([]);
    const [loadingData, setLoadingData] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');

    const fetchAllData = async () => {
        if (!user) return;
        setLoadingData(true);
        try {
            const [followersList, followingList, hiddenChatsList, photos, videos] = await Promise.all([
                getFollowers(user.uid),
                getFollowing(user.uid),
                getHiddenChats(user.uid),
                getHiddenMedia(user.uid, 'photos'),
                getHiddenMedia(user.uid, 'videos')
            ]);
            setFollowers(followersList);
            setFollowing(followingList);
            setHiddenChats(hiddenChatsList);
            setHiddenPhotos(photos);
            setHiddenVideos(videos);
        } catch (error) {
            console.error("Error fetching vault data:", error);
            toast({ title: "Failed to load vault data", variant: "destructive" });
        } finally {
            setLoadingData(false);
        }
    }
    
    useEffect(() => {
        fetchAllData();
    }, [user]);

    const combinedUserList = useMemo(() => {
        const allUsers = [...followers, ...following];
        const uniqueUsers = Array.from(new Map(allUsers.map(u => [u.uid, u])).values());
        const hiddenChatIds = new Set(hiddenChats.map(u => u.uid));
        return uniqueUsers.filter(u => !hiddenChatIds.has(u.uid));
    }, [followers, following, hiddenChats]);
    
    const filteredUserList = useMemo(() => {
        if (!searchTerm) return combinedUserList;
        return combinedUserList.filter(u => 
            u.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
            u.displayName?.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [searchTerm, combinedUserList]);
    
    const handleHideChat = async (targetUserId: string) => {
        if (!user) return;
        await hideChat(user.uid, targetUserId);
        toast({ title: "Chat Hidden" });
        await fetchAllData();
    };
    
    const handleUnhideChat = async (targetUserId: string) => {
        if (!user) return;
        await unhideChat(user.uid, targetUserId);
        toast({ title: "Chat Unhidden" });
        await fetchAllData();
    };

    const handleFileSelect = (e: ChangeEvent<HTMLInputElement>, type: 'photos' | 'videos') => {
        if (e.target.files && e.target.files[0]) {
            handleFileUpload(e.target.files[0], type);
        }
    };
    
    const handleFileUpload = async (file: File, type: 'photos' | 'videos') => {
        if (!user) return;
        setIsUploading(true);
        try {
            const path = `vault/${user.uid}/${type}/${Date.now()}_${file.name}`;
            const url = await uploadFile(file, path);
            await addHiddenMedia(user.uid, type, { url, name: file.name });
            toast({ title: "File added to vault!" });
            await fetchAllData();
        } catch (error) {
             toast({ title: "Upload failed", variant: "destructive" });
        } finally {
            setIsUploading(false);
        }
    };
    
    const handleMediaDelete = async (type: 'photos' | 'videos', mediaId: string) => {
        if(!user) return;
        await deleteHiddenMedia(user.uid, type, mediaId);
        toast({ title: "File removed from vault" });
        await fetchAllData();
    }


    if (showSettings) {
        return <SettingsView onBack={() => setShowSettings(false)} />;
    }

    return (
        <div>
            <div className="flex justify-between items-center mb-4">
                <div className="flex items-center gap-2">
                    <Button variant="ghost" size="icon" onClick={() => router.back()}>
                        <ArrowLeft />
                    </Button>
                    <EyeOff className="h-6 w-6 text-primary" />
                    <h2 className="text-2xl font-bold">Private Vault</h2>
                </div>
                <div>
                     <Button variant="ghost" size="icon" onClick={() => setShowSettings(true)}><Settings /></Button>
                     <Button variant="destructive" size="sm" onClick={onLock}>Lock</Button>
                </div>
            </div>
            
            <Tabs defaultValue="photos" className="w-full">
                <TabsList className="grid w-full grid-cols-3">
                    <TabsTrigger value="photos"><Camera className="mr-2 h-4 w-4"/> Photos</TabsTrigger>
                    <TabsTrigger value="videos"><Video className="mr-2 h-4 w-4"/> Videos</TabsTrigger>
                    <TabsTrigger value="chats"><MessageSquare className="mr-2 h-4 w-4"/> Chats</TabsTrigger>
                </TabsList>
                <TabsContent value="photos">
                    <input type="file" ref={photoInputRef} className="hidden" accept="image/*" onChange={(e) => handleFileSelect(e, 'photos')} />
                    <Button onClick={() => photoInputRef.current?.click()} disabled={isUploading} className="w-full my-2">
                        {isUploading ? <Loader2 className="animate-spin" /> : <><PlusCircle className="mr-2 h-4 w-4" /> Add Photo</>}
                    </Button>
                    <div className="grid grid-cols-3 gap-2 mt-4">
                        {hiddenPhotos.map(photo => (
                            <div key={photo.id} className="relative group aspect-square">
                                <Image src={photo.url} alt={photo.name} fill className="object-cover rounded-md" />
                                 <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                    <Button size="icon" variant="destructive" onClick={() => handleMediaDelete('photos', photo.id!)}><Trash2 className="h-4 w-4"/></Button>
                                </div>
                            </div>
                        ))}
                    </div>
                     {hiddenPhotos.length === 0 && !loadingData && <Alert><AlertTitle>No Hidden Photos</AlertTitle><AlertDescription>Click "Add Photo" to hide photos from your device.</AlertDescription></Alert>}
                     {loadingData && <div className="text-center p-4">Loading...</div>}
                </TabsContent>
                 <TabsContent value="videos">
                    <input type="file" ref={videoInputRef} className="hidden" accept="video/*" onChange={(e) => handleFileSelect(e, 'videos')} />
                     <Button onClick={() => videoInputRef.current?.click()} disabled={isUploading} className="w-full my-2">
                         {isUploading ? <Loader2 className="animate-spin" /> : <><PlusCircle className="mr-2 h-4 w-4" /> Add Video</>}
                    </Button>
                    <div className="grid grid-cols-3 gap-2 mt-4">
                        {hiddenVideos.map(video => (
                            <div key={video.id} className="relative group aspect-square bg-black rounded-md">
                                <video src={video.url} className="w-full h-full object-cover rounded-md" />
                                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                     <Button size="icon" variant="destructive" onClick={() => handleMediaDelete('videos', video.id!)}><Trash2 className="h-4 w-4"/></Button>
                                </div>
                            </div>
                        ))}
                    </div>
                     {hiddenVideos.length === 0 && !loadingData && <Alert><AlertTitle>No Hidden Videos</AlertTitle><AlertDescription>Click "Add Video" to hide videos from your device.</AlertDescription></Alert>}
                     {loadingData && <div className="text-center p-4">Loading...</div>}
                </TabsContent>
                <TabsContent value="chats">
                    <div className="space-y-4">
                         <div>
                            <h3 className="font-bold mb-2">Hidden Chats</h3>
                            {hiddenChats.length > 0 ? (
                                hiddenChats.map(u => (
                                    <div key={u.uid} className="flex items-center gap-2 p-2 rounded-lg bg-muted/50">
                                       <UserCard user={u} className="flex-1 border-none shadow-none !p-0" onClick={() => router.push(`/chat/${u.uid}?vault=true`)} />
                                       <Button size="sm" variant="secondary" onClick={() => handleUnhideChat(u.uid)}>Unhide</Button>
                                    </div>
                                ))
                            ) : (
                                !loadingData && <Alert><AlertTitle>No Hidden Chats</AlertTitle><AlertDescription>Hide a chat from the list below to have secret conversations.</AlertDescription></Alert>
                            )}
                             {loadingData && <div className="text-center p-4">Loading...</div>}
                        </div>
                        <div className="border-t pt-4">
                             <h3 className="font-bold mb-2">Hide a New Chat</h3>
                             <Input placeholder="Search users..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} />
                             <ScrollArea className="h-60 mt-2">
                                {loadingData ? <p className="text-center p-4">Loading...</p> : (
                                    filteredUserList.map(u => (
                                        <div key={u.uid} className="flex items-center gap-2 p-2 rounded-lg hover:bg-muted/50">
                                            <UserCard user={u} className="flex-1 border-none shadow-none !p-0" />
                                            <Button size="sm" variant="outline" onClick={() => handleHideChat(u.uid)}>Hide</Button>
                                        </div>
                                    ))
                                )}
                             </ScrollArea>
                        </div>
                    </div>
                </TabsContent>
            </Tabs>
        </div>
    );
};


export default function VaultPage() {
    const { user, loading } = useUser();
    const router = useRouter();
    const [isSetupComplete, setIsSetupComplete] = useState(false);
    const [isUnlocked, setIsUnlocked] = useState(false);
    const [isCheckingSetup, setIsCheckingSetup] = useState(true);

    useEffect(() => {
        if (loading) return;
        if (!user) {
            router.push('/login');
            return;
        }
        // Defer localStorage access until client-side mount
        setIsSetupComplete(hasVaultSetup());
        setIsCheckingSetup(false);

    }, [user, loading, router]);
    
    if (loading || isCheckingSetup) {
        return <div className="flex items-center justify-center h-screen"><Loader2 className="animate-spin" /></div>;
    }

    return (
        <main className="container mx-auto max-w-2xl p-4 sm:p-6 lg:p-8">
            <Card className="glass-card border-none shadow-lg">
                <CardContent className="p-4 sm:p-6">
                    {isUnlocked ? (
                        <VaultContentView onLock={() => setIsUnlocked(false)} />
                    ) : isSetupComplete ? (
                        <UnlockView onUnlock={() => setIsUnlocked(true)} />
                    ) : (
                        <SetupView onSetupComplete={() => setIsSetupComplete(true)} />
                    )}
                </CardContent>
            </Card>
        </main>
    );
}
