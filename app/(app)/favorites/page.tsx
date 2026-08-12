import type { Metadata } from "next";
import { GalleryPage } from "@/components/media/GalleryPage";

export const metadata: Metadata = { title: "Favorites" };

export default function FavoritesPage() {
  return (
    <GalleryPage
      baseFilters={{ favorite: true }}
      endpoint="/api/favorites"
      heading="Favorites"
      emptyTitle="No favorite media yet"
      emptyDescription="Tap the heart on any photo or video to keep it here."
    />
  );
}
