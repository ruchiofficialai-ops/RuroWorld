
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, Compass, Home, PlusSquare, Sparkles, User, Video, UserCheck, UserX } from "lucide-react";
import React, { useState, useEffect } from "react";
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
import { collection, onSnapshot, doc } from "firebase/firestore";
import type { UserData } from "@/types";
import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar";
import { acceptFollowRequest, declineFollowRequest } from "@/lib/firebase-actions";
import { useToast } from "@/hooks/use-toast";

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
  
  const finalNavItems = navItems.map(item => {
      if (item.href === "/profile") {
          return { ...item, href: user ? `/profile/${user.uid}` : '/login' };
      }
      return item;
  });

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-20 border-t bg-background/95 backdrop-blur-sm md:hidden">
      <div className="flex justify-around h-16 items-center">
        {finalNavItems.map((item) => (
          <Link 
            href={item.href} 
            key={item.label} 
            className="flex flex-col items-center justify-center gap-1 text-muted-foreground w-full flex-1"
          >
            <item.icon className={`h-6 w-6 transition-colors ${pathname.startsWith(item.href) && item.href !== "/" || pathname === item.href ? 'text-primary' : 'text-muted-foreground'}`} />
            <span className={`text-xs font-medium transition-colors ${pathname.startsWith(item.href) && item.href !== "/" || pathname === item.href ? 'text-primary' : 'text-muted-foreground'}`}>{item.label}</span>
          </Link>
        ))}
      </div>
    </nav>
  );
};

const NotificationItem = ({ request, onAction }: { request: { id: string, data: UserData }, onAction: () => void }) => {
    const { user: currentUser } = useUser();
    const { toast } = useToast();

    const handleAccept = async () => {
        if (!currentUser) return;
        await acceptFollowRequest(currentUser.uid, request.id);
        toast({ title: "Follow request accepted." });
        onAction();
    }

    const handleDecline = async () => {
        if (!currentUser) return;
        await declineFollowRequest(currentUser.uid, request.id);
        toast({ title: "Follow request declined." });
        onAction();
    }

    return (
        <div className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted">
            <Avatar>
                <AvatarImage src={request.data.photoURL || undefined} alt={request.data.username} />
                <AvatarFallback>{request.data.username.charAt(0).toUpperCase()}</AvatarFallback>
            </Avatar>
            <div className="flex-1">
                <p className="text-sm">
                    <span className="font-bold">{request.data.username}</span> wants to follow you.
                </p>
            </div>
            <div className="flex gap-2">
                <Button size="sm" onClick={handleAccept}><UserCheck className="h-4 w-4" /></Button>
                <Button size="sm" variant="outline" onClick={handleDecline}><UserX className="h-4 w-4" /></Button>
            </div>
        </div>
    )
}

const NotificationsPanel = () => {
    const { user } = useUser();
    const [requests, setRequests] = useState<{ id: string, data: UserData }[]>([]);
    const [open, setOpen] = useState(false);

    useEffect(() => {
        if (!user) return;
        const requestsRef = collection(db, `users/${user.uid}/followRequests`);
        const unsub = onSnapshot(requestsRef, async (snapshot) => {
            const newRequests: { id: string, data: UserData }[] = [];
            for (const docSnap of snapshot.docs) {
                // The doc id is the requester's UID. We need to fetch their data.
                const userRef = doc(db, 'users', docSnap.id);
                const userSnap = await onSnapshot(userRef, (userDoc) => {
                    if (userDoc.exists()) {
                         // Check if request already exists before adding
                        if(!newRequests.find(req => req.id === docSnap.id)) {
                             newRequests.push({ id: docSnap.id, data: userDoc.data() as UserData });
                             // This part is tricky, might need to re-set state
                             setRequests(current => [...current.filter(r => r.id !== docSnap.id), { id: docSnap.id, data: userDoc.data() as UserData }]);
                        }
                    }
                });
            }
             // Initial set
            setRequests(newRequests);
        });
        return () => unsub();
    }, [user]);

    const handleAction = () => {
        // This could trigger a re-fetch, but onSnapshot should handle it.
    }
    
    return (
        <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="relative">
                    <Bell className="h-5 w-5" />
                    {requests.length > 0 && (
                        <span className="absolute top-0 right-0 h-2 w-2 rounded-full bg-primary animate-ping" />
                    )}
                    <span className="sr-only">Notifications</span>
                </Button>
            </SheetTrigger>
            <SheetContent>
                <SheetHeader>
                    <SheetTitle>Notifications</SheetTitle>
                </SheetHeader>
                <div className="py-4 space-y-4">
                    {requests.length > 0 ? (
                        requests.map(req => <NotificationItem key={req.id} request={req} onAction={handleAction} />)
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
  const { user, loading } = useUser();
  
  const finalNavItems = navItems.map(item => {
      if (item.href === "/profile") {
          return { ...item, href: user ? `/profile/${user.uid}` : '/login' };
      }
      return item;
  });

  const noLayoutPages = ['/login', '/choose-username', '/reels'];
  if (noLayoutPages.includes(pathname) || (!user && !loading)) {
    return <>{children}</>;
  }

  return (
    <SidebarProvider>
      <div className="md:flex">
        <Sidebar className="hidden md:block">
          <SidebarHeader className="p-4 flex items-center justify-between">
            <Logo />
            <div className="md:hidden">
              <NotificationsPanel />
            </div>
          </SidebarHeader>
          <SidebarContent>
            <SidebarMenu>
              {finalNavItems.map((item) => (
                <SidebarMenuItem key={item.label}>
                  <Button
                    asChild
                    variant={pathname.startsWith(item.href) && item.href !== "/" || pathname === item.href ? "secondary" : "ghost"}
                    className="w-full justify-start"
                    size="lg"
                  >
                    <Link href={item.href}>
                      <item.icon className="mr-2 h-5 w-5" />
                      {item.label}
                    </Link>
                  </Button>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarContent>
        </Sidebar>
        <main className="flex-1 pb-16 md:pb-0">
          {children}
        </main>
        <BottomNavBar />
      </div>
    </SidebarProvider>
  );
}
