import "server-only";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  image?: string | null;
}

export type SessionResult =
  | { ok: true; user: SessionUser }
  | { ok: false; response: NextResponse };

export async function requireSession(request: Request): Promise<SessionResult> {
  let session;
  try {
    session = await auth.api.getSession({ headers: request.headers });
  } catch {
    return { ok: false, response: NextResponse.json({ error: "Failed to get session" }, { status: 401 }) };
  }
  if (!session?.user?.id) {
    return { ok: false, response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }
  return {
    ok: true,
    user: {
      id: session.user.id,
      name: session.user.name,
      email: session.user.email,
      image: session.user.image,
    },
  };
}