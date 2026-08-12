import type { Metadata } from "next";
import { AlbumPageClient } from "@/components/albums/AlbumPageClient";

export const metadata: Metadata = { title: "Album" };

export default async function AlbumDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <AlbumPageClient albumId={id} />;
}
