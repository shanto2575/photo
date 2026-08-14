"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Sparkles, Loader2, ArrowRight, ShieldCheck, Images, Home as HomeIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { signUp } from "@/lib/auth-client";

type Errors = {
  name?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
};

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [loading, setLoading] = useState(false);

  function validate() {
    const nextErrors: Errors = {};
    if (!name.trim()) nextErrors.name = "Name is required";
    if (!email.trim()) nextErrors.email = "Email is required";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
      nextErrors.email = "Enter a valid email address";
    if (!password) nextErrors.password = "Password is required";
    else if (password.length < 8)
      nextErrors.password = "Password must be at least 8 characters";
    if (confirmPassword !== password)
      nextErrors.confirmPassword = "Passwords do not match";
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      const { error } = await signUp.email({
        name: name.trim(),
        email: email.trim(),
        password,
      });
      if (error) {
        if (error.status === 422) {
          setErrors({ email: "An account with this email already exists" });
        } else {
          setErrors({
            password:
              error.message?.includes("password")
                ? "Password must be at least 8 characters"
                : error.message || "Registration failed",
          });
        }
        return;
      }
      toast.success("Account created successfully!");
      router.push("/dashboard");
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
      <div className="absolute top-1/4 -left-32 size-96 rounded-full bg-primary/15 blur-[140px] pointer-events-none animate-pulse" />
      <div className="absolute bottom-1/4 right-10 size-96 rounded-full bg-indigo-500/15 blur-[140px] pointer-events-none" />

      {/* Main Split Container */}
      <div className="relative z-10 w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        
        {/* Left Side: Modern Catchy Text Content (Slides in from Left) */}
        <div className="lg:col-span-6 flex flex-col items-start space-y-6 text-left animate-in fade-in slide-in-from-left-8 duration-700">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-semibold tracking-wide uppercase backdrop-blur-md shadow-sm">
            <Sparkles className="size-3.5 animate-spin" />
            <span>Join the Vault Experience</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-foreground leading-[1.1]">
            Where Memories Live{" "}
            <span className="bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 bg-clip-text text-transparent">
              Securely & Forever.
            </span>
          </h1>

          <p className="text-lg text-muted-foreground font-medium max-w-lg leading-relaxed">
            Create your private vault today. Store your high-resolution photos, precious moments, and videos with lightning-fast performance and total privacy.
          </p>

          <div className="flex flex-col gap-4 pt-4 w-full max-w-md">
            <div className="flex items-center gap-3.5 p-3.5 rounded-2xl border border-border/40 bg-card/40 backdrop-blur-xl shadow-xs transition-transform hover:translate-x-1">
              <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary border border-primary/20 shrink-0">
                <ShieldCheck className="size-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-foreground">100% Private & Encrypted</h4>
                <p className="text-xs text-muted-foreground">Only you hold the keys to your personal library.</p>
              </div>
            </div>

            <div className="flex items-center gap-3.5 p-3.5 rounded-2xl border border-border/40 bg-card/40 backdrop-blur-xl shadow-xs transition-transform hover:translate-x-1">
              <div className="flex size-10 items-center justify-center rounded-xl bg-indigo-500/10 text-indigo-500 border border-indigo-500/20 shrink-0">
                <Images className="size-5" />
              </div>
              <div>
                <h4 className="text-sm font-bold text-foreground">Instant Cloud Uploads</h4>
                <p className="text-xs text-muted-foreground">Drag, drop, and organize instantly across all devices.</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side: Modern Glassmorphic Form Card & Back Home Button (Slides in from Right) */}
        <div className="lg:col-span-6 w-full flex flex-col items-center animate-in fade-in slide-in-from-right-8 duration-700">
          <div className="relative overflow-hidden w-full rounded-[2.5rem] border border-border/60 bg-card/70 p-8 sm:p-10 backdrop-blur-2xl shadow-2xl transition-all hover:border-primary/40">
            {/* Inner Glow Accent */}
            <div className="absolute -right-16 -top-16 size-48 rounded-full bg-primary/10 blur-3xl pointer-events-none" />

            <div className="space-y-2 mb-6">
              <h2 className="text-2xl font-bold tracking-tight text-foreground">Create Account</h2>
              <p className="text-sm text-muted-foreground">Register to start storing your photos and videos.</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div className="space-y-1.5">
                <Label htmlFor="name">Name</Label>
                <Input
                  id="name"
                  autoComplete="name"
                  placeholder="Your name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={errors.name ? "name-error" : undefined}
                  className="h-11 rounded-xl bg-background/50 border-border/60 focus:border-primary transition-all"
                />
                {errors.name && (
                  <p id="name-error" className="text-xs text-destructive">
                    {errors.name}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@gmail.com"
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
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  autoComplete="new-password"
                  placeholder="At least 8 characters"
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

              <div className="space-y-1.5">
                <Label htmlFor="confirmPassword">Confirm Password</Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Re-enter your password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  aria-invalid={Boolean(errors.confirmPassword)}
                  aria-describedby={
                    errors.confirmPassword ? "confirm-password-error" : undefined
                  }
                  className="h-11 rounded-xl bg-background/50 border-border/60 focus:border-primary transition-all"
                />
                {errors.confirmPassword && (
                  <p id="confirm-password-error" className="text-xs text-destructive">
                    {errors.confirmPassword}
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
                    Creating account...
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    <span>Create Account</span>
                    <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
                  </span>
                )}
              </Button>
            </form>

            <div className="mt-6 text-center text-sm text-muted-foreground border-t border-border/40 pt-4">
              Already have an account?{" "}
              <Link href="/login" className="font-semibold text-primary hover:underline transition-colors">
                Login
              </Link>
            </div>
          </div>

          {/* Stylish Back to Home Button right beneath the register form card */}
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