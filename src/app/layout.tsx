
import type {Metadata} from 'next';
import './globals.css';
import { AppLayout } from '@/components/layout/app-layout';
import { Toaster } from "@/components/ui/toaster";
import { UserProvider } from '@/hooks/use-user';
import { ProtectedRoute } from '@/components/protected-route';
import React from "react";
import { Bubbles } from '@/components/bubbles';

export const metadata: Metadata = {
  title: 'RuroWorld',
  description: 'Creative social media for Shayari lovers.',
};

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
