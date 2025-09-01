
'use client';

import { useRouter } from 'next/navigation';
import { Video, Type, Gamepad2 } from 'lucide-react';
import Link from 'next/link';
import { Card, CardContent } from '@/components/ui/card';
import { useToast } from '@/hooks/use-toast';

export default function EntertainmentPage() {
  const router = useRouter();
  const { toast } = useToast();

  const handleGameClick = (e: React.MouseEvent) => {
    e.preventDefault();
    toast({
        title: "Coming Soon!",
        description: "Gaming is coming to RuroWorld soon. Stay tuned!"
    });
  }

  const entertainmentOptions = [
    { href: '/watch/big-buck-bunny', icon: Video, title: 'Watch Videos', description: 'Watch trending videos and shows.' },
    { href: '/explore', icon: Type, title: 'Read Shayari', description: 'Discover beautiful and trending Shayari.' },
    { href: '#', icon: Gamepad2, title: 'Play Games', description: 'Play fun games and compete.', onClick: handleGameClick },
  ];

  return (
    <main className="container mx-auto max-w-4xl p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col items-center space-y-6 sm:space-y-8">
        <div className="text-center">
          <h1 className="text-3xl sm:text-4xl font-bold font-headline text-primary">Entertainment Hub</h1>
          <p className="mt-2 text-base sm:text-lg text-muted-foreground">
            Your daily dose of fun and entertainment.
          </p>
        </div>
        
        <div className="w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
          {entertainmentOptions.map((option) => (
            <Link href={option.href} key={option.title} className="glow-effect rounded-lg" onClick={option.onClick}>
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
