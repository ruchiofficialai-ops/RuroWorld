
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
                        Before you start, please read and accept our terms of use.
                    </DialogDescription>
                </DialogHeader>
                <div className="py-4 space-y-4 text-sm text-muted-foreground">
                    <p>
                        This application is intended for entertainment and skill-sharing purposes only. 
                        By using this app, you agree not to engage in any illegal activities.
                    </p>
                    <p className="font-bold">
                        This includes, but is not limited to: threatening or blackmailing others, 
                        posting inappropriate or violent content, and uploading copyrighted materials 
                        (songs, videos, etc.) without permission.
                    </p>
                    <p>
                        You are solely responsible for the content you post. 
                        Any violation of these terms may result in legal action or financial penalties against you. 
                        The creators and operators of this app are not responsible for user-generated content or actions.
                    </p>
                </div>
                <div className="flex items-center space-x-2">
                    <Checkbox id="terms" checked={isChecked} onCheckedChange={(checked) => setIsChecked(checked as boolean)} />
                    <Label htmlFor="terms" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                        I have read and agree to the terms and conditions.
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
