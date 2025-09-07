
'use client';

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useUser } from "@/hooks/use-user";
import { cn } from "@/lib/utils";
import {
    User, ShieldCheck, Lock, Bell, Palette, Languages, HardDrive, DownloadCloud,
    BarChart, Megaphone, Milestone, Info, LifeBuoy, FileText, AlertTriangle, LogOut, Bot, Wifi, Power, PlayCircle, Fingerprint, History, Trash2, EyeOff, UserCog, MessageCircle, Heart, UserPlus, Key, UserX, CheckCircle2, Flag, HelpCircle, Code, PowerOff, Mail, Users, Clapperboard, Wallet, Coins, Star, Ghost, Archive, Loader2, Eye, CircleUserRound, Settings, GitBranch
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import React from "react";
import { useToast } from "@/hooks/use-toast";
import { auth, db } from "@/lib/firebase";
import { updateDoc, doc, serverTimestamp } from "firebase/firestore";
import { signOutFromAllDevices, sendPasswordReset, getUserByUsername, switchAccount, sendMessage, deactivateAccount, deleteAccount } from "@/lib/firebase-actions";
import { Badge } from "@/components/ui/badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { getAccounts, AccountInfo, removeAccount } from "@/lib/account-switcher";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";


const SettingsItem = ({
    icon: Icon,
    title,
    description,
    control,
    onClick,
    disabled = false,
    asChild = false,
    children,
    className
}: {
    icon: React.ElementType,
    title: string,
    description?: string,
    control?: React.ReactNode,
    onClick?: () => void,
    disabled?: boolean;
    asChild?: boolean;
    children?: React.ReactNode;
    className?: string;
}) => {
    const content = (
        <div className={cn(
            "flex items-center justify-between gap-4 py-3 px-2 rounded-lg", 
            onClick && !disabled && "hover:bg-muted/50 cursor-pointer",
            disabled && "opacity-50 cursor-not-allowed",
            className
        )}>
            <div className="flex items-start gap-4">
                <Icon className="h-5 w-5 text-muted-foreground mt-1" />
                <div className="flex-1">
                    <h4 className="font-semibold">{title}</h4>
                    {description && <p className="text-sm text-muted-foreground">{description}</p>}
                </div>
            </div>
            {control && <div className="flex-shrink-0 ml-4">{control}</div>}
        </div>
    );
    
    if (asChild) {
        return (
            <div onClick={!disabled ? onClick : undefined} className="w-full">
                {React.cloneElement(children as React.ReactElement, { children: content })}
            </div>
        )
    }

    return <div onClick={!disabled ? onClick : undefined}>{content}</div>
};

const coinPacks = [
  { amount: 10, price: 19 },
  { amount: 25, price: 49 },
  { amount: 45, price: 99 },
  { amount: 101, price: 199 },
  { amount: 350, price: 499 },
]

const premiumPlans = [
    { title: "1 Month", price: 199, popular: false, tag: "Basic" },
    { title: "5 Months", price: 699, popular: false, tag: "Saver" },
    { title: "12 Months", price: 999, popular: true, tag: "Best Value" },
]

function AccountSwitcherDialog() {
    const { user: currentUser } = useUser();
    const router = useRouter();
    const { toast } = useToast();
    const [accounts, setAccounts] = React.useState<AccountInfo[]>([]);
    const [isSwitching, setIsSwitching] = React.useState(false);
    const [open, setOpen] = React.useState(false);

    React.useEffect(() => {
        if (open) {
            setAccounts(getAccounts());
        }
    }, [open]);

    const handleSwitch = async (uid: string) => {
        if (uid === currentUser?.uid) return;
        setIsSwitching(true);
        try {
            await switchAccount(uid);
            // The auth state change listener in UserProvider will handle the redirect
            toast({ title: `Switching to account...`});
            // No need to manually redirect, the auth listener will do it.
        } catch (error: any) {
            console.error("Failed to switch account:", error);
            toast({ title: 'Failed to switch', description: error.message, variant: 'destructive'});
            setIsSwitching(false);
        }
    };
    
    const handleAddAccount = () => {
        router.push('/login?switch=true');
    }

    return (
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <button className="w-full">
            <SettingsItem icon={Users} title="Switch Account" description="Add or switch between accounts" />
          </button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Switch Account</DialogTitle>
            <DialogDescription>
              Select an account to switch to or add a new one.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {accounts.map(acc => (
              <div 
                key={acc.uid} 
                className={cn(
                    "flex items-center gap-3 p-2 rounded-lg cursor-pointer hover:bg-muted",
                    currentUser?.uid === acc.uid && "bg-muted font-bold"
                )}
                onClick={() => handleSwitch(acc.uid)}
              >
                <Avatar>
                  <AvatarImage src={acc.photoURL || undefined} />
                  <AvatarFallback><CircleUserRound /></AvatarFallback>
                </Avatar>
                <span className="flex-1">{acc.displayName}</span>
                 {isSwitching && currentUser?.uid !== acc.uid && <Loader2 className="animate-spin" />}
                 {currentUser?.uid === acc.uid && <CheckCircle2 className="h-5 w-5 text-primary" />}
              </div>
            ))}
          </div>
          <Button variant="outline" onClick={handleAddAccount}>
            <UserPlus className="mr-2 h-4 w-4" /> Add Account
          </Button>
        </DialogContent>
      </Dialog>
    )
}


export default function SettingsPage() {
    const { userData, user } = useUser();
    const router = useRouter();
    const { toast } = useToast();
    
    const [isPrivate, setIsPrivate] = React.useState(userData?.isPrivate || false);
    const [ghostModeEnabled, setGhostModeEnabled] = React.useState(userData?.ghostModeEnabled || false);
    const [defaultPostVisibility, setDefaultPostVisibility] = React.useState(userData?.defaultPostVisibility || 'public');
    const [messagePrivacy, setMessagePrivacy] = React.useState(userData?.messagePrivacy || 'everyone');

    const [isSaving, setIsSaving] = React.useState(false);
    const [isRedirecting, setIsRedirecting] = React.useState(false);
    
    const [isDeactivateAlertOpen, setIsDeactivateAlertOpen] = React.useState(false);
    const [isDeleteAlertOpen, setIsDeleteAlertOpen] = React.useState(false);
    const [isActionLoading, setIsActionLoading] = React.useState(false);


    React.useEffect(() => {
        if(userData) {
            setIsPrivate(userData.isPrivate || false);
            setGhostModeEnabled(userData.ghostModeEnabled || false);
            setDefaultPostVisibility(userData.defaultPostVisibility || 'public');
            setMessagePrivacy(userData.messagePrivacy || 'everyone');
        }
    }, [userData]);

    const handleThemeChange = (theme: 'light' | 'dark' | 'system') => {
        if (theme === 'system') {
            localStorage.removeItem('theme');
            document.documentElement.classList.remove('light', 'dark');
            const systemTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
            document.documentElement.classList.add(systemTheme);
        } else {
            document.documentElement.classList.remove('light', 'dark');
            document.documentElement.classList.add(theme);
            localStorage.setItem('theme', theme);
        }
        toast({ title: `Theme set to ${theme}`});
    };
    
    const handleLogout = async () => {
        if (user) {
            const userRef = doc(db, 'users', user.uid);
            await updateDoc(userRef, {
                status: 'offline',
                lastSeen: serverTimestamp(),
            });
        }
        await auth.signOut();
        router.push('/login');
        toast({ title: "Logged out successfully" });
    };

    const handleDeactivate = async () => {
        if (!user) return;
        setIsActionLoading(true);
        try {
            await deactivateAccount(user.uid);
            toast({ title: "Account Deactivated", description: "You have been logged out. Log back in to reactivate." });
            router.push('/login');
        } catch (error) {
            toast({ title: "Failed to deactivate account", variant: "destructive" });
        } finally {
            setIsActionLoading(false);
            setIsDeactivateAlertOpen(false);
        }
    };
    
    const handleDelete = async () => {
        if (!user) return;
        setIsActionLoading(true);
        try {
            await deleteAccount(user.uid);
            toast({ title: "Account Permanently Deleted", description: "We're sad to see you go." });
            router.push('/login');
        } catch (error) {
            toast({ title: "Failed to delete account", variant: "destructive" });
        } finally {
            setIsActionLoading(false);
            setIsDeleteAlertOpen(false);
        }
    };
    
    const handleToggleSetting = async (key: 'isPrivate' | 'ghostModeEnabled' | 'defaultPostVisibility' | 'messagePrivacy', value: boolean | string) => {
        if (!user) return;
        setIsSaving(true);

        const originalState: { [key: string]: any } = {
            isPrivate,
            ghostModeEnabled,
            defaultPostVisibility,
            messagePrivacy
        };
        
        if(key === 'isPrivate') setIsPrivate(value as boolean);
        if(key === 'ghostModeEnabled') setGhostModeEnabled(value as boolean);
        if(key === 'defaultPostVisibility') setDefaultPostVisibility(value as string);
        if(key === 'messagePrivacy') setMessagePrivacy(value as string);

        try {
            const userRef = doc(db, 'users', user.uid);
            await updateDoc(userRef, { [key]: value });
            toast({ title: "Settings updated!" });
        } catch (error) {
            toast({ title: "Failed to update settings", variant: "destructive"});
            if(key === 'isPrivate') setIsPrivate(originalState.isPrivate);
            if(key === 'ghostModeEnabled') setGhostModeEnabled(originalState.ghostModeEnabled);
            if(key === 'defaultPostVisibility') setDefaultPostVisibility(originalState.defaultPostVisibility);
            if(key === 'messagePrivacy') setMessagePrivacy(originalState.messagePrivacy);
        } finally {
            setIsSaving(false);
        }
    };

    const handleContactAdmin = async (source: 'premium' | 'verification' | 'coins', details?: string) => {
        setIsRedirecting(true);
        try {
            const adminUser = await getUserByUsername('ruroworld');
            if (adminUser) {
                let url = `/chat/${adminUser.uid}?source=${source}`;
                let messageText = '';
                if (source === 'coins' && details) {
                    messageText = `I'd like to purchase the coin pack: ${details}.`;
                } else if (source === 'premium' && details) {
                    messageText = `I'd like to purchase the premium plan: ${details}.`;
                }

                if (messageText) {
                     await sendMessage({ chatId: [user!.uid, adminUser.uid].sort().join('_'), senderId: user!.uid, receiverId: adminUser.uid, text: messageText });
                }
                
                router.push(url);
            } else {
                toast({ title: "Admin user not found", description: "Please try again later.", variant: "destructive" });
            }
        } catch (error) {
            toast({ title: "Could not open chat", variant: "destructive" });
        } finally {
            setIsRedirecting(false);
        }
    };
    
    const handleComingSoon = (feature: string) => {
        toast({ title: "Coming Soon!", description: `The "${feature}" feature is under development.`})
    }

    const handleChangePassword = async () => {
        if (!user?.email) {
            toast({ title: "Cannot change password", description: "No email associated with this account.", variant: "destructive" });
            return;
        }
        try {
            await sendPasswordReset(user.email);
            toast({ title: "Password Reset Email Sent", description: "Please check your inbox to reset your password." });
        } catch (error) {
            toast({ title: "Failed to send reset email", variant: "destructive" });
        }
    };

    const handleSignOutAll = async () => {
        if (!user) return;
        try {
            await signOutFromAllDevices(user.uid);
            toast({ title: "Success!", description: "You have been signed out from all other devices." });
        } catch (error: any) {
            toast({ title: "Failed to sign out", description: error.message, variant: "destructive" });
        }
    }


    return (
        <>
        <main className="container mx-auto max-w-2xl p-4 sm:p-6 lg:p-8">
            <h1 className="text-3xl font-bold mb-6">Settings</h1>
            
            {!userData?.isPremium && (
                 <Dialog>
                    <DialogTrigger asChild>
                         <Card className="mb-6 bg-gradient-to-br from-primary via-purple-600 to-secondary border-none text-primary-foreground shadow-lg cursor-pointer hover:shadow-2xl transition-shadow">
                            <CardHeader>
                                <div className="flex items-center gap-3">
                                    <Star className="h-6 w-6 text-yellow-300"/>
                                    <CardTitle>Go Premium</CardTitle>
                                </div>
                                <CardDescription className="text-primary-foreground/80">Unlock exclusive features and an ad-free experience.</CardDescription>
                            </CardHeader>
                        </Card>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle className="text-center text-2xl">Premium Plans</DialogTitle>
                            <DialogDescription className="text-center">Choose the plan that's right for you.</DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4 pt-4">
                            {premiumPlans.map(plan => (
                                <Card 
                                    key={plan.title}
                                    className={cn("cursor-pointer hover:border-primary", plan.popular && "border-primary border-2 relative")}
                                    onClick={() => handleContactAdmin('premium', `${plan.title} for ₹${plan.price}`)}
                                >
                                    {plan.popular && <Badge className="absolute -top-3 right-4">Best Value</Badge>}
                                    <CardContent className="p-4 flex justify-between items-center">
                                        <div>
                                            <p className="font-bold">{plan.title}</p>
                                            <p className="text-sm text-muted-foreground">{plan.tag}</p>
                                        </div>
                                        <p className="text-xl font-bold">₹{plan.price}</p>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    </DialogContent>
                 </Dialog>
            )}

            <Card className="glass-card border-none shadow-lg">
                <CardContent className="p-2 sm:p-4">
                    <Accordion type="single" collapsible className="w-full" defaultValue="profile">
                        <AccordionItem value="profile">
                            <AccordionTrigger className="text-lg font-semibold hover:no-underline">
                                <div className="flex items-center gap-3">
                                    <User className="h-5 w-5 text-primary"/> Profile
                                </div>
                            </AccordionTrigger>
                            <AccordionContent className="pl-4 pr-2 space-y-1">
                               <SettingsItem icon={UserCog} title="Edit Profile" description="Name, username, bio, photos" onClick={() => router.push('/profile/edit')} />
                               <AccountSwitcherDialog />
                               <SettingsItem icon={CheckCircle2} title="Request Verification" description="Get the blue tick for your profile" onClick={() => handleContactAdmin('verification')} disabled={isRedirecting} />
                               <SettingsItem icon={Archive} title="Archived Posts" description="View posts you've archived" onClick={() => router.push('/settings/archive')} />
                               <SettingsItem icon={UserX} title="Blocked Accounts" description="Manage accounts you've blocked" onClick={() => router.push('/settings/blocked')} />
                            </AccordionContent>
                        </AccordionItem>

                        <AccordionItem value="wallet">
                            <AccordionTrigger className="text-lg font-semibold hover:no-underline">
                                <div className="flex items-center gap-3">
                                    <Wallet className="h-5 w-5 text-primary"/> Wallet & Coins
                                </div>
                            </AccordionTrigger>
                            <AccordionContent className="pl-4 pr-2 space-y-4 pt-4">
                               <Card className="bg-gradient-to-tr from-primary to-secondary text-primary-foreground">
                                   <CardHeader>
                                       <CardTitle className="text-lg">Your Balance</CardTitle>
                                       <CardDescription className="text-primary-foreground/80">Purchase coins to unlock premium content.</CardDescription>
                                   </CardHeader>
                                   <CardContent>
                                       <div className="flex items-center gap-2 text-4xl font-bold">
                                            <Coins className="h-8 w-8"/>
                                            <span>{(userData?.coinsBalance || 0).toLocaleString()}</span>
                                       </div>
                                   </CardContent>
                               </Card>
                               <div>
                                  <h4 className="font-semibold mb-2">Get Coins</h4>
                                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                                    {coinPacks.map(pack => (
                                        <Button key={pack.price} variant="outline" className="flex-col h-auto py-3" onClick={() => handleContactAdmin('coins', `${pack.amount} coins for ₹${pack.price}`)}>
                                            <div className="flex items-center gap-1.5">
                                                <Coins className="h-4 w-4 text-yellow-500"/>
                                                <span className="font-bold">{pack.amount.toLocaleString()}</span>
                                            </div>
                                            <span className="text-sm">₹{pack.price}</span>
                                        </Button>
                                    ))}
                                  </div>
                               </div>
                            </AccordionContent>
                        </AccordionItem>

                        <AccordionItem value="privacy">
                            <AccordionTrigger className="text-lg font-semibold hover:no-underline">
                                <div className="flex items-center gap-3">
                                    <Lock className="h-5 w-5 text-primary"/> Privacy & Safety
                                </div>
                            </AccordionTrigger>
                            <AccordionContent className="pl-4 pr-2 divide-y">
                                <SettingsItem 
                                    icon={Lock}
                                    title="Private Account"
                                    description="Only followers can see your content."
                                    control={<Switch checked={isPrivate} onCheckedChange={(checked) => handleToggleSetting('isPrivate', checked)} disabled={isSaving} />}
                                />
                                <SettingsItem 
                                    icon={Ghost}
                                    title="Ghost Mode 👻"
                                    description="Hide your online status and view stories anonymously."
                                    control={<Switch checked={ghostModeEnabled} onCheckedChange={(checked) => handleToggleSetting('ghostModeEnabled', checked)} disabled={isSaving || !userData?.isPremium} />}
                                    disabled={!userData?.isPremium}
                                />
                                 <SettingsItem 
                                    icon={Eye} 
                                    title="Default Post Visibility"
                                    description="Choose who can see your new posts by default."
                                    control={
                                        <Select 
                                            value={defaultPostVisibility} 
                                            onValueChange={(value) => handleToggleSetting('defaultPostVisibility', value)}
                                            disabled={isSaving}
                                        >
                                            <SelectTrigger className="w-[180px]">
                                                <SelectValue placeholder="Select visibility" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="public">Everyone</SelectItem>
                                                <SelectItem value="followers">Followers</SelectItem>
                                                <SelectItem value="close_friends">Close Friends</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    }
                                />
                                <SettingsItem 
                                    icon={MessageCircle} 
                                    title="Who can message you?"
                                    description="Control who can send you private messages."
                                    control={
                                        <Select 
                                            value={messagePrivacy} 
                                            onValueChange={(value) => handleToggleSetting('messagePrivacy', value)}
                                            disabled={isSaving}
                                        >
                                            <SelectTrigger className="w-[180px]">
                                                <SelectValue placeholder="Select privacy" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="everyone">Everyone</SelectItem>
                                                <SelectItem value="following">People you follow</SelectItem>
                                                <SelectItem value="followers">Your followers</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    }
                                />
                                <SettingsItem icon={Key} title="Change Password" description="Send a password reset email." onClick={handleChangePassword}/>
                                <SettingsItem icon={Fingerprint} title="Two-Factor Authentication" description="Add an extra layer of security." onClick={() => handleComingSoon('2FA')} />
                                <SettingsItem icon={History} title="Login Activity" description="See where you're logged in." onClick={() => handleComingSoon('Login Activity')} />
                                <SettingsItem icon={Power} title="Logout from all devices" description="Sign out from all other sessions." onClick={handleSignOutAll} />
                            </AccordionContent>
                        </AccordionItem>

                        <AccordionItem value="notifications">
                             <AccordionTrigger className="text-lg font-semibold hover:no-underline">
                                <div className="flex items-center gap-3">
                                    <Bell className="h-5 w-5 text-primary"/> Notifications
                                </div>
                            </AccordionTrigger>
                             <AccordionContent className="pl-4 pr-2 divide-y">
                                <SettingsItem icon={UserPlus} title="Push Notifications" description="Likes, comments, new followers..." control={<Switch defaultChecked />} />
                                <SettingsItem icon={Mail} title="Email & SMS" description="Weekly summaries, offers..." control={<Switch />} />
                            </AccordionContent>
                        </AccordionItem>
                        
                         <AccordionItem value="appearance">
                             <AccordionTrigger className="text-lg font-semibold hover:no-underline">
                                <div className="flex items-center gap-3">
                                    <Palette className="h-5 w-5 text-primary"/> Appearance & Language
                                </div>
                            </AccordionTrigger>
                            <AccordionContent className="pl-4 pr-2 divide-y">
                                <div className="py-3">
                                    <h4 className="font-semibold mb-2 px-2">Theme</h4>
                                    <div className="flex gap-2 px-2">
                                        <Button variant="outline" size="sm" onClick={() => handleThemeChange('light')}>Light</Button>
                                        <Button variant="outline" size="sm" onClick={() => handleThemeChange('dark')}>Dark</Button>
                                        <Button variant="outline" size="sm" onClick={() => handleThemeChange('system')}>System</Button>
                                    </div>
                                </div>
                                <SettingsItem icon={Languages} title="App Language" description="Change the language of the app." onClick={() => handleComingSoon('App Language')}/>
                            </AccordionContent>
                        </AccordionItem>

                        <AccordionItem value="storage">
                            <AccordionTrigger className="text-lg font-semibold hover:no-underline">
                                <div className="flex items-center gap-3">
                                    <HardDrive className="h-5 w-5 text-primary"/> Data & Storage
                                </div>
                            </AccordionTrigger>
                            <AccordionContent className="pl-4 pr-2 divide-y">
                                <SettingsItem icon={DownloadCloud} title="Offline Videos" description="View your downloaded videos" onClick={() => router.push('/downloads')} />
                                <SettingsItem icon={Trash2} title="Manage Cache" description="Clear temporary files to free up space." onClick={() => handleComingSoon('Manage Cache')} />
                                <SettingsItem icon={Wifi} title="Data Saver Mode" description="Reduces data usage on mobile networks." control={<Switch />} />
                                 <SettingsItem icon={PlayCircle} title="Auto-Play Videos" description="Control when videos start playing." onClick={() => handleComingSoon('Auto-Play Videos')} />
                                <SettingsItem icon={DownloadCloud} title="Download Your Data" description="Get a backup of your posts and messages." onClick={() => handleComingSoon('Download Your Data')}/>
                            </AccordionContent>
                        </AccordionItem>

                        <AccordionItem value="help">
                             <AccordionTrigger className="text-lg font-semibold hover:no-underline">
                                <div className="flex items-center gap-3">
                                    <LifeBuoy className="h-5 w-5 text-primary"/> Help & Support
                                </div>
                            </AccordionTrigger>
                            <AccordionContent className="pl-4 pr-2 space-y-1">
                               <SettingsItem icon={Flag} title="Report a Problem" onClick={() => handleComingSoon('Report a Problem')} />
                               <SettingsItem icon={Users} title="Community Guidelines" onClick={() => handleComingSoon('Community Guidelines')} />
                               <SettingsItem icon={HelpCircle} title="Help Center (FAQs)" onClick={() => handleComingSoon('Help Center')} />
                               <SettingsItem icon={Bot} title="Contact Support" onClick={() => router.push('/ai-friend')} />
                            </AccordionContent>
                        </AccordionItem>
                        
                        <AccordionItem value="about">
                             <AccordionTrigger className="text-lg font-semibold hover:no-underline">
                                <div className="flex items-center gap-3">
                                    <Info className="h-5 w-5 text-primary"/> About
                                </div>
                            </AccordionTrigger>
                           <AccordionContent className="pl-4 pr-2 space-y-1">
                               <SettingsItem icon={FileText} title="Terms & Conditions" onClick={() => handleComingSoon('Terms & Conditions')} />
                               <SettingsItem icon={ShieldCheck} title="Privacy Policy" onClick={() => handleComingSoon('Privacy Policy')} />
                               <SettingsItem icon={GitBranch} title="Open Source Licenses" onClick={() => handleComingSoon('Open Source Licenses')} />
                               <div className="p-3 text-sm text-muted-foreground">App Version: 1.0.0</div>
                           </AccordionContent>
                        </AccordionItem>

                        <AccordionItem value="danger" className="border-b-0">
                             <AccordionTrigger className="text-lg font-semibold hover:no-underline text-destructive">
                                <div className="flex items-center gap-3">
                                    <AlertTriangle className="h-5 w-5"/> Danger Zone
                                </div>
                            </AccordionTrigger>
                            <AccordionContent className="pl-4 pr-2 space-y-1">
                                {isRedirecting && <div className="flex items-center justify-center p-2"><Loader2 className="animate-spin" /></div>}
                                <SettingsItem 
                                    icon={PowerOff} 
                                    title="Deactivate Account (Temporary)"
                                    onClick={() => setIsDeactivateAlertOpen(true)}
                                    className="text-destructive"
                                />
                                <SettingsItem 
                                    icon={Trash2} 
                                    title="Delete Account (Permanent)"
                                    onClick={() => setIsDeleteAlertOpen(true)}
                                    className="text-destructive"
                                />
                                <SettingsItem 
                                    icon={LogOut} 
                                    title="Logout" 
                                    onClick={handleLogout}
                                />
                            </AccordionContent>
                        </AccordionItem>
                    </Accordion>
                </CardContent>
            </Card>
        </main>

        <AlertDialog open={isDeactivateAlertOpen} onOpenChange={setIsDeactivateAlertOpen}>
            <AlertDialogContent>
                <AlertDialogHeader>
                <AlertDialogTitle>Are you sure you want to deactivate?</AlertDialogTitle>
                <AlertDialogDescription>
                    Your profile and content will be hidden until you log back in. This action will log you out.
                </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={handleDeactivate} disabled={isActionLoading}>
                    {isActionLoading ? <Loader2 className="animate-spin" /> : "Deactivate"}
                </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>

        <AlertDialog open={isDeleteAlertOpen} onOpenChange={setIsDeleteAlertOpen}>
            <AlertDialogContent>
                <AlertDialogHeader>
                <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                <AlertDialogDescription>
                    This action is permanent and cannot be undone. All your data, including posts, comments, and followers, will be deleted forever.
                </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={handleDelete} className="bg-destructive hover:bg-destructive/90" disabled={isActionLoading}>
                     {isActionLoading ? <Loader2 className="animate-spin" /> : "Delete Permanently"}
                </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
        </>
    )
}
