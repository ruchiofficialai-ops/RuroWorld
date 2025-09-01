
'use client';

import { useState, useMemo, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Search, ListFilter, Plus, MessageSquare, ShieldAlert } from 'lucide-react';
import type { Product } from '@/types';
import { useUser } from '@/hooks/use-user';
import { useRouter } from 'next/navigation';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';


const MARKETPLACE_WARNING_KEY = 'marketplace_warning_acknowledged';


// Dummy data for products - replace with Firebase data
const dummyProducts: Product[] = [
  { id: '1', title: 'Vintage Leather Jacket', price: 4500, photoURL: 'https://picsum.photos/seed/jacket/400/400', location: 'Mumbai, MH', pincode: "400053", category: 'fashion', sellerId: 'seller1', sellerName: 'RetroWears', sellerPhotoURL: '', createdAt: new Date() as any, quantity: 1 },
  { id: '2', title: 'Acoustic Guitar', price: 8000, photoURL: 'https://picsum.photos/seed/guitar/400/400', location: 'Delhi, DL', pincode: "110001", category: 'hobbies', sellerId: 'seller2', sellerName: 'MusicLover', sellerPhotoURL: '', createdAt: new Date() as any, quantity: 5 },
  { id: '3', title: 'Hand-painted Vase', price: 1200, photoURL: 'https://picsum.photos/seed/vase/400/400', location: 'Jaipur, RJ', pincode: "302001", category: 'home', sellerId: 'seller3', sellerName: 'ArtisanAlley', sellerPhotoURL: '', createdAt: new Date() as any },
  { id: '4', title: 'Gaming Mouse', price: 2500, photoURL: 'https://picsum.photos/seed/mouse/400/400', location: 'Bangalore, KA', pincode: "560001", category: 'electronics', sellerId: 'seller4', sellerName: 'TechGuru', sellerPhotoURL: '', createdAt: new Date() as any, quantity: 0 },
  { id: '5', title: 'First Edition Novel', price: 1999, photoURL: 'https://picsum.photos/seed/book/400/400', location: 'Kolkata, WB', pincode: "700001", category: 'books', sellerId: 'seller5', sellerName: 'OldReads', sellerPhotoURL: '', createdAt: new Date() as any, quantity: 1 },
  { id: '6', title: 'Yoga Mat', price: 900, photoURL: 'https://picsum.photos/seed/mat/400/400', location: 'Pune, MH', pincode: "411001", category: 'fitness', sellerId: 'seller6', sellerName: 'FitLife', sellerPhotoURL: '', createdAt: new Date() as any },
];


const ProductCard = ({ product }: { product: Product }) => {
    const { user } = useUser();
    const router = useRouter();

    const handleChat = (e: React.MouseEvent) => {
        e.preventDefault();
        e.stopPropagation();
        if (!user) {
            router.push('/login');
            return;
        }
        // In a real app, this would create/open a chat with the seller
        router.push(`/chat/${product.sellerId}?productId=${product.id}`);
    }

    return (
        <Link href={`/marketplace/product/${product.id}`} className="block">
            <Card className="overflow-hidden group glass-card border-none shadow-lg">
                <CardContent className="p-0">
                    <div className="relative aspect-square w-full">
                        <Image src={product.photoURL} alt={product.title} fill className="object-cover group-hover:scale-105 transition-transform duration-300" />
                         {product.quantity === 0 && (
                            <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                                <p className="text-white font-bold text-lg">OUT OF STOCK</p>
                            </div>
                        )}
                    </div>
                    <div className="p-3">
                        <h3 className="font-bold truncate">{product.title}</h3>
                        <p className="text-primary font-semibold">₹{product.price.toLocaleString('en-IN')}</p>
                        <p className="text-xs text-muted-foreground truncate">{product.location}</p>
                        <div className="flex gap-2 mt-2">
                             <Button size="sm" className="w-full bg-accent hover:bg-accent/90 text-accent-foreground">Buy</Button>
                             <Button size="sm" variant="outline" className="w-full" onClick={handleChat}>
                                <MessageSquare className="mr-2 h-4 w-4" /> Chat
                             </Button>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </Link>
    )
}

const WarningDialog = ({ open, onAcknowledge }: { open: boolean, onAcknowledge: () => void }) => {
  return (
    <Dialog open={open}>
      <DialogContent className="glass-card" onInteractOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <div className="flex justify-center mb-4">
            <ShieldAlert className="h-16 w-16 text-destructive" />
          </div>
          <DialogTitle className="text-center text-2xl">Be Safe, Be Smart!</DialogTitle>
          <DialogDescription className="text-center">
            सतर्क रहें! धोखाधड़ी से बचना आपकी ज़िम्मेदारी है।
          </DialogDescription>
        </DialogHeader>
        <Alert variant="destructive" className="mt-4">
          <AlertTitle className="font-bold">Safety Tips:</AlertTitle>
          <AlertDescription>
            <ul className="list-disc list-inside mt-2 space-y-1 text-xs">
              <li>Deal locally and meet in person if possible.</li>
              <li>Never pay with wire transfers or gift cards.</li>
              <li>Do not share personal financial information.</li>
              <li>RuroWorld is not responsible for any transactions.</li>
            </ul>
          </AlertDescription>
        </Alert>
        <DialogFooter className="mt-4">
          <Button className="w-full" onClick={onAcknowledge}>I Understand</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function MarketplacePage() {
    const [products, setProducts] = useState<Product[]>(dummyProducts);
    const [searchQuery, setSearchQuery] = useState('');
    const router = useRouter();
    const [showWarning, setShowWarning] = useState(false);

    useEffect(() => {
        const hasSeenWarning = sessionStorage.getItem(MARKETPLACE_WARNING_KEY);
        if (!hasSeenWarning) {
            setShowWarning(true);
        }
    }, []);

    const handleAcknowledgeWarning = () => {
        sessionStorage.setItem(MARKETPLACE_WARNING_KEY, 'true');
        setShowWarning(false);
    }


    const filteredProducts = useMemo(() => {
        const availableProducts = products.filter(p => typeof p.quantity !== 'number' || p.quantity > 0);
        if (!searchQuery) return availableProducts;
        return availableProducts.filter(p =>
            p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
            p.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
            p.location.toLowerCase().includes(searchQuery.toLowerCase()) ||
            (p.pincode && p.pincode.includes(searchQuery))
        );
    }, [products, searchQuery]);

    return (
        <>
        <WarningDialog open={showWarning} onAcknowledge={handleAcknowledgeWarning} />
        <main className="container mx-auto p-4">
            <div className="flex flex-col sm:flex-row justify-between items-center mb-6 gap-4">
                <h1 className="text-3xl font-bold font-headline text-primary">Marketplace</h1>
                <div className="flex w-full sm:w-auto items-center gap-2">
                    <Button onClick={() => router.push('/marketplace/add')}>
                        <Plus className="mr-2 h-4 w-4" /> Sell
                    </Button>
                </div>
            </div>

             <div className="relative mb-6">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input
                    placeholder="Search by product, category, location, or pincode..."
                    className="pl-12 h-12 text-lg"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                />
            </div>


            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {filteredProducts.map(product => (
                    <ProductCard key={product.id} product={product} />
                ))}
            </div>
        </main>
        </>
    );
}
