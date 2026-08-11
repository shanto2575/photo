import type { Metadata } from "next";
import { GalleryPage } from "@/components/media/GalleryPage";

export const metadata: Metadata = { title: "Videos" };

export default function VideosPage() {
  return (
    <GalleryPage
      baseFilters={{ type: "video" }}
      heading="Videos"
      emptyTitle="No videos yet"
      emptyDescription="Upload your first videos."
    />
  );
}