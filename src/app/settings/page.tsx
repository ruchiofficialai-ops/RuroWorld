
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
    BarChart, Megaphone, Milestone, Info, LifeBuoy, FileText, AlertTriangle, LogOut, HeartHandshake, Bot
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import React from "react";


const SettingsItem = ({
    icon: Icon,
    title,
    description,
    control
}: {
    icon: React.ElementType,
    title: string,
    description: string,
    control?: React.ReactNode
}) => (
    <div className="flex items-start justify-between gap-4 py-3">
        <div className="flex items-start gap-4">
            <Icon className="h-5 w-5 text-muted-foreground mt-1" />
            <div>
                <h4 className="font-semibold">{title}</h4>
                <p className="text-sm text-muted-foreground">{description}</p>
            </div>
        </div>
        {control && <div className="flex-shrink-0">{control}</div>}
    </div>
);

const SectionButton = ({ title, href, isDestructive = false }: { title: string, href?: string, isDestructive?: boolean }) => {
    const router = useRouter();
    const content = (
         <div className={cn("w-full text-left p-3 rounded-md hover:bg-muted/50 transition-colors", isDestructive && "text-destructive hover:bg-destructive/10")}>
            {title}
        </div>
    );
    if(href) return <Link href={href}>{content}</Link>;
    return <button onClick={() => alert(`${title} clicked`)}>{content}</button>;
}

