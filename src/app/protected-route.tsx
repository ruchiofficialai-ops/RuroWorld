
'use client';

import { ReactNode, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useUser } from '@/hooks/use-user';
import { Loader2 } from 'lucide-react';
import { Timestamp } from 'firebase/firestore';

const publicPages = ['/login', '/choose-username'];

export const ProtectedRoute = ({ children }: { children: ReactNode }) => {
  const { user, userData, loading } = useUser();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    // Wait until the initial loading of auth state is complete
    if (loading) {
      return;
    }

    const isPublicPage = publicPages.includes(pathname);

    // If user is not logged in
    if (!user) {
      // If the current page is not public, redirect to login
      if (!isPublicPage) {
        router.replace('/login');
      }
      // If it is a public page, do nothing and let them stay.
      return;
    }
    
    // If user is logged in
    // Deactivated account check
    if (userData?.status === 'deactivated' && pathname !== '/login') {
      router.replace('/login');
      return;
    }
    
    // Check if user needs to choose a username
    if (!userData?.username && pathname !== '/choose-username') {
      router.replace('/choose-username');
      return;
    }

    // If user is fully set up, but trying to access a public page like login, redirect to home
    if (userData?.username && isPublicPage) {
      router.replace('/');
      return;
    }
  }, [user, userData, loading, pathname, router]);

  // Render a loading spinner during the initial auth check
  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen w-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  // Determine if the current page is public
  const isPublicPage = publicPages.includes(pathname);

  // If the user is not logged in and not on a public page, show a loader while redirecting
  if (!user && !isPublicPage) {
    return (
      <div className="flex items-center justify-center h-screen w-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  // If the user is logged in but has no username and is not on the choose-username page, show a loader
  if (user && !userData?.username && pathname !== '/choose-username') {
    return (
      <div className="flex items-center justify-center h-screen w-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  // If all checks pass, render the requested page
  return <>{children}</>;
};
