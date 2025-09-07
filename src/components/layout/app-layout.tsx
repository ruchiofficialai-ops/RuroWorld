

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Compass, Home, PlusSquare, Store, User, Video, UserCheck, UserX, Heart, MessageCircle, UserPlus, Download, AppWindow, Trophy, Clapperboard, Send, MessageSquare as ShayariIcon, Film, LifeBuoy } from "lucide-react";
import React, { useState, useEffect, useRef, memo } from "react";
import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarMenu,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { Logo } from "@/components/logo";
import { Button } from "../ui/button";
import { useUser } from "@/hooks/use-user";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { db } from "@/lib/firebase";
import { collection, onSnapshot, doc, query, orderBy, where, getDoc, limit } from "firebase/firestore";
import type { UserData, FollowRequest, AppNotification } from "@/types";
import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar";
import { acceptFollowRequest, declineFollowRequest, markNotificationsAsRead } from "@/lib/firebase-actions";
import { useToast } from "@/hooks/use-toast";
import { formatDistanceToNow } from "date-fns";
import { TermsOfServiceDialog } from "../terms-of-service-dialog";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { useIsMobile } from "@/hooks/use-mobile";
import { ScrollArea } from "../ui/scroll-area";

const navItems = [
  { href: "/", icon: Home, label: "Home" },
  { href: "/explore", icon: Compass, label: "Explore" },
  { href: "/create", icon: PlusSquare, label: "Add" },
  { href: "/shayari", icon: ShayariIcon, label: "Shayari" },
  { href: "/reels", icon: Clapperboard, label: "Reels" },
  { href: "/profile", icon: User, label: "Profile" },
];

const BottomNavBar = memo(() => {
  const pathname = usePathname();
  const { user } = useUser();
  const router = useRouter();

  const [clickCounts, setClickCounts] = useState<{ [key: string]: number }>({});
  const clickTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const finalNavItems = navItems.map(item => {
      if (item.href === "/profile") {
          return { ...item, href: user ? `/profile/${user.uid}` : '/login' };
      }
      return item;
  });
  
  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    if (href.startsWith('/profile')) return pathname.startsWith('/profile');
    if (href.startsWith('/watch')) return pathname.startsWith('/watch');
    if (href.startsWith('/series')) return pathname.startsWith('/series');
    if (href.startsWith('/shayari')) return pathname.startsWith('/shayari');
    if (href.startsWith('/emergency')) return pathname.startsWith('/emergency');
    if (href.startsWith('/local-services')) return pathname.startsWith('/local-services');
    return pathname.startsWith(href);
  }

  const handleIconClick = (e: React.MouseEvent, itemLabel: string) => {
      e.preventDefault();

      const newCounts = { ...clickCounts, [itemLabel]: (clickCounts[itemLabel] || 0) + 1 };
      setClickCounts(newCounts);

      if (clickTimeoutRef.current) {
          clearTimeout(clickTimeoutRef.current);
      }

      if (newCounts[itemLabel] >= 5) {
          router.push('/prank');
          setClickCounts({});
      } else {
          router.push(finalNavItems.find(item => item.label === itemLabel)!.href);
          clickTimeoutRef.current = setTimeout(() => {
              setClickCounts({});
          }, 1500); // Reset after 1.5 seconds if not clicked 5 times
      }
  };
  
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-20 border-t bg-background/80 backdrop-blur-sm md:hidden shadow-[0_-2px_10px_rgba(0,0,0,0.05)]">
      <div className="grid h-16 items-center" style={{ gridTemplateColumns: `repeat(${finalNavItems.length}, 1fr)` }}>
        {finalNavItems.map((item) => (
          <div 
            key={item.label} 
            onClick={(e) => handleIconClick(e, item.label)}
            className="flex flex-col items-center justify-center gap-1 text-muted-foreground w-full flex-1 cursor-pointer"
          >
            <item.icon className={cn("h-6 w-6 transition-colors", isActive(item.href) ? 'text-primary' : 'text-foreground/70')} />
          </div>
        ))}
      </div>
    </nav>
  );
});
BottomNavBar.displayName = 'BottomNavBar';


