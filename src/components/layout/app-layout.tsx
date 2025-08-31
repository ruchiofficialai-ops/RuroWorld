

"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Compass, Home, PlusSquare, Sparkles, User, Video, UserCheck, UserX, Heart, MessageCircle, UserPlus, Download } from "lucide-react";
import React, { useState, useEffect, useRef } from "react";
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
import { collection, onSnapshot, doc, query, orderBy, where, getDoc } from "firebase/firestore";
import type { UserData, FollowRequest, AppNotification } from "@/types";
import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar";
import { acceptFollowRequest, declineFollowRequest } from "@/lib/firebase-actions";
import { useToast } from "@/hooks/use-toast";
import { formatDistanceToNow } from "date-fns";
import { TermsOfServiceDialog } from "../terms-of-service-dialog";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";
import { useIsMobile } from "@/hooks/use-mobile";

const navItems = [
  { href: "/", icon: Home, label: "Home" },
  { href: "/explore", icon: Compass, label: "Explore" },
  { href: "/generate", icon: Sparkles, label: "Generate" },
  { href: "/create", icon: PlusSquare, label: "Create" },
  { href: "/reels", icon: Video, label: "Reels" },
  { href: "/profile", icon: User, label: "Profile" },
];

const BottomNavBar = () => {
  const pathname = usePathname();
  const { user } = useUser();
  const router = useRouter();

  const handleLogoClick = () => {
    // This is a placeholder for the secret AI friend navigation.
    // The actual logic is on the home page header logo.
    // We can add a similar feature here if needed, but for now it does nothing.
  };

  const finalNavItems = navItems.map(item => {
      if (item.href === "/profile") {
          return { ...item, href: user ? `/profile/${user.uid}` : '/login' };
      }
      return item;
  });

  const isActive = (href: string) => {
    if (href === "/create" || href === "/reels") return pathname.startsWith(href);
    if (href === "/") return pathname === "/";
    if (href === "/explore") return pathname === "/explore";
    // Check for profile page specifically
    if (href.startsWith('/profile/')) return pathname.startsWith('/profile/');
    return pathname.startsWith(href) && href !== "/";
  }

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-20 border-t bg-background/95 backdrop-blur-sm md:hidden">
      <div className="grid h-16 items-center" style={{ gridTemplateColumns: `repeat(${finalNavItems.length}, 1fr)` }}>
        {finalNavItems.map((item) => (
          <Link 
            href={item.href} 
            key={item.label} 
            className="flex flex-col items-center justify-center gap-1 text-muted-foreground w-full flex-1"
          >
            <item.icon className={cn("h-7 w-7 transition-colors icon-hover-effect", isActive(item.href) ? 'text-primary' : 'text-white')} />
          </Link>
        ))}
      </div>
    </nav>
  );
};

const FollowRequestItem = ({ request, onAction }: { request: FollowRequest, onAction: () => void }) => {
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
            <Link href={`/profile/${request.fromUser.uid}`} className="flex-shrink-0">
                <Avatar>
                    <AvatarImage src={request.fromUser.photoURL || undefined} alt={request.fromUser.username} />
                    <AvatarFallback>{request.fromUser.username.charAt(0).toUpperCase()}</AvatarFallback>
                </Avatar>
            </Link>
            <div className="flex-1">
                <p className="text-sm">
                    <Link href={`/profile/${request.fromUser.uid}`} className="font-bold hover:underline">{request.fromUser.username}</Link> wants to follow you.
                </p>
            </div>
            <div className="flex gap-2">
                <Button size="sm" onClick={handleAccept}><UserCheck className="h-4 w-4" /></Button>
                <Button size="sm" variant="outline" onClick={handleDecline}><UserX className="h-4 w-4" /></Button>
            </div>
        </div>
    )
}

const GeneralNotificationItem = ({ notification, onNotificationClick }: { notification: AppNotification, onNotificationClick: (notif: AppNotification) => void }) => {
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
};


