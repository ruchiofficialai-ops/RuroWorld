
'use client';

import Image from 'next/image';
import { Card, CardContent } from '@/components/ui/card';
import type { Product } from '@/types';
import Link from 'next/link';

export function ProductCard({ product }: { product: Product }) {
  return (
    <Link href={`/chat/${product.sellerId}?productId=${product.id}`}>
        <Card className="overflow-hidden group cursor-pointer h-full flex flex-col">
          <div className="aspect-square relative w-full">
            <Image
              src={product.photoURL}
              alt={product.title}
              fill
              className="object-cover transition-transform duration-300 group-hover:scale-105"
            />
          </div>
          <CardContent className="p-3 flex-1 flex flex-col">
            <h3 className="font-bold truncate flex-1">{product.title}</h3>
            <div className='mt-2'>
                <p className="text-primary font-semibold">₹{product.price.toLocaleString()}</p>
                <p className="text-xs text-muted-foreground truncate">by @{product.sellerName}</p>
            </div>
          </CardContent>
        </Card>
    </Link>
  );
};
