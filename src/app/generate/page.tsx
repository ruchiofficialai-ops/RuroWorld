import { ShayariGenerator } from "@/components/shayari-generator";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function GeneratePage() {
  return (
    <main className="container mx-auto max-w-4xl p-4 sm:p-6 lg:p-8">
      <div className="flex flex-col items-center space-y-6 sm:space-y-8">
        <div className="text-center">
          <h1 className="text-3xl sm:text-4xl font-bold font-headline text-primary">Shayari Studio</h1>
          <p className="mt-2 text-base sm:text-lg text-muted-foreground">
            Craft beautiful Shayari with the power of AI.
          </p>
        </div>
        <Card className="w-full glass-card border-none shadow-lg">
          <CardHeader>
            <CardTitle className="text-xl sm:text-2xl">Generate Templates</CardTitle>
            <CardDescription>Fill in the details below to generate unique Shayari templates.</CardDescription>
          </CardHeader>
          <CardContent>
            <ShayariGenerator />
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
