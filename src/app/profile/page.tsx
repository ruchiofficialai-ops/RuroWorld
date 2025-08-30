
'use client';

import { useUser } from "@/hooks/use-user";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function MyProfilePage() {
  const { user, loading } = useUser();
  const router = useRouter();

  useEffect(() => {
    if (!loading) {
      if (user) {
        router.replace(`/profile/${user.uid}`);
      } else {
        router.replace('/login');
      }
    }
  }, [user, loading, router]);
  
  // Render a loading state while redirecting
  return (
    <div className="flex items-center justify-center h-screen">
        <p>Loading profile...</p>
    </div>
  );
}

    