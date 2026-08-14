import type { Metadata } from "next";
import { headers } from "next/headers";
import mongoose from "mongoose";
import { auth } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongoose";
import { Media } from "@/models/Media";
import { getStorageOverview } from "@/lib/storage";
import { formatBytes } from "@/lib/config";
import { GalleryPage } from "@/components/media/GalleryPage";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Image as ImageIcon, Video, Heart, HardDrive, Sparkles } from "lucide-react";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  const userId = session?.user?.id ?? "";
  await connectToDatabase();

  const oid = new mongoose.Types.ObjectId(userId);
  const base: Record<string, unknown> = { userId: oid, isDeleted: false };
  const [total, photos, videos, favorites, storage] = await Promise.all([
    Media.countDocuments(base),
    Media.countDocuments({ ...base, type: "image" }),
    Media.countDocuments({ ...base, type: "video" }),
    Media.countDocuments({ ...base, isFavorite: true }),
    getStorageOverview(userId),
  ]);

  const stats = [
    { label: "Total media", value: String(total), icon: ImageIcon, color: "text-blue-500 bg-blue-500/10" },
    { label: "Photos", value: String(photos), icon: ImageIcon, color: "text-emerald-500 bg-emerald-500/10" },
    { label: "Videos", value: String(videos), icon: Video, color: "text-violet-500 bg-violet-500/10" },
    { label: "Favorites", value: String(favorites), icon: Heart, color: "text-rose-500 bg-rose-500/10" },
  ];

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-8 pb-10">
      {/* Welcome Banner / Header */}
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center gap-2">
          <h1 className="text-3xl font-bold tracking-tight">
            Welcome back,{" "}
            <span className="bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 bg-clip-text text-transparent">
              {session?.user.name ?? "friend"}
            </span>
          </h1>
          {/* <Sparkles className="size-5 text-amber-500 animate-pulse" /> */}
        </div>
        <p className="text-sm text-muted-foreground">
          Here is a quick overview of your media library and storage status.
        </p>
      </div>

      {/* Metrics Grid */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <Card key={s.label} className="border-border/50 shadow-sm transition-all hover:shadow-md hover:border-border">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  {s.label}
                </CardTitle>
                <div className={`flex size-8 items-center justify-center rounded-lg ${s.color}`}>
                  <Icon className="size-4" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold tabular-nums text-foreground">{s.value}</div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Storage Card */}
      <Card className="border-border/50 shadow-sm transition-all hover:shadow-md">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <div className="space-y-1">
            <CardTitle className="text-lg font-semibold">Storage Overview</CardTitle>
            <p className="text-xs text-muted-foreground">Your media usage against your account quota.</p>
          </div>
          <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <HardDrive className="size-5" />
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground font-medium">Used Space</span>
            <span className="font-semibold tabular-nums text-foreground">
              {formatBytes(storage.used)}
              <span className="text-xs font-normal text-muted-foreground ml-1">
                / {formatBytes(storage.limit)}
              </span>
            </span>
          </div>

          <Progress value={storage.percent} className="h-2.5" />

          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-muted/40 p-3 text-xs text-muted-foreground border border-border/60">
            <span className="font-medium text-foreground">{storage.percent}% of total capacity used</span>
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5">
                <ImageIcon className="size-3.5 text-blue-500" aria-hidden="true" />
                Images: <strong className="text-foreground font-medium">{formatBytes(storage.images)}</strong>
              </span>
              <span className="flex items-center gap-1.5">
                <Video className="size-3.5 text-violet-500" aria-hidden="true" />
                Videos: <strong className="text-foreground font-medium">{formatBytes(storage.videos)}</strong>
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Recent Uploads Gallery Section */}
      <div className="space-y-4 pt-2">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold tracking-tight">Recent Uploads</h2>
        </div>
        <GalleryPage heading="" pageSize={12} toolbar={false} />
      </div>
    </div>
  );
}