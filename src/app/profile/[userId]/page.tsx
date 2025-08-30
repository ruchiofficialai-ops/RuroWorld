

'use client';

import Image from "next/image";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Settings, UserPlus, Grid3x3, Video, Bookmark, LogOut, UserCheck, MessageCircle, Lock, Hourglass, Download } from "lucide-react";
import type { Post, UserData } from "@/types";
import { useUser } from "@/hooks/use-user";
import { auth, db } from "@/lib/firebase";
import { useRouter, useParams } from "next/navigation";
import { useState, useEffect } from "react";
import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { collection, query, where, onSnapshot, doc, updateDoc } from "firebase/firestore";
import { Skeleton } from "@/components/ui/skeleton";
import { followUser, unfollowUser, cancelFollowRequest } from "@/lib/firebase-actions";
import { UserListDialog } from "@/components/user-list-dialog";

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

  const [listType, setListType] = useState<'followers' | 'following' | null>(null);

  const userId = paramsFromHook.userId as string;
  const isOwnProfile = currentUser?.uid === userId;

  useEffect(() => {
    if (!userId) return;

    setLoadingProfile(true);
    setLoadingPosts(true);

    const userRef = doc(db, "users", userId);
    const unsubUser = onSnapshot(userRef, async (docSnap) => {
      if (docSnap.exists()) {
        const userData = docSnap.data() as UserData;

        // Auto-correct negative counts
        const updates: { [key: string]: number } = {};
        if (userData.followersCount < 0) {
          updates.followersCount = 0;
        }
        if (userData.followingCount < 0) {
          updates.followingCount = 0;
        }
        if (Object.keys(updates).length > 0) {
          await updateDoc(userRef, updates);
          // Snapshot listener will re-trigger with corrected data
          return; 
        }
        
        setProfileUser(userData);
        setFollowersCount(userData.followersCount || 0);
        setFollowingCount(userData.followingCount || 0);
      } else {
        router.push('/explore');
      }
      setLoadingProfile(false);
    });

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

    return () => {
        unsubUser();
        unsubPosts();
    }
  }, [userId, router]);
  
  useEffect(() => {
    if (!userId || !currentUser || isOwnProfile) {
        setIsFollowing(false);
        setFollowRequestSent(false);
        return;
    };
    
    // This listener is for checking if the currentUser is following the profileUser
    const followingRef = doc(db, `users/${currentUser.uid}/following`, userId);
    const unsubFollow = onSnapshot(followingRef, (snapshot) => {
        setIsFollowing(snapshot.exists());
    });

    const requestRef = doc(db, `users/${userId}/followRequests`, currentUser.uid);
    const unsubRequest = onSnapshot(requestRef, (snapshot) => {
        setFollowRequestSent(snapshot.exists());
    });

    return () => {
        unsubFollow();
        unsubRequest();
    }
  }, [userId, currentUser, isOwnProfile]);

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
        await followUser(currentUser.uid, profileUser.uid, !!profileUser.isPrivate);
    }
  }

  const handleMessage = () => {
    if (!currentUser || !profileUser) return;
    // For simplicity, we'll create a chat ID by sorting the two user IDs
    // This ensures that there's only one chat room between two users
    const chatId = [currentUser.uid, profileUser.uid].sort().join('_');
    router.push(`/chat/${chatId}`);
  };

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
  const TABS = [
    { value: "posts", icon: Grid3x3, label: "Posts", content: loadingPosts ? <PostGridSkeleton /> : regularPosts.length > 0 ? <PostGrid items={regularPosts} /> : <p className="text-center p-8 text-muted-foreground">No posts yet.</p> },
    { value: "videos", icon: Video, label: "Videos", content: loadingPosts ? <PostGridSkeleton /> : userVideos.length > 0 ? <PostGrid items={userVideos} /> : <p className="text-center p-8 text-muted-foreground">No videos yet.</p> },
    { value: "saved", icon: Bookmark, label: "Saved", content: savedPosts.length > 0 ? <PostGrid items={savedPosts} /> : <p className="text-center p-8 text-muted-foreground">No saved posts.</p> }
  ];

  if (isOwnProfile) {
    TABS.push({ value: "downloads", icon: Download, label: "Downloads", content: <Link href="/downloads"><p className="text-center p-8 text-muted-foreground hover:underline">View Downloads</p></Link> });
  }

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
    <>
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
                        <Button variant="outline" size="sm" onClick={handleMessage}><MessageCircle className="mr-2 h-4 w-4"/>Message</Button>
                    </div>
                  )}
                   <Button variant="ghost" size="icon" className="w-8 h-8"><Settings className="h-5 w-5"/></Button>
                </div>
                <div className="flex items-center gap-4 sm:gap-8 justify-center sm:justify-start text-sm sm:text-base">
                  <div><span className="font-bold">{canViewProfile ? postsCount : 0}</span> posts</div>
                  <div className="cursor-pointer" onClick={() => canViewProfile && setListType('followers')}><span className="font-bold">{canViewProfile ? followersCount : 0}</span> followers</div>
                  <div className="cursor-pointer" onClick={() => canViewProfile && setListType('following')}><span className="font-bold">{canViewProfile ? followingCount : 0}</span> following</div>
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
                   {isOwnProfile && (
                     <TabsTrigger value="downloads" className="h-full text-xs sm:text-sm"><Download className="sm:mr-2 h-5 w-5"/> <span className="hidden sm:inline">Downloads</span></TabsTrigger>
                   )}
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
                 {isOwnProfile && (
                    <TabsContent value="downloads">
                        <div className="p-4 text-center">
                            <Button asChild>
                                <Link href="/downloads">View My Downloads</Link>
                            </Button>
                        </div>
                    </TabsContent>
                )}
              </Tabs>
            ) : (
                <div className="border-t">
                    <PrivateProfileView />
                </div>
            )}
        </CardContent>
      </Card>
    </main>
    
    {listType && (
        <UserListDialog
            userId={userId}
            type={listType}
            onClose={() => setListType(null)}
        />
    )}
    </>
  );
}

    
