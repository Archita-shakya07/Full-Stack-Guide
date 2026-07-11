import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getImageUrl } from "@/lib/utils";
import { Link } from "wouter";

export function UserAvatar({ user, className, size = "md" }: { user: any, className?: string, size?: "sm" | "md" | "lg" | "xl" }) {
  if (!user) return null;
  const initials = user.name ? user.name.slice(0, 2).toUpperCase() : user.username.slice(0, 2).toUpperCase();
  
  const sizeClasses = {
    sm: "w-6 h-6 text-xs",
    md: "w-8 h-8 text-sm",
    lg: "w-12 h-12 text-base",
    xl: "w-24 h-24 text-2xl ring-4 ring-background shadow-md",
  };

  return (
    <Avatar className={sizeClasses[size] + (className ? ` ${className}` : "")}>
      <AvatarImage src={getImageUrl(user.avatarUrl)} alt={user.username} />
      <AvatarFallback>{initials}</AvatarFallback>
    </Avatar>
  );
}

export function UserSummaryRow({ user, onFollow, onUnfollow, isCurrentUser }: any) {
  return (
    <div className="flex items-center justify-between py-3">
      <Link href={`/profile/${user.username}`} className="flex items-center gap-3 group">
        <UserAvatar user={user} size="lg" />
        <div>
          <p className="font-medium group-hover:text-primary transition-colors text-base">{user.name || user.username}</p>
          <p className="text-sm text-muted-foreground">@{user.username}</p>
        </div>
      </Link>
      {/* We would render follow button here if data supports it, but UserSummary doesn't have isFollowedByCurrentUser */}
    </div>
  );
}
