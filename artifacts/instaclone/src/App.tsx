import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';
import NotFound from '@/pages/not-found';
import { Route, Switch, Router as WouterRouter } from 'wouter';
import { ThemeProvider } from 'next-themes';

import { Shell } from '@/components/layout/shell';
import Login from '@/pages/login';
import Signup from '@/pages/signup';
import Feed from '@/pages/feed';
import CreatePost from '@/pages/create';
import Profile from '@/pages/profile';
import PostDetail from '@/pages/post-detail';
import Notifications from '@/pages/notifications';
import Bookmarks from '@/pages/bookmarks';
import Settings from '@/pages/settings';
import Follows from '@/pages/follows';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

function ProtectedRoutes() {
  return (
    <Shell>
      <Switch>
        <Route path="/" component={Feed} />
        <Route path="/create" component={CreatePost} />
        <Route path="/profile/:username" component={Profile} />
        <Route path="/profile/:username/followers" component={Follows} />
        <Route path="/profile/:username/following" component={Follows} />
        <Route path="/post/:id" component={PostDetail} />
        <Route path="/notifications" component={Notifications} />
        <Route path="/bookmarks" component={Bookmarks} />
        <Route path="/settings" component={Settings} />
        <Route component={NotFound} />
      </Switch>
    </Shell>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/login" component={Login} />
      <Route path="/signup" component={Signup} />
      <Route component={ProtectedRoutes} />
    </Switch>
  );
}

function App() {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, '')}>
            <Router />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}

export default App;
