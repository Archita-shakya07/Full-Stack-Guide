import { useRoute } from "wouter";
import { useGetUserProfile, useListUserPosts, useFollowUser, useUnfollowUser, getGetUserProfileQueryKey, getListFollowersQueryKey, getListFollowingQueryKey } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { UserAvatar } from "@/components/user-card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { getImageUrl } from "@/lib/utils";
import { Link } from "wouter";
import { Grid, MapPin, Calendar, Heart, MessageCircle } from "lucide-react";
import { format } from "date-fns";
import { useQueryClient } from "@tanstack/react-query";

export default function Profile() {
  const [, params] = useRoute("/profile/:username");
  const username = params?.username || "";
  const { user: currentUser } = useAuth();
  const queryClient = useQueryClient();
  
  const { data: profile, isLoading: isProfileLoading } = useGetUserProfile(username, {
    query: { enabled: !!username }
  });

  const { data: postsData, isLoading: isPostsLoading } = useListUserPosts(
    { limit: 20 }, // Assuming we want a grid, get a decent chunk
    // Use proper path logic, but the generated hook doesn't take username in params directly, wait...
    // Let me check useListUserPosts signature. It takes params, does it take username in path?
    // Wait, the API spec says `/api/users/${username}/posts` but `useListUserPosts` signature in api.ts is:
    // `export const useListUserPosts = (username: string, params?: ListUserPostsParams, ...)`
  );
  // Correction: Orval generates `useListUserPosts(username, params, options)`
  const { data: postsResponse, isLoading: isPostsFetching } = useListUserPosts(
    username, 
    { limit: 24 },
    { query: { enabled: !!username } }
  );

  const followUser = useFollowUser();
  const unfollowUser = useUnfollowUser();

  const handleFollowToggle = () => {
    if (!profile) return;
    
    if (profile.isFollowedByCurrentUser) {
      unfollowUser.mutate({ username }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetUserProfileQueryKey(username) });
          queryClient.invalidateQueries({ queryKey: getListFollowingQueryKey(currentUser?.username || '') });
        }
      });
    } else {
      followUser.mutate({ username }, {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetUserProfileQueryKey(username) });
          queryClient.invalidateQueries({ queryKey: getListFollowingQueryKey(currentUser?.username || '') });
        }
      });
    }
  };

  if (isProfileLoading) {
    return (
      <div className="max-w-4xl mx-auto py-8 px-4 animate-pulse">
        <div className="flex flex-col md:flex-row gap-8 items-center md:items-start mb-12">
          <Skeleton className="w-32 h-32 rounded-full" />
          <div className="space-y-4 w-full max-w-md text-center md:text-left">
            <Skeleton className="h-8 w-48 mx-auto md:mx-0" />
            <div className="flex gap-6 justify-center md:justify-start"><Skeleton className="h-4 w-16" /><Skeleton className="h-4 w-16" /><Skeleton className="h-4 w-16" /></div>
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3 mx-auto md:mx-0" />
          </div>
        </div>
      </div>
    );
  }

  if (!profile) return <div className="text-center py-20 text-muted-foreground">User not found</div>;

  const isOwnProfile = profile.isCurrentUser;

  return (
    <div className="max-w-4xl mx-auto py-8 px-4 md:py-12 animate-in-fade">
      {/* Profile Header */}
      <header className="flex flex-col md:flex-row gap-6 md:gap-12 items-center md:items-start mb-12 bg-card border border-border p-6 md:p-8 rounded-3xl shadow-sm">
        <UserAvatar user={profile} size="xl" className="border-4 border-background shrink-0" />
        
        <div className="flex-1 text-center md:text-left w-full">
          <div className="flex flex-col md:flex-row md:items-center gap-4 mb-4">
            <h1 className="text-2xl md:text-3xl font-serif font-bold text-foreground">{profile.name || profile.username}</h1>
            <span className="text-muted-foreground text-lg hidden md:inline">@{profile.username}</span>
            
            <div className="flex gap-2 justify-center md:ml-auto">
              {isOwnProfile ? (
                <Button variant="outline" asChild className="rounded-full px-6">
                  <Link href="/settings">Edit Profile</Link>
                </Button>
              ) : (
                <Button 
                  variant={profile.isFollowedByCurrentUser ? "secondary" : "default"}
                  onClick={handleFollowToggle}
                  className="rounded-full px-8"
                  disabled={followUser.isPending || unfollowUser.isPending}
                >
                  {profile.isFollowedByCurrentUser ? "Following" : "Follow"}
                </Button>
              )}
            </div>
          </div>

          <div className="flex justify-center md:justify-start gap-8 mb-6 text-sm md:text-base border-y border-border/50 py-3 md:border-none md:py-0">
            <div className="flex flex-col md:flex-row md:gap-1 items-center">
              <span className="font-bold text-foreground text-lg md:text-base">{profile.postCount}</span> 
              <span className="text-muted-foreground text-xs md:text-base">posts</span>
            </div>
            <Link href={`/profile/${username}/followers`} className="flex flex-col md:flex-row md:gap-1 items-center hover:text-primary transition-colors">
              <span className="font-bold text-foreground text-lg md:text-base">{profile.followerCount}</span> 
              <span className="text-muted-foreground text-xs md:text-base">followers</span>
            </Link>
            <Link href={`/profile/${username}/following`} className="flex flex-col md:flex-row md:gap-1 items-center hover:text-primary transition-colors">
              <span className="font-bold text-foreground text-lg md:text-base">{profile.followingCount}</span> 
              <span className="text-muted-foreground text-xs md:text-base">following</span>
            </Link>
          </div>

          <div className="space-y-2 text-sm md:text-base">
            {profile.bio && <p className="text-foreground whitespace-pre-wrap">{profile.bio}</p>}
            
            <div className="flex flex-wrap gap-4 text-muted-foreground text-sm pt-2">
              {profile.location && (
                <div className="flex items-center gap-1">
                  <MapPin className="w-4 h-4" /> {profile.location}
                </div>
              )}
              <div className="flex items-center gap-1">
                <Calendar className="w-4 h-4" /> Joined {format(new Date(profile.createdAt), "MMMM yyyy")}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Grid Header */}
      <div className="flex items-center justify-center border-t border-border mt-4 mb-6">
        <div className="flex items-center gap-2 border-t-2 border-primary pt-4 px-4 text-primary font-medium tracking-widest text-xs uppercase">
          <Grid className="w-4 h-4" /> POSTS
        </div>
      </div>

      {/* Post Grid */}
      {isPostsFetching ? (
        <div className="grid grid-cols-3 gap-1 md:gap-4">
          {[1,2,3,4,5,6].map(i => <Skeleton key={i} className="aspect-square rounded-xl" />)}
        </div>
      ) : postsResponse?.items && postsResponse.items.length > 0 ? (
        <div className="grid grid-cols-3 gap-1 md:gap-6">
          {postsResponse.items.map((post) => (
            <Link key={post.id} href={`/post/${post.id}`} className="group relative aspect-square bg-muted/20 overflow-hidden md:rounded-2xl cursor-pointer">
              <img 
                src={getImageUrl(post.imageUrl)} 
                alt="" 
                className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                loading="lazy"
              />
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center gap-6 text-white backdrop-blur-[2px]">
                <div className="flex items-center gap-2 font-bold text-lg">
                  <Heart className="w-6 h-6 fill-white" /> {post.likeCount}
                </div>
                <div className="flex items-center gap-2 font-bold text-lg">
                  <MessageCircle className="w-6 h-6 fill-white" /> {post.commentCount}
                </div>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="text-center py-20 text-muted-foreground border-2 border-dashed border-border rounded-3xl bg-muted/10 mt-8">
          <div className="w-16 h-16 rounded-full bg-background border border-border flex items-center justify-center mx-auto mb-4">
            <Grid className="w-8 h-8 text-muted-foreground" />
          </div>
          <p className="text-lg font-serif">No posts yet</p>
        </div>
      )}
    </div>
  );
}
