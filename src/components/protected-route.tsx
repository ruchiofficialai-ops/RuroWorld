
'use client';

import { ReactNode, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useUser } from '@/hooks/use-user';

// Allow profile pages to be public
const publicPages = ['/login', '/choose-username'];

export const ProtectedRoute = ({ children }: { children: ReactNode }) => {
  const { user, userData, loading } = useUser();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (loading) return;

    const isPublicPage = publicPages.includes(pathname) || pathname.startsWith('/profile/');

    if (!user && !isPublicPage) {
      router.push('/login');
    } else if (user && !userData?.username && pathname !== '/choose-username') {
      router.push('/choose-username');
    } else if (user && userData?.username && (pathname === '/login' || pathname === '/choose-username')) {
      router.push('/');
    }

  }, [user, userData, loading, router, pathname]);

  if (loading) {
    return <div className="flex items-center justify-center h-screen"><p>Loading...</p></div>;
  }
  
  if (!user && !(publicPages.includes(pathname) || pathname.startsWith('/profile/'))) {
      return null;
  }

  if (user && !userData?.username && pathname !== '/choose-username') {
      return null;
  }


  return <>{children}</>;
};

    