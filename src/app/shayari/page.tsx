
'use client';

import {
  Heart,
  Users,
  Home,
  Smile,
  Frown,
  Laugh,
  School,
  BookOpen,
  Wind,
  HeartHandshake,
  Drama,
  Mountain,
} from 'lucide-react';
import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import { useRouter } from 'next/navigation';
import { shayariCategories } from '@/lib/shayari-data';
import { useState, useRef } from 'react';


export default function ShayariCategoriesPage() {
  const router = useRouter();
  const [loveCardClicks, setLoveCardClicks] = useState(0);
  const clickTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const handleLoveCardClick = (e: React.MouseEvent, slug: string) => {
    if (slug !== 'love') {
        router.push(`/shayari/${slug}`);
        return;
    }

    e.preventDefault();

    if (clickTimeoutRef.current) {
      clearTimeout(clickTimeoutRef.current);
    }
    
    const newCount = loveCardClicks + 1;
    setLoveCardClicks(newCount);

    if (newCount === 3) {
      router.push('/love-meter');
      setLoveCardClicks(0); 
    } else {
       router.push(`/shayari/${slug}`); // Navigate on first click too
       clickTimeoutRef.current = setTimeout(() => {
        setLoveCardClicks(0);
      }, 2000); 
    }
  };


  return (
    <main className="container mx-auto max-w-4xl p-4 sm:p-6 lg:p-8">
       <div className="text-center mb-8">
          <h1 className="text-4xl sm:text-5xl font-bold font-headline bg-gradient-to-r from-primary to-accent text-transparent bg-clip-text">
            Shayari Zone
          </h1>
          <p className="mt-2 text-base sm:text-lg text-muted-foreground">
            Explore poetry based on your mood and interest.
          </p>
        </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
        {shayariCategories.map((category) => (
            <Link 
              href={`/shayari/${category.slug}`} 
              key={category.slug} 
              className="block"
              onClick={(e) => handleLoveCardClick(e, category.slug)}
            >
              <Card
                className="glass-card h-full flex flex-col justify-center items-center text-center p-6 hover:shadow-primary/20 hover:border-primary/50 transition-all duration-300 transform hover:-translate-y-1 cursor-pointer aspect-square"
              >
                <CardContent className="p-0 flex flex-col items-center justify-center gap-4">
                  <category.icon className="h-10 w-10 sm:h-12 sm:w-12 text-primary" />
                  <div>
                    <h2 className="text-base sm:text-lg font-bold">{category.name}</h2>
                  </div>
                </CardContent>
              </Card>
            </Link>
        ))}
      </div>
    </main>
  );
}
