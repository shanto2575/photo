"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { toast } from "sonner";
import { Sparkles, Loader2, ArrowRight, Lock, KeyRound, Home as HomeIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { signIn } from "@/lib/auth-client";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next") ?? "/dashboard";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [loading, setLoading] = useState(false);

  function validate() {
    const nextErrors: typeof errors = {};
    if (!email.trim()) nextErrors.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
      nextErrors.email = "Enter a valid email address";
    if (!password) nextErrors.password = "Password is required";
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      const { error } = await signIn.email({ email: email.trim(), password });
      if (error) {
        if (error.status === 401) {
          setErrors({ password: "Invalid email or password" });
        } else {
          toast.error(error.message || "Something went wrong");
        }
        return;
      }
      toast.success("Logged in successfully!");
      router.push(next);
      router.refresh();
    } catch {
      toast.error("Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative min-h-[calc(100vh-4rem)] w-screen flex flex-col items-center justify-center overflow-x-hidden bg-background px-4 py-12 lg:px-12">
      {/* Background Animated/Blurred Glow Accents */}
      <div className="absolute top-1/4 -right-32 size-96 rounded-full bg-primary/15 blur-[140px] pointer-events-none animate-pulse" />
      <div className="absolute bottom-1/4 left-10 size-96 rounded-full bg-indigo-500/15 blur-[140px] pointer-events-none" />

      {/* Main Split Container */}
      <div className="relative z-10 w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        
        {/* Left Side: Modern Catchy Text Content (Slides in from Left) */}
        <div className="lg:col-span-6 flex flex-col items-start space-y-6 text-left animate-in fade-in slide-in-from-left-8 duration-700">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-semibold tracking-wide uppercase backdrop-blur-md shadow-sm">
            <Sparkles className="size-3.5 animate-spin" />
            <span>Welcome Back</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-foreground leading-[1.1]">
            Access Your Vault{" "}
            <span className="bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 bg-clip-text text-transparent">
              Anytime, Anywhere.
            </span>
          </h1>

          <p className="text-lg text-muted-foreground font-medium max-w-lg leading-relaxed">
            Sign back into your private sanctuary. Pick up right where you left off with all your photos, videos, and collections safe.
          </p>

          <div className="flex flex-col gap-4 pt-4 w-full max-w-md">
            <div className="flex items-center gap-3.5 p-3.5 rounded-2xl border border-border/40 bg-card/40 backdrop-blur-xl shadow-xs transition-transform hover:translate-x-1">
              <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20 shrink-0">
                <Lock className="size-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-foreground">Secure Authentication</h4>
                <p className="text-xs text-muted-foreground">Protected with industry-standard security protocols.</p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 p-3.5 rounded-2xl border border-border/40 bg-card/40 backdrop-blur-xl shadow-xs transition-transform hover:translate-x-1">
              <div className="flex size-10 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-500 border border-indigo-500/20 shrink-0">
                <KeyRound className="size-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-foreground">Instant Sync</h4>
                <p className="text-xs text-muted-foreground">Your media library loads instantly across devices.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side: Modern Glassmorphic Form Card & Back Home Button (Slides in from Right) */}
        <div className="lg:col-span-6 w-full flex flex-col items-center animate-in fade-in slide-in-from-right-8 duration-700">
          <div className="relative overflow-hidden w-full rounded-[2.5rem] border border-border/60 bg-card/70 p-8 sm:p-10 backdrop-blur-2xl shadow-2xl transition-all hover:border-primary/40">
            {/* Inner Glow Accent */}
            <div className="absolute -left-16 -top-16 size-48 rounded-full bg-primary/10 blur-3xl pointer-events-none" />

            <div className="space-y-2 mb-6">
              <h2 className="text-2xl font-bold tracking-tight text-foreground">Login</h2>
              <p className="text-sm text-muted-foreground">Welcome back. Sign in to access your media.</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? "email-error" : undefined}
                  className="h-11 rounded-xl bg-background/50 border-border/60 focus:border-primary transition-all"
                />
                {errors.email && (
                  <p id="email-error" className="text-xs text-destructive">
                    {errors.email}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Password</Label>
                  <Link
                    href="#"
                    onClick={(e) => e.preventDefault()}
                    className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                    aria-disabled="true"
                  >
                    Forgot Password?
                  </Link>
                </div>
                <Input
                  id="password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={errors.password ? "password-error" : undefined}
                  className="h-11 rounded-xl bg-background/50 border-border/60 focus:border-primary transition-all"
                />
                {errors.password && (
                  <p id="password-error" className="text-xs text-destructive">
                    {errors.password}
                  </p>
                )}
              </div>

              <Button 
                type="submit" 
                className="w-full h-12 rounded-xl font-semibold shadow-lg shadow-primary/25 transition-all hover:scale-[1.02] active:scale-[0.98] bg-primary text-primary-foreground mt-2" 
                disabled={loading}
              >
                {loading ? (
                  <span className="flex items-center gap-2">
                    <Loader2 className="size-4 animate-spin" />
                    Logging in...
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    <span>Login</span>
                    <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                  </span>
                )}
              </Button>

              <p className="text-xs text-muted-foreground text-center pt-1">
                Forgot your password? Password reset is coming in a future update.
              </p>
            </form>

            <div className="mt-6 text-center text-sm text-muted-foreground border-t border-border/40 pt-4">
              Don&apos;t have an account?{" "}
              <Link href="/register" className="font-semibold text-primary hover:underline transition-colors">
                Create Account
              </Link>
            </div>
          </div>

          {/* Stylish Back to Home Button right beneath the form card */}
          <div className="mt-6">
            <Button
              asChild
              variant="ghost"
              className="h-11 px-6 rounded-2xl gap-2 font-medium text-muted-foreground hover:text-foreground hover:bg-card/80 backdrop-blur-md border border-border/40 transition-all hover:scale-105 active:scale-95 shadow-xs"
            >
              <Link href="/">
                <HomeIcon className="size-4 text-primary" />
                <span>Back to Home</span>
              </Link>
            </Button>
          </div>
        </div>

      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="flex-1" />}>
      <LoginForm />
    </Suspense>
  );
}