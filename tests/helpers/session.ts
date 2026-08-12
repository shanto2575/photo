import type { SessionUser } from "@/lib/api";

/**
 * Session control for tests: the global `@/lib/auth` mock reads
 * `globalThis.__testSession`; tests switch identities with `setSession`.
 * The setup file clears it before each test (default: unauthenticated).
 */

export const TEST_USER_A: SessionUser = {
  id: "64b000000000000000000001",
  name: "Alice",
  email: "alice@test.dev",
};

export const TEST_USER_B: SessionUser = {
  id: "64b000000000000000000002",
  name: "Bob",
  email: "bob@test.dev",
};

export function setSession(user: SessionUser | null): void {
  (globalThis as { __testSession?: SessionUser | null }).__testSession = user;
}

/** Media id that is structurally valid but absent from the fake store. */
export const MISSING_ID = "64c000000000000000000000";

export function jsonRequest(url: string, init?: RequestInit): Request {
  return new Request(url, {
    ...init,
    headers: { "content-type": "application/json", ...(init?.headers ?? {}) },
  });
}