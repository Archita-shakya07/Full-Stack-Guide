import { useRoute } from "wouter";
import { useGetPost, useListComments, useCreateComment, useDeleteComment, useLikePost, useUnlikePost, getListCommentsQueryKey, getGetPostQueryKey } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { getImageUrl, cn } from "@/lib/utils";
import { UserAvatar } from "@/components/user-card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDistanceToNow } from "date-fns";
import { Link } from "wouter";
import { Heart, Send, ArrowLeft, Trash2 } from "lucide-react";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

export default function PostDetail() {
  const [, params] = useRoute("/post/:id");
  const postId = Number(params?.id);
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const { data: post, isLoading: isPostLoading } = useGetPost(postId, {
    query: { enabled: !isNaN(postId) }
  });

  const { data: commentsData, isLoading: isCommentsLoading } = useListComments(postId, { limit: 50 }, {
    query: { enabled: !isNaN(postId) }
  });

  const createComment = useCreateComment();
  const deleteComment = useDeleteComment();
  const likePost = useLikePost();
  const unlikePost = useUnlikePost();

  const [commentText, setCommentText] = useState("");
  const [isLikeAnimating, setIsLikeAnimating] = useState(false);

  const handleAddComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    
    createComment.mutate({ postId, data: { content: commentText.trim() } }, {
      onSuccess: () => {
        setCommentText("");
        queryClient.invalidateQueries({ queryKey: getListCommentsQueryKey(postId) });
        queryClient.invalidateQueries({ queryKey: getGetPostQueryKey(postId) });
      }
    });
  };

  const handleDeleteComment = (commentId: number) => {
    if (confirm("Delete this comment?")) {
      deleteComment.mutate({ postId, commentId }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListCommentsQueryKey(postId) });
          queryClient.invalidateQueries({ queryKey: getGetPostQueryKey(postId) });
        }
      });
    }
  };

  const toggleLike = () => {
    if (!post) return;
    if (post.isLiked) {
      unlikePost.mutate({ id: post.id }, {
        onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetPostQueryKey(postId) })
      });
    } else {
      setIsLikeAnimating(true);
      setTimeout(() => setIsLikeAnimating(false), 1000);
      likePost.mutate({ id: post.id }, {
        onSuccess: () => queryClient.invalidateQueries({ queryKey: getGetPostQueryKey(postId) })
      });
    }
  };

  if (isPostLoading || !post) {
    return (
      <div className="max-w-5xl mx-auto py-6 px-4 flex justify-center mt-10">
        <Loader />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto py-6 md:py-10 px-4 animate-in-fade">
      <Link href="/" className="inline-flex items-center text-sm font-medium text-muted-foreground hover:text-foreground mb-6 transition-colors">
        <ArrowLeft className="w-4 h-4 mr-2" /> Back to Feed
      </Link>

      <div className="bg-card border border-border shadow-md rounded-2xl md:rounded-3xl overflow-hidden flex flex-col md:flex-row h-auto md:h-[600px] lg:h-[700px]">
        {/* Left Side: Image */}
        <div className="w-full md:w-[55%] lg:w-[60%] bg-black relative flex items-center justify-center border-b md:border-b-0 md:border-r border-border" onDoubleClick={toggleLike}>
          <img 
            src={getImageUrl(post.imageUrl)} 
            alt="Post content" 
            className="max-w-full max-h-full object-contain"
          />
          {isLikeAnimating && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10 animate-in zoom-in duration-300 fade-out delay-500">
              <Heart className="w-32 h-32 fill-white text-white drop-shadow-2xl" />
            </div>
          )}
        </div>

        {/* Right Side: Details & Comments */}
        <div className="w-full md:w-[45%] lg:w-[40%] flex flex-col bg-card h-full">
          {/* Header */}
          <div className="flex items-center justify-between p-5 border-b border-border bg-card/80 backdrop-blur shrink-0">
            <Link href={`/profile/${post.author.username}`} className="flex items-center gap-3 group">
              <UserAvatar user={post.author} size="md" />
              <span className="font-semibold text-base group-hover:text-primary transition-colors">{post.author.name || post.author.username}</span>
            </Link>
          </div>

          {/* Comments Area */}
          <div className="flex-1 overflow-y-auto p-5 space-y-6">
            {/* Caption */}
            {post.caption && (
              <div className="flex gap-4">
                <UserAvatar user={post.author} size="sm" className="shrink-0 mt-1" />
                <div>
                  <Link href={`/profile/${post.author.username}`} className="font-semibold hover:underline mr-2 text-sm">
                    {post.author.username}
                  </Link>
                  <span className="text-sm whitespace-pre-wrap break-words">{post.caption}</span>
                  <div className="text-[11px] text-muted-foreground mt-2 uppercase tracking-wide">
                    {formatDistanceToNow(new Date(post.createdAt))} ago
                  </div>
                </div>
              </div>
            )}

            {/* Comment List */}
            {isCommentsLoading ? (
              <div className="space-y-4 pt-4">
                {[1,2,3].map(i => <div key={i} className="flex gap-3"><Skeleton className="w-8 h-8 rounded-full"/><Skeleton className="h-10 w-full rounded-xl"/></div>)}
              </div>
            ) : commentsData?.items && commentsData.items.length > 0 ? (
              <div className="space-y-5 pt-2">
                {commentsData.items.map((comment) => (
                  <div key={comment.id} className="flex gap-3 group">
                    <UserAvatar user={comment.author} size="sm" className="shrink-0 mt-1" />
                    <div className="flex-1 bg-muted/30 p-3 rounded-2xl rounded-tl-sm relative">
                      <div className="flex items-baseline justify-between mb-1">
                        <Link href={`/profile/${comment.author.username}`} className="font-semibold text-xs hover:underline">
                          {comment.author.username}
                        </Link>
                        <span className="text-[10px] text-muted-foreground ml-2">
                          {formatDistanceToNow(new Date(comment.createdAt))}
                        </span>
                      </div>
                      <p className="text-sm text-foreground/90 break-words">{comment.content}</p>
                      
                      {/* Delete button (only if owner of comment or post) */}
                      {(user?.id === comment.author.id || user?.id === post.author.id) && (
                        <button 
                          onClick={() => handleDeleteComment(comment.id)}
                          className="absolute -right-2 -top-2 w-6 h-6 bg-destructive text-destructive-foreground rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-sm hover:scale-110"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-10 text-muted-foreground text-sm font-medium pt-8">
                No comments yet. Start the conversation!
              </div>
            )}
          </div>

          {/* Action Bar */}
          <div className="p-4 border-t border-border shrink-0 bg-card/80 backdrop-blur">
            <div className="flex items-center gap-4 mb-4">
              <button onClick={toggleLike} className="group">
                <Heart className={cn("w-8 h-8 transition-all group-hover:scale-110", post.isLiked ? "fill-primary text-primary" : "text-foreground")} strokeWidth={post.isLiked ? 0 : 1.5} />
              </button>
              <div className="font-semibold text-sm">
                {post.likeCount} {post.likeCount === 1 ? 'like' : 'likes'}
              </div>
            </div>

            {/* Comment Input */}
            <form onSubmit={handleAddComment} className="flex items-center gap-3 relative">
              <UserAvatar user={user} size="sm" className="hidden sm:block" />
              <Input 
                placeholder="Add a comment..." 
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                className="rounded-full pr-12 bg-muted/50 border-transparent focus-visible:ring-primary h-11 text-base"
                maxLength={500}
                disabled={createComment.isPending}
              />
              <button 
                type="submit" 
                disabled={!commentText.trim() || createComment.isPending}
                className="absolute right-3 text-primary disabled:opacity-50 transition-colors p-2 hover:bg-primary/10 rounded-full"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

function Loader() {
  return (
    <div className="animate-pulse w-full max-w-4xl h-[600px] bg-muted/20 rounded-3xl flex border border-border">
      <div className="w-[60%] bg-muted/30 h-full border-r border-border"></div>
      <div className="w-[40%] flex flex-col h-full">
        <div className="p-4 border-b border-border flex items-center gap-3"><Skeleton className="w-10 h-10 rounded-full"/><Skeleton className="w-24 h-4"/></div>
        <div className="flex-1 p-4 space-y-4"><Skeleton className="w-full h-12 rounded-xl"/><Skeleton className="w-3/4 h-12 rounded-xl"/></div>
        <div className="p-4 border-t border-border h-24 bg-muted/10"></div>
      </div>
    </div>
  )
}
