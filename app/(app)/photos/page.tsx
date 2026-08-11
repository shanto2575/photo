import type { Metadata } from "next";
import { GalleryPage } from "@/components/media/GalleryPage";

export const metadata: Metadata = { title: "Photos" };

export default function PhotosPage() {
  return (
    <GalleryPage
      baseFilters={{ type: "image" }}
      heading="Photos"
      emptyTitle="No photos yet"
      emptyDescription="Upload your first photos."
    />
  );
}