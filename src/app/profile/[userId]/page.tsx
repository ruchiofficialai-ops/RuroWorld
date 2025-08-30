
'use client';

import Image from "next/image";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Settings, UserPlus, Grid3x3, Video, Bookmark, LogOut, UserCheck, MessageCircle, Lock, Hourglass } from "lucide-react";
import type { Post, UserData } from "@/types";
import { useUser } from "@/hooks/use-user";
import { auth, db } from "@/lib/firebase";
import { useRouter, useParams } from "next/navigation";
import { useState, useEffect } from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { collection, query, where, onSnapshot, doc } from "firebase/firestore";
import { Skeleton } from "@/components/ui/skeleton";
import { followUser, unfollowUser, cancelFollowRequest } from "@/lib/firebase-actions";

const PostGridSkeleton = () => (
  <div className="grid grid-cols-3 gap-0.5 sm:gap-1">
    {[...Array(6)].map((_, i) => <Skeleton key={i} className="aspect-square w-full" />)}
  </div>
);

const PostGrid = ({ items }: { items: Post[] }) => (
  <div className="grid grid-cols-3 gap-0.5 sm:gap-1">
    {items.map((item) => (
       <Link href={item.type === 'long-video' ? `/watch/${item.id}` : '#'} key={item.id}>
        <div className="relative aspect-square w-full overflow-hidden group">
          <Image 
              src={item.imageUrl || `https://picsum.photos/seed/${item.id}/500`} 
              alt={item.textContent || "User post"}
              fill 
              className="object-cover transition-transform duration-300 group-hover:scale-105" 
              data-ai-hint="portrait selfie"
          />
           {item.type === 'reel' && <Video className="absolute top-2 right-2 text-white h-5 w-5" />}
          {item.type === 'long-video' && <Video className="absolute top-2 right-2 text-white h-5 w-5" />}
        </div>
      </Link>
    ))}
  </div>
);

const PrivateProfileView = () => (
  <div className="flex flex-col items-center justify-center p-8 sm:p-16 text-center">
    <Lock className="h-12 w-12 text-muted-foreground mb-4" />
    <h3 className="font-bold text-lg">This Account is Private</h3>
    <p className="text-muted-foreground">Follow this account to see their photos and videos.</p>
  </div>
);


