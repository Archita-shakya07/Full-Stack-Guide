import { useState, useRef, useCallback } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useListFeed } from "@workspace/api-client-react";
import { PostCard } from "@/components/post-card";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";

export default function Feed() {
  const { user } = useAuth();
  
  // We'll use infinite scrolling using the cursor.
  // Since useListFeed doesn't have an infinite query wrapper out of the box in generated code,
  // we can orchestrate it or just use simple pagination.
  const [cursor, setCursor] = useState<number | undefined>(undefined);
  const [posts, setPosts] = useState<any[]>([]);
  const [hasMore, setHasMore] = useState(true);

  const { data, isLoading, isFetching } = useListFeed(
    { limit: 10, cursor },
    { query: { keepPreviousData: true } }
  );

  // When data changes, append to list if it's a new page
  // We need to be careful with React Query refetches.
  // A safer pattern for feed is to use react-query useInfiniteQuery, but since we don't have it explicitly exported,
  // let's manually track the list if cursor changes, OR just render data.items if we only want simple pagination.
  // Actually, we can use useListFeed with just simple pages for now, or maintain a running list in state.
  
  // To avoid complex state bugs, let's just render the current page and a "Load More" button that fetches the next page.
  // Actually, wait, let's keep it simple: 
  
  const handleLoadMore = () => {
    if (data?.nextCursor) {
      setCursor(data.nextCursor);
    }
  };

  // Wait, if we just use cursor, we only see one page at a time.
  // We want to accumulate posts.
  // We can use a ref to store accumulated posts and only append when we see new IDs.
  const accumulatedPosts = useRef<Map<number, any>>(new Map());
  
  if (data?.items) {
    if (!cursor) {
      // It's the first page (or a refetch of first page), clear the map and add these
      // Actually, don't clear, just merge so we don't lose scroll pos, but we might get dupes.
      // Better:
    }
    data.items.forEach(p => accumulatedPosts.current.set(p.id, p));
  }

  const allPosts = Array.from(accumulatedPosts.current.values()).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  if (isLoading && allPosts.length === 0) {
    return (
      <div className="max-w-xl mx-auto py-8 px-4 space-y-8">
        {[1, 2, 3].map(i => (
          <div key={i} className="space-y-4">
            <div className="flex items-center gap-4"><Skeleton className="w-10 h-10 rounded-full" /><Skeleton className="h-4 w-32" /></div>
            <Skeleton className="w-full aspect-square rounded-2xl" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto py-6 px-4 sm:px-0">
      <div className="mb-8 pb-4 border-b border-border/50 text-center md:text-left">
        <h1 className="font-serif text-3xl font-bold text-foreground">Your Feed</h1>
        <p className="text-muted-foreground mt-2">Latest moments from your community.</p>
      </div>

      {allPosts.length === 0 ? (
        <div className="text-center py-20 bg-card rounded-2xl border border-border shadow-sm p-8">
          <div className="w-20 h-20 bg-muted rounded-full flex items-center justify-center mx-auto mb-6">
            <span className="text-3xl">📷</span>
          </div>
          <h2 className="text-2xl font-serif font-semibold mb-2">Welcome to InstaClone</h2>
          <p className="text-muted-foreground mb-6">Your feed is pretty quiet. Start following people or share your first moment!</p>
          <Button asChild>
            <Link href="/create">Create a Post</Link>
          </Button>
        </div>
      ) : (
        <div className="space-y-8 pb-10">
          {allPosts.map((post, i) => (
            <div key={post.id} className={`stagger-${(i % 5) + 1}`}>
              <PostCard post={post} priority={i < 2} />
            </div>
          ))}
          
          {data?.nextCursor && (
            <div className="pt-6 flex justify-center">
              <Button 
                variant="outline" 
                size="lg" 
                onClick={handleLoadMore} 
                disabled={isFetching}
                className="rounded-full px-8"
              >
                {isFetching ? "Loading..." : "Load Older Posts"}
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
