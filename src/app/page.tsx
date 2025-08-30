import { PostCard } from "@/components/post-card";
import { posts } from "@/lib/dummy-data";

export default function Home() {
  return (
    <main className="flex justify-center p-2 sm:p-4 lg:p-6">
      <div className="w-full max-w-xl space-y-6">
        {posts.map((post) => (
          <PostCard key={post.id} post={post} />
        ))}
      </div>
    </main>
  );
}
