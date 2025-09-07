

'use client';

import { useState, ChangeEvent, FormEvent, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/hooks/use-user';
import { useToast } from '@/hooks/use-toast';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { ArrowLeft, Loader2, Image as ImageIcon, ShieldAlert } from 'lucide-react';
import Image from 'next/image';
import { addProduct } from '@/lib/firebase-actions';
import { ImageCropper } from '@/components/image-cropper';
import { uploadFile } from '@/lib/storage-service';

export default function CreateProductPage() {
    const router = useRouter();
    const { user, userData } = useUser();
    const { toast } = useToast();

    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [price, setPrice] = useState('');
    const [category, setCategory] = useState('');
    const [photoFile, setPhotoFile] = useState<File | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [imageToCrop, setImageToCrop] = useState<string | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handlePhotoChange = (e: ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            setImageToCrop(URL.createObjectURL(file));
        }
    };
    
    const onCropComplete = (file: File) => {
        setPhotoFile(file);
        setPreviewUrl(URL.createObjectURL(file));
        setImageToCrop(null);
    }


    const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if (!user || !userData || !title.trim() || !description.trim() || !price || !photoFile || !category.trim()) {
            toast({
                title: "All fields are required",
                description: "Please fill out all details and upload a photo.",
                variant: "destructive"
            });
            return;
        }

        if (!userData.isSeller && !userData.isOwner) {
             toast({ title: "Authorization Failed", description: "You are not authorized to sell products.", variant: "destructive" });
             return;
        }

        setIsSubmitting(true);
        try {
            const photoPath = `products/${user.uid}/${Date.now()}_${photoFile.name}`;
            const photoURL = await uploadFile(photoFile, photoPath);

            await addProduct({
                title,
                description,
                price: parseFloat(price),
                category,
                photoURL,
                sellerId: user.uid,
                sellerName: userData.username,
                sellerPhotoURL: userData.photoURL || '',
            });

            toast({
                title: "Product Listed!",
                description: "Your product is now available in the marketplace."
            });
            router.push('/market');

        } catch (error) {
            console.error("Error listing product:", error);
            const errorMessage = error instanceof Error ? error.message : "There was an error listing your product. Please try again.";
            toast({
                title: "Listing Failed",
                description: errorMessage,
                variant: "destructive"
            });
        } finally {
            setIsSubmitting(false);
        }
    };
    
    if (imageToCrop) {
        return (
            <ImageCropper 
              imageSrc={imageToCrop}
              onCropComplete={onCropComplete}
              onCancel={() => setImageToCrop(null)}
              aspect={1}
              cropShape="rect"
            />
        )
    }
    
    // Show a message if the user is not a seller
    if (userData && !userData.isSeller && !userData.isOwner) {
        return (
            <main className="container mx-auto max-w-2xl p-4 flex items-center justify-center min-h-[80vh]">
                 <Card className="text-center p-8">
                     <CardHeader>
                        <ShieldAlert className="h-12 w-12 mx-auto text-destructive" />
                        <CardTitle>Seller Access Required</CardTitle>
                        <CardDescription>You need to be a verified seller to list products.</CardDescription>
                     </CardHeader>
                     <CardContent>
                        <p className="text-muted-foreground">Please contact the admin to get your business card and start selling.</p>
                        <Button className="mt-4" onClick={() => router.push('/create')}>Go Back</Button>
                     </CardContent>
                 </Card>
            </main>
        )
    }

    return (
        <main className="container mx-auto max-w-2xl p-4">
            <form onSubmit={handleSubmit}>
                <Card className="glass-card border-none shadow-lg">
                    <CardHeader>
                        <div className="flex items-center gap-4 mb-2">
                            <Button variant="ghost" size="icon" onClick={() => router.back()} type="button">
                                <ArrowLeft />
                            </Button>
                            <CardTitle>List a New Product</CardTitle>
                        </div>
                        <CardDescription className="ml-14">
                            Fill in the details below to sell your item in the marketplace.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <Label htmlFor="title">Product Title</Label>
                            <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., Hand-painted T-shirt" required />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="description">Description</Label>
                            <Textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Describe your product, its condition, etc." required />
                        </div>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor="price">Price (₹)</Label>
                                <Input id="price" type="text" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value.replace(/[^0-9.]/g, ''))} placeholder="e.g., 499" required />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="category">Category</Label>
                                <Input id="category" value={category} onChange={(e) => setCategory(e.target.value)} placeholder="e.g., Fashion, Electronics" required />
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="photo">Product Photo</Label>
                            <div className="aspect-square w-full rounded-lg border-2 border-dashed flex items-center justify-center relative bg-muted/30">
                                {previewUrl ? (
                                    <Image src={previewUrl} alt="Product preview" fill className="object-cover rounded-lg" />
                                ) : (
                                    <label htmlFor="photo-upload" className="cursor-pointer text-center p-8">
                                        <ImageIcon className="mx-auto h-12 w-12 text-muted-foreground" />
                                        <p className="mt-2 text-sm text-muted-foreground">Click to upload a photo</p>
                                    </label>
                                )}
                            </div>
                            <Input id="photo-upload" type="file" className="sr-only" accept="image/*" onChange={handlePhotoChange} />
                        </div>

                    </CardContent>
                    <CardFooter>
                        <Button type="submit" disabled={isSubmitting} className="w-full" size="lg">
                            {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : 'List Product for Sale'}
                        </Button>
                    </CardFooter>
                </Card>
            </form>
        </main>
    );
}
