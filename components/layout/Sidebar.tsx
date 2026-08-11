"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { HardDrive, LogOut } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { SidebarNav } from "@/components/layout/SidebarNav";
import { StorageWidget } from "@/components/layout/StorageWidget";
import { signOut } from "@/lib/auth-client";

export function Sidebar() {
  const router = useRouter();

  async function handleLogout() {
    await signOut();
    toast.success("Logged out");
    router.push("/login");
    router.refresh();
  }

  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r bg-background md:flex">
      <div className="flex h-16 items-center border-b px-6">
        <Link
          href="/dashboard"
          className="flex items-center gap-2 font-semibold tracking-tight"
        >
          <HardDrive className="size-5" aria-hidden="true" />
          MediaVault
        </Link>
      </div>
      <div className="flex-1 overflow-y-auto py-4">
        <SidebarNav />
      </div>
      <div className="space-y-3 border-t p-4">
        <StorageWidget />
        <Button
          variant="ghost"
          className="w-full justify-start text-muted-foreground"
          onClick={handleLogout}
        >
          <LogOut className="size-4" aria-hidden="true" />
          Logout
        </Button>
      </div>
    </aside>
  );
}