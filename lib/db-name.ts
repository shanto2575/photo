/**
 * Database name resolution shared by the Better Auth driver (client.db(name))
 * and Mongoose (dbName option). The URI may or may not carry a path segment;
 * both layers must land on the SAME database or auth and media end up split
 * across two collections (found during Phase 9 verification).
 */
export function dbNameFromUri(uri: string): string {
  try {
    return new URL(uri).pathname.replace(/^\//, "") || "mediavault";
  } catch {
    return "mediavault";
  }
}