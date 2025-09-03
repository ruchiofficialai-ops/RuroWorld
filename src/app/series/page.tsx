
'use client';

import { useState, useEffect } from 'react';
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import type { Series } from '@/types';
import { Skeleton } from '@/components/ui/skeleton';
import { Input } from '@/components/ui/input';
import { Search, Film, Video, Clapperboard } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import Image from 'next/image';
import Link from 'next/link';

const SeriesGridSkeleton = () => (
  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
    {[...Array(8)].map((_, i) => (
      <div key={i} className="space-y-2">
        <Skeleton className="w-full aspect-video rounded-lg" />
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-3 w-1/2" />
      </div>
    ))}
  </div>
);

const SeriesCard = ({ series }: { series: Series }) => {
    const linkHref = series.seriesType === 'reel' ? `/reels?seriesId=${series.id}` : `/series/${series.id}`;

    return (
    <Link href={linkHref}>
        <Card className="overflow-hidden group cursor-pointer h-full flex flex-col glass-card border-none shadow-lg">
            <div className="aspect-video relative w-full">
                <Image
                  src={series.coverImageUrl}
                  alt={series.title}
                  fill
                  className="object-cover transition-transform duration-300 group-hover:scale-105"
                />
                 <div className="absolute top-2 right-2 bg-black/50 text-white rounded-full p-1.5">
                    {series.seriesType === 'reel' ? <Video className="h-4 w-4" /> : <Clapperboard className="h-4 w-4" />}
                </div>
                 <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
                 <div className="absolute bottom-2 left-2 text-white">
                    <h3 className="font-bold drop-shadow-md">{series.title}</h3>
                </div>
            </div>
            <CardContent className="p-3">
                <p className="text-xs text-muted-foreground">by @{series.creatorUsername}</p>
            </CardContent>
        </Card>
    </Link>
)}

export default function SeriesPage() {
  const [allSeries, setAllSeries] = useState<Series[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const seriesQuery = query(collection(db, "series"), orderBy("createdAt", "desc"));
    const unsubscribe = onSnapshot(seriesQuery, (snapshot) => {
      const seriesData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Series));
      setAllSeries(seriesData);
      setLoading(false);
    }, (error) => {
        console.error("Error fetching series: ", error);
        setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const filteredSeries = allSeries.filter(series =>
    series.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    series.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
    series.creatorUsername.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <main className="container mx-auto p-4 sm:p-6 lg:p-8">
        <div className="flex flex-col sm:flex-row justify-between items-center mb-6 gap-4">
            <h1 className="text-3xl sm:text-4xl font-bold font-headline text-primary">Series</h1>
            <div className="relative w-full max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                    placeholder="Search for series..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                />
            </div>
        </div>

        {loading ? (
            <SeriesGridSkeleton />
        ) : filteredSeries.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {filteredSeries.map(series => (
                    <SeriesCard key={series.id} series={series} />
                ))}
            </div>
        ) : (
            <div className="text-center py-20 flex flex-col items-center">
                <Film className="h-12 w-12 text-muted-foreground mb-4"/>
                <h2 className="font-bold text-xl">No Series Found</h2>
                <p className="text-muted-foreground">
                    {searchTerm ? `No series match "${searchTerm}".` : "No one has created a series yet."}
                </p>
            </div>
        )}
    </main>
  );
}