export const NotificationsPanel = () => {
    const { user, getUser } = useUser();
    const router = useRouter();
    const [requests, setRequests] = useState<FollowRequest[]>([]);
    const [notifications, setNotifications] = useState<AppNotification[]>([]);
    const [open, setOpen] = useState(false);
    
    const allNotifications = [...requests, ...notifications].sort((a,b) => b.createdAt.toMillis() - a.createdAt.toMillis());
    const unreadCount = allNotifications.length;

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
        }));

        const notifsRef = query(collection(db, `users/${user.uid}/notifications`), orderBy('createdAt', 'desc'));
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
        }));

        return () => {
            unsubRequests();
            unsubNotifs();
        }
    }, [user, getUser]);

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
    
    return (
        <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="relative">
                    <Bell className="h-6 w-6 icon-hover-effect" />
                    {unreadCount > 0 && (
                        <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-primary text-xs flex items-center justify-center text-primary-foreground">
                            {unreadCount}
                        </span>
                    )}
                    <span className="sr-only">Notifications</span>
                </Button>
            </SheetTrigger>
            <SheetContent className="glass-card">
                <SheetHeader>
                    <SheetTitle>Notifications</SheetTitle>
                </SheetHeader>
                <div className="py-4 space-y-4">
                    {allNotifications.length > 0 ? (
                        allNotifications.map(item => {
                            if (item.type === 'follow_request') {
                                return <FollowRequestItem key={item.id} request={item as FollowRequest} onAction={handleAction} />;
                            }
                            return <GeneralNotificationItem key={item.id} notification={item as AppNotification} onNotificationClick={handleNotificationClick} />;
                        })
                    ) : (
                        <p className="text-center text-muted-foreground">No new notifications.</p>
                    )}
                </div>
            </SheetContent>
        </Sheet>
    )
}

export function AppLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { user, userData, loading } = useUser();
  const [showTerms, setShowTerms] = useState(false);
  const isMobile = useIsMobile();
  
  const finalNavItems = navItems.map(item => {
      if (item.href === "/profile") {
          return { ...item, href: user ? `/profile/${user.uid}` : '/login' };
      }
      return item;
  });

  useEffect(() => {
    if (!loading && user && userData && userData.username && !userData.hasAcceptedTerms) {
        setShowTerms(true);
    }
  }, [loading, user, userData]);

  const isActive = (href: string) => {
    if (href === "/create" || href === "/reels") return pathname.startsWith(href);
    if (href === "/") return pathname === "/";
    if (href.startsWith('/profile/')) return pathname.startsWith('/profile/');
    return pathname.startsWith(href) && href !== "/";
  }

  const noLayoutPages = ['/login', '/choose-username', '/ai-friend'];
  if (noLayoutPages.includes(pathname) || pathname.startsWith('/reels') || pathname.startsWith('/chat/')) {
    return <>{children}</>;
  }
  
  // This prevents a flash of the layout on server render for pages that shouldn't have it.
  if (isMobile === undefined) {
    return null;
  }

  return (
    <SidebarProvider>
      <div className="flex">
        <Sidebar className="hidden md:block border-r">
          <SidebarHeader className="p-4 flex items-center justify-between">
            <Logo />
          </SidebarHeader>
          <SidebarContent>
            <SidebarMenu>
              {finalNavItems.map((item) => (
                <SidebarMenuItem key={item.label}>
                  <Button
                    asChild
                    variant={isActive(item.href) ? "secondary" : "ghost"}
                    className="w-full justify-start"
                    size="lg"
                  >
                    <Link href={item.href}>
                      <item.icon className="mr-3 h-5 w-5 icon-hover-effect" />
                      {item.label}
                    </Link>
                  </Button>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarContent>
        </Sidebar>
        <main className="flex-1 pb-16 md:pb-0">
          {showTerms && <TermsOfServiceDialog onAccept={() => setShowTerms(false)} />}
          {children}
        </main>
        <BottomNavBar />
      </div>
    </SidebarProvider>
  );
}
