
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


const shayariCategories = [
  { name: 'Love', icon: Heart, slug: 'love' },
  { name: 'Friendship', icon: Users, slug: 'friendship' },
  { name: 'Family', icon: Home, slug: 'family' },
  { name: 'Happy', icon: Smile, slug: 'happy' },
  { name: 'Sad', icon: Frown, slug: 'sad' },
  { name: 'Funny', icon: Laugh, slug: 'funny' },
  { name: 'School & College', icon: School, slug: 'education' },
  { name: 'Life', icon: BookOpen, slug: 'life' },
  { name: 'Memories', icon: Wind, slug: 'memories' },
  { name: 'Childhood', icon: HeartHandshake, slug: 'childhood' },
  { name: 'Attitude', icon: Drama, slug: 'attitude' },
  { name: 'Motivational', icon: Mountain, slug: 'motivational' },
];

export default function ShayariCategoriesPage() {
  const router = useRouter();

  const handleCategoryClick = (slug: string) => {
    // For now, let's navigate to explore with a search query.
    // In the future, this can lead to a dedicated category page.
    router.push(`/explore?search=${slug}`);
  };

  return (
    <main className="container mx-auto max-w-4xl p-4 sm:p-6 lg:p-8">
       <div className="text-center mb-8">
          <h1 className="text-3xl sm:text-4xl font-bold font-headline text-primary">Shayari Categories</h1>
          <p className="mt-2 text-base sm:text-lg text-muted-foreground">
            Explore poetry based on your mood and interest.
          </p>
        </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
        {shayariCategories.map((category) => (
            <Card
              key={category.slug}
              onClick={() => handleCategoryClick(category.name)}
              className="glass-card h-full flex flex-col justify-center items-center text-center p-6 hover:shadow-primary/20 hover:border-primary/50 transition-all duration-300 transform hover:-translate-y-1 cursor-pointer aspect-square"
            >
              <CardContent className="p-0 flex flex-col items-center justify-center gap-4">
                <category.icon className="h-10 w-10 sm:h-12 sm:w-12 text-primary" />
                <div>
                  <h2 className="text-base sm:text-lg font-bold">{category.name}</h2>
                </div>
              </CardContent>
            </Card>
        ))}
      </div>
    </main>
  );
}
