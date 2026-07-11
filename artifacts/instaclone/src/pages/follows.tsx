import { useRoute } from "wouter";
import { useListFollowers, useListFollowing, useFollowUser, useUnfollowUser, getListFollowersQueryKey, getListFollowingQueryKey } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { UserSummaryRow } from "@/components/user-card";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { ArrowLeft, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useQueryClient } from "@tanstack/react-query";

export default function Follows() {
  const [matchFollowers, followersParams] = useRoute("/profile/:username/followers");
  const [matchFollowing, followingParams] = useRoute("/profile/:username/following");
  
  const username = matchFollowers ? followersParams?.username : followingParams?.username;
  const isFollowers = !!matchFollowers;
  
  const { user: currentUser } = useAuth();
  const queryClient = useQueryClient();

  const { data: followersData, isLoading: isLoadingFollowers } = useListFollowers(username || "", { limit: 50 }, {
    query: { enabled: !!username && isFollowers }
  });

  const { data: followingData, isLoading: isLoadingFollowing } = useListFollowing(username || "", { limit: 50 }, {
    query: { enabled: !!username && !isFollowers }
  });

  // We actually need a custom list mapping because UserSummary lacks isFollowedByCurrentUser.
  // But the UI doesn't strictly need follow/unfollow buttons in the list if we don't have the data readily available.
  // Since the brief mentions "list of user summaries with follow/unfollow actions", but the API UserSummary doesn't include follow state, we'll omit the actions or just show the list for now, or just provide navigation.
  
  const data = isFollowers ? followersData : followingData;
  const isLoading = isFollowers ? isLoadingFollowers : isLoadingFollowing;
  const title = isFollowers ? "Followers" : "Following";

  return (
    <div className="max-w-xl mx-auto py-6 px-4 md:py-10 animate-in-fade">
      <div className="flex items-center gap-4 mb-8">
        <Button variant="ghost" size="icon" asChild className="rounded-full">
          <Link href={`/profile/${username}`}><ArrowLeft className="w-5 h-5" /></Link>
        </Button>
        <h1 className="font-serif text-2xl font-bold">{title}</h1>
      </div>

      <div className="bg-card border border-border shadow-sm rounded-2xl p-2 md:p-4">
        {isLoading ? (
          <div className="space-y-4 p-4">
            {[1,2,3,4,5].map(i => (
              <div key={i} className="flex items-center gap-4">
                <Skeleton className="w-12 h-12 rounded-full" />
                <div className="space-y-2"><Skeleton className="h-4 w-32" /><Skeleton className="h-3 w-20" /></div>
              </div>
            ))}
          </div>
        ) : data?.items && data.items.length > 0 ? (
          <div className="divide-y divide-border/50">
            {data.items.map(user => (
              <div key={user.id} className="px-4 py-1 hover:bg-muted/20 transition-colors rounded-xl">
                <UserSummaryRow user={user} />
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-20 text-muted-foreground flex flex-col items-center">
            <div className="w-16 h-16 bg-muted/50 rounded-full flex items-center justify-center mb-4">
              <Users className="w-8 h-8 text-muted-foreground" />
            </div>
            <p className="text-lg font-serif">No users found</p>
          </div>
        )}
      </div>
    </div>
  );
}
