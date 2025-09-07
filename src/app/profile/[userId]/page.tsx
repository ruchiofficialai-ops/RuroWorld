

'use client';

import Image from "next/image";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Settings, UserPlus, Grid3x3, Bookmark, LogOut, UserCheck, MessageCircle, Lock, Hourglass, Download, VideoIcon, Store, PlusCircle, Archive, Pin, Star, CheckCircle, ShieldAlert, Coins, BarChart, Loader2, Crown, Award, Clapperboard, Video } from "lucide-react";
import type { Post, UserData, Product, Highlight, Series } from "@/types";
import { useUser } from "@/hooks/use-user";
import { auth, db } from "@/lib/firebase";
import { useRouter, useParams } from "next/navigation";
import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { collection, query, where, onSnapshot, doc, updateDoc, serverTimestamp, orderBy, getDocs, limit } from "firebase/firestore";
import { Skeleton } from "@/components/ui/skeleton";
import { followUser, unfollowUser, cancelFollowRequest, getNewUsers, toggleOwnerStatus, toggleVerifiedStatus, togglePremiumStatus, addWatchedAd, requestPayout, sendMessage, getUserByUsername, getSavedPosts } from "@/lib/firebase-actions";
import { UserListDialog } from "@/components/user-list-dialog";
import { getVaultSettings } from "@/lib/vault-storage";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { UserCard } from "@/components/user-card";
import { VerifiedTick, GoldenTickGrantIcon, GoldenTickRevokeIcon } from "@/components/verified-tick";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger, DropdownMenuSub, DropdownMenuSubTrigger, DropdownMenuSubContent } from "@/components/ui/dropdown-menu";
import { ProductCard } from "@/components/product-card";
import { Dialog, DialogContent, DialogTrigger, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const PostGridSkeleton = () => (
  <div className="grid grid-cols-3 gap-0.5 sm:gap-1">
    {[...Array(6)].map((_, i) => <Skeleton key={i} className="aspect-square w-full" />)}
  </div>
);

const PostGrid = ({ items, type = 'post', pinnedPostId }: { items: Post[], type?: 'post' | 'reel', pinnedPostId?: string | null }) => {
    
    const sortedItems = useMemo(() => {
        return [...items].sort((a, b) => {
            if (a.id === pinnedPostId) return -1;
            if (b.id === pinnedPostId) return 1;
            // Fallback to sorting by date if not pinned
            return (b.createdAt?.toMillis() || 0) - (a.createdAt?.toMillis() || 0);
        });
    }, [items, pinnedPostId]);

    return (
        <div className={cn("grid grid-cols-3 gap-0.5 sm:gap-1", type === 'reel' && 'sm:gap-0.5')}>
            {sortedItems.map((item) => {
                const href = type === 'reel' ? `/reels` : (item.seriesId ? `/series/${item.seriesId}` : `/post/${item.id}`);
                const isPinned = item.id === pinnedPostId;
                const mediaUrl = item.imageUrl || item.videoUrl;
                
                if (!mediaUrl && item.type !== 'text') {
                    return null; // Skip rendering if no media for non-text posts
                }

                return (
                    <Link href={href} key={item.id}>
                        <div className={cn(
                            "relative w-full overflow-hidden group",
                            type === 'reel' ? 'aspect-[9/16]' : 'aspect-square'
                        )}>
                            {isPinned && <div className="absolute top-1 right-1 z-10 bg-black/50 text-white p-1 rounded-full"><Pin className="h-3 w-3"/></div>}
                            {mediaUrl ? (
                                <Image 
                                    src={mediaUrl} 
                                    alt={item.textContent || "User post"}
                                    fill 
                                    className="object-cover transition-transform duration-300 group-hover:scale-105" 
                                    data-ai-hint="portrait selfie"
                                />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center p-2" style={{backgroundColor: item.style?.backgroundColor, color: item.style?.textColor}}>
                                    <p className="text-center font-bold text-xs line-clamp-4">{item.textContent}</p>
                                </div>
                            )}
                            {type === 'reel' && (
                                <div className="absolute bottom-1 left-1 text-white flex items-center gap-1 text-xs font-bold bg-black/30 p-1 rounded">
                                    <VideoIcon className="h-3 w-3" />
                                    <span>{item.likesCount || 0}</span>
                                </div>
                            )}
                        </div>
                    </Link>
                )
            })}
        </div>
    );
}

const ProductGrid = ({ products }: { products: Product[] }) => {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-4 p-2">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
};

const PrivateProfileView = () => (
  <div className="flex flex-col items-center justify-center p-8 sm:p-16 text-center">
    <Lock className="h-12 w-12 text-muted-foreground mb-4" />
    <h3 className="font-bold text-lg">This Account is Private</h3>
    <p className="text-muted-foreground">Follow this account to see their photos and videos.</p>
  </div>
);

const SuggestedUsersSkeleton = () => (
  <div className="flex space-x-4 p-1">
    {[...Array(5)].map((_, i) => (
      <div key={i} className="w-24 flex-shrink-0 space-y-2">
        <Skeleton className="w-16 h-16 rounded-full mx-auto" />
        <Skeleton className="h-4 w-16 mx-auto" />
      </div>
    ))}
  </div>
)

const HighlightsSection = ({ highlights, isOwnProfile }: { highlights: Highlight[], isOwnProfile: boolean }) => {
    if (highlights.length === 0 && !isOwnProfile) return null;

    return (
        <div className="px-4 py-3">
            <ScrollArea>
                <div className="flex space-x-4">
                    {isOwnProfile && (
                        <Link href="/highlights/create">
                            <div className="flex flex-col items-center gap-1.5 cursor-pointer text-center w-16">
                                <div className="w-16 h-16 rounded-full border-2 border-dashed flex items-center justify-center bg-muted/50">
                                    <PlusCircle className="h-6 w-6 text-muted-foreground"/>
                                </div>
                                <span className="text-xs font-medium">New</span>
                            </div>
                        </Link>
                    )}
                    {highlights.map(highlight => (
                        <div key={highlight.id} className="flex flex-col items-center gap-1.5 cursor-pointer text-center w-16">
                            <Avatar className="w-16 h-16 border-2 border-border">
                                <AvatarImage src={highlight.coverImageUrl} />
                                <AvatarFallback>{highlight.title.charAt(0)}</AvatarFallback>
                            </Avatar>
                            <span className="text-xs font-medium truncate w-full">{highlight.title}</span>
                        </div>
                    ))}
                </div>
                <ScrollBar orientation="horizontal" />
            </ScrollArea>
        </div>
    );
};

const AnalyticsTab = ({ user, onPayoutRequest, isActionLoading, setIsActionLoading }: { user: UserData, onPayoutRequest: (amount: number) => Promise<void>, isActionLoading: boolean, setIsActionLoading: (loading: boolean) => void }) => {
    const totalSeriesViews = user.totalSeriesViews || 0;
    const totalLongVideoViews = user.totalLongVideoViews || 0;
    const seriesEarnings = user.seriesEarnings || 0;
    const longVideoEarnings = user.longVideoEarnings || 0;
    const totalEarnings = seriesEarnings + longVideoEarnings;

    const payoutTiers = [
        { amount: 6000 },
        { amount: 10000 },
        { amount: 50000 },
        { amount: 100000 }
    ];
    
    const handleRequest = async (amount: number) => {
        setIsActionLoading(true);
        await onPayoutRequest(amount);
        setIsActionLoading(false);
    };

    return (
        <div className="p-4 space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><BarChart /> Creator Analytics</CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                     <Card className="p-4">
                        <CardHeader className="p-0 mb-2">
                             <CardTitle className="text-base flex items-center gap-2 text-muted-foreground"><Clapperboard className="h-5 w-5"/> Series</CardTitle>
                        </CardHeader>
                        <CardContent className="p-0">
                            <p className="text-2xl font-bold">{totalSeriesViews.toLocaleString()} <span className="text-base font-normal text-muted-foreground">Total Views</span></p>
                            <p className="text-2xl font-bold text-green-500 mt-1">₹{seriesEarnings.toFixed(2)} <span className="text-base font-normal text-muted-foreground">Earnings</span></p>
                        </CardContent>
                     </Card>
                      <Card className="p-4">
                        <CardHeader className="p-0 mb-2">
                             <CardTitle className="text-base flex items-center gap-2 text-muted-foreground"><Video className="h-5 w-5"/> Long Videos</CardTitle>
                        </CardHeader>
                        <CardContent className="p-0">
                            <p className="text-2xl font-bold">{totalLongVideoViews.toLocaleString()} <span className="text-base font-normal text-muted-foreground">Total Views</span></p>
                            <p className="text-2xl font-bold text-green-500 mt-1">₹{longVideoEarnings.toFixed(2)} <span className="text-base font-normal text-muted-foreground">Earnings</span></p>
                        </CardContent>
                     </Card>
                    <div className="md:col-span-2 text-center p-4 rounded-lg bg-gradient-to-r from-primary to-accent text-primary-foreground">
                        <p className="text-sm">Total Eligible Earnings</p>
                        <p className="text-3xl font-bold">₹{totalEarnings.toFixed(2)}</p>
                    </div>
                </CardContent>
            </Card>
             <Card>
                <CardHeader>
                    <CardTitle>Request Payout</CardTitle>
                     <CardDescription>You can request a payout when your total earnings reach one of the tiers below.</CardDescription>
                </CardHeader>
                <CardContent className="grid grid-cols-2 gap-4">
                   {payoutTiers.map(tier => (
                        <Button 
                            key={tier.amount}
                            variant="outline" 
                            className="h-auto flex-col p-4"
                            disabled={isActionLoading || totalEarnings < tier.amount}
                            onClick={() => handleRequest(tier.amount)}
                        >
                            {isActionLoading ? <Loader2 className="animate-spin" /> : (
                                <>
                                    <span className="text-xl font-bold">₹{tier.amount.toLocaleString()}</span>
                                </>
                            )}
                        </Button>
                   ))}
                </CardContent>
            </Card>
        </div>
    )
}

interface DareData {
    dareTitle?: 'Dare King' | 'Dare Queen' | 'Noob Panda';
}

export default function ProfilePage() {
  const { user: currentUser, userData: currentUserData, loading: userLoading, getUser } = useUser();
  const router = useRouter();
  const paramsFromHook = useParams();
  const { toast } = useToast();

  const [profileUser, setProfileUser] = useState<UserData | null>(null);
  const [userPosts, setUserPosts] = useState<Post[]>([]);
  const [savedPosts, setSavedPosts] = useState<Post[]>([]);
  const [userProducts, setUserProducts] = useState<Product[]>([]);
  const [userHighlights, setUserHighlights] = useState<Highlight[]>([]);

  const [loadingData, setLoadingData] = useState(true);
  const [activeTab, setActiveTab] = useState('posts');
  
  const [isFollowing, setIsFollowing] = useState(false);
  const [followRequestSent, setFollowRequestSent] = useState(false);
  const [followersCount, setFollowersCount] = useState(0);
  const [followingCount, setFollowingCount] = useState(0);
  const [userDareData, setUserDareData] = useState<DareData | null>(null);


  const [listType, setListType] = useState<'followers' | 'following' | null>(null);

  const [showSuggestedUsers, setShowSuggestedUsers] = useState(false);
  const [suggestedUsers, setSuggestedUsers] = useState<UserData[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  
  const [clickCount, setClickCount] = useState(0);
  const [lastClickedTab, setLastClickedTab] = useState<string | null>(null);
  const clickTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const [vaultSettings, setVaultSettings] = useState({ clicksToOpen: 5 });

  const [isActionLoading, setIsActionLoading] = useState(false);


  const userId = paramsFromHook.userId as string;
  const isOwnProfile = currentUser?.uid === userId;
  
  useEffect(() => {
    if (isOwnProfile) {
        const settings = getVaultSettings();
        setVaultSettings(settings);
    }
  }, [isOwnProfile]);

  useEffect(() => {
    if (!userId) return;

    setLoadingData(true);
    const userRef = doc(db, "users", userId);
    const unsubUser = onSnapshot(userRef, async (docSnap) => {
      if (docSnap.exists()) {
        const userData = docSnap.data() as UserData;
        setProfileUser(userData);
        setFollowersCount(userData.followersCount || 0);
        setFollowingCount(userData.followingCount || 0);
        
        // Fetch dare data from localStorage
        const dareDataKey = `dare_data_${userId}`;
        const storedDareData = JSON.parse(localStorage.getItem(dareDataKey) || 'null');
        setUserDareData(storedDareData);
      } else {
        router.push('/explore');
      }
    });

    const postsQuery = query(collection(db, "posts"), where("authorId", "==", userId), where("isArchived", "==", false), orderBy("createdAt", "desc"), limit(30));
    const unsubPosts = onSnapshot(postsQuery, (snapshot) => {
      const postsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Post));
      setUserPosts(postsData);
      if(activeTab === 'posts' || activeTab === 'reels') setLoadingData(false);
    });

    const highlightsQuery = query(collection(db, 'users', userId, 'highlights'), orderBy('createdAt', 'desc'));
    const unsubHighlights = onSnapshot(highlightsQuery, (snapshot) => {
        const highlightsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Highlight));
        setUserHighlights(highlightsData);
    });

    return () => {
        unsubUser();
        unsubPosts();
        unsubHighlights();
    }
  }, [userId, router, activeTab]);
  
  useEffect(() => {
    if (!userId || !currentUser || isOwnProfile) {
        setIsFollowing(false);
        setFollowRequestSent(false);
        return;
    };
    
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
  
  const publicPosts = useMemo(() => userPosts.filter(p => p.type !== 'reel'), [userPosts]);
  const reels = useMemo(() => userPosts.filter(p => p.type === 'reel'), [userPosts]);
  const postsCount = publicPosts.length;
  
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
    if (!profileUser || !isFollowing) return;
    router.push(`/chat/${profileUser.uid}`);
  };
  
  const handleTabClick = (tabValue: string) => {
    if (!isOwnProfile) return;

    if (clickTimeoutRef.current) {
        clearTimeout(clickTimeoutRef.current);
    }

    if (lastClickedTab === tabValue) {
        const newCount = clickCount + 1;
        setClickCount(newCount);
        if (newCount === vaultSettings.clicksToOpen) {
            setClickCount(0);
            setLastClickedTab(null);
            router.push('/vault');
            return;
        }
    } else {
        setClickCount(1);
    }
    
    setLastClickedTab(tabValue);
    clickTimeoutRef.current = setTimeout(() => {
        setClickCount(0);
        setLastClickedTab(null);
    }, 1000); // Reset after 1 second
  };

  const handleToggleSuggestedUsers = async () => {
    const newShowState = !showSuggestedUsers;
    setShowSuggestedUsers(newShowState);

    if (newShowState && suggestedUsers.length === 0) {
      setLoadingSuggestions(true);
      const users = await getNewUsers(currentUser?.uid || '');
      setSuggestedUsers(users);
      setLoadingSuggestions(false);
    }
  };

  const handleAdminAction = async (action: 'owner' | 'verified' | 'premium', plan?: number) => {
      if (!currentUserData?.isOwner || !profileUser) return;
      
      let promise;
      let status;
      let type;
      
      switch(action) {
          case 'owner':
              promise = toggleOwnerStatus(currentUser.uid, profileUser.uid);
              status = profileUser.isOwner ? 'revoked' : 'granted';
              type = 'Golden Tick';
              break;
          case 'verified':
              promise = toggleVerifiedStatus(currentUser.uid, profileUser.uid);
              status = profileUser.isVerified ? 'revoked' : 'granted';
              type = 'Blue Tick';
              break;
          case 'premium':
              promise = togglePremiumStatus(currentUser.uid, profileUser.uid, plan);
              status = profileUser.isPremium ? 'revoked' : 'granted';
              type = 'Premium Badge';
              break;
      }

      try {
          await promise;
          toast({
              title: 'Success!',
              description: `${type} for @${profileUser.username} has been ${status}.`,
          });
      } catch (error: any) {
          console.error(`Error toggling ${action} status:`, error);
          toast({
              title: 'Action Failed',
              description: error.message || 'Could not update user status.',
              variant: 'destructive',
          });
      }
  };
  
  const handlePayoutRequest = async (amount: number) => {
        if (!currentUser) return;

        try {
            await requestPayout(currentUser.uid, amount);
            const adminUser = await getUserByUsername('ruroworld');
            if (adminUser) {
                const chatId = [currentUser.uid, adminUser.uid].sort().join('_');
                
                await sendMessage({
                    chatId,
                    senderId: currentUser.uid,
                    receiverId: adminUser.uid,
                    text: `Namaste, I am requesting a payout of ₹${amount}.`
                });

                await sendMessage({
                    chatId,
                    senderId: 'system',
                    text: `Request received. Please wait 48 hours. Our team will review your account and process the payment.`,
                    isSystemMessage: true
                });

                toast({ title: 'Payout Request Sent!', description: 'Your request has been sent to the admin. Check your chat for confirmation.' });
                router.push(`/chat/${adminUser.uid}`);
            } else {
                toast({ title: 'Admin not found', variant: 'destructive' });
            }
        } catch (error: any) {
            console.error("Payout request failed:", error);
            toast({ title: 'Payout Request Failed', description: error.message, variant: 'destructive' });
        }
    };

    const handleTabChange = (tab: string) => {
        setActiveTab(tab);
    };

    const TabContent = () => {
        const getTabContent = async () => {
            if (loadingData) return <PostGridSkeleton />;
            
            switch(activeTab) {
                case 'posts':
                    return publicPosts.length > 0 ? <PostGrid items={publicPosts} type="post" pinnedPostId={profileUser?.pinnedPostId} /> : <p className="text-center p-8 text-muted-foreground">No posts yet.</p>;
                case 'reels':
                    return reels.length > 0 ? <PostGrid items={reels} type="reel" /> : <p className="text-center p-8 text-muted-foreground">No reels yet.</p>;
                case 'shop':
                     if (isOwnProfile && !profileUser?.isSeller) {
                        return <p className="text-center p-8 text-muted-foreground">Become a seller to list products.</p>;
                    }
                    if (userProducts.length === 0 && !loadingData) {
                         return <p className="text-center p-8 text-muted-foreground">No products listed yet.</p>;
                    }
                    return <ProductGrid products={userProducts} />;
                case 'saved':
                    if (savedPosts.length === 0) {
                        return <p className="text-center p-8 text-muted-foreground">You haven't saved any posts yet.</p>;
                    }
                    return <PostGrid items={savedPosts} />;
                case 'analytics':
                    return <AnalyticsTab user={profileUser!} onPayoutRequest={handlePayoutRequest} isActionLoading={isActionLoading} setIsActionLoading={setIsActionLoading} />;
                default:
                    return <PostGridSkeleton />;
            }
        }
        
        const [content, setContent] = useState<React.ReactNode>(<PostGridSkeleton />);
        
        useEffect(() => {
            const loadContent = async () => {
                 if (activeTab === 'shop' && userProducts.length === 0) {
                    const productsQuery = query(collection(db, "products"), where("sellerId", "==", userId));
                    const snapshot = await getDocs(productsQuery);
                    const productsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Product));
                    setUserProducts(productsData);
                } else if (activeTab === 'saved' && isOwnProfile && currentUser && savedPosts.length === 0) {
                     const saved = await getSavedPosts(currentUser.uid);
                     setSavedPosts(saved);
                }
                
                const tabContent = await getTabContent();
                setContent(tabContent);
            }
            loadContent();
        }, [activeTab, loadingData, userPosts, userProducts, savedPosts, profileUser]);

        return content;
    }


  if (userLoading || !profileUser || !profileUser.username) {
    return (
        <main className="container mx-auto max-w-4xl p-4">
            <Card className="glass-card border-none shadow-lg overflow-hidden">
                 <CardContent className="p-4">
                    <header className="flex flex-col sm:flex-row items-center gap-4 sm:gap-8">
                        <Skeleton className="w-20 h-20 sm:w-28 sm:h-28 rounded-full" />
                        <div className="space-y-3 sm:space-y-4 text-center sm:text-left w-full">
                            <Skeleton className="h-8 w-1/2 mx-auto sm:mx-0" />
                            <div className="flex items-center gap-3 sm:gap-8 justify-center sm:justify-start">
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

  const TABS_CONFIG = [
    { value: "posts", icon: Grid3x3, label: "Posts" },
    { value: "reels", icon: VideoIcon, label: "Reels" },
    { value: "analytics", icon: BarChart, label: "Analytics", condition: isOwnProfile && profileUser.isCreator },
    { value: "shop", icon: Store, label: "Shop", condition: (isOwnProfile && profileUser.isSeller) || (!isOwnProfile && userProducts.length > 0) },
    { value: "saved", icon: Bookmark, label: "Saved", condition: isOwnProfile },
  ];
  
  const TABS = TABS_CONFIG.filter(tab => tab.condition !== false);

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
  
  const showOwnerActions = currentUserData?.isOwner && !isOwnProfile;

  const renderDareTitle = () => {
    if (!userDareData?.dareTitle) return null;
    if (userDareData.dareTitle === 'Noob Panda') {
        return <span title="Noob Panda" className="text-2xl">🐼</span>;
    }
    if (userDareData.dareTitle === 'Dare King' || userDareData.dareTitle === 'Dare Queen') {
        return <span title={userDareData.dareTitle} className="text-2xl">👑</span>;
    }
    return null;
  }

  return (
    <>
    <main className="container mx-auto max-w-4xl p-4">
      <Card className="glass-card border-none shadow-lg overflow-hidden">
        <CardContent className="p-0">
          <div className="p-4 flex flex-col items-center">
             <Dialog>
                <DialogTrigger asChild>
                    <div className="relative">
                        <Avatar className="w-20 h-20 sm:w-28 sm:h-28 border-4 border-primary shadow-lg cursor-pointer">
                            <AvatarImage src={profileUser.photoURL || undefined} alt={profileUser.username} data-ai-hint="portrait person" />
                            <AvatarFallback>{profileUser.username.charAt(0).toUpperCase()}</AvatarFallback>
                        </Avatar>
                        {renderDareTitle() && (
                            <div className="absolute -top-2 -right-2 bg-background p-1 rounded-full shadow-lg">
                                {renderDareTitle()}
                            </div>
                        )}
                    </div>
                </DialogTrigger>
                <DialogContent className="p-0 max-w-md">
                   <DialogHeader className="sr-only">
                      <DialogTitle>Profile picture of {profileUser.username}</DialogTitle>
                   </DialogHeader>
                   {profileUser.photoURL && <Image src={profileUser.photoURL} alt="Profile picture" width={500} height={500} className="rounded-lg w-full h-auto" />}
                </DialogContent>
            </Dialog>

             <h1 className="text-xl sm:text-2xl font-light mt-4 flex items-center gap-2">
                <span>@{profileUser.username}</span>
                <VerifiedTick user={profileUser} />
                {profileUser.isPrivate && <Lock className="h-4 w-4 text-muted-foreground" />}
              </h1>
              {userDareData?.dareTitle && userDareData.dareTitle !== 'Noob Panda' && (
                <div className="mt-1 text-sm font-bold text-yellow-500 flex items-center gap-1">
                   <Award className="h-4 w-4" /> {userDareData.dareTitle}
                </div>
              )}

            <div className="flex items-center gap-3 justify-center text-sm my-4">
                <div><span className="font-bold">{canViewProfile ? postsCount : 0}</span> posts</div>
                <div className="cursor-pointer" onClick={() => canViewProfile && setListType('followers')}><span className="font-bold">{canViewProfile ? followersCount : 0}</span> followers</div>
                <div className="cursor-pointer" onClick={() => canViewProfile && setListType('following')}><span className="font-bold">{canViewProfile ? followingCount : 0}</span> following</div>
            </div>

            <div className="text-center">
                <p className="font-bold text-sm">{profileUser.displayName}</p>
                <p className="text-muted-foreground text-xs">{profileUser.bio || 'No bio yet.'}</p>
            </div>
            
            <div className="flex flex-wrap items-center gap-2 mt-4">
                {isOwnProfile ? (
                    <>
                        <Button variant="secondary" size="sm" asChild>
                            <Link href="/profile/edit">Edit Profile</Link>
                        </Button>
                        <Button variant="ghost" size="icon" className="w-8 h-8" asChild>
                            <Link href="/settings"><Settings className="h-5 w-5"/></Link>
                        </Button>
                    </>
                ) : (
                    <>
                        {getFollowButton()}
                        {isFollowing && <Button variant="outline" size="sm" onClick={handleMessage}><MessageCircle className="mr-2 h-4 w-4"/>Message</Button>}
                    </>
                )}
                <Button variant="ghost" size="icon" className="w-8 h-8" onClick={handleToggleSuggestedUsers}><UserPlus className="h-5 w-5" /></Button>
                 {showOwnerActions && (
                     <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                           <Button variant="outline" size="icon" className="w-8 h-8">
                                <ShieldAlert className="h-5 w-5 text-destructive"/>
                            </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent>
                            <DropdownMenuItem onClick={() => handleAdminAction('owner')}>
                                <GoldenTickRevokeIcon className="text-yellow-500" />
                                <span>{profileUser.isOwner ? 'Revoke Golden Tick' : 'Grant Golden Tick'}</span>
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleAdminAction('verified')}>
                                <CheckCircle className="mr-2 h-4 w-4 text-sky-500"/>
                                <span>{profileUser.isVerified ? 'Revoke Blue Tick' : 'Grant Blue Tick'}</span>
                            </DropdownMenuItem>
                            <DropdownMenuSub>
                                <DropdownMenuSubTrigger>
                                    <Star className="mr-2 h-4 w-4 text-pink-500"/>
                                    <span>Premium Status</span>
                                </DropdownMenuSubTrigger>
                                <DropdownMenuSubContent>
                                    <DropdownMenuItem onClick={() => handleAdminAction('premium', 28)}>Grant 1 Month</DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => handleAdminAction('premium', 150)}>Grant 5 Months</DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => handleAdminAction('premium', 365)}>Grant 12 Months</DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                     <DropdownMenuItem onClick={() => handleAdminAction('premium')} className="text-destructive">
                                        Revoke Premium
                                    </DropdownMenuItem>
                                </DropdownMenuSubContent>
                            </DropdownMenuSub>
                        </DropdownMenuContent>
                    </DropdownMenu>
                 )}
            </div>
          </div>
          
            {showSuggestedUsers && (
              <div className="border-t py-4">
                  <h3 className="font-bold text-sm px-4 mb-2">Suggested for you</h3>
                  {loadingSuggestions ? (
                    <SuggestedUsersSkeleton />
                  ) : (
                    <ScrollArea>
                      <div className="flex space-x-4 pb-4 px-4">
                        {suggestedUsers.map(user => (
                           <div key={user.uid} className="w-24 flex-shrink-0">
                                <Link href={`/profile/${user.uid}`} className="flex flex-col items-center text-center gap-2">
                                  <Avatar className="h-16 w-16">
                                      <AvatarImage src={user.photoURL || undefined} alt={user.username} />
                                      <AvatarFallback>{user.username.charAt(0).toUpperCase()}</AvatarFallback>
                                  </Avatar>
                                  <span className="text-xs font-semibold truncate w-full">{user.username}</span>
                                </Link>
                           </div>
                        ))}
                      </div>
                       <ScrollBar orientation="horizontal" />
                    </ScrollArea>
                  )}
              </div>
            )}
            
            <HighlightsSection highlights={userHighlights} isOwnProfile={isOwnProfile} />

            {canViewProfile ? (
              <Tabs defaultValue="posts" value={activeTab} onValueChange={handleTabChange} className="w-full">
                <TabsList className="grid w-full bg-transparent border-t border-b rounded-none h-12 sm:h-14" style={{ gridTemplateColumns: `repeat(${TABS.length}, 1fr)` }}>
                  {TABS.map((tab) => (
                    <TabsTrigger 
                        key={tab.value} 
                        value={tab.value} 
                        className="h-full text-xs sm:text-sm" 
                        onClick={() => handleTabClick(tab.value)}
                    >
                      <tab.icon className="sm:mr-2 h-5 w-5"/> 
                      <span className="hidden sm:inline">{tab.label}</span>
                    </TabsTrigger>
                  ))}
                </TabsList>
                 <TabsContent value={activeTab} className="p-0.5 sm:p-1 min-h-[200px]">
                    <TabContent/>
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
    
    {listType && canViewProfile && (
        <UserListDialog
            userId={userId}
            type={listType}
            onClose={() => setListType(null)}
        />
    )}
    </>
  );
}
