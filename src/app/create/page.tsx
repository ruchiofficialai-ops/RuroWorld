
'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

// This page now acts as a redirect to the text creation page.
export default function CreatePage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/create/text');
  }, [router]);

  return (
    <main className="container mx-auto max-w-4xl p-4 flex items-center justify-center min-h-[calc(100vh-10rem)]">
      <div className="text-center">
        <h1 className="text-3xl sm:text-4xl font-bold font-headline mb-6 text-primary">Redirecting...</h1>
        <p className="text-base sm:text-lg text-muted-foreground mb-10">Taking you to the creation studio.</p>
      </div>
    </main>
  );
}
