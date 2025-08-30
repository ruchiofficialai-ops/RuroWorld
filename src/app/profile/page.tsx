
'use client';

import Image from "next/image";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Settings, UserPlus, Grid3x3, Video, Bookmark, LogOut, UserCheck, MessageCircle } from "lucide-react";
import type { Post } from "@/types";
import { useUser } from "@/hooks/use-user";
import { auth, db } from "@/lib/firebase";
import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { collection, query, where, onSnapshot, orderBy } from "firebase/firestore";
import { Skeleton } from "@/components/ui/skeleton";

const PostGridSkeleton = () => (
  <div className="grid grid-cols-3 gap-0.5 sm:gap-1">
    {[...Array(6)].map((_, i) => <Skeleton key={i} className="aspect-square w-full" />)}
  </div>
);

const PostGrid = ({ items }: { items: Post[] }) => (
  <div className="grid grid-cols-3 gap-0.5 sm:gap-1">
    {items.map((item) => (
      <div key={item.id} className="relative aspect-square w-full overflow-hidden group">
        <Image 
            src={item.imageUrl || `https://picsum.photos/seed/${item.id}/500`} 
            alt={item.textContent || "User post"}
            fill 
            className="object-cover transition-transform duration-300 group-hover:scale-105" 
            data-ai-hint="portrait selfie"
        />
      </div>
    ))}
  </div>
);