export default function ProfilePage() {
  const { user: currentUser, loading: userLoading } = useUser();
  const router = useRouter();
  const paramsFromHook = useParams();

  const [profileUser, setProfileUser] = useState<UserData | null>(null);
  const [userPosts, setUserPosts] = useState<Post[]>([]);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [loadingPosts, setLoadingPosts] = useState(true);
  
  const [isFollowing, setIsFollowing] = useState(false);
  const [followRequestSent, setFollowRequestSent] = useState(false);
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
        setProfileUser(doc.data() as UserData);
      } else {
        router.push('/explore');
      }
      setLoadingProfile(false);
    });

    return () => unsubUser();
  }, [userId, router]);
  
  useEffect(() => {
    if (!userId || !currentUser) return;
    
    setLoadingPosts(true);

    const checkFollowStatus = () => {
        const followersQuery = query(collection(db, `users/${userId}/followers`));
        const unsubFollowers = onSnapshot(followersQuery, (snapshot) => {
          setFollowersCount(snapshot.size);
          const isUserFollowing = snapshot.docs.some(doc => doc.id === currentUser.uid);
          setIsFollowing(isUserFollowing);
        });

        const requestQuery = query(collection(db, `users/${userId}/followRequests`));
        const unsubRequests = onSnapshot(requestQuery, (snapshot) => {
            const hasRequested = snapshot.docs.some(doc => doc.id === currentUser.uid);
            setFollowRequestSent(hasRequested);
        });
        return {unsubFollowers, unsubRequests};
    };

    const fetchFollowingCount = () => {
        const followingQuery = query(collection(db, `users/${userId}/following`));
        return onSnapshot(followingQuery, (snapshot) => {
          setFollowingCount(snapshot.size);
        });
    };

    const fetchPosts = () => {
        const postsQuery = query(collection(db, "posts"), where("authorId", "==", userId));
        return onSnapshot(postsQuery, (snapshot) => {
            const postsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Post));
             postsData.sort((a, b) => {
              const dateA = a.createdAt?.toDate ? a.createdAt.toDate().getTime() : 0;
              const dateB = b.createdAt?.toDate ? b.createdAt.toDate().getTime() : 0;
              return dateB - dateA;
            });
            setUserPosts(postsData);
            setLoadingPosts(false);
        });
    };
    
    const {unsubFollowers, unsubRequests} = checkFollowStatus();
    const unsubFollowing = fetchFollowingCount();
    const unsubPosts = fetchPosts();

    return () => {
        unsubFollowers();
        unsubRequests();
        unsubFollowing();
        unsubPosts();
    }
  }, [userId, currentUser]);

  const canViewProfile = profileUser && (!profileUser.isPrivate || isFollowing || isOwnProfile);
  const postsCount = userPosts.length;

  const handleLogout = async () => {
    await auth.signOut();
    router.push('/login');
  };

  const handleFollowToggle = async () => {
    if (!currentUser || !profileUser) return;

    if (isFollowing) {
        await unfollowUser(currentUser.uid, profileUser.uid);
    } else if (followRequestSent) {
        await cancelFollowRequest(currentUser.uid, profileUser.uid);
    } else {
        await followUser(currentUser.uid, profileUser);
    }
  }

  if (loadingProfile || userLoading || !profileUser || !profileUser.username) {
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

  const userVideos = userPosts.filter(p => p.type === 'long-video' || p.type === 'reel');
  const regularPosts = userPosts.filter(p => p.type !== 'long-video' && p.type !== 'reel');
  const savedPosts: Post[] = [];

  const getFollowButton = () => {
      if (isFollowing) {
          return (
              <Button variant="secondary" size="sm" onClick={handleFollowToggle} className="w-28">
                  <UserCheck className="mr-2 h-4 w-4"/> Following
              </Button>
          )
      }
      if (followRequestSent) {
           return (
              <Button variant="outline" size="sm" onClick={handleFollowToggle} className="w-28">
                  <Hourglass className="mr-2 h-4 w-4"/> Requested
              </Button>
          )
      }
      return (
         <Button variant="default" size="sm" onClick={handleFollowToggle} className="w-28">
            <UserPlus className="mr-2 h-4 w-4"/> Follow
         </Button>
      )
  }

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
                  <h1 className="text-xl sm:text-2xl font-light w-full sm:w-auto flex items-center gap-2">
                    {profileUser.username}
                    {profileUser.isPrivate && <Lock className="h-4 w-4 text-muted-foreground" />}
                  </h1>
                  {isOwnProfile ? (
                    <div className="flex gap-2">
                       <Button variant="secondary" size="sm" asChild>
                        <Link href="/profile/edit">Edit Profile</Link>
                      </Button>
                       <Button variant="ghost" size="icon" onClick={handleLogout}><LogOut className="h-5 w-5"/></Button>
                    </div>
                  ) : (
                    <div className="flex gap-2">
                        {getFollowButton()}
                        <Button variant="outline" size="sm"><MessageCircle className="mr-2 h-4 w-4"/>Message</Button>
                    </div>
                  )}
                   <Button variant="ghost" size="icon" className="w-8 h-8"><Settings className="h-5 w-5"/></Button>
                </div>
                <div className="flex items-center gap-4 sm:gap-8 justify-center sm:justify-start text-sm sm:text-base">
                  <div><span className="font-bold">{canViewProfile ? postsCount : 0}</span> posts</div>
                  <div><span className="font-bold">{canViewProfile ? followersCount : 0}</span> followers</div>
                  <div><span className="font-bold">{canViewProfile ? followingCount : 0}</span> following</div>
                </div>
                <div>
                  <p className="font-bold text-sm sm:text-base">{profileUser.displayName}</p>
                  <p className="text-muted-foreground text-xs sm:text-sm">{profileUser.bio || 'No bio yet.'}</p>
                </div>
              </div>
            </header>
          </div>
          
            {canViewProfile ? (
              <Tabs defaultValue="posts" className="w-full">
                <TabsList className="grid w-full grid-cols-3 bg-transparent border-t border-b rounded-none h-12 sm:h-14">
                  <TabsTrigger value="posts" className="h-full text-xs sm:text-sm"><Grid3x3 className="sm:mr-2 h-5 w-5"/> <span className="hidden sm:inline">Posts</span></TabsTrigger>
                  <TabsTrigger value="videos" className="h-full text-xs sm:text-sm"><Video className="sm:mr-2 h-5 w-5"/> <span className="hidden sm:inline">Videos</span></TabsTrigger>
                  <TabsTrigger value="saved" className="h-full text-xs sm:text-sm"><Bookmark className="sm:mr-2 h-5 w-5"/> <span className="hidden sm:inline">Saved</span></TabsTrigger>
                </TabsList>
                <TabsContent value="posts" className="p-0.5 sm:p-1">
                  {loadingPosts ? <PostGridSkeleton /> : regularPosts.length > 0 ? <PostGrid items={regularPosts} /> : <p className="text-center p-8 text-muted-foreground">No posts yet.</p>}
                </TabsContent>
                <TabsContent value="videos" className="p-0.5 sm:p-1">
                   {loadingPosts ? <PostGridSkeleton /> : userVideos.length > 0 ? <PostGrid items={userVideos} /> : <p className="text-center p-8 text-muted-foreground">No videos yet.</p>}
                </TabsContent>
                <TabsContent value="saved" className="p-0.5 sm:p-1">
                   {savedPosts.length > 0 ? <PostGrid items={savedPosts} /> : <p className="text-center p-8 text-muted-foreground">No saved posts.</p>}
                </TabsContent>
              </Tabs>
            ) : (
                <div className="border-t">
                    <PrivateProfileView />
                </div>
            )}
        </CardContent>
      </Card>
    </main>
  );
}
