import { Link, useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import { useGetUnreadNotificationCount } from "@workspace/api-client-react";
import { Home, PlusSquare, Bell, Bookmark, User, Settings, LogOut, Sun, Moon } from "lucide-react";
import { cn } from "@/lib/utils";
import { UserAvatar } from "@/components/user-card";
import { useTheme } from "next-themes";
import { useLogout } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { useQueryClient } from "@tanstack/react-query";

export function Shell({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [location, setLocation] = useLocation();
  const { theme, setTheme } = useTheme();
  const queryClient = useQueryClient();
  const logout = useLogout();
  
  const { data: unreadData } = useGetUnreadNotificationCount({
    query: {
      refetchInterval: 15000,
      enabled: !!user,
    }
  });

  const handleLogout = () => {
    logout.mutate(undefined, {
      onSuccess: () => {
        queryClient.clear();
        setLocation("/login");
      }
    });
  };

  const navItems = [
    { href: "/", label: "Home", icon: Home },
    { href: "/create", label: "Create", icon: PlusSquare },
    { href: "/notifications", label: "Notifications", icon: Bell, badge: unreadData?.count },
    { href: "/bookmarks", label: "Bookmarks", icon: Bookmark },
    { href: user ? `/profile/${user.username}` : "#", label: "Profile", icon: User },
  ];

  if (!user) return <div className="min-h-screen bg-background">{children}</div>;

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-background w-full">
      {/* Texture overlay for the nostalgic vibe */}
      <div className="texture-overlay" />
      
      {/* Sidebar (Desktop) */}
      <aside className="hidden md:flex flex-col w-64 lg:w-72 border-r border-border/50 bg-card/30 backdrop-blur fixed top-0 bottom-0 left-0 z-40 p-6">
        <Link href="/" className="flex items-center gap-3 mb-10 group">
          <div className="w-10 h-10 bg-primary text-primary-foreground rounded-lg flex items-center justify-center font-serif text-2xl font-bold shadow-sm shadow-primary/20 rotate-[-2deg] group-hover:rotate-0 transition-transform">
            I
          </div>
          <span className="font-serif text-2xl tracking-tight text-foreground">InstaClone</span>
        </Link>
        
        <nav className="flex-1 space-y-2">
          {navItems.map((item) => {
            const isActive = location === item.href;
            return (
              <Link 
                key={item.href} 
                href={item.href}
                className={cn(
                  "flex items-center gap-4 px-4 py-3 rounded-xl transition-all duration-200 group relative",
                  isActive ? "bg-primary/10 text-primary font-medium" : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                )}
              >
                <item.icon className={cn("w-6 h-6 transition-transform", isActive ? "scale-110" : "group-hover:scale-110")} strokeWidth={isActive ? 2.5 : 2} />
                <span className="text-lg">{item.label}</span>
                {!!item.badge && item.badge > 0 && (
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 bg-destructive text-destructive-foreground text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center animate-in zoom-in">
                    {item.badge > 99 ? '99+' : item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto space-y-2 pt-6 border-t border-border/50">
          <Button 
            variant="ghost" 
            className="w-full justify-start text-muted-foreground hover:text-foreground h-12 px-4 text-base"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          >
            {theme === 'dark' ? <Sun className="w-5 h-5 mr-4" /> : <Moon className="w-5 h-5 mr-4" />}
            {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
          </Button>
          <Link href="/settings" className="flex items-center w-full px-4 h-12 text-muted-foreground hover:bg-muted/50 hover:text-foreground rounded-xl transition-colors text-base">
            <Settings className="w-5 h-5 mr-4" />
            Settings
          </Link>
          <Button 
            variant="ghost" 
            onClick={handleLogout}
            className="w-full justify-start text-muted-foreground hover:text-destructive hover:bg-destructive/10 h-12 px-4 text-base"
          >
            <LogOut className="w-5 h-5 mr-4" />
            Logout
          </Button>
          
          <Link href={`/profile/${user.username}`} className="flex items-center gap-3 mt-4 px-4 py-3 bg-card border border-border shadow-sm rounded-xl">
            <UserAvatar user={user} size="sm" />
            <div className="overflow-hidden">
              <p className="text-sm font-medium truncate">{user.name || user.username}</p>
              <p className="text-xs text-muted-foreground truncate">@{user.username}</p>
            </div>
          </Link>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 md:ml-64 lg:ml-72 pb-20 md:pb-0 z-10 w-full max-w-full overflow-x-hidden">
        {children}
      </main>

      {/* Bottom Bar (Mobile) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-background/80 backdrop-blur-md border-t border-border z-40 pb-safe">
        <div className="flex justify-around items-center h-16 px-2">
          {navItems.map((item) => {
            const isActive = location === item.href;
            return (
              <Link 
                key={item.href} 
                href={item.href}
                className={cn(
                  "flex flex-col items-center justify-center w-14 h-full relative transition-colors",
                  isActive ? "text-primary" : "text-muted-foreground"
                )}
              >
                <item.icon className={cn("w-6 h-6 mb-1", isActive && "scale-110")} strokeWidth={isActive ? 2.5 : 2} />
                {!!item.badge && item.badge > 0 && (
                  <span className="absolute top-2 right-2 bg-destructive text-destructive-foreground text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center border-2 border-background">
                    {item.badge > 99 ? '99+' : item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
