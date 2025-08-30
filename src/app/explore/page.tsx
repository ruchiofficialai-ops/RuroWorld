import Image from "next/image";

export default function ExplorePage() {
  const images = Array.from({ length: 21 }, (_, i) => ({
    id: i,
    src: `https://picsum.photos/seed/${i + 10}/500/500`,
    alt: `Explore image ${i + 1}`,
  }));

  return (
    <main className="p-4 sm:p-6 lg:p-8">
      <h1 className="text-4xl font-bold font-headline mb-8 text-primary">Explore</h1>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-1 sm:gap-2 md:gap-4">
        {images.map((image) => (
          <div key={image.id} className="relative aspect-square w-full overflow-hidden rounded-md md:rounded-xl group">
             <Image
              src={image.src}
              alt={image.alt}
              fill
              className="object-cover transition-transform duration-300 group-hover:scale-105"
              data-ai-hint="fashion style"
              width={500}
              height={500}
            />
          </div>
        ))}
      </div>
    </main>
  );
}
