import Image from "next/image";
import { Heart, MessageCircle, Send, MoreHorizontal, PlayCircle } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card";
import type { Post } from "@/types";
import { cn } from "@/lib/utils";

export function PostCard({ post, className }: { post: Post; className?: string }) {
  const isReel = post.type === 'video';
  const hasTextContent = post.textContent && post.textContent.trim() !== '';

  return (
    <Card className={cn("rounded-2xl border-none shadow-lg glass-card overflow-hidden transition-all duration-300 hover:shadow-2xl hover:scale-[1.01]", className)}>
      <CardHeader className="flex flex-row items-center gap-4 p-4">
        <Avatar>
          <AvatarImage src={post.author.avatarUrl} alt={post.author.username} data-ai-hint="portrait person" />
          <AvatarFallback>{post.author.username.charAt(0).toUpperCase()}</AvatarFallback>
        </Avatar>
        <div className="flex-1">
          <p className="font-bold text-foreground">{post.author.username}</p>
          <p className="text-xs text-muted-foreground">{post.createdAt}</p>
        </div>
        <Button variant="ghost" size="icon">
          <MoreHorizontal className="h-5 w-5" />
          <span className="sr-only">More options</span>
        </Button>
      </CardHeader>
      
      <CardContent className="p-0">
        {post.type === "image" && post.imageUrl && (
          <div className="relative aspect-square w-full">
            <Image src={post.imageUrl} alt="Post image" fill className="object-cover" data-ai-hint={post.aiHint} width={600} height={600} />
          </div>
        )}
        {isReel && post.imageUrl && ( // Using imageUrl for thumbnail
          <div className="relative aspect-[9/16] w-full bg-black">
            <Image src={post.imageUrl} alt="Reel thumbnail" fill className="object-cover opacity-80" data-ai-hint={post.aiHint} width={600} height={1067}/>
            <div className="absolute inset-0 flex items-center justify-center">
              <PlayCircle className="h-16 w-16 text-white/80 drop-shadow-lg" />
            </div>
          </div>
        )}
        {hasTextContent && (
          <div className={`p-4 ${post.type === 'text' ? 'min-h-[200px] bg-primary/10 flex items-center justify-center text-center' : ''}`}>
             <p className={`whitespace-pre-wrap ${post.type === 'text' ? 'text-xl font-headline' : 'text-sm'}`}>
              {post.textContent}
            </p>
          </div>
        )}
      </CardContent>

      <CardFooter className="flex flex-col items-start gap-2 p-4">
        <div className="flex w-full items-center gap-1">
          <Button variant="ghost" size="icon" aria-label="Like post">
            <Heart className="h-6 w-6" />
          </Button>
          <Button variant="ghost" size="icon" aria-label="Comment on post">
            <MessageCircle className="h-6 w-6" />
          </Button>
          <Button variant="ghost" size="icon" aria-label="Share post">
            <Send className="h-6 w-6" />
          </Button>
        </div>
        <p className="px-2 text-sm font-semibold">{post.likes.toLocaleString()} likes</p>
        {post.comments > 0 && <p className="px-2 text-sm text-muted-foreground">View all {post.comments.toLocaleString()} comments</p>}
      </CardFooter>
    </Card>
  );
}
