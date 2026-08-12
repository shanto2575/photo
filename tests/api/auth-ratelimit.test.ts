import { describe, expect, it } from "vitest";

const { POST } = await import("@/app/api/auth/[...all]/route");

function authRequest(pathname: string, email: string): Request {
  return new Request(`http://localhost${pathname}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password: "supersecret1" }),
  });
}

/**
 * The global `@/lib/auth` mock's `handler` returns 200 — so any non-429
 * response proves the request was forwarded past the rate limiter.
 */
describe("POST /api/auth/* (rate limiting)", () => {
  it("allows 10 sign-in attempts per IP+email, then 429s", async () => {
    for (let i = 0; i < 10; i += 1) {
      const res = await POST(authRequest("/api/auth/sign-in/email", "alice@test.dev"));
      expect(res.status).toBe(200);
    }
    const blocked = await POST(authRequest("/api/auth/sign-in/email", "alice@test.dev"));
    expect(blocked.status).toBe(429);
    expect(Number(blocked.headers.get("retry-after"))).toBeGreaterThan(0);
    await expect(blocked.json()).resolves.toEqual({
      error: "Too many attempts. Please try again later.",
    });
  });

  it("gives a different email its own quota", async () => {
    for (let i = 0; i < 10; i += 1) {
      await POST(authRequest("/api/auth/sign-in/email", "alice@test.dev"));
    }
    const fresh = await POST(authRequest("/api/auth/sign-in/email", "bob@test.dev"));
    expect(fresh.status).toBe(200);
  });

  it("limits sign-up to 5 per IP+email", async () => {
    for (let i = 0; i < 5; i += 1) {
      const res = await POST(authRequest("/api/auth/sign-up/email", "new@test.dev"));
      expect(res.status).toBe(200);
    }
    const blocked = await POST(authRequest("/api/auth/sign-up/email", "new@test.dev"));
    expect(blocked.status).toBe(429);
  });

  it("does not rate-limit non-credential endpoints", async () => {
    for (let i = 0; i < 30; i += 1) {
      const res = await POST(authRequest("/api/auth/get-session", "alice@test.dev"));
      expect(res.status).toBe(200);
    }
  });
});