export default function ProfilePage() {
  const { user, userData, loading: userLoading } = useUser();
  const router = useRouter();

  const [userPosts, setUserPosts] = useState<Post[]>([]);
  const [loadingPosts, setLoadingPosts] = useState(true);

  // This would be dynamic in a real app based on whose profile is being viewed.
  // For now, we'll simulate viewing both our own and another user's profile.
  const isOwnProfile = true; 
  const [isFollowing, setIsFollowing] = useState(false);

  useEffect(() => {
    if (user) {
      setLoadingPosts(true);
      const q = query(collection(db, "posts"), where("authorId", "==", user.uid));
      const unsubscribe = onSnapshot(q, (querySnapshot) => {
        const postsData = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Post));
        
        // Sort posts by creation date on the client side
        postsData.sort((a, b) => {
          const dateA = a.createdAt?.toDate ? a.createdAt.toDate().getTime() : 0;
          const dateB = b.createdAt?.toDate ? b.createdAt.toDate().getTime() : 0;
          return dateB - dateA;
        });

        setUserPosts(postsData);
        setLoadingPosts(false);
      });
      return () => unsubscribe();
    }
  }, [user]);

  const postsCount = userPosts.length;
  // Dummy stats for now
  const followersCount = isFollowing ? 1235 : 1234;
  const followingCount = 210;

  if (userLoading) {
    return <div className="flex items-center justify-center h-screen"><p>Loading profile...</p></div>;
  }
  
  if (!user || !userData) {
    // This will be handled by ProtectedRoute, but as a fallback:
    router.push('/login');
    return null;
  }

  const userReels = userPosts.filter(p => p.type === 'video');
  const regularPosts = userPosts.filter(p => p.type !== 'video');
  const savedPosts: Post[] = []; // Dummy data for saved posts

  const handleLogout = async () => {
    await auth.signOut();
    router.push('/login');
  };

  const handleFollowToggle = () => {
    // In a real app, this would trigger a backend call to follow/unfollow the user
    setIsFollowing(!isFollowing);
  }

  return (
    <main className="container mx-auto max-w-4xl p-4 sm:p-6 lg:p-8">
      <Card className="glass-card border-none shadow-lg overflow-hidden">
        <CardContent className="p-0">
          <div className="p-4 sm:p-6 lg:p-8">
            <header className="flex flex-col sm:flex-row items-center gap-4 sm:gap-8">
              <Avatar className="w-20 h-20 sm:w-28 sm:h-28 border-4 border-primary shadow-lg">
                <AvatarImage src={userData.photoURL || undefined} alt={userData.username} data-ai-hint="portrait person" />
                <AvatarFallback>{userData.username.charAt(0).toUpperCase()}</AvatarFallback>
              </Avatar>
              <div className="space-y-3 sm:space-y-4 text-center sm:text-left">
                <div className="flex flex-wrap items-center gap-2 sm:gap-4 justify-center sm:justify-start">
                  <h1 className="text-xl sm:text-2xl font-light w-full sm:w-auto">{userData.username}</h1>
                  {isOwnProfile ? (
                    <div className="flex gap-2">
                      <Button variant="secondary" size="sm" asChild>
                        <Link href="/profile/edit">Edit Profile</Link>
                      </Button>
                      <Button variant="outline" size="sm">View Archive</Button>
                    </div>
                  ) : (
                    <div className="flex gap-2">
                      <Button variant={isFollowing ? "secondary" : "default"} size="sm" onClick={handleFollowToggle} className="w-28">
                        {isFollowing ? <UserCheck className="mr-2 h-4 w-4"/> : <UserPlus className="mr-2 h-4 w-4"/>}
                        {isFollowing ? 'Following' : 'Follow'}
                      </Button>
                      <Button variant="outline" size="sm"><MessageCircle className="mr-2 h-4 w-4"/>Message</Button>
                    </div>
                  )}
                  <Button variant="ghost" size="icon" className="w-8 h-8"><Settings className="h-5 w-5"/></Button>
                  {isOwnProfile && <Button variant="ghost" size="icon" className="w-8 h-8" onClick={handleLogout}><LogOut className="h-5 w-5"/></Button>}
                </div>
                <div className="flex items-center gap-4 sm:gap-8 justify-center sm:justify-start text-sm sm:text-base">
                  <div><span className="font-bold">{postsCount}</span> posts</div>
                  <div><span className="font-bold">{followersCount}</span> followers</div>
                  <div><span className="font-bold">{followingCount}</span> following</div>
                </div>
                <div>
                  <p className="font-bold text-sm sm:text-base">{userData.displayName}</p>
                  <p className="text-muted-foreground text-xs sm:text-sm">{userData.bio || 'No bio yet.'}</p>
                </div>
              </div>
            </header>
          </div>
          
          <Tabs defaultValue="posts" className="w-full">
            <TabsList className="grid w-full grid-cols-3 bg-transparent border-t border-b rounded-none h-12 sm:h-14">
              <TabsTrigger value="posts" className="h-full text-xs sm:text-sm"><Grid3x3 className="sm:mr-2 h-5 w-5"/> <span className="hidden sm:inline">Posts</span></TabsTrigger>
              <TabsTrigger value="reels" className="h-full text-xs sm:text-sm"><Video className="sm:mr-2 h-5 w-5"/> <span className="hidden sm:inline">Reels</span></TabsTrigger>
              <TabsTrigger value="saved" className="h-full text-xs sm:text-sm"><Bookmark className="sm:mr-2 h-5 w-5"/> <span className="hidden sm:inline">Saved</span></TabsTrigger>
            </TabsList>
            <TabsContent value="posts" className="p-0.5 sm:p-1">
              {loadingPosts ? <PostGridSkeleton /> : regularPosts.length > 0 ? <PostGrid items={regularPosts} /> : <p className="text-center p-8 text-muted-foreground">No posts yet.</p>}
            </TabsContent>
            <TabsContent value="reels" className="p-0.5 sm:p-1">
               {loadingPosts ? <PostGridSkeleton /> : userReels.length > 0 ? <PostGrid items={userReels} /> : <p className="text-center p-8 text-muted-foreground">No reels yet.</p>}
            </TabsContent>
            <TabsContent value="saved" className="p-0.5 sm:p-1">
               {savedPosts.length > 0 ? <PostGrid items={savedPosts} /> : <p className="text-center p-8 text-muted-foreground">No saved posts.</p>}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </main>
  );
}
