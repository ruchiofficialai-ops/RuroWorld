
'use client';

import { useState, useEffect } from 'react';
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Product } from '@/types';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { Search, Wrench, LifeBuoy } from 'lucide-react';
import { ProductCard } from '@/components/product-card';
import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import { Logo } from '@/components/logo';

const ProductGridSkeleton = () => (
  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
    {[...Array(8)].map((_, i) => (
      <div key={i} className="space-y-2">
        <Skeleton className="w-full aspect-square rounded-lg" />
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-3 w-1/2" />
      </div>
    ))}
  </div>
);

export default function MarketPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const productsQuery = query(collection(db, "products"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(productsQuery, (snapshot) => {
      const productsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product));
      setProducts(productsData);
      setLoading(false);
    }, (error) => {
        console.error("Error fetching products: ", error);
        setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const filteredProducts = products.filter(product =>
    product.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    product.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
    product.sellerName.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <main className="container mx-auto p-4 sm:p-6 lg:p-8">
        <div className="flex flex-col sm:flex-row justify-between items-center mb-6 gap-4">
            <h1 className="text-3xl sm:text-4xl font-bold font-headline text-primary">Marketplace</h1>
            <div className="relative w-full max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                    placeholder="Search for products..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                />
            </div>
        </div>
        
        <Link href="/market/official" className="block mb-8">
             <Card className="glass-card bg-gradient-to-r from-primary to-accent text-primary-foreground hover:shadow-primary/20 hover:border-primary/50 transition-all duration-300 transform hover:-translate-y-1">
                <CardContent className="p-4 flex flex-col sm:flex-row items-center gap-4 text-center sm:text-left">
                    <Logo className="h-12" />
                    <div>
                        <h2 className="font-bold text-lg">Official RuroWorld Store</h2>
                        <p className="text-xs text-primary-foreground/80">Click to shop exclusive merchandise and products directly from us.</p>
                    </div>
                </CardContent>
            </Card>
        </Link>


        <div className="mb-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Link href="/local-services">
                 <Card className="glass-card hover:shadow-primary/20 hover:border-primary/50 transition-all duration-300 transform hover:-translate-y-1">
                    <CardContent className="p-4 flex items-center gap-3">
                        <Wrench className="h-8 w-8 text-primary"/>
                        <div>
                            <h2 className="font-bold">Local Services</h2>
                            <p className="text-xs text-muted-foreground">Find local professionals.</p>
                        </div>
                    </CardContent>
                </Card>
            </Link>
             <Link href="/emergency">
                <Card className="glass-card bg-destructive/10 hover:shadow-destructive/20 hover:border-destructive/50 transition-all duration-300 transform hover:-translate-y-1">
                    <CardContent className="p-4 flex items-center gap-3">
                        <LifeBuoy className="h-8 w-8 text-destructive"/>
                        <div>
                            <h2 className="font-bold text-destructive">Emergency Help</h2>
                            <p className="text-xs text-muted-foreground">Get help quickly.</p>
                        </div>
                    </CardContent>
                </Card>
            </Link>
        </div>
        

        {loading ? (
            <ProductGridSkeleton />
        ) : filteredProducts.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                {filteredProducts.map(product => (
                    <ProductCard key={product.id} product={product} />
                ))}
            </div>
        ) : (
            <div className="text-center py-20 flex flex-col items-center">
                <Search className="h-12 w-12 text-muted-foreground mb-4"/>
                <h2 className="font-bold text-xl">No Products Found</h2>
                <p className="text-muted-foreground">
                    {searchTerm ? `No products match "${searchTerm}".` : "The marketplace is empty right now."}
                </p>
            </div>
        )}
    </main>
  );
}

