
'use client';

import Image from "next/image";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Settings, UserPlus, Grid3x3, Video, Bookmark, LogOut, UserCheck, MessageCircle } from "lucide-react";
import type { Post, UserData } from "@/types";
import { useUser } from "@/hooks/use-user";
import { auth, db } from "@/lib/firebase";
import { useRouter, useParams } from "next/navigation";
import { useState, useEffect } from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { collection, query, where, onSnapshot, doc, getDoc } from "firebase/firestore";
import { Skeleton } from "@/components/ui/skeleton";
import { followUser, unfollowUser } from "@/lib/firebase-actions";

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

export default function ProfilePage({ params }: { params: { userId: string }}) {
  const { user: currentUser } = useUser();
  const router = useRouter();
  const paramsFromHook = useParams();

  const [profileUser, setProfileUser] = useState<UserData | null>(null);
  const [userPosts, setUserPosts] = useState<Post[]>([]);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [loadingPosts, setLoadingPosts] = useState(true);
  
  const [isFollowing, setIsFollowing] = useState(false);
  const [followersCount, setFollowersCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);

  const userId = paramsFromHook.userId as string;
  const isOwnProfile = currentUser?.uid === userId;

  useEffect(() => {
    if (!userId) return;

    setLoadingProfile(true);
    const userRef = doc(db, "users", userId);
    const unsubUser = onSnapshot(userRef, (doc) => {
      if (doc.exists()) {
        const userData = doc.data() as UserData;
        if (!userData.username) {
            // Data might not be fully populated yet, especially for new users
            getDoc(userRef).then(docSnap => {
                if (docSnap.exists()) {
                    setProfileUser(docSnap.data() as UserData);
                }
            })
        } else {
             setProfileUser(userData);
        }
      } else {
        // Handle user not found
        router.push('/explore');
      }
      setLoadingProfile(false);
    });

    return () => unsubUser();
  }, [userId, router]);
  
  useEffect(() => {
    if (!userId) return;
    
    // Fetch posts
    setLoadingPosts(true);
    const postsQuery = query(collection(db, "posts"), where("authorId", "==", userId));
    const unsubPosts = onSnapshot(postsQuery, (snapshot) => {
        const postsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Post));
         postsData.sort((a, b) => {
          const dateA = a.createdAt?.toDate ? a.createdAt.toDate().getTime() : 0;
          const dateB = b.createdAt?.toDate ? b.createdAt.toDate().getTime() : 0;
          return dateB - dateA;
        });
        setUserPosts(postsData);
        setLoadingPosts(false);
    });

    // Fetch following count
    const followingQuery = query(collection(db, `users/${userId}/following`));
    const unsubFollowing = onSnapshot(followingQuery, (snapshot) => {
      setFollowingCount(snapshot.size);
    });
    
    // Fetch followers count and check if current user is following
    const followersQuery = query(collection(db, `users/${userId}/followers`));
    const unsubFollowers = onSnapshot(followersQuery, (snapshot) => {
      setFollowersCount(snapshot.size);
      if (currentUser) {
        const isUserFollowing = snapshot.docs.some(doc => doc.id === currentUser.uid);
        setIsFollowing(isUserFollowing);
      }
    });

    return () => {
        unsubPosts();
        unsubFollowing();
        unsubFollowers();
    }
  }, [userId, currentUser]);


  const postsCount = userPosts.length;

  const handleLogout = async () => {
    await auth.signOut();
    router.push('/login');
  };

  const handleFollowToggle = async () => {
    if (!currentUser || !profileUser) return;
    if (isFollowing) {
        await unfollowUser(currentUser.uid, profileUser.uid);
    } else {
        await followUser(currentUser.uid, profileUser.uid);
    }
  }

  if (loadingProfile || !profileUser || !profileUser.username) {
    return (
        <main className="container mx-auto max-w-4xl p-4 sm:p-6 lg:p-8">
            <Card className="glass-card border-none shadow-lg overflow-hidden">
                 <CardContent className="p-4 sm:p-6 lg:p-8">
                    <header className="flex flex-col sm:flex-row items-center gap-4 sm:gap-8">
                        <Skeleton className="w-20 h-20 sm:w-28 sm:h-28 rounded-full" />
                        <div className="space-y-3 sm:space-y-4 text-center sm:text-left w-full">
                            <Skeleton className="h-8 w-1/2 mx-auto sm:mx-0" />
                            <div className="flex items-center gap-4 sm:gap-8 justify-center sm:justify-start">
                                <Skeleton className="h-6 w-20" />
                                <Skeleton className="h-6 w-20" />
                                <Skeleton className="h-6 w-20" />
                            </div>
                             <div className="space-y-2">
                                <Skeleton className="h-4 w-1/4 mx-auto sm:mx-0" />
                                <Skeleton className="h-4 w-3/4 mx-auto sm:mx-0" />
                            </div>
                        </div>
                    </header>
                 </CardContent>
            </Card>
        </main>
    )
  }

  const userReels = userPosts.filter(p => p.type === 'video');
  const regularPosts = userPosts.filter(p => p.type !== 'video');
  const savedPosts: Post[] = []; // Dummy data for saved posts

  return (
    <main className="container mx-auto max-w-4xl p-4 sm:p-6 lg:p-8">
      <Card className="glass-card border-none shadow-lg overflow-hidden">
        <CardContent className="p-0">
          <div className="p-4 sm:p-6 lg:p-8">
            <header className="flex flex-col sm:flex-row items-center gap-4 sm:gap-8">
              <Avatar className="w-20 h-20 sm:w-28 sm:h-28 border-4 border-primary shadow-lg">
                <AvatarImage src={profileUser.photoURL || undefined} alt={profileUser.username} data-ai-hint="portrait person" />
                <AvatarFallback>{profileUser.username.charAt(0).toUpperCase()}</AvatarFallback>
              </Avatar>
              <div className="space-y-3 sm:space-y-4 text-center sm:text-left">
                <div className="flex flex-wrap items-center gap-2 sm:gap-4 justify-center sm:justify-start">
                  <h1 className="text-xl sm:text-2xl font-light w-full sm:w-auto">{profileUser.username}</h1>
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
                  <p className="font-bold text-sm sm:text-base">{profileUser.displayName}</p>
                  <p className="text-muted-foreground text-xs sm:text-sm">{profileUser.bio || 'No bio yet.'}</p>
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
