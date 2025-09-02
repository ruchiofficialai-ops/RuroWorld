
'use client';

import { useState } from "react";
import { doc, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useUser } from "@/hooks/use-user";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";
import { ScrollArea } from "./ui/scroll-area";

interface TermsOfServiceDialogProps {
    onAccept: () => void;
}

export function TermsOfServiceDialog({ onAccept }: TermsOfServiceDialogProps) {
    const { user } = useUser();
    const { toast } = useToast();
    const [isChecked, setIsChecked] = useState(false);
    const [isLoading, setIsLoading] = useState(false);

    const handleAccept = async () => {
        if (!user || !isChecked) {
            toast({
                title: "Please accept the terms",
                description: "You must check the box to continue.",
                variant: "destructive"
            });
            return;
        }

        setIsLoading(true);
        try {
            const userRef = doc(db, 'users', user.uid);
            await updateDoc(userRef, {
                hasAcceptedTerms: true
            });
            onAccept();
        } catch (error) {
            console.error("Error accepting terms: ", error);
            toast({
                title: "An error occurred",
                description: "Could not save your acceptance. Please try again.",
                variant: "destructive"
            });
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Dialog open={true}>
            <DialogContent className="max-w-lg" onInteractOutside={(e) => e.preventDefault()}>
                <DialogHeader>
                    <DialogTitle>Welcome to RuroWorld!</DialogTitle>
                    <DialogDescription>
                        Before you start, please read and accept our terms and privacy policy.
                    </DialogDescription>
                </DialogHeader>
                <ScrollArea className="max-h-[60vh] pr-6 -mr-6">
                    <div className="space-y-4 text-sm text-muted-foreground">
                        <h3 className="font-bold text-foreground">Terms and Conditions</h3>
                        <p>
                            This application is intended for entertainment, creativity, and skill-sharing purposes only. 
                            By using this app, you agree to the following terms:
                        </p>
                        <ul className="list-disc list-inside space-y-2">
                            <li><strong>User Responsibility: You are solely and completely responsible for the content you post.</strong> Any legal or financial consequences arising from your content will be your responsibility. The creators of this app are not liable for user-generated content.</li>
                            <li><strong>Prohibited Content:</strong> You agree not to engage in any illegal activities. This includes, but is not limited to: threatening, harassing, or blackmailing others, posting inappropriate, hateful, or violent content.</li>
                            <li><strong className="text-destructive">Copyright Warning: Uploading copyrighted materials (songs, videos, movie clips, etc.) without explicit permission from the owner is strictly forbidden.</strong> Violation may result in account termination and legal action.</li>
                             <li><strong>Upload Limits:</strong> The maximum file size for video uploads is **100MB**. Please compress your videos if they exceed this limit.</li>
                        </ul>

                         <h3 className="font-bold text-foreground mt-4">App Feature Guide</h3>
                        <ul className="list-disc list-inside space-y-2">
                           <li><strong>Post Creation:</strong> Go to the "Add" tab to create Text, Image, Reel, or Long-Video posts.</li>
                           <li><strong>Sell Products:</strong> You can list items for sale via the "Add" tab, which will appear in the Marketplace and on your profile's "Shop" tab.</li>
                           <li><strong>Stories:</strong> Share temporary 24-hour updates by tapping the "Your Story" circle on the home feed.</li>
                           <li><strong>Explore & Market:</strong> Discover new posts and users on the "Explore" tab. Find products for sale in the "Marketplace", accessible from the Explore page.</li>
                           <li>**AI Dost & Shayari Generator:** Get help from our AI assistant or generate Shayari templates from the "AI" or "Shayari" tabs respectively.</li>
                        </ul>

                        <h3 className="font-bold text-foreground mt-4">Privacy Policy</h3>
                        <p>We value your privacy. Here's how we handle your data:</p>
                         <ul className="list-disc list-inside space-y-2">
                           <li><strong>Data Collection:</strong> We collect information you provide, such as your email, profile details (name, username, photo), and the content you post (photos, videos, text).</li>
                           <li><strong>Use of Data:</strong> Your data is used to provide and improve the app's services, personalize your experience, and ensure the security of our platform.</li>
                           <li><strong>Data Sharing:</strong> We do not sell your personal data. We may share data with third-party services for essential functions like cloud storage (e.g., Firebase), but we will not share it for marketing purposes without your consent.</li>
                            <li><strong>Warning:</strong> While we implement security measures, please be aware that no platform is 100% secure. Do not share sensitive personal information that you would not want to be public.</li>
                        </ul>
                    </div>
                </ScrollArea>
                <div className="flex items-center space-x-2 pt-4">
                    <Checkbox id="terms" checked={isChecked} onCheckedChange={(checked) => setIsChecked(checked as boolean)} />
                    <Label htmlFor="terms" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                        I have read and agree to the terms, conditions, and privacy policy.
                    </Label>
                </div>
                <DialogFooter>
                    <Button onClick={handleAccept} disabled={!isChecked || isLoading}>
                        {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Continue
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
