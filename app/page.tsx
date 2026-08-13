import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  FolderHeart,
  GalleryThumbnails,
  Heart,
  Download,
  Images,
  ShieldCheck,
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
    <main className="flex flex-1 flex-col items-center px-6 py-24">
      <div className="flex max-w-2xl flex-col items-center gap-6 text-center">
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
          Your Personal Media Vault
        </h1>
        <p className="max-w-xl text-lg text-muted-foreground">
          Store your photos and videos. Keep your memories organized and
          accessible.
        </p>
        <div className="flex items-center gap-3">
          <Button asChild size="lg">
            <Link href="/register">Get Started</Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href="/login">Login</Link>
          </Button>
        </div>
      </div>

      <section className="mt-24 grid w-full max-w-4xl grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((feature) => {
          const Icon = feature.icon;
          return (
            <div
              key={feature.title}
              className="flex flex-col gap-3 rounded-xl border bg-card p-5"
            >
              <Icon className="h-6 w-6 text-primary" aria-hidden="true" />
              <h2 className="text-sm font-semibold">{feature.title}</h2>
              <p className="text-sm text-muted-foreground">{feature.description}</p>
            </div>
          );
        })}
      </section>
    </main>
  );
}