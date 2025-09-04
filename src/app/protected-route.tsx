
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
    if (loading) return;

    // --- User is not logged in ---
    if (!user) {
      if (publicPages.includes(pathname)) {
        // Allow access to public pages like login
        return;
      }
      router.replace('/login');
      return;
    }

    // --- User is logged in ---

    // Deactivated account check
    if (userData?.status === 'deactivated' && pathname !== '/login') {
      router.replace('/login');
      return;
    }

    // Username check
    if (!userData?.username && pathname !== '/choose-username') {
      router.replace('/choose-username');
      return;
    }

    // Redirect away from login/signup if already logged in and has username
    if (userData?.username && publicPages.includes(pathname)) {
      router.replace('/');
      return;
    }
  }, [user, userData, loading, router, pathname]);
  
  if (loading) {
    return (
        <div className="flex items-center justify-center h-screen w-screen">
            <Loader2 className="h-8 w-8 animate-spin" />
        </div>
    );
  }
  
  const isPublicPage = publicPages.includes(pathname);
  if (!user && !isPublicPage) {
    // While redirecting, show loader
    return (
       <div className="flex items-center justify-center h-screen w-screen">
            <Loader2 className="h-8 w-8 animate-spin" />
       </div>
    );
  }
  
  if(user && !userData?.username && pathname !== '/choose-username') {
      return (
       <div className="flex items-center justify-center h-screen w-screen">
            <Loader2 className="h-8 w-8 animate-spin" />
       </div>
    );
  }


  return <>{children}</>;
};
