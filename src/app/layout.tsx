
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
  manifest: '/manifest.json',
  themeColor: '#673AB7',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="application-name" content="RuroWorld" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="RuroWorld" />
        <meta name="format-detection" content="telephone=no" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;700&display=swap" rel="stylesheet" />
      </head>
      <body className="font-body antialiased">
        <UserProvider>
            <AppLayout>
              <ProtectedRoute>
                {children}
              </ProtectedRoute>
            </AppLayout>
          <Toaster />
          <Bubbles />
        </UserProvider>
      </body>
    </html>
  );
}
