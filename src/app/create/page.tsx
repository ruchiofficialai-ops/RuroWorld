
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Image, Video, Type, Film, Youtube } from "lucide-react";
import Link from "next/link";

export default function CreatePage() {
  return (
    <main className="container mx-auto max-w-4xl p-4 flex items-center justify-center min-h-[calc(100vh-10rem)]">
      <div className="w-full text-center">
        <h1 className="text-3xl sm:text-4xl font-bold font-headline mb-6 text-primary">Create a new post</h1>
        <p className="text-base sm:text-lg text-muted-foreground mb-10">What would you like to share today?</p>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <Link href="/create/text">
                <Card className="glass-card border-none shadow-lg hover:shadow-2xl hover:-translate-y-2 transition-all cursor-pointer h-full">
                    <CardHeader className="items-center gap-4 p-6">
                        <Type className="w-10 h-10 text-accent"/>
                        <CardTitle className="text-lg">Text</CardTitle>
                        <CardDescription className="text-xs">Write thoughts or a poem.</CardDescription>
                    </CardHeader>
                </Card>
            </Link>
             <Link href="/create/image">
                <Card className="glass-card border-none shadow-lg hover:shadow-2xl hover:-translate-y-2 transition-all cursor-pointer h-full">
                    <CardHeader className="items-center gap-4 p-6">
                        <Image className="w-10 h-10 text-accent"/>
                        <CardTitle className="text-lg">Image Post</CardTitle>
                        <CardDescription className="text-xs">Share a photo with a caption.</CardDescription>
                    </CardHeader>
                </Card>
            </Link>
            <Link href="/create/reel">
                <Card className="glass-card border-none shadow-lg hover:shadow-2xl hover:-translate-y-2 transition-all cursor-pointer h-full">
                    <CardHeader className="items-center gap-4 p-6">
                        <Film className="w-10 h-10 text-accent"/>
                        <CardTitle className="text-lg">Short Video (Reel)</CardTitle>
                        <CardDescription className="text-xs">Create a short, engaging video.</CardDescription>
                    </CardHeader>
                </Card>
            </Link>
            <Link href="/create/long-video">
              <Card className="glass-card border-none shadow-lg hover:shadow-2xl hover:-translate-y-2 transition-all cursor-pointer h-full">
                  <CardHeader className="items-center gap-4 p-6">
                      <Youtube className="w-10 h-10 text-accent"/>
                      <CardTitle className="text-lg">Long Video</CardTitle>
                      <CardDescription className="text-xs">Share a longer, detailed video.</CardDescription>
                  </CardHeader>
              </Card>
            </Link>
        </div>
      </div>
    </main>
  );
}
