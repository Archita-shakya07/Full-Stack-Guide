import { useListBookmarkedPosts } from "@workspace/api-client-react";
import { PostCard } from "@/components/post-card";
import { Skeleton } from "@/components/ui/skeleton";
import { BookmarkIcon } from "lucide-react";

export default function Bookmarks() {
  const { data, isLoading } = useListBookmarkedPosts(
    { limit: 20 },
    { query: { keepPreviousData: true } }
  );

  return (
    <div className="max-w-xl mx-auto py-8 px-4 sm:px-0 animate-in-fade">
      <div className="mb-8 pb-4 border-b border-border/50 text-center md:text-left">
        <h1 className="font-serif text-3xl font-bold text-foreground flex items-center justify-center md:justify-start gap-3">
          <BookmarkIcon className="w-8 h-8 text-primary fill-primary/20" />
          Saved Moments
        </h1>
        <p className="text-muted-foreground mt-2">Posts you've bookmarked for later.</p>
      </div>

      {isLoading ? (
        <div className="space-y-8">
          {[1,2,3].map(i => <div key={i}><Skeleton className="w-full aspect-square rounded-2xl" /></div>)}
        </div>
      ) : data?.items && data.items.length > 0 ? (
        <div className="space-y-8 pb-10">
          {data.items.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>
      ) : (
        <div className="text-center py-20 bg-card rounded-2xl border border-border shadow-sm p-8">
          <div className="w-20 h-20 bg-muted/50 rounded-full flex items-center justify-center mx-auto mb-6 border border-border">
            <BookmarkIcon className="w-8 h-8 text-muted-foreground" />
          </div>
          <h2 className="text-2xl font-serif font-semibold mb-2">No bookmarks yet</h2>
          <p className="text-muted-foreground max-w-xs mx-auto">Save posts to your bookmarks by tapping the bookmark icon on any post.</p>
        </div>
      )}
    </div>
  );
}
