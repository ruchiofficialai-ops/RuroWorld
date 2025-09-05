
'use client';

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { ScrollArea } from "./ui/scroll-area";
import { AlertCircle } from "lucide-react";

interface CreatorAgreementDialogProps {
    onAccept: () => void;
    onCancel: () => void;
}

export function CreatorAgreementDialog({ onAccept, onCancel }: CreatorAgreementDialogProps) {
    const [isChecked, setIsChecked] = useState(false);

    return (
        <Dialog open={true} onOpenChange={(isOpen) => !isOpen && onCancel()}>
            <DialogContent className="max-w-lg" onInteractOutside={(e) => e.preventDefault()}>
                <DialogHeader>
                    <div className="flex items-center gap-2">
                         <AlertCircle className="h-6 w-6 text-destructive" />
                         <DialogTitle>Creator Responsibility Agreement</DialogTitle>
                    </div>
                    <DialogDescription>
                        Please read and accept the following terms before uploading your content.
                    </DialogDescription>
                </DialogHeader>
                <ScrollArea className="max-h-[60vh] pr-6 -mr-6">
                    <div className="space-y-4 text-sm text-muted-foreground">
                        <p>
                            By uploading content to RuroWorld, you agree to the following terms:
                        </p>
                        <ul className="list-disc list-inside space-y-2">
                            <li>
                                <strong>Content Ownership and Responsibility:</strong> You are solely and completely responsible for the content you post. Any legal, financial, or other consequences arising from your content are your full responsibility. RuroWorld and its parent company are not liable for any user-generated content.
                            </li>
                            <li>
                                <strong>Prohibited Content:</strong> You agree not to upload, post, or share any content that is illegal, threatening, harassing, abusive, hateful, defamatory, pornographic, or otherwise objectionable. This includes misleading information and harmful content.
                            </li>
                             <li>
                                <strong className="text-destructive">Copyright and Original Content: You must own all rights to the content you upload, including videos, music, and images, or have explicit permission from the copyright holder.</strong> Uploading copyrighted material without permission is strictly forbidden. We encourage posting original content. Violation may result in the termination of your account and legal action from the copyright holder.
                            </li>
                            <li>
                                <strong>Community Guidelines:</strong> Your content must adhere to RuroWorld's Community Guidelines. We reserve the right to remove any content and suspend or terminate accounts that violate these terms without prior notice.
                            </li>
                        </ul>
                    </div>
                </ScrollArea>
                <div className="flex items-center space-x-2 pt-4">
                    <Checkbox id="terms" checked={isChecked} onCheckedChange={(checked) => setIsChecked(checked as boolean)} />
                    <Label htmlFor="terms" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                        I have read and agree to these terms and take full responsibility for the content I upload.
                    </Label>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={onCancel}>Cancel</Button>
                    <Button onClick={onAccept} disabled={!isChecked}>
                        Agree and Continue
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
