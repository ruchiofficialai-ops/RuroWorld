
'use client';

import { useRouter } from 'next/navigation';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Phone, Siren, Hospital, Shield, Building } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

const emergencyContacts = [
    { name: 'Police', number: '112', icon: Siren, color: 'bg-blue-500 hover:bg-blue-600' },
    { name: 'Ambulance', number: '102', icon: Hospital, color: 'bg-red-500 hover:bg-red-600' },
    { name: 'Fire', number: '101', icon: Siren, color: 'bg-orange-500 hover:bg-orange-600' },
];

const nearbyServices = [
    { name: 'Nearby Hospitals', icon: Hospital },
    { name: 'Nearby Police Stations', icon: Shield },
];

export default function EmergencyPage() {
    const router = useRouter();

    const handleCall = (number: string) => {
        window.location.href = `tel:${number}`;
    };
    
    return (
        <main className="container mx-auto p-4 max-w-2xl min-h-screen flex flex-col justify-center">
             <header className="absolute top-4 left-4 flex items-center gap-4 mb-6">
                <Button variant="secondary" size="icon" onClick={() => router.back()} className="rounded-full">
                    <ArrowLeft />
                </Button>
            </header>

            <div className="space-y-8">
                 <Alert variant="destructive" className="border-2">
                    <Siren className="h-4 w-4" />
                    <AlertTitle>This is for genuine emergencies only.</AlertTitle>
                    <AlertDescription>
                        Misuse of emergency services is a punishable offense.
                    </AlertDescription>
                </Alert>

                <Card className="glass-card border-none shadow-lg">
                    <CardContent className="p-6">
                        <h2 className="text-xl font-bold mb-4 text-center">Quick Dial</h2>
                         <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                            {emergencyContacts.map(contact => (
                                <Button 
                                    key={contact.name} 
                                    className={`h-24 text-lg flex-col gap-2 ${contact.color} text-white`}
                                    onClick={() => handleCall(contact.number)}
                                >
                                    <contact.icon className="h-8 w-8"/>
                                    {contact.name}
                                </Button>
                            ))}
                        </div>
                    </CardContent>
                </Card>
                
                <Card className="glass-card border-none shadow-lg">
                     <CardContent className="p-6">
                        <h2 className="text-xl font-bold mb-4 text-center">Find Nearby</h2>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {nearbyServices.map(service => (
                                <Button key={service.name} variant="outline" className="h-20 text-md flex-col gap-2">
                                     <service.icon className="h-6 w-6"/>
                                     {service.name}
                                </Button>
                            ))}
                        </div>
                    </CardContent>
                </Card>
            </div>
        </main>
    );
}
