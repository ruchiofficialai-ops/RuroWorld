
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Search, Building, Wrench, Utensils, HeartPulse, GraduationCap, Plane, Hammer, Briefcase } from 'lucide-react';

const serviceCategories = [
    { name: 'Home Repair', icon: Wrench },
    { name: 'Restaurants', icon: Utensils },
    { name: 'Health', icon: HeartPulse },
    { name: 'Tutors', icon: GraduationCap },
    { name: 'Travel', icon: Plane },
    { name: 'Construction', icon: Hammer },
    { name: 'Real Estate', icon: Building },
    { name: 'Jobs', icon: Briefcase },
];

export default function LocalServicesPage() {
    const router = useRouter();
    const [searchTerm, setSearchTerm] = useState('');

    return (
        <main className="container mx-auto p-4 max-w-4xl">
            <header className="flex items-center gap-4 mb-6">
                <Button variant="ghost" size="icon" onClick={() => router.back()}>
                    <ArrowLeft />
                </Button>
                <h1 className="text-2xl sm:text-3xl font-bold font-headline text-primary">Local Services</h1>
            </header>

            <div className="relative mb-8">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input 
                    placeholder="Search for services (e.g., plumber, restaurant...)" 
                    className="pl-10 h-12 text-lg" 
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {serviceCategories.map((category) => (
                    <Card key={category.name} className="glass-card h-full flex flex-col justify-center items-center text-center p-6 hover:shadow-primary/20 hover:border-primary/50 transition-all duration-300 transform hover:-translate-y-1 cursor-pointer">
                        <CardContent className="p-0 flex flex-col items-center gap-4">
                            <category.icon className="h-10 w-10 text-primary" />
                            <h2 className="text-base font-bold">{category.name}</h2>
                        </CardContent>
                    </Card>
                ))}
            </div>

             <div className="mt-12 text-center">
                <h3 className="text-lg font-semibold">Are you a service provider?</h3>
                <p className="text-muted-foreground mb-4">List your service on RuroWorld to reach more customers.</p>
                <Button>List Your Service</Button>
            </div>
        </main>
    );
}
