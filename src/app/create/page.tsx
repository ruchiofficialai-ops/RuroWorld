
'use client';

import { useRouter } from 'next/navigation';
import { ImageIcon, VideoIcon, Clapperboard, Type, Store, Film } from 'lucide-react';
import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';

const creationOptions = [
  { href: '/create/text', icon: Type, title: 'Text Post', description: 'Share a Shayari or thought.' },
  { href: '/create/image', icon: ImageIcon, title: 'Image Post', description: 'Share a photo with your followers.' },
  { href: '/create/reel', icon: VideoIcon, title: 'Reel', description: 'Create a short, fun video.' },
  { href: '/create/long-video', icon: Clapperboard, title: 'Long Video', description: 'Upload a longer video.' },
  { href: '/series/create', icon: Film, title: 'Create Series', description: 'Start your own web series.' },
  { href: '/create/product', icon: Store, title: 'Sell Product', description: 'List an item in the marketplace.' },
];

export default function CreatePage() {
  const router = useRouter();

  return (
    <main className="container mx-auto max-w-4xl p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col items-center space-y-6 sm:space-y-8">
        <div className="text-center">
          <h1 className="text-3xl sm:text-4xl font-bold font-headline text-primary">Creation Studio</h1>
          <p className="mt-2 text-base sm:text-lg text-muted-foreground">
            What would you like to create today?
          </p>
        </div>
        
        <div className="w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {creationOptions.map((option) => (
            <Link href={option.href} key={option.href} className="glow-effect rounded-lg col-span-1">
              <Card className="h-full flex flex-col justify-center items-center text-center p-6 sm:p-8 hover:shadow-primary/20 hover:border-primary/50 transition-all duration-300 transform hover:-translate-y-1">
                <CardContent className="p-0 flex flex-col items-center gap-4">
                  <option.icon className="h-10 w-10 sm:h-12 sm:w-12 text-primary" />
                  <div>
                    <h2 className="text-lg sm:text-xl font-bold">{option.title}</h2>
                    <p className="text-sm sm:text-base text-muted-foreground">{option.description}</p>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}
