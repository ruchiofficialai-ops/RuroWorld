
'use client';

import { useParams, useRouter } from 'next/navigation';
import { shayariData, type ShayariCategory } from '@/lib/shayari-data';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Copy } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export default function ShayariCategoryPage() {
  const params = useParams();
  const router = useRouter();
  const { toast } = useToast();
  const { category: categorySlug } = params;

  const category = shayariData.find((cat) => cat.slug === categorySlug);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: 'Copied to clipboard!',
    });
  };

  if (!category) {
    return (
      <div className="flex flex-col items-center justify-center h-screen text-center">
        <h1 className="text-2xl font-bold">Category Not Found</h1>
        <p className="text-muted-foreground">The Shayari category you are looking for does not exist.</p>
        <Button onClick={() => router.push('/shayari')} className="mt-4">
          Back to Categories
        </Button>
      </div>
    );
  }

  return (
    <main className="container mx-auto max-w-4xl p-4 sm:p-6 lg:p-8">
      <div className="flex items-center gap-4 mb-6">
        <Button variant="ghost" size="icon" onClick={() => router.back()}>
          <ArrowLeft />
        </Button>
        <div className="flex items-center gap-3">
           {category.icon && <category.icon className="h-8 w-8 text-primary" />}
           <h1 className="text-3xl font-bold font-headline text-primary">{category.name}</h1>
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {category.shayaris.map((shayari, index) => (
          <Card key={index} className="glass-card flex flex-col relative group">
            <CardContent className="p-6 flex-1 flex items-center justify-center">
              <p className="whitespace-pre-wrap text-center font-medium">{shayari}</p>
            </CardContent>
            <Button
              size="icon"
              variant="ghost"
              className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity"
              onClick={() => handleCopy(shayari)}
              aria-label="Copy Shayari"
            >
              <Copy className="h-4 w-4" />
            </Button>
          </Card>
        ))}
      </div>
    </main>
  );
}
