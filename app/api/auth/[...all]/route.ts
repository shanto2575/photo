import { toNextJsHandler } from "better-auth/next-js";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { rateLimit, clientIp } from "@/lib/rate-limit";

const { GET, POST: authPOST, PATCH, PUT, DELETE } = toNextJsHandler(auth);

/** Per-path limits for credential endpoints (in-memory, MVP — PRD Phase 13). */
const AUTH_LIMITS: Record<string, { max: number }> = {
  "/api/auth/sign-in/email": { max: 10 },
  "/api/auth/sign-up/email": { max: 5 },
};

export async function POST(request: Request) {
  const url = new URL(request.url);
  const rule = AUTH_LIMITS[url.pathname];
  if (rule) {
    let email = "";
    try {
      const body = (await request.clone().json().catch(() => null)) as
        | { email?: unknown }
        | null;
      if (body && typeof body.email === "string") email = body.email.toLowerCase();
    } catch {
      // Clone read failed; fall back to an IP-only key.
    }
    const { allowed, retryAfter } = rateLimit(
      `auth:${url.pathname}:${clientIp(request)}:${email}`,
      rule.max,
    );
    if (!allowed) {
      return NextResponse.json(
        { error: "Too many attempts. Please try again later." },
        { status: 429, headers: { "Retry-After": String(retryAfter) } },
      );
    }
  }
  return authPOST(request);
}

export { GET, PATCH, PUT, DELETE };