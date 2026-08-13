import "server-only";
import mongoose from "mongoose";
import type { MediaSort } from "@/types/media";

/**
 * Every sort gets a deterministic `_id` tie-breaker (same direction as the
 * primary key). skip/limit pagination is only page-stable when the total
 * order is unique: tied `createdAt` (same-ms batch uploads), `originalName`
 * (identical filenames) or `size` (duplicate files) made two pages overlap,
 * so the same media could appear twice in the gallery (React duplicate key).
 */
export const SORT_MAP: Record<MediaSort, Record<string, 1 | -1>> = {
  newest: { createdAt: -1, _id: -1 },
  oldest: { createdAt: 1, _id: 1 },
  "name-asc": { originalName: 1, _id: 1 },
  "name-desc": { originalName: -1, _id: -1 },
  "size-desc": { size: -1, _id: -1 },
  "size-asc": { size: 1, _id: 1 },
};

export function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export interface ParsedMediaQuery {
  filter: Record<string, unknown>;
  sort: Record<string, 1 | -1>;
  page: number;
  limit: number;
}

/**
 * Single source of truth for `GET /api/media`-style query params:
 * type / formats (comma-separated or repeated) / favorite / dateFrom / dateTo /
 * search / sort / page / limit. `extra` is merged into the filter so callers
 * scope by owner and trash state without duplicating the parsing.
 */
export function parseMediaQuery(
  url: URL,
  userId: string,
  extra: Record<string, unknown> = {},
): ParsedMediaQuery {
  const params = url.searchParams;

  const page = Math.max(1, Number(params.get("page") ?? 1) || 1);
  const limit = Math.min(100, Math.max(1, Number(params.get("limit") ?? 40) || 40));
  const sortParam = params.get("sort");
  const sort: MediaSort =
    sortParam && sortParam in SORT_MAP ? (sortParam as MediaSort) : "newest";

  const filter: Record<string, unknown> = {
    userId: new mongoose.Types.ObjectId(userId),
    ...extra,
  };

  const type = params.get("type");
  if (type === "image" || type === "video") filter.type = type;

  const formats = params.getAll("format").flatMap((f) => f.split(",")).concat(
    params.getAll("formats").flatMap((f) => f.split(",")),
  );
  if (formats.length > 0) {
    const clean = [...new Set(formats.map((f) => f.trim().toLowerCase()).filter(Boolean))];
    if (clean.length === 1) filter.format = clean[0];
    else if (clean.length > 1) filter.format = { $in: clean };
  }

  if (params.get("favorite") === "true" || params.get("favorite") === "1") {
    filter.isFavorite = true;
  }

  const dateFrom = params.get("dateFrom");
  if (dateFrom && !Number.isNaN(Date.parse(dateFrom))) {
    filter.createdAt = { ...(filter.createdAt as object | undefined), $gte: new Date(dateFrom) };
  }
  const dateTo = params.get("dateTo");
  if (dateTo && !Number.isNaN(Date.parse(dateTo))) {
    // Date-only values (e.g. `<input type="date">`) should include the whole day.
    const end = /^\d{4}-\d{2}-\d{2}$/.test(dateTo)
      ? new Date(`${dateTo}T23:59:59.999Z`)
      : new Date(dateTo);
    filter.createdAt = { ...(filter.createdAt as object | undefined), $lte: end };
  }

  const search = params.get("search");
  if (search) {
    filter.originalName = { $regex: escapeRegex(search), $options: "i" };
  }

  return { filter, sort: SORT_MAP[sort], page, limit };
}
