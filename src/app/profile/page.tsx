
import Image from "next/image";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { dummyUser, posts } from "@/lib/dummy-data";
import { Settings, UserPlus, Grid3x3, Video, Bookmark, MessageCircle, Share } from "lucide-react";
import type { Post } from "@/types";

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
  const user = dummyUser;
  const isOwnProfile = true; // This would be dynamic in a real app

  const userPosts = posts.filter(p => p.author.id === user.id && p.type !== 'video');
  const userReels = posts.filter(p => p.author.id === user.id && p.type === 'video');
  const savedPosts = posts.slice(2, 5); // Dummy data for saved posts

  return (
    <main>
      <div className="p-4 sm:p-6 lg:p-8">
        <header className="flex flex-col sm:flex-row items-center gap-4 sm:gap-8">
          <Avatar className="w-20 h-20 sm:w-28 sm:h-28 border-4 border-primary shadow-lg">
            <AvatarImage src={user.avatarUrl} alt={user.username} data-ai-hint="portrait person" />
            <AvatarFallback>{user.username.charAt(0).toUpperCase()}</AvatarFallback>
          </Avatar>
          <div className="space-y-3 sm:space-y-4 text-center sm:text-left">
            <div className="flex flex-wrap items-center gap-2 sm:gap-4 justify-center sm:justify-start">
              <h1 className="text-xl sm:text-2xl font-light w-full sm:w-auto">{user.username}</h1>
              {isOwnProfile ? (
                <div className="flex gap-2">
                  <Button variant="secondary" size="sm">Edit Profile</Button>
                  <Button variant="outline" size="sm">Share Profile</Button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <Button variant="secondary" size="sm"><UserPlus className="mr-2 h-4 w-4"/>Follow</Button>
                  <Button variant="outline" size="sm"><MessageCircle className="mr-2 h-4 w-4"/>Message</Button>
                </div>
              )}
              <Button variant="ghost" size="icon" className="w-8 h-8"><Settings className="h-5 w-5"/></Button>
            </div>
            <div className="flex items-center gap-4 sm:gap-8 justify-center sm:justify-start text-sm sm:text-base">
              <div><span className="font-bold">{user.postsCount}</span> posts</div>
              <div><span className="font-bold">{user.followersCount.toLocaleString()}</span> followers</div>
              <div><span className="font-bold">{user.followingCount}</span> following</div>
            </div>
            <div>
              <p className="font-bold text-sm sm:text-base">{user.username}</p>
              <p className="text-muted-foreground text-xs sm:text-sm">{user.bio}</p>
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
          <PostGrid items={userPosts} />
        </TabsContent>
        <TabsContent value="reels" className="p-0.5 sm:p-1">
          <PostGrid items={userReels} />
        </TabsContent>
        <TabsContent value="saved" className="p-0.5 sm:p-1">
          <PostGrid items={savedPosts} />
        </TabsContent>
      </Tabs>
    </main>
  );
}
