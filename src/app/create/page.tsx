
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Image, Video, Type } from "lucide-react";
import Link from "next/link";

export default function CreatePage() {
  return (
    <main className="container mx-auto max-w-4xl p-4 sm:p-6 lg:p-8 flex items-center justify-center min-h-[calc(100vh-10rem)]">
      <div className="w-full text-center">
        <h1 className="text-3xl sm:text-4xl font-bold font-headline mb-6 sm:mb-8 text-primary">Create a new post</h1>
        <p className="text-base sm:text-lg text-muted-foreground mb-10 sm:mb-12">What would you like to share today?</p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
            <Card className="glass-card border-none shadow-lg hover:shadow-2xl hover:-translate-y-2 transition-all cursor-pointer">
                <CardHeader className="items-center gap-4 p-6 sm:p-8">
                    <Image className="w-10 h-10 sm:w-12 sm:h-12 text-accent"/>
                    <CardTitle className="text-lg sm:text-xl">Image Post</CardTitle>
                    <CardDescription className="text-xs sm:text-sm">Share a photo with your followers.</CardDescription>
                </CardHeader>
            </Card>
            <Card className="glass-card border-none shadow-lg hover:shadow-2xl hover:-translate-y-2 transition-all cursor-pointer">
                <CardHeader className="items-center gap-4 p-6 sm:p-8">
                    <Video className="w-10 h-10 sm:w-12 sm:h-12 text-accent"/>
                    <CardTitle className="text-lg sm:text-xl">Reel</CardTitle>
                    <CardDescription className="text-xs sm:text-sm">Create a short, engaging video.</CardDescription>
                </CardHeader>
            </Card>
            <Link href="/create/text">
              <Card className="glass-card border-none shadow-lg hover:shadow-2xl hover:-translate-y-2 transition-all cursor-pointer h-full">
                  <CardHeader className="items-center gap-4 p-6 sm:p-8">
                      <Type className="w-10 h-10 sm:w-12 sm:h-12 text-accent"/>
                      <CardTitle className="text-lg sm:text-xl">Text/Shayari</CardTitle>
                      <CardDescription className="text-xs sm:text-sm">Write your thoughts or poetry.</CardDescription>
                  </CardHeader>
              </Card>
            </Link>
        </div>
      </div>
    </main>
  );
}
