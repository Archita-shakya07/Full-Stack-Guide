import { Link } from "wouter";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] text-center px-4">
      <div className="text-8xl mb-4 font-serif text-primary/20 font-bold">404</div>
      <h1 className="text-2xl font-bold mb-2 font-serif">Page Not Found</h1>
      <p className="text-muted-foreground mb-8 max-w-md">
        The page you are looking for doesn't exist or has been moved.
      </p>
      <Button asChild className="rounded-full px-8">
        <Link href="/">Return to Feed</Link>
      </Button>
    </div>
  );
}