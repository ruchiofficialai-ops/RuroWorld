
import type {Metadata} from 'next';
import './globals.css';
import { AppLayout } from '@/components/layout/app-layout';
import { Toaster } from "@/components/ui/toaster";
import { UserProvider } from '@/hooks/use-user';
import { ProtectedRoute } from '@/components/protected-route';
import React, { useState, useEffect } from "react";

export const metadata: Metadata = {
  title: 'RuroWorld',
  description: 'Creative social media for Shayari lovers.',
};

const Bubbles = () => {
    // This component is safe to be a client component as it has no server-side dependency issues.
    'use client'; 
    const [isMounted, setIsMounted] = useState(false);

    useEffect(() => {
        setIsMounted(true);
    }, []);

    if (!isMounted) {
        return null;
    }

    // Math.random() can cause hydration issues if not handled inside useEffect.
    // Since this is purely decorative and runs client-side only after mount, it's safe.
    return (
        <div className="bubbles fixed top-0 left-0 w-full h-full -z-10 overflow-hidden pointer-events-none">
            {Array.from({ length: 20 }).map((_, i) => (
                <div 
                    key={i} 
                    className="bubble" 
                    style={{
                        left: `${Math.random() * 100}%`,
                        width: `${Math.random() * 80 + 20}px`,
                        height: `${Math.random() * 80 + 20}px`,
                        animationDelay: `${Math.random() * 15}s`,
                        animationDuration: `${Math.random() * 10 + 10}s`,
                        // @ts-ignore
                        '--x-end': `${(Math.random() - 0.5) * 200}px`,
                    }}
                />
            ))}
        </div>
    )
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=PT+Sans:ital,wght@0,400;0,700;1,400;1,700&display=swap" rel="stylesheet" />
      </head>
      <body className="font-body antialiased">
        <Bubbles />
        <UserProvider>
            <AppLayout>
              <ProtectedRoute>
                {children}
              </ProtectedRoute>
            </AppLayout>
          <Toaster />
        </UserProvider>
      </body>
    </html>
  );
}
