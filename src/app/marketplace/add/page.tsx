
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useUser } from '@/hooks/use-user';
import { useToast } from '@/hooks/use-toast';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, ArrowLeft, Image as ImageIcon } from 'lucide-react';
import NextImage from 'next/image';

const productSchema = z.object({
  title: z.string().min(5, 'Title must be at least 5 characters.'),
  description: z.string().min(20, 'Description must be at least 20 characters.'),
  price: z.preprocess(
    (a) => parseInt(z.string().parse(a), 10),
    z.number().positive('Price must be a positive number.')
  ),
  category: z.string().min(1, 'Please select a category.'),
  location: z.string().min(3, 'Location is required.'),
  pincode: z.string().length(6, 'Pincode must be 6 digits.').optional().or(z.literal('')),
  contact: z.string().min(10, 'A valid contact number is required.'),
  quantity: z.preprocess(
    (a) => (a === '' ? undefined : parseInt(z.string().parse(a), 10)),
    z.number().optional()
  ),
});

const categories = ["Fashion", "Electronics", "Home & Garden", "Hobbies", "Books", "Sports & Fitness", "Vehicles", "Other"];

export default function AddProductPage() {
    const router = useRouter();
    const { user, userData } = useUser();
    const { toast } = useToast();
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const form = useForm<z.infer<typeof productSchema>>({
        resolver: zodResolver(productSchema),
        defaultValues: {
            title: '',
            description: '',
            price: 0,
            category: '',
            location: '',
            pincode: '',
            contact: '',
            quantity: undefined,
        }
    });

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            setImageFile(file);
            setPreviewUrl(URL.createObjectURL(file));
        }
    };

    const onSubmit = async (values: z.infer<typeof productSchema>) => {
        if (!imageFile || !user) {
            toast({ title: "Please upload an image.", variant: "destructive" });
            return;
        }

        setIsSubmitting(true);
        toast({ title: "Posting your item..." });

        try {
            // In a real app, you would:
            // 1. Upload imageFile to Firebase Storage
            // const photoURL = await uploadFile(imageFile, `products/${user.uid}/${Date.now()}`);
            
            // 2. Add a new document to the 'products' collection in Firestore
            // await addDoc(collection(db, 'products'), { ...values, photoURL, sellerId: user.uid, sellerName: userData.username, createdAt: serverTimestamp() });
            
            // For this demo, we'll just show a success message and redirect
            console.log("Form values:", values);
            console.log("Image file:", imageFile);

            setTimeout(() => { // Simulate network delay
                 toast({ title: "Success!", description: "Your item has been listed on the marketplace." });
                 router.push('/marketplace');
            }, 1500);

        } catch (error) {
            console.error("Error creating product:", error);
            toast({ title: "Error", description: "Failed to list your item.", variant: "destructive" });
            setIsSubmitting(false);
        }
    };

    return (
        <main className="container mx-auto max-w-2xl p-4">
            <Card className="glass-card border-none shadow-lg">
                <CardHeader>
                    <div className="flex items-center gap-4 mb-2">
                        <Button variant="ghost" size="icon" onClick={() => router.back()}>
                            <ArrowLeft />
                        </Button>
                        <CardTitle>List a New Item</CardTitle>
                    </div>
                    <CardDescription className="ml-14">
                        Fill out the details below to sell your item on the marketplace.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <Form {...form}>
                        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                            
                            <div className="aspect-video w-full rounded-lg border-2 border-dashed flex items-center justify-center relative bg-muted/30">
                              {previewUrl ? (
                                <NextImage src={previewUrl} alt="Product preview" fill className="object-cover rounded-lg" />
                              ) : (
                                <label htmlFor="image-upload" className="cursor-pointer text-center p-8">
                                  <ImageIcon className="mx-auto h-12 w-12 text-muted-foreground" />
                                  <p className="mt-2 text-sm text-muted-foreground">Click to upload photo</p>
                                  <input id="image-upload" type="file" className="sr-only" accept="image/*" onChange={handleImageChange} required/>
                                </label>
                              )}
                            </div>

                            <FormField name="title" control={form.control} render={({ field }) => (
                                <FormItem><FormLabel>Product Title *</FormLabel><FormControl><Input placeholder="e.g., Vintage Denim Jacket" {...field} required /></FormControl><FormMessage /></FormItem>
                            )} />

                            <FormField name="description" control={form.control} render={({ field }) => (
                                <FormItem><FormLabel>Description</FormLabel><FormControl><Textarea placeholder="Describe your item in detail..." {...field} className="min-h-[120px]" /></FormControl><FormMessage /></FormItem>
                            )} />
                            
                             <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <FormField name="price" control={form.control} render={({ field }) => (
                                    <FormItem><FormLabel>Price (INR) *</FormLabel><FormControl><Input type="number" placeholder="e.g., 1500" {...field} required /></FormControl><FormMessage /></FormItem>
                                )} />
                                 <FormField name="quantity" control={form.control} render={({ field }) => (
                                    <FormItem><FormLabel>Quantity (Stock)</FormLabel><FormControl><Input type="number" placeholder="Leave blank for unlimited" {...field} /></FormControl><FormMessage /></FormItem>
                                )} />
                            </div>
                            
                            <FormField name="category" control={form.control} render={({ field }) => (
                                <FormItem><FormLabel>Category *</FormLabel>
                                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                                        <FormControl><SelectTrigger><SelectValue placeholder="Select a category" /></SelectTrigger></FormControl>
                                        <SelectContent>
                                            {categories.map(cat => <SelectItem key={cat} value={cat}>{cat}</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                <FormMessage /></FormItem>
                            )} />
                           
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <FormField name="location" control={form.control} render={({ field }) => (
                                    <FormItem><FormLabel>Location *</FormLabel><FormControl><Input placeholder="e.g., Andheri, Mumbai" {...field} required /></FormControl><FormMessage /></FormItem>
                                )} />
                                <FormField name="pincode" control={form.control} render={({ field }) => (
                                    <FormItem><FormLabel>Pincode</FormLabel><FormControl><Input type="number" placeholder="e.g., 400053" {...field} /></FormControl><FormMessage /></FormItem>
                                )} />
                            </div>


                             <FormField name="contact" control={form.control} render={({ field }) => (
                                <FormItem><FormLabel>Contact Info (Phone/Email) *</FormLabel><FormControl><Input placeholder="Your contact details" {...field} required /></FormControl><FormMessage /></FormItem>
                            )} />

                            <Button type="submit" disabled={isSubmitting} size="lg" className="w-full bg-accent hover:bg-accent/90">
                                {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Post Your Item"}
                            </Button>
                        </form>
                    </Form>
                </CardContent>
            </Card>
        </main>
    );
}
