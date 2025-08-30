import Image from "next/image";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { dummyUser, posts } from "@/lib/dummy-data";
import { Settings, UserPlus } from "lucide-react";
import type { Post } from "@/types";

const PostGrid = ({ items }: { items: Post[] }) => (
  <div className="grid grid-cols-3 gap-1 sm:gap-2 md:gap-4">
    {items.map((item) => (
      <div key={item.id} className="relative aspect-square w-full overflow-hidden rounded-md group">
        <Image 
            src={item.imageUrl || `https://picsum.photos/seed/${item.id}/500`} 
            alt={item.textContent || "User post"}
            fill 
            className="object-cover transition-transform duration-300 group-hover:scale-105" 
            data-ai-hint="portrait selfie"
            width={500}
            height={500}
        />
      </div>
    ))}
  </div>
);

export default function ProfilePage() {
  const user = dummyUser;
  const userPosts = posts.filter(p => p.author.id === user.id && p.type !== 'video');
  const userReels = posts.filter(p => p.author.id === user.id && p.type === 'video');

  return (
    <main>
      <div className="p-4 sm:p-8">
        <header className="flex flex-col sm:flex-row items-center gap-8">
          <Avatar className="w-24 h-24 sm:w-36 sm:h-36 border-4 border-primary shadow-lg">
            <AvatarImage src={user.avatarUrl} alt={user.username} data-ai-hint="portrait person" />
            <AvatarFallback>{user.username.charAt(0).toUpperCase()}</AvatarFallback>
          </Avatar>
          <div className="space-y-4 text-center sm:text-left">
            <div className="flex items-center gap-4 justify-center sm:justify-start">
              <h1 className="text-2xl font-light">{user.username}</h1>
              <Button variant="secondary"><UserPlus className="mr-2 h-4 w-4"/>Follow</Button>
              <Button variant="ghost" size="icon"><Settings className="h-5 w-5"/></Button>
            </div>
            <div className="flex items-center gap-8 justify-center sm:justify-start">
              <div><span className="font-bold">{user.postsCount}</span> posts</div>
              <div><span className="font-bold">{user.followersCount.toLocaleString()}</span> followers</div>
              <div><span className="font-bold">{user.followingCount}</span> following</div>
            </div>
            <div>
              <p className="font-bold">{user.username}</p>
              <p className="text-muted-foreground">{user.bio}</p>
            </div>
          </div>
        </header>
      </div>
      
      <Tabs defaultValue="posts" className="w-full">
        <TabsList className="grid w-full grid-cols-2 bg-transparent border-t border-b rounded-none">
          <TabsTrigger value="posts">Posts</TabsTrigger>
          <TabsTrigger value="reels">Reels</TabsTrigger>
        </TabsList>
        <TabsContent value="posts" className="p-1 sm:p-4">
          <PostGrid items={userPosts} />
        </TabsContent>
        <TabsContent value="reels" className="p-1 sm:p-4">
          <PostGrid items={userReels} />
        </TabsContent>
      </Tabs>
    </main>
  );
}
