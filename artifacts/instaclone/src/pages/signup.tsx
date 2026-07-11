import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useSignup } from "@workspace/api-client-react";
import { useLocation, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useQueryClient } from "@tanstack/react-query";

const signupSchema = z.object({
  username: z.string().min(3).max(30).regex(/^[a-zA-Z0-9_.]+$/, "Only letters, numbers, underscores and dots allowed"),
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  name: z.string().optional(),
});

type SignupFormValues = z.infer<typeof signupSchema>;

export default function Signup() {
  const [_, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const signup = useSignup();
  const [errorMsg, setErrorMsg] = useState("");

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
  });

  const onSubmit = (data: SignupFormValues) => {
    setErrorMsg("");
    signup.mutate({ data }, {
      onSuccess: () => {
        queryClient.invalidateQueries();
        setLocation("/");
      },
      onError: (err: any) => {
        setErrorMsg(err?.error || "Failed to create account. Username or email may be taken.");
      }
    });
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4 relative overflow-hidden">
      <div className="texture-overlay" />
      
      <div className="w-full max-w-md bg-card/80 backdrop-blur-xl border border-border shadow-xl rounded-3xl p-8 z-10 animate-in-slide">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-primary text-primary-foreground rounded-2xl flex items-center justify-center font-serif text-4xl font-bold shadow-lg shadow-primary/30 rotate-[4deg] mx-auto mb-6">
            I
          </div>
          <h1 className="text-3xl font-serif font-bold text-foreground">Join InstaClone</h1>
          <p className="text-muted-foreground mt-2">Create an account to start sharing moments.</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input 
              id="email" 
              type="email" 
              placeholder="you@example.com" 
              {...register("email")} 
              className={errors.email ? "border-destructive" : ""}
            />
            {errors.email && <p className="text-destructive text-sm font-medium">{errors.email.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="username">Username</Label>
            <Input 
              id="username" 
              placeholder="cool_person" 
              {...register("username")} 
              className={errors.username ? "border-destructive" : ""}
            />
            {errors.username && <p className="text-destructive text-sm font-medium">{errors.username.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="name">Full Name (Optional)</Label>
            <Input 
              id="name" 
              placeholder="Jane Doe" 
              {...register("name")} 
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input 
              id="password" 
              type="password" 
              placeholder="••••••••" 
              {...register("password")} 
              className={errors.password ? "border-destructive" : ""}
            />
            {errors.password && <p className="text-destructive text-sm font-medium">{errors.password.message}</p>}
          </div>

          {errorMsg && (
            <div className="p-3 bg-destructive/10 border border-destructive/20 text-destructive text-sm rounded-lg">
              {errorMsg}
            </div>
          )}

          <Button type="submit" className="w-full text-base h-12 rounded-xl mt-2" disabled={isSubmitting || signup.isPending}>
            {isSubmitting || signup.isPending ? "Creating Account..." : "Sign Up"}
          </Button>
        </form>

        <div className="mt-8 text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link href="/login" className="text-primary font-semibold hover:underline">
            Log in
          </Link>
        </div>
      </div>
      
      {/* Decorative background blobs */}
      <div className="fixed top-1/4 right-1/4 w-96 h-96 bg-primary/20 rounded-full blur-3xl -z-10 mix-blend-multiply" />
      <div className="fixed bottom-1/4 left-1/4 w-96 h-96 bg-secondary/40 rounded-full blur-3xl -z-10 mix-blend-multiply" />
    </div>
  );
}