const FollowRequestItem = memo(({ request, onAction }: { request: FollowRequest, onAction: () => void }) => {
    const { user: currentUser } = useUser();
    const { toast } = useToast();

    const handleAccept = async () => {
        if (!currentUser || !request.fromUser) return;
        await acceptFollowRequest(currentUser.uid, request.fromUser.uid);
        toast({ title: "Follow request accepted." });
        onAction();
    }

    const handleDecline = async () => {
        if (!currentUser || !request.fromUser) return;
        await declineFollowRequest(currentUser.uid, request.fromUser.uid);
        toast({ title: "Follow request declined." });
        onAction();
    }

    if (!request.fromUser) return null;

    return (
        <div className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted">
            <Link href={`/profile/${request.fromUser.uid}`} className="flex-shrink-0" prefetch={true}>
                <Avatar>
                    <AvatarImage src={request.fromUser.photoURL || undefined} alt={request.fromUser.username} />
                    <AvatarFallback>{request.fromUser.username.charAt(0).toUpperCase()}</AvatarFallback>
                </Avatar>
            </Link>
            <div className="flex-1">
                <p className="text-sm">
                    <Link href={`/profile/${request.fromUser.uid}`} className="font-bold hover:underline" prefetch={true}>{request.fromUser.username}</Link> wants to follow you.
                </p>
            </div>
            <div className="flex gap-2">
                <Button size="sm" onClick={handleAccept}><UserCheck className="h-4 w-4" /></Button>
                <Button size="sm" variant="outline" onClick={handleDecline}><UserX className="h-4 w-4" /></Button>
            </div>
        </div>
    )
});
FollowRequestItem.displayName = 'FollowRequestItem';

const GeneralNotificationItem = memo(({ notification, onNotificationClick }: { notification: AppNotification, onNotificationClick: (notif: AppNotification) => void }) => {
    let Icon = Heart;
    let message = '';
    let iconClass = '';

    switch (notification.type) {
        case 'like':
            Icon = Heart;
            message = 'liked your post.';
            iconClass = 'text-red-500';
            break;
        case 'comment':
            Icon = MessageCircle;
            message = 'commented on your post.';
            iconClass = 'text-sky-500';
            break;
        case 'follow':
            Icon = UserPlus;
            message = 'started following you.';
            iconClass = 'text-primary';
            break;
        case 'follow_accepted':
            Icon = UserCheck;
            message = 'accepted your follow request.';
            iconClass = 'text-green-500';
            break;
        case 'message':
            Icon = MessageCircle;
            message = 'sent you a new message.';
            iconClass = 'text-blue-500';
            break;
        default:
            return null;
    }

    const timeAgo = notification.createdAt ? formatDistanceToNow(notification.createdAt.toDate(), { addSuffix: true }) : '';

    return (
      <div className="flex items-start gap-3 p-2 rounded-lg hover:bg-muted cursor-pointer" onClick={() => onNotificationClick(notification)}>
        <Icon className={`h-5 w-5 mt-2 flex-shrink-0 ${iconClass}`} />
        <div className="flex-1">
          <p className="text-sm">
            <span className="font-bold">{notification.fromUser?.username || 'Someone'}</span>
            {' '}{message}
          </p>
          <p className="text-xs text-muted-foreground">{timeAgo}</p>
        </div>
         {notification.fromUser?.photoURL && (
            <Avatar className="h-10 w-10">
                <AvatarImage src={notification.fromUser?.photoURL || undefined} />
                <AvatarFallback>{notification.fromUser?.username.charAt(0).toUpperCase()}</AvatarFallback>
            </Avatar>
         )}
      </div>
    );
});
GeneralNotificationItem.displayName = 'GeneralNotificationItem';


export const NotificationsPanel = () => {
    const { user, getUser } = useUser();
    const router = useRouter();
    const [requests, setRequests] = useState<FollowRequest[]>([]);
    const [notifications, setNotifications] = useState<AppNotification[]>([]);
    const [open, setOpen] = useState(false);
    
    const unreadCount = notifications.filter(n => !n.read).length + requests.length;

    useEffect(() => {
        if (!user) return;
        
        const requestsRef = collection(db, `users/${user.uid}/followRequests`);
        const unsubRequests = onSnapshot(requestsRef, async (snapshot) => {
            const newRequests: FollowRequest[] = await Promise.all(snapshot.docs.map(async (docSnap) => {
                const fromUser = await getUser(docSnap.id);
                return { 
                    id: docSnap.id,
                    type: 'follow_request',
                    fromUser: fromUser || undefined,
                    createdAt: (docSnap.data().timestamp)
                };
            }));
            setRequests(newRequests.filter(r => r.fromUser));
        });

        const notifsRef = query(collection(db, `users/${user.uid}/notifications`), orderBy('createdAt', 'desc'), limit(30));
        const unsubNotifs = onSnapshot(notifsRef, async (snapshot) => {
            const newNotifs: AppNotification[] = await Promise.all(snapshot.docs.map(async (docSnap) => {
                const data = docSnap.data();
                const fromUser = await getUser(data.fromUserId);
                return {
                    id: docSnap.id,
                    ...data,
                    fromUser: fromUser || undefined,
                } as AppNotification
            }));
            setNotifications(newNotifs.filter(n => n.fromUser));
        });

        return () => {
            unsubRequests();
            unsubNotifs();
        }
    }, [user, getUser]);
    
     useEffect(() => {
        if (open && user) {
            markNotificationsAsRead(user.uid);
        }
    }, [open, user]);

    const handleAction = () => {
        // onSnapshot will handle the UI update
    }

    const handleNotificationClick = (notif: AppNotification) => {
        setOpen(false); // Close panel
        if (notif.type === 'message' && notif.chatId) {
            const otherUserId = notif.chatId.replace(user!.uid, '').replace('_', '');
            router.push(`/chat/${otherUserId}`);
        } else if ((notif.type === 'like' || notif.type === 'comment') && notif.postId) {
            const postType = notif.post?.type;
            if (postType === 'long-video') {
                router.push(`/watch/${notif.postId}`);
            } else if (postType === 'reel') {
                 router.push('/reels');
            }
            else {
                router.push(`/post/${notif.postId}`);
            }
        } else if ((notif.type === 'follow' || notif.type === 'follow_accepted') && notif.fromUser) {
            router.push(`/profile/${notif.fromUser.uid}`);
        }
    }
    
    const allNotifications = [...requests, ...notifications].sort((a,b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0));

    return (
        <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="relative">
                    <Bell className="h-6 w-6" />
                    {unreadCount > 0 && (
                        <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-primary text-xs flex items-center justify-center text-primary-foreground">
                            {unreadCount}
                        </span>
                    )}
                    <span className="sr-only">Notifications</span>
                </Button>
            </SheetTrigger>
            <SheetContent className="glass-card flex flex-col">
                <SheetHeader>
                    <SheetTitle>Notifications</SheetTitle>
                </SheetHeader>
                <ScrollArea className="flex-1 -mr-6 pr-6">
                    <div className="py-4 space-y-4">
                        {allNotifications.length > 0 ? (
                            allNotifications.map(item => {
                                if (item.type === 'follow_request') {
                                    return <FollowRequestItem key={item.id} request={item as FollowRequest} onAction={handleAction} />;
                                }
                                return <GeneralNotificationItem key={item.id} notification={item as AppNotification} onNotificationClick={handleNotificationClick} />;
                            })
                        ) : (
                            <p className="text-center text-muted-foreground pt-10">No new notifications.</p>
                        )}
                    </div>
                </ScrollArea>
            </SheetContent>
        </Sheet>
    )
}

export function AppLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, userData, loading } = useUser();
  const [showTerms, setShowTerms] = useState(false);
  const isMobile = useIsMobile();
  const router = useRouter();
  
  useEffect(() => {
    if (!loading && user && userData && userData.username && !userData.hasAcceptedTerms) {
        setShowTerms(true);
    }
  }, [loading, user, userData]);

  useEffect(() => {
    const handleOnlineStatus = () => {
        if (typeof window !== 'undefined' && !navigator.onLine && pathname !== '/downloads') {
            router.push('/downloads');
        }
    };
    
    // Initial check
    handleOnlineStatus();

    window.addEventListener('offline', handleOnlineStatus);
    window.addEventListener('online', () => {
        // Optional: Redirect back home or refresh when connection is restored
        if(pathname === '/downloads') {
             router.push('/');
        }
    });

    return () => {
        window.removeEventListener('offline', handleOnlineStatus);
        window.removeEventListener('online', () => {
             if(pathname === '/downloads') {
                 router.push('/');
            }
        });
    };
  }, [pathname, router]);
  
  const noLayoutPages = ['/login', '/choose-username', '/ai-friend', '/prank', '/love-meter', '/secret-dare', '/local-services', '/emergency'];
  if (noLayoutPages.includes(pathname) || pathname.startsWith('/reels') || pathname.startsWith('/chat/') || pathname.startsWith('/create/story')) {
    return <>{children}</>;
  }
  
  if (isMobile === undefined) {
    return null;
  }
  
  const mainContent = (
    <main className="flex-1 md:pb-0">
        {showTerms && <TermsOfServiceDialog onAccept={() => setShowTerms(false)} />}
        {children}
    </main>
  );

  if (isMobile) {
    return (
        <div className="pb-16">
            {mainContent}
            <BottomNavBar />
        </div>
    )
  }

  return (
    <div className="flex">
        {mainContent}
    </div>
  );
}
