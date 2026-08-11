"use client";

import { useRouter } from "next/navigation";
import { HardDrive, LogOut, Menu } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { SidebarNav } from "@/components/layout/SidebarNav";
import { StorageWidget } from "@/components/layout/StorageWidget";
import { signOut } from "@/lib/auth-client";

export function MobileNav() {
  const router = useRouter();

  async function handleLogout() {
    await signOut();
    toast.success("Logged out");
    router.push("/login");
    router.refresh();
  }

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="md:hidden" aria-label="Open navigation">
          <Menu className="size-5" />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="flex w-72 flex-col p-0">
        <SheetTitle className="sr-only">Navigation</SheetTitle>
        <div className="flex h-16 items-center gap-2 border-b px-6 font-semibold tracking-tight">
          <HardDrive className="size-5" aria-hidden="true" />
          MediaVault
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
      </SheetContent>
    </Sheet>
  );
}