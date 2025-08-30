"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Compass, Home, PlusSquare, Sparkles, User, Video } from "lucide-react";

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
  // We'll hide Reels from bottom nav as it has its own layout
  const bottomNavItems = navItems.filter(item => item.href !== '/reels');
  return (
    <nav className="fixed bottom-0 left-0 right-0 z-20 border-t bg-background/95 backdrop-blur-sm md:hidden">
      <div className="flex justify-around h-16 items-center">
        {bottomNavItems.map((item) => (
          <Link 
            href={item.href} 
            key={item.label} 
            className="flex flex-col items-center justify-center gap-1 text-muted-foreground w-full"
          >
            <item.icon className={`h-6 w-6 transition-colors ${pathname === item.href ? 'text-primary' : 'text-muted-foreground'}`} />
            <span className={`text-xs font-medium transition-colors ${pathname === item.href ? 'text-primary' : 'text-muted-foreground'}`}>{item.label}</span>
          </Link>
        ))}
      </div>
    </nav>
  );
};


export function AppLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  
  // Reels page has its own layout
  if (pathname === '/reels') {
    return <>{children}</>;
  }

  return (
    <SidebarProvider>
      <div className="md:flex">
        <Sidebar className="hidden md:block">
          <SidebarHeader className="p-4">
            <Logo />
          </SidebarHeader>
          <SidebarContent>
            <SidebarMenu>
              {navItems.map((item) => (
                <SidebarMenuItem key={item.label}>
                  <Button
                    asChild
                    variant={pathname === item.href ? "secondary" : "ghost"}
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
