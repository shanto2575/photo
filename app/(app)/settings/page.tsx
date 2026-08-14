"use client";

import { useTheme } from "next-themes";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  RadioGroup,
  RadioGroupItem,
} from "@/components/ui/radio-group";
import { Button } from "@/components/ui/button";
import { formatBytes } from "@/lib/config";
import { useSession } from "@/lib/auth-client";
import { useStorage } from "@/hooks/useStorage";
import { Monitor, Moon, Sun, ArrowUpRight, HardDrive, User, Palette } from "lucide-react";
import Link from "next/link";

const THEME_OPTIONS = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
] as const;

export default function SettingsPage() {
  const { data: session } = useSession();
  const { data: storage, loading: storageLoading } = useStorage();
  const { theme, setTheme } = useTheme();
  const user = session?.user as
    | { id: string; name: string; email: string; emailVerified: boolean }
    | undefined;

  const initials = (user?.name ?? "?")
    .split(/\s+/)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8 pb-10">
      {/* Page Header */}
      <div className="flex flex-col gap-1.5">
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground">
          Manage your account settings, storage preferences, and application appearance.
        </p>
      </div>

      {/* Account Section */}
      <Card className="border-border/50 shadow-sm transition-all hover:shadow-md">
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4">
          <div className="flex items-center gap-4">
            <Avatar className="size-14 ring-2 ring-primary/10">
              <AvatarFallback className="bg-primary/5 text-primary font-semibold text-lg">{initials}</AvatarFallback>
            </Avatar>
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2">
                <CardTitle className="truncate text-lg">{user?.name ?? "…"}</CardTitle>
                {user?.emailVerified && (
                  <Badge variant="secondary" className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 border-0">
                    Verified
                  </Badge>
                )}
              </div>
              <CardDescription className="truncate">{user?.email ?? "…"}</CardDescription>
            </div>
          </div>
          
          {/* Modern Edit Profile Button */}
          <Button variant="outline" size="sm" className="gap-1.5 self-start sm:self-auto shadow-xs" asChild>
            <Link href="/profile">
              <User className="size-4 text-muted-foreground" />
              <span>Edit Profile</span>
            </Link>
          </Button>
        </CardHeader>
      </Card>

      {/* Storage Section */}
      <Card className="border-border/50 shadow-sm transition-all hover:shadow-md">
        <CardHeader className="flex flex-row items-center gap-3 pb-4">
          <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <HardDrive className="size-5" />
          </div>
          <div>
            <CardTitle className="text-lg">Storage</CardTitle>
            <CardDescription>
              Your media usage against your account limit.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground font-medium">Used Space</span>
            <span className="font-semibold tabular-nums">
              {storageLoading || !storage ? "…" : `${formatBytes(storage.used)} / ${formatBytes(storage.limit)}`}
            </span>
          </div>
          <Progress
            value={storageLoading ? 0 : storage?.percent ?? 0}
            aria-label={`${storage?.percent ?? 0}% of storage used`}
            className="h-2.5"
          />
          <div className="rounded-lg bg-muted/50 p-3 text-xs text-muted-foreground flex flex-wrap gap-x-4 gap-y-1">
            {storageLoading || !storage ? (
              <span>Loading storage breakdown…</span>
            ) : (
              <>
                <span className="font-medium text-foreground">{storage.percent}% used</span>
                <span>•</span>
                <span>Images: <strong className="text-foreground font-medium">{formatBytes(storage.images)}</strong></span>
                <span>•</span>
                <span>Videos: <strong className="text-foreground font-medium">{formatBytes(storage.videos)}</strong></span>
              </>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Appearance Section */}
      <Card className="border-border/50 shadow-sm transition-all hover:shadow-md">
        <CardHeader className="flex flex-row items-center gap-3 pb-4">
          <div className="flex size-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Palette className="size-5" />
          </div>
          <div>
            <CardTitle className="text-lg">Appearance</CardTitle>
            <CardDescription>Customize how MediaVault looks on your device.</CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          <RadioGroup
            value={theme ?? "system"}
            onValueChange={(value) => setTheme(value as (typeof THEME_OPTIONS)[number]["value"])}
            className="grid gap-3 sm:grid-cols-3"
          >
            {THEME_OPTIONS.map((option) => {
              const Icon = option.icon;
              return (
                <Label
                  key={option.value}
                  htmlFor={`theme-${option.value}`}
                  className="flex cursor-pointer flex-col items-center gap-2.5 rounded-xl border border-border/70 p-4 text-sm font-medium transition-all hover:bg-accent/60 hover:border-border has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-primary/5 has-[[data-state=checked]]:text-primary shadow-2xs"
                >
                  <RadioGroupItem
                    id={`theme-${option.value}`}
                    value={option.value}
                    className="sr-only"
                  />
                  <div className="flex size-10 items-center justify-center rounded-lg bg-background border shadow-xs">
                    <Icon className="h-5 v-5" aria-hidden="true" />
                  </div>
                  <span>{option.label}</span>
                </Label>
              );
            })}
          </RadioGroup>
        </CardContent>
      </Card>
    </div>
  );
}