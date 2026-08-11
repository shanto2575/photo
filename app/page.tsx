import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-8 px-6 py-24 text-center">
      <div className="flex flex-col items-center gap-4">
        <h1 className="max-w-2xl text-4xl font-semibold tracking-tight sm:text-5xl">
          Your Personal Media Vault
        </h1>
        <p className="max-w-xl text-lg text-muted-foreground">
          Store your photos and videos. Keep your memories organized and
          accessible.
        </p>
      </div>
      <div className="flex items-center gap-3">
        <Button asChild size="lg">
          <Link href="/register">Get Started</Link>
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link href="/login">Login</Link>
        </Button>
      </div>
    </main>
  );
}