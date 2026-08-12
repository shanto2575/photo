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
import { formatBytes } from "@/lib/config";
import { useSession } from "@/lib/auth-client";
import { useStorage } from "@/hooks/useStorage";
import { Monitor, Moon, Sun } from "lucide-react";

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
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground">
          Manage your account, storage, and appearance.
        </p>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center gap-4">
          <Avatar className="size-12">
            <AvatarFallback>{initials}</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <CardTitle className="truncate">{user?.name ?? "…"}</CardTitle>
            <CardDescription className="truncate">{user?.email ?? "…"}</CardDescription>
          </div>
          {user?.emailVerified && <Badge variant="outline">Verified</Badge>}
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          Edit your name or password from your{" "}
          <a href="/profile" className="font-medium text-primary underline-offset-4 hover:underline">
            profile page
          </a>
          .
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Storage</CardTitle>
          <CardDescription>
            Your media usage against your account limit.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Used</span>
            <span className="font-medium tabular-nums">
              {storageLoading || !storage ? "…" : `${formatBytes(storage.used)} / ${formatBytes(storage.limit)}`}
            </span>
          </div>
          <Progress
            value={storageLoading ? 0 : storage?.percent ?? 0}
            aria-label={`${storage?.percent ?? 0}% of storage used`}
          />
          <p className="text-xs text-muted-foreground">
            {storageLoading || !storage
              ? "Loading…"
              : `${storage.percent}% used · Images ${formatBytes(storage.images)} · Videos ${formatBytes(storage.videos)}`}
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Appearance</CardTitle>
          <CardDescription>Choose how MediaVault looks for you.</CardDescription>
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
                  className="flex cursor-pointer flex-col items-center gap-2 rounded-lg border p-4 text-sm font-medium hover:bg-accent has-[[data-state=checked]]:border-primary"
                >
                  <RadioGroupItem
                    id={`theme-${option.value}`}
                    value={option.value}
                    className="sr-only"
                  />
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  {option.label}
                </Label>
              );
            })}
          </RadioGroup>
        </CardContent>
      </Card>
    </div>
  );
}