import type { Metadata } from "next";
import { headers } from "next/headers";
import mongoose from "mongoose";
import { auth } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongoose";
import { Media } from "@/models/Media";
import { getUserStorage } from "@/lib/storage";
import { formatBytes } from "@/lib/config";
import { GalleryPage } from "@/components/media/GalleryPage";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Image as ImageIcon, Video, Heart, HardDrive } from "lucide-react";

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
    getUserStorage(userId),
  ]);

  const percent =
    storage.storageLimit > 0
      ? Math.min(100, Math.round((storage.storageUsed / storage.storageLimit) * 100))
      : 0;

  const stats = [
    { label: "Total media", value: String(total), icon: ImageIcon },
    { label: "Photos", value: String(photos), icon: ImageIcon },
    { label: "Videos", value: String(videos), icon: Video },
    { label: "Favorites", value: String(favorites), icon: Heart },
  ];

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Welcome back, {session?.user.name ?? "friend"}</h1>
        <p className="text-sm text-muted-foreground">Your media at a glance.</p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {s.label}
              </CardTitle>
              <s.icon className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-semibold tabular-nums">{s.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="text-sm font-medium text-muted-foreground">
            Storage used
          </CardTitle>
          <HardDrive className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <p className="text-2xl font-semibold tabular-nums">
            {formatBytes(storage.storageUsed)}
            <span className="text-sm font-normal text-muted-foreground">
              {" "}
              of {formatBytes(storage.storageLimit)}
            </span>
          </p>
          <p className="mt-1 text-xs text-muted-foreground">{percent}% used</p>
        </CardContent>
      </Card>

      <GalleryPage heading="Recent uploads" pageSize={12} toolbar={false} />
    </div>
  );
}