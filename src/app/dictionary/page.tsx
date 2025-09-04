'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { translateText, TranslateTextInput } from '@/ai/flows/dictionary-chat-flow';

import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Loader2, Languages, ArrowLeft, Copy } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';

const formSchema = z.object({
  text: z.string().min(1, 'Please enter some text to translate.'),
  targetLanguage: z.enum(['Hindi', 'English']),
});

export default function DictionaryPage() {
    const [translation, setTranslation] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const { toast } = useToast();
    const router = useRouter();

    const form = useForm<z.infer<typeof formSchema>>({
        resolver: zodResolver(formSchema),
        defaultValues: {
            text: '',
            targetLanguage: 'Hindi',
        },
    });

    async function onSubmit(values: z.infer<typeof formSchema>) {
        setIsLoading(true);
        setTranslation(null);
        try {
            const result = await translateText(values as TranslateTextInput);
            setTranslation(result.translatedText);
        } catch (error) {
            console.error("Failed to translate:", error);
            toast({
                title: "Translation Failed",
                description: "Could not translate the text. Please try again.",
                variant: "destructive",
            });
        } finally {
            setIsLoading(false);
        }
    }

    const handleCopy = () => {
        if (!translation) return;
        navigator.clipboard.writeText(translation);
        toast({
            title: 'Copied to clipboard!',
        });
    };

    return (
        <main className="container mx-auto max-w-2xl p-4">
            <Card className="glass-card border-none shadow-lg">
                <CardHeader>
                    <div className="flex items-center gap-4 mb-2">
                        <Button variant="ghost" size="icon" onClick={() => router.back()}>
                            <ArrowLeft />
                        </Button>
                        <div className="flex items-center gap-3">
                            <Languages className="h-8 w-8 text-primary"/>
                            <CardTitle className="text-2xl">Dictionary Chat</CardTitle>
                        </div>
                    </div>
                    <CardDescription className="ml-14">
                       Translate any language into Hindi or English with ease.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                             <FormField
                                control={form.control}
                                name="text"
                                render={({ field }) => (
                                <FormItem>
                                    <FormLabel>Text to Translate</FormLabel>
                                    <FormControl>
                                         <Textarea
                                            placeholder="Enter text in any language..."
                                            className="min-h-[150px] text-lg"
                                            {...field}
                                        />
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                                )}
                            />

                             <FormField
                                control={form.control}
                                name="targetLanguage"
                                render={({ field }) => (
                                <FormItem className="space-y-3">
                                    <FormLabel>Translate To</FormLabel>
                                    <FormControl>
                                    <RadioGroup
                                        onValueChange={field.onChange}
                                        defaultValue={field.value}
                                        className="flex gap-4"
                                    >
                                        <FormItem className="flex items-center space-x-3 space-y-0">
                                        <FormControl>
                                            <RadioGroupItem value="Hindi" />
                                        </FormControl>
                                        <FormLabel className="font-normal">Hindi</FormLabel>
                                        </FormItem>
                                        <FormItem className="flex items-center space-x-3 space-y-0">
                                        <FormControl>
                                            <RadioGroupItem value="English" />
                                        </FormControl>
                                        <FormLabel className="font-normal">English</FormLabel>
                                        </FormItem>
                                    </RadioGroup>
                                    </FormControl>
                                    <FormMessage />
                                </FormItem>
                                )}
                            />

                            <Button type="submit" disabled={isLoading} className="w-full" size="lg">
                                {isLoading ? (
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                ) : (
                                    <Languages className="mr-2 h-4 w-4" />
                                )}
                                Translate
                            </Button>
                        </form>
                    </Form>

                    {(isLoading || translation) && (
                         <div className="mt-8">
                            <h3 className="text-lg font-bold mb-2 text-center">Translation Result</h3>
                             <Card className="min-h-[150px] flex items-center justify-center p-6 relative group bg-muted/50">
                                 {isLoading ? (
                                    <div className="flex flex-col items-center justify-center space-y-2">
                                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                                        <p className="text-muted-foreground">Translating...</p>
                                    </div>
                                 ) : (
                                    <>
                                        <p className="text-center text-lg">{translation}</p>
                                         <Button
                                            size="icon"
                                            variant="ghost"
                                            className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity"
                                            onClick={handleCopy}
                                            aria-label="Copy Translation"
                                        >
                                            <Copy className="h-4 w-4" />
                                        </Button>
                                    </>
                                 )}
                             </Card>
                        </div>
                    )}
                </CardContent>
            </Card>
        </main>
    )
}
