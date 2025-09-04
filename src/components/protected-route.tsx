
'use client';

import { ReactNode, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useUser } from '@/hooks/use-user';
import { Loader2 } from 'lucide-react';
import { Timestamp } from 'firebase/firestore';

const publicPages = ['/login', '/choose-username', '/subscribe'];

export const ProtectedRoute = ({ children }: { children: ReactNode }) => {
  const { user, userData, loading } = useUser();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (loading) return; // Wait until the loading is false.

    const isPublicPage = publicPages.includes(pathname) || pathname.startsWith('/profile/');

    // If there's no user, and we are not on a public page, redirect to login.
    if (!user && !isPublicPage) {
      router.replace('/login');
      return;
    }
    
    // If there IS a user:
    if (user) {
      // If the user's account is deactivated, keep them on the login page to reactivate.
      if (userData?.status === 'deactivated' && pathname !== '/login') {
          router.replace('/login');
          return;
      }
      
      // And they haven't set a username yet, force them to the choose-username page.
      if (!userData?.username && pathname !== '/choose-username') {
        router.replace('/choose-username');
        return;
      }
      
      // After username is set, check for subscription
      if (userData?.username && !isPublicPage) {
          const isSubscribed = userData.isSubscribed;
          const expiry = userData.subscriptionExpiresAt;
          const now = new Date();
          let isExpired = true;

          if (expiry) {
             const expiryDate = expiry instanceof Timestamp ? expiry.toDate() : new Date(expiry);
             if (expiryDate > now) {
                isExpired = false;
             }
          }
          
          // If not subscribed or subscription is expired, redirect to subscribe page
          if (!isSubscribed || isExpired) {
              if (pathname !== '/subscribe') {
                  router.replace('/subscribe');
                  return;
              }
          }
      }
      
      // And they HAVE set a username and are subscribed, but are on a public auth page, redirect them to home.
      if (userData?.username && userData?.isSubscribed && (pathname === '/login' || pathname === '/choose-username' || pathname === '/subscribe')) {
        router.replace('/');
        return;
      }
    }

  }, [user, userData, loading, router, pathname]);

  // While loading, show a full-screen loader to prevent flashing content
  if (loading) {
    return (
        <div className="flex items-center justify-center h-screen w-screen">
            <Loader2 className="h-8 w-8 animate-spin" />
        </div>
    );
  }

  // After loading, if the logic above hasn't redirected, render the children.
  // This ensures that we only show content when we know the user's auth state is resolved
  // and they are on the correct page.
  return <>{children}</>;
};
