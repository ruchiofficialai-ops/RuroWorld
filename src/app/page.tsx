
import { PostCard } from "@/components/post-card";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { posts, stories, dummyUser } from "@/lib/dummy-data";
import { Bell, Send } from "lucide-react";
import { StoriesBar } from "@/components/stories-bar";

export default function Home() {
  return (
    <div>
      <header className="sticky top-0 z-10 flex h-14 items-center justify-between gap-4 border-b bg-background/80 px-4 backdrop-blur-md sm:px-6">
        <h1 className="text-xl font-semibold">Home</h1>
        <div className="flex items-center gap-2">
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon">
                <Send className="h-5 w-5" />
                <span className="sr-only">Messages</span>
              </Button>
            </SheetTrigger>
            <SheetContent>
              <SheetHeader>
                <SheetTitle>Messages</SheetTitle>
              </SheetHeader>
              <div className="py-4">
                <p className="text-center text-muted-foreground">No new messages.</p>
              </div>
            </SheetContent>
          </Sheet>
          <Sheet>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon">
                <Bell className="h-5 w-5" />
                <span className="sr-only">Notifications</span>
              </Button>
            </SheetTrigger>
            <SheetContent>
              <SheetHeader>
                <SheetTitle>Notifications</SheetTitle>
              </SheetHeader>
              <div className="py-4">
                 <p className="text-center text-muted-foreground">No new notifications.</p>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </header>
      <main className="flex flex-col items-center p-2 sm:p-4 lg:p-6">
        <div className="w-full max-w-xl">
          <StoriesBar stories={stories} currentUser={dummyUser} />
          <div className="space-y-6 mt-4">
            {posts.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
