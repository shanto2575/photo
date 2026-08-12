import "server-only";

/**
 * In-memory sliding-window rate limiter (MVP, per-instance only — fine for a
 * single-node personal deployment; swap for Redis when scaling, PRD Phase 13).
 */

interface Bucket {
  hits: number[];
}

const buckets = new Map<string, Bucket>();
const WINDOW_MS = 60_000;

/** Prune expired buckets so a long-lived process doesn't leak memory. */
function prune(now: number): void {
  for (const [key, bucket] of buckets) {
    const fresh = bucket.hits.filter((t) => now - t < WINDOW_MS);
    if (fresh.length === 0) buckets.delete(key);
    else bucket.hits = fresh;
  }
}

export function rateLimit(
  key: string,
  max: number,
  windowMs: number = WINDOW_MS,
): { allowed: boolean; retryAfter: number } {
  const now = Date.now();
  let bucket = buckets.get(key);
  if (!bucket) {
    bucket = { hits: [] };
    buckets.set(key, bucket);
  }
  bucket.hits = bucket.hits.filter((t) => now - t < windowMs);

  if (bucket.hits.length >= max) {
    const oldest = bucket.hits[0];
    return { allowed: false, retryAfter: Math.ceil((windowMs - (now - oldest)) / 1000) };
  }

  bucket.hits.push(now);
  if (buckets.size > 10_000) prune(now);
  return { allowed: true, retryAfter: 0 };
}

/** Best-effort client IP from proxy headers (Vercel/nginx set these). */
export function clientIp(request: Request): string {
  const fwd = request.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim() || "unknown";
  return request.headers.get("x-real-ip") ?? "unknown";
}