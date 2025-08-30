
'use client';

import { ReactNode, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useUser } from '@/hooks/use-user';

// Allow profile pages and auth pages to be public
const publicPages = ['/login', '/choose-username'];

export const ProtectedRoute = ({ children }: { children: ReactNode }) => {
  const { user, userData, loading } = useUser();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (loading) return;

    const isPublicAuthPage = publicPages.includes(pathname);
    // Profile pages are semi-public, their logic is handled inside the page itself
    const isProfilePage = pathname.startsWith('/profile/');

    if (!user && !isPublicAuthPage && !isProfilePage) {
      router.push('/login');
    } else if (user && !userData?.username && pathname !== '/choose-username') {
      // If user is logged in but hasn't chosen a username, force them to that page
      router.push('/choose-username');
    } else if (user && userData?.username && isPublicAuthPage) {
      // If a logged-in user with username tries to access login/choose-username, redirect to home
      router.push('/');
    }

  }, [user, userData, loading, router, pathname]);

  if (loading) {
    // Return null during loading to prevent hydration mismatch.
    // The AppLayout will show a loading state if needed.
    return null;
  }

  // Prevent flash of content
  const isPublicAuthPage = publicPages.includes(pathname);
  const isProfilePage = pathname.startsWith('/profile/');
  
  if (!user && !isPublicAuthPage && !isProfilePage) {
      return null;
  }

  if (user && !userData?.username && pathname !== '/choose-username') {
      return null;
  }


  return <>{children}</>;
};
