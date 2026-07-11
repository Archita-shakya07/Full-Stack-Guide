import { useState } from "react";
import { Link } from "wouter";
import { Post } from "@workspace/api-client-react";
import { UserAvatar } from "./user-card";
import { getImageUrl, cn } from "@/lib/utils";
import { Heart, MessageCircle, Bookmark, Share2 } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { 
  useLikePost, useUnlikePost, 
  useBookmarkPost, useUnbookmarkPost,
  getGetPostQueryKey,
  getListFeedQueryKey,
  getListUserPostsQueryKey,
  getListBookmarkedPostsQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

export function PostCard({ post, priority = false }: { post: Post, priority?: boolean }) {
  const queryClient = useQueryClient();
  const likePost = useLikePost();
  const unlikePost = useUnlikePost();
  const bookmarkPost = useBookmarkPost();
  const unbookmarkPost = useUnbookmarkPost();
  
  // Optimistic UI state
  const [isLiked, setIsLiked] = useState(post.isLiked);
  const [likeCount, setLikeCount] = useState(post.likeCount);
  const [isBookmarked, setIsBookmarked] = useState(post.isBookmarked);
  const [isLikeAnimating, setIsLikeAnimating] = useState(false);

  const toggleLike = () => {
    const newLiked = !isLiked;
    setIsLiked(newLiked);
    setLikeCount(prev => newLiked ? prev + 1 : prev - 1);
    
    if (newLiked) {
      setIsLikeAnimating(true);
      setTimeout(() => setIsLikeAnimating(false), 1000);
      likePost.mutate({ id: post.id }, {
        onError: () => {
          setIsLiked(!newLiked);
          setLikeCount(prev => newLiked ? prev - 1 : prev + 1);
        }
      });
    } else {
      unlikePost.mutate({ id: post.id }, {
        onError: () => {
          setIsLiked(!newLiked);
          setLikeCount(prev => newLiked ? prev - 1 : prev + 1);
        }
      });
    }
  };

  const toggleBookmark = () => {
    const newBookmarked = !isBookmarked;
    setIsBookmarked(newBookmarked);
    
    if (newBookmarked) {
      bookmarkPost.mutate({ id: post.id }, {
        onError: () => setIsBookmarked(!newBookmarked),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: getListBookmarkedPostsQueryKey() })
      });
    } else {
      unbookmarkPost.mutate({ id: post.id }, {
        onError: () => setIsBookmarked(!newBookmarked),
        onSuccess: () => queryClient.invalidateQueries({ queryKey: getListBookmarkedPostsQueryKey() })
      });
    }
  };

  return (
    <article className="bg-card border border-border shadow-sm rounded-2xl overflow-hidden max-w-xl w-full mx-auto my-6 hover-elevate no-default-hover-elevate transition-all">
      {/* Post Header */}
      <div className="flex items-center justify-between p-4">
        <Link href={`/profile/${post.author.username}`} className="flex items-center gap-3 group">
          <UserAvatar user={post.author} size="md" />
          <div className="flex flex-col">
            <span className="font-semibold text-sm group-hover:text-primary transition-colors">{post.author.name || post.author.username}</span>
            <span className="text-xs text-muted-foreground">{post.author.username} • {formatDistanceToNow(new Date(post.createdAt))}</span>
          </div>
        </Link>
      </div>

      {/* Post Image */}
      <div 
        className="relative aspect-square w-full bg-muted/30 overflow-hidden" 
        onDoubleClick={toggleLike}
      >
        <img 
          src={getImageUrl(post.imageUrl)} 
          alt={post.caption || `Post by ${post.author.username}`} 
          className="w-full h-full object-cover transition-opacity duration-500"
          loading={priority ? "eager" : "lazy"}
          style={{ objectPosition: 'center' }}
        />
        {/* Heart Animation Overlay */}
        {isLikeAnimating && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10 animate-in zoom-in duration-300 fade-out delay-500">
            <Heart className="w-24 h-24 fill-white text-white drop-shadow-lg" />
          </div>
        )}
      </div>

      {/* Post Actions */}
      <div className="p-4 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button 
              onClick={toggleLike} 
              className={cn("transition-transform hover:scale-110 active:scale-95", isLiked ? "text-primary" : "text-foreground")}
              aria-label={isLiked ? "Unlike" : "Like"}
            >
              <Heart className={cn("w-7 h-7 transition-colors", isLiked ? "fill-primary text-primary" : "")} strokeWidth={isLiked ? 0 : 1.5} />
            </button>
            <Link href={`/post/${post.id}`} className="transition-transform hover:scale-110 active:scale-95">
              <MessageCircle className="w-7 h-7 text-foreground hover:text-primary transition-colors" strokeWidth={1.5} />
            </Link>
          </div>
          <button 
            onClick={toggleBookmark} 
            className={cn("transition-transform hover:scale-110 active:scale-95", isBookmarked ? "text-foreground" : "text-foreground")}
            aria-label={isBookmarked ? "Unbookmark" : "Bookmark"}
          >
            <Bookmark className={cn("w-7 h-7 transition-colors", isBookmarked ? "fill-foreground text-foreground" : "")} strokeWidth={isBookmarked ? 0 : 1.5} />
          </button>
        </div>

        {/* Likes Count */}
        {likeCount > 0 && (
          <div className="font-semibold text-sm">
            {likeCount} {likeCount === 1 ? 'like' : 'likes'}
          </div>
        )}

        {/* Caption */}
        {post.caption && (
          <div className="text-sm">
            <Link href={`/profile/${post.author.username}`} className="font-semibold hover:underline mr-2">
              {post.author.username}
            </Link>
            <span className="text-foreground/90 whitespace-pre-wrap break-words">{post.caption}</span>
          </div>
        )}

        {/* Comments Link */}
        {post.commentCount > 0 && (
          <Link href={`/post/${post.id}`} className="text-sm text-muted-foreground hover:text-foreground transition-colors mt-1 block">
            View all {post.commentCount} {post.commentCount === 1 ? 'comment' : 'comments'}
          </Link>
        )}
      </div>
    </article>
  );
}
