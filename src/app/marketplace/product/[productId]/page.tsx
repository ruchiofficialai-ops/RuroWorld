
'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import type { Product, UserData } from '@/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { ChevronLeft, MessageSquare, Flag, Heart, ShoppingCart } from 'lucide-react';
import Link from 'next/link';

// Dummy data for a single product - replace with Firebase data fetch
const getDummyProduct = (id: string): Product => ({
  id,
  title: 'Vintage Leather Jacket',
  price: 4500,
  photoURL: 'https://picsum.photos/seed/jacket/800/800',
  location: 'Mumbai, MH',
  category: 'Fashion',
  sellerId: 'seller1',
  sellerName: 'RetroWears',
  sellerPhotoURL: 'https://picsum.photos/seed/seller1/100',
  description: 'A beautifully preserved vintage leather jacket from the 80s. Made with genuine high-quality leather, this jacket has a classic retro look that never goes out of style. \n\n- Size: Large\n- Condition: Excellent, minor signs of wear consistent with age.\n- Brand: Classic Leathers Co.\n\nPerfect for bikers, fashion enthusiasts, or anyone looking to add a timeless piece to their wardrobe. Get in touch for more details!',
  createdAt: new Date() as any,
});

const ProductPageSkeleton = () => (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <Skeleton className="w-full aspect-square rounded-lg" />
        <div className="space-y-4">
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-10 w-1/3" />
            <Skeleton className="h-24 w-full" />
            <div className="flex items-center gap-4 border p-4 rounded-lg">
                <Skeleton className="h-12 w-12 rounded-full" />
                <div className="space-y-2">
                    <Skeleton className="h-5 w-24" />
                    <Skeleton className="h-4 w-16" />
                </div>
            </div>
            <div className="flex gap-2">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
            </div>
        </div>
    </div>
);


export default function ProductDetailPage() {
    const params = useParams();
    const router = useRouter();
    const productId = params.productId as string;
    
    const [product, setProduct] = useState<Product | null>(null);
    const [seller, setSeller] = useState<Partial<UserData> | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (productId) {
            // Simulate fetching data
            setTimeout(() => {
                const fetchedProduct = getDummyProduct(productId);
                setProduct(fetchedProduct);
                setSeller({
                    uid: fetchedProduct.sellerId,
                    username: fetchedProduct.sellerName,
                    photoURL: fetchedProduct.sellerPhotoURL,
                    rating: 4.8
                });
                setLoading(false);
            }, 1000);
        }
    }, [productId]);

    if (loading || !product) {
        return (
            <main className="container mx-auto p-4">
                <div className="mb-4">
                    <Button variant="ghost" size="sm" onClick={() => router.back()}>
                        <ChevronLeft className="mr-2 h-4 w-4" /> Back to Marketplace
                    </Button>
                </div>
                <ProductPageSkeleton />
            </main>
        );
    }
    
    return (
         <main className="container mx-auto p-4">
            <div className="mb-4">
                <Button variant="ghost" size="sm" onClick={() => router.back()}>
                    <ChevronLeft className="mr-2 h-4 w-4" /> Back to Marketplace
                </Button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Image Column */}
                <div className="w-full">
                    <Card className="glass-card border-none shadow-lg overflow-hidden">
                        <div className="relative aspect-square w-full">
                             <Image src={product.photoURL} alt={product.title} fill className="object-cover"/>
                        </div>
                    </Card>
                </div>
                
                {/* Details Column */}
                <div className="space-y-6">
                    <div>
                        <p className="text-sm text-muted-foreground">{product.category}</p>
                        <h1 className="text-3xl font-bold">{product.title}</h1>
                        <p className="text-4xl font-bold text-primary mt-2">₹{product.price.toLocaleString('en-IN')}</p>
                    </div>

                    <Card className="glass-card border-none shadow-lg">
                        <CardHeader>
                            <CardTitle className="text-lg">Description</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <p className="text-muted-foreground whitespace-pre-wrap">{product.description}</p>
                        </CardContent>
                    </Card>

                     <Card className="glass-card border-none shadow-lg">
                        <CardHeader>
                            <CardTitle className="text-lg">Seller Information</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <Link href={`/profile/${seller?.uid}`} className="flex items-center gap-4 hover:bg-muted/50 p-2 rounded-lg transition-colors">
                                 <Avatar className="h-12 w-12">
                                    <AvatarImage src={seller?.photoURL || undefined} />
                                    <AvatarFallback>{seller?.username?.charAt(0)}</AvatarFallback>
                                </Avatar>
                                <div>
                                    <p className="font-bold">{seller?.username}</p>
                                    <p className="text-sm text-muted-foreground">Rating: {seller?.rating} ★</p>
                                </div>
                            </Link>
                        </CardContent>
                    </Card>
                    
                    <div className="grid grid-cols-2 gap-2">
                        <Button size="lg" variant="outline"><ShoppingCart className="mr-2 h-5 w-5"/> Add to Cart</Button>
                         <Button size="lg"><Heart className="mr-2 h-5 w-5"/> Wishlist</Button>
                    </div>
                     <div className="grid grid-cols-2 gap-2">
                         <Button size="lg" variant="secondary"><MessageSquare className="mr-2 h-5 w-5"/> Chat with Seller</Button>
                         <Button size="lg" variant="destructive" className="bg-destructive/10 border border-destructive/50 text-destructive hover:bg-destructive/20"><Flag className="mr-2 h-5 w-5"/> Report Item</Button>
                    </div>
                </div>
            </div>
        </main>
    )
}