export default function SettingsPage() {
    const { userData } = useUser();
    const [isPrivate, setIsPrivate] = React.useState(userData?.isPrivate || false);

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
    };


    return (
        <main className="container mx-auto max-w-2xl p-4 sm:p-6 lg:p-8">
            <h1 className="text-3xl font-bold mb-6">Settings</h1>
            <Card className="glass-card border-none shadow-lg">
                <CardContent className="p-2 sm:p-4">
                    <Accordion type="single" collapsible className="w-full">
                        <AccordionItem value="profile">
                            <AccordionTrigger className="text-lg font-semibold hover:no-underline">
                                <div className="flex items-center gap-3">
                                    <User className="h-5 w-5 text-primary"/> Profile
                                </div>
                            </AccordionTrigger>
                            <AccordionContent className="pl-4 pr-2 space-y-1">
                                <SectionButton title="Edit Profile" href="/profile/edit" />
                                <SectionButton title="Switch Account" />
                                <SectionButton title="Request Verification (Blue Tick)" />
                            </AccordionContent>
                        </AccordionItem>
                        
                        <AccordionItem value="security">
                            <AccordionTrigger className="text-lg font-semibold hover:no-underline">
                                <div className="flex items-center gap-3">
                                    <ShieldCheck className="h-5 w-5 text-primary"/> Account & Security
                                </div>
                            </AccordionTrigger>
                             <AccordionContent className="pl-4 pr-2 space-y-1">
                                <SectionButton title="Change Password" />
                                <SectionButton title="Two-Factor Authentication" />
                                <SectionButton title="Login Activity" />
                                <SectionButton title="Blocked Accounts" />
                                <SectionButton title="Logout from All Devices" />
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
                                    control={<Switch checked={isPrivate} onCheckedChange={setIsPrivate} />}
                                />
                                <SettingsItem icon={Bot} title="Story Controls" description="Manage who can view and reply." control={<Button size="sm" variant="outline">Manage</Button>}/>
                                <SettingsItem icon={Bot} title="Post Controls" description="Hide like counts, manage comments." control={<Button size="sm" variant="outline">Manage</Button>}/>
                                <SettingsItem icon={Bot} title="Muted Accounts" description="Manage accounts you've muted." control={<Button size="sm" variant="outline">View</Button>}/>
                            </AccordionContent>
                        </AccordionItem>

                        <AccordionItem value="notifications">
                             <AccordionTrigger className="text-lg font-semibold hover:no-underline">
                                <div className="flex items-center gap-3">
                                    <Bell className="h-5 w-5 text-primary"/> Notifications
                                </div>
                            </AccordionTrigger>
                             <AccordionContent className="pl-4 pr-2 divide-y">
                                <SettingsItem icon={Bot} title="Push Notifications" description="Likes, comments, new followers..." control={<Button size="sm" variant="outline">Manage</Button>}/>
                                <SettingsItem icon={Bot} title="Email & SMS" description="Weekly summaries, offers..." control={<Button size="sm" variant="outline">Manage</Button>}/>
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
                                    <h4 className="font-semibold mb-2">Theme</h4>
                                    <div className="flex gap-2">
                                        <Button variant="outline" size="sm" onClick={() => handleThemeChange('light')}>Light</Button>
                                        <Button variant="outline" size="sm" onClick={() => handleThemeChange('dark')}>Dark</Button>
                                        <Button variant="outline" size="sm" onClick={() => handleThemeChange('system')}>System</Button>
                                    </div>
                                </div>
                                <SettingsItem icon={Languages} title="App Language" description="Change the language of the app." control={<Button size="sm" variant="outline">Change</Button>}/>
                            </AccordionContent>
                        </AccordionItem>

                        <AccordionItem value="storage">
                            <AccordionTrigger className="text-lg font-semibold hover:no-underline">
                                <div className="flex items-center gap-3">
                                    <HardDrive className="h-5 w-5 text-primary"/> Data & Storage
                                </div>
                            </AccordionTrigger>
                            <AccordionContent className="pl-4 pr-2 divide-y">
                                <SettingsItem icon={Bot} title="Manage Cache" description="Clear temporary files to free up space." control={<Button size="sm" variant="outline">Clear</Button>} />
                                <SettingsItem icon={Bot} title="Data Saver Mode" description="Reduces data usage on mobile networks." control={<Switch />} />
                                <SettingsItem icon={DownloadCloud} title="Download Your Data" description="Get a backup of your posts and messages." control={<Button size="sm" variant="outline">Request</Button>}/>
                            </AccordionContent>
                        </AccordionItem>

                        <AccordionItem value="creator">
                             <AccordionTrigger className="text-lg font-semibold hover:no-underline">
                                <div className="flex items-center gap-3">
                                    <Milestone className="h-5 w-5 text-primary"/> Creator Tools
                                </div>
                            </AccordionTrigger>
                             <AccordionContent className="pl-4 pr-2 space-y-4">
                                <p className="text-sm text-muted-foreground">Unlock tools to connect with your audience and build your brand.</p>
                                <SectionButton title="Switch to Creator Account" />
                                <SectionButton title="Analytics & Insights" />
                                <Card>
                                    <CardHeader>
                                        <CardTitle className="text-md">Monetization</CardTitle>
                                        <CardDescription>Earn money from your content.</CardDescription>
                                    </CardHeader>
                                    <CardContent>
                                        <h5 className="font-semibold text-sm mb-2">Eligibility:</h5>
                                        <ul className="list-disc list-inside text-xs text-muted-foreground space-y-1">
                                            <li>10,000+ followers</li>
                                            <li>4000+ watch hours OR 1M+ post views (last 12 months)</li>
                                        </ul>
                                        <Button className="w-full mt-4" disabled>Check Eligibility</Button>
                                    </CardContent>
                                </Card>
                            </AccordionContent>
                        </AccordionItem>

                        <AccordionItem value="help">
                             <AccordionTrigger className="text-lg font-semibold hover:no-underline">
                                <div className="flex items-center gap-3">
                                    <LifeBuoy className="h-5 w-5 text-primary"/> Help & Support
                                </div>
                            </AccordionTrigger>
                            <AccordionContent className="pl-4 pr-2 space-y-1">
                               <SectionButton title="Report a Problem" />
                               <SectionButton title="Help Center (FAQs)" />
                               <SectionButton title="Community Guidelines" />
                               <SectionButton title="Contact Support" />
                            </AccordionContent>
                        </AccordionItem>
                        
                        <AccordionItem value="about">
                             <AccordionTrigger className="text-lg font-semibold hover:no-underline">
                                <div className="flex items-center gap-3">
                                    <Info className="h-5 w-5 text-primary"/> About
                                </div>
                            </AccordionTrigger>
                           <AccordionContent className="pl-4 pr-2 space-y-1">
                               <SectionButton title="Terms & Conditions" />
                               <SectionButton title="Privacy Policy" />
                               <SectionButton title="Open Source Licenses" />
                               <div className="p-3 text-sm text-muted-foreground">App Version: 1.0.0</div>
                           </AccordionContent>
                        </AccordionItem>

                        <AccordionItem value="danger">
                             <AccordionTrigger className="text-lg font-semibold hover:no-underline">
                                <div className="flex items-center gap-3 text-destructive">
                                    <AlertTriangle className="h-5 w-5"/> Danger Zone
                                </div>
                            </AccordionTrigger>
                            <AccordionContent className="pl-4 pr-2 space-y-1">
                                <SectionButton title="Deactivate Account (Temporary)" isDestructive/>
                                <SectionButton title="Delete Account (Permanent)" isDestructive/>
                                <SectionButton title="Logout" isDestructive/>
                            </AccordionContent>
                        </AccordionItem>
                    </Accordion>
                </CardContent>
            </Card>
        </main>
    )
}
