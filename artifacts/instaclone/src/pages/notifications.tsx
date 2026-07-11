import { useListNotifications, useMarkAllNotificationsRead, getGetUnreadNotificationCountQueryKey, getListNotificationsQueryKey } from "@workspace/api-client-react";
import { Link } from "wouter";
import { UserAvatar } from "@/components/user-card";
import { getImageUrl, cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Heart, MessageCircle, UserPlus, CheckCheck, Bell } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { useQueryClient } from "@tanstack/react-query";
import { Skeleton } from "@/components/ui/skeleton";

export default function Notifications() {
  const queryClient = useQueryClient();
  
  const { data, isLoading } = useListNotifications(
    { limit: 50 },
    { query: { keepPreviousData: true } }
  );

  const markRead = useMarkAllNotificationsRead();

  const handleMarkAllRead = () => {
    markRead.mutate(undefined, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListNotificationsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetUnreadNotificationCountQueryKey() });
      }
    });
  };

  const getNotificationIcon = (type: string) => {
    switch(type) {
      case 'like': return <div className="absolute -bottom-1 -right-1 bg-primary text-white rounded-full p-[2px] border-2 border-background"><Heart className="w-3 h-3 fill-white" /></div>;
      case 'comment': return <div className="absolute -bottom-1 -right-1 bg-blue-500 text-white rounded-full p-[2px] border-2 border-background"><MessageCircle className="w-3 h-3 fill-white" /></div>;
      case 'follow': return <div className="absolute -bottom-1 -right-1 bg-green-500 text-white rounded-full p-[2px] border-2 border-background"><UserPlus className="w-3 h-3" /></div>;
      default: return null;
    }
  };

  const getNotificationText = (type: string) => {
    switch(type) {
      case 'like': return "liked your post.";
      case 'comment': return "commented on your post.";
      case 'follow': return "started following you.";
      default: return "interacted with you.";
    }
  };

  const hasUnread = data?.items.some(n => !n.read);

  return (
    <div className="max-w-2xl mx-auto py-8 px-4 sm:px-6 animate-in-fade">
      <div className="flex items-center justify-between mb-8 pb-4 border-b border-border/50">
        <div>
          <h1 className="font-serif text-3xl font-bold text-foreground">Notifications</h1>
          <p className="text-muted-foreground mt-1 text-sm">Stay updated with your community.</p>
        </div>
        {hasUnread && (
          <Button variant="outline" size="sm" onClick={handleMarkAllRead} disabled={markRead.isPending} className="rounded-full shrink-0">
            <CheckCheck className="w-4 h-4 mr-2" /> Mark all read
          </Button>
        )}
      </div>

      <div className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden min-h-[50vh]">
        {isLoading ? (
          <div className="p-6 space-y-6">
            {[1,2,3,4,5].map(i => (
              <div key={i} className="flex items-center gap-4">
                <Skeleton className="w-12 h-12 rounded-full shrink-0" />
                <div className="flex-1 space-y-2"><Skeleton className="h-4 w-3/4" /><Skeleton className="h-3 w-1/4" /></div>
              </div>
            ))}
          </div>
        ) : data?.items && data.items.length > 0 ? (
          <div className="divide-y divide-border/50">
            {data.items.map((notification) => (
              <div 
                key={notification.id} 
                className={cn(
                  "p-4 flex items-center gap-4 transition-colors hover:bg-muted/30",
                  !notification.read ? "bg-primary/5" : ""
                )}
              >
                <div className="relative shrink-0">
                  <Link href={`/profile/${notification.actor.username}`}>
                    <UserAvatar user={notification.actor} size="lg" className="hover:opacity-80 transition-opacity" />
                  </Link>
                  {getNotificationIcon(notification.type)}
                </div>

                <div className="flex-1 min-w-0">
                  <p className="text-sm text-foreground/90">
                    <Link href={`/profile/${notification.actor.username}`} className="font-semibold text-foreground hover:underline">
                      {notification.actor.username}
                    </Link>
                    {" "}
                    {getNotificationText(notification.type)}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {formatDistanceToNow(new Date(notification.createdAt))} ago
                  </p>
                </div>

                {notification.post && (
                  <Link href={`/post/${notification.post.id}`} className="shrink-0 block w-12 h-12 rounded-md overflow-hidden bg-muted hover:opacity-80 transition-opacity border border-border">
                    <img 
                      src={getImageUrl(notification.post.imageUrl)} 
                      alt="" 
                      className="w-full h-full object-cover"
                    />
                  </Link>
                )}
                
                {!notification.read && (
                  <div className="w-2.5 h-2.5 bg-primary rounded-full shrink-0 ml-2 shadow-[0_0_8px_rgba(var(--primary),0.5)]"></div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center p-20 text-center">
            <div className="w-16 h-16 bg-muted/50 rounded-full flex items-center justify-center mb-4 border border-border">
              <Bell className="w-6 h-6 text-muted-foreground" />
            </div>
            <h3 className="font-serif text-xl font-semibold mb-1">All caught up</h3>
            <p className="text-muted-foreground text-sm">When people interact with you, you'll see it here.</p>
          </div>
        )}
      </div>
    </div>
  );
}
