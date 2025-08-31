
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/hooks/use-user';
import { getVaultSettings, saveVaultSettings, hasVaultSetup } from '@/lib/vault-storage';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Lock, Settings, Key, Shield, EyeOff, Camera, Video, MessageSquare, ArrowLeft, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from '@/components/ui/label';

const PinInput = ({ length = 4, onComplete }: { length?: number, onComplete: (pin: string) => void }) => {
    const [pin, setPin] = useState<string[]>(new Array(length).fill(''));

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>, index: number) => {
        const { value } = e.target;
        if (/^[0-9]$/.test(value) || value === '') {
            const newPin = [...pin];
            newPin[index] = value;
            setPin(newPin);

            if (value !== '' && index < length - 1) {
                const nextInput = document.getElementById(`pin-${index + 1}`);
                nextInput?.focus();
            }

            if (newPin.every(digit => digit !== '')) {
                onComplete(newPin.join(''));
            }
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>, index: number) => {
        if (e.key === 'Backspace' && pin[index] === '' && index > 0) {
            const prevInput = document.getElementById(`pin-${index - 1}`);
            prevInput?.focus();
        }
    }

    return (
        <div className="flex justify-center gap-2 sm:gap-4">
            {pin.map((digit, index) => (
                <Input
                    key={index}
                    id={`pin-${index}`}
                    type="password"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleChange(e, index)}
                    onKeyDown={(e) => handleKeyDown(e, index)}
                    className="w-12 h-12 sm:w-16 sm:h-16 text-center text-2xl sm:text-3xl"
                    autoComplete="off"
                />
            ))}
        </div>
    );
};

const SetupView = ({ onSetupComplete }: { onSetupComplete: () => void }) => {
    const [step, setStep] = useState(1);
    const [pin, setPin] = useState('');
    const [confirmPin, setConfirmPin] = useState('');
    const [error, setError] = useState('');
    const { toast } = useToast();

    const handleFirstPinComplete = (newPin: string) => {
        setPin(newPin);
        setError('');
        setStep(2);
    };
    
    const handleConfirmPinComplete = (newConfirmPin: string) => {
        setConfirmPin(newConfirmPin);
        if (pin === newConfirmPin) {
            saveVaultSettings({ pin: newConfirmPin, clicksToOpen: 5 });
            toast({ title: 'Vault Secured!', description: 'Your private vault has been set up.' });
            onSetupComplete();
        } else {
            setError("PINs do not match. Please try again.");
            setStep(1);
            setPin('');
            setConfirmPin('');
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
    const [showSettings, setShowSettings] = useState(false);

    if (showSettings) {
        return <SettingsView onBack={() => setShowSettings(false)} />;
    }

    return (
        <div>
            <div className="flex justify-between items-center mb-4">
                <div className="flex items-center gap-2">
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
                    <div className="text-center p-10 border-2 border-dashed rounded-lg mt-4">
                        <p className="text-muted-foreground">Your hidden photos will appear here.</p>
                    </div>
                </TabsContent>
                <TabsContent value="videos">
                     <div className="text-center p-10 border-2 border-dashed rounded-lg mt-4">
                        <p className="text-muted-foreground">Your hidden videos will appear here.</p>
                    </div>
                </TabsContent>
                <TabsContent value="chats">
                     <div className="text-center p-10 border-2 border-dashed rounded-lg mt-4">
                        <p className="text-muted-foreground">Your hidden chats will appear here.</p>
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

    useEffect(() => {
        if (!loading && !user) {
            router.push('/login');
            return;
        }
        setIsSetupComplete(hasVaultSetup());
    }, [user, loading, router]);
    
    if (loading) {
        return <div className="flex items-center justify-center h-screen"><p>Loading...</p></div>;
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

