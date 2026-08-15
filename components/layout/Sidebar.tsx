"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Database, HardDrive, LogOut, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { SidebarNav } from "@/components/layout/SidebarNav";
import { StorageWidget } from "@/components/layout/StorageWidget";
import { signOut } from "@/lib/auth-client";

export function Sidebar() {
  const router = useRouter();

  async function handleLogout() {
    await signOut();
    toast.success("Logged out successfully");
    router.push("/login");
    router.refresh();
  }

  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 flex-col border-r border-border/60 bg-card/60 backdrop-blur-2xl shadow-xl md:flex">
      {/* Background Decorative Glow */}
      <div className="absolute top-0 left-0 size-48 rounded-full bg-primary/10 blur-3xl pointer-events-none" />

      {/* Brand Header */}
      <div className="relative flex h-20 items-center justify-between border-b border-border/40 px-6">
        <Link
          href="/dashboard"
          className="group flex items-center gap-3 font-bold tracking-tight text-foreground transition-transform hover:scale-[1.02]"
        >
          <div className="flex size-10 items-center justify-center rounded-2xl bg-primary/10 text-primary border border-primary/20 shadow-inner transition-transform group-hover:rotate-12">
            <Database className="size-5" aria-hidden="true" />
          </div>
          <div className="flex flex-col">
            <span className="text-lg font-extrabold tracking-tight flex items-center gap-1.5 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 bg-clip-text text-transparent">
              Memories
              {/* <Sparkles className="size-3.5 text-primary animate-pulse" /> */}
            </span>
            <span className="text-[10px] tracking-wide text-muted-foreground font-normal">
              Every Memory, Perfectly Captured & Kept
            </span>
          </div>
        </Link>
      </div>

      {/* Navigation Links Area */}
      <div className="flex-1 overflow-y-auto px-4 py-6 scrollbar-none">
        <SidebarNav />
      </div>

      {/* Bottom Footer Section (Storage & Logout) */}
      <div className="relative space-y-4 border-t border-border/40 p-5 bg-background/30 backdrop-blur-md">
        <div className="rounded-2xl border border-border/40 bg-card/50 p-3 shadow-xs backdrop-blur-xl">
          <StorageWidget />
        </div>

        <Button
          variant="ghost"
          className="w-full justify-start gap-3 h-11 px-4 rounded-xl font-medium text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all group"
          onClick={handleLogout}
        >
          <div className="flex size-8 items-center justify-center rounded-lg bg-muted/60 text-muted-foreground group-hover:bg-destructive/20 group-hover:text-destructive transition-colors">
            <LogOut className="size-4" aria-hidden="true" />
          </div>
          <span>Logout</span>
        </Button>
      </div>
    </aside>
  );
}