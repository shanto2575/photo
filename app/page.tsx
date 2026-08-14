import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  FolderHeart,
  GalleryThumbnails,
  Heart,
  Download,
  Images,
  ShieldCheck,
  Sparkles,
  ArrowRight,
} from "lucide-react";

const FEATURES = [
  {
    icon: Images,
    title: "Multiple uploads",
    description: "Select many photos and videos at once, or drag & drop them in.",
  },
  {
    icon: ShieldCheck,
    title: "Secure storage",
    description: "Private by default — only you can see or access your media.",
  },
  {
    icon: GalleryThumbnails,
    title: "Fast gallery",
    description: "Optimized thumbnails and lazy loading keep the grid instant.",
  },
  {
    icon: Download,
    title: "Easy downloads",
    description: "Download any file — or a whole selection — as the original, one at a time.",
  },
  {
    icon: FolderHeart,
    title: "Albums",
    description: "Group travel, family, and project memories into collections.",
  },
  {
    icon: Heart,
    title: "Favorites",
    description: "Mark the moments that matter and find them in one tap.",
  },
];

export default function Home() {
  return (
    <main className="relative flex flex-1 flex-col items-center justify-center w-screen min-h-[calc(100vh-4rem)] overflow-x-hidden px-4 py-16 sm:px-6 lg:px-8">
      {/* Background Glow Elements covering full viewport */}
      <div className="absolute top-1/4 -left-32 size-96 rounded-full bg-primary/15 blur-[120px] pointer-events-none" />
      <div className="absolute bottom-1/4 -right-32 size-96 rounded-full bg-indigo-500/15 blur-[120px] pointer-events-none" />

      {/* Hero Section */}
      <div className="relative z-10 flex w-full max-w-4xl flex-col items-center gap-6 text-center">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-semibold tracking-wide uppercase backdrop-blur-md shadow-sm">
          {/* <Sparkles className="size-3.5 animate-pulse" /> */}
          <span>Every Memory, Perfectly Captured & Kept</span>
        </div>

        <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold tracking-tight text-foreground">
          Your Personal{" "}
          <span className="bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 bg-clip-text text-transparent">
            Memories
          </span>
        </h1>

        <p className="max-w-2xl text-lg sm:text-xl text-muted-foreground font-medium leading-relaxed">
          Store your photos and videos seamlessly. Keep your precious memories organized, secure, and accessible anywhere.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
          <Button 
            asChild 
            size="lg" 
            className="h-12 px-7 rounded-2xl font-semibold shadow-lg shadow-primary/25 transition-all hover:scale-105 active:scale-95 bg-primary text-primary-foreground hover:bg-primary/90 group"
          >
            <Link href="/register" className="flex items-center gap-2">
              <span>Get Started</span>
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </Button>

          <Button 
            asChild 
            size="lg" 
            variant="outline" 
            className="h-12 px-7 rounded-2xl font-semibold border-border/60 bg-card/50 hover:bg-card hover:border-primary/40 backdrop-blur-xl transition-all hover:scale-105 active:scale-95 shadow-sm"
          >
            <Link href="/login">Login</Link>
          </Button>
        </div>
      </div>

      {/* Features Grid Section */}
      <section className="relative z-10 mt-28 grid w-full max-w-6xl grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((feature) => {
          const Icon = feature.icon;
          return (
            <div
              key={feature.title}
              className="group relative flex flex-col gap-3 rounded-3xl border border-border/50 bg-card/60 p-7 backdrop-blur-xl shadow-xs transition-all duration-300 hover:border-primary/40 hover:bg-card hover:shadow-xl hover:-translate-y-1"
            >
              <div className="absolute top-0 right-0 size-32 bg-primary/5 rounded-bl-full pointer-events-none transition-all group-hover:bg-primary/10" />
              
              <div className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary border border-primary/20 shadow-inner transition-transform group-hover:scale-110">
                <Icon className="size-6" aria-hidden="true" />
              </div>

              <h2 className="text-base font-bold tracking-tight text-foreground pt-1">
                {feature.title}
              </h2>

              <p className="text-sm text-muted-foreground/90 leading-relaxed">
                {feature.description}
              </p>
            </div>
          );
        })}
      </section>
    </main>
  );
}