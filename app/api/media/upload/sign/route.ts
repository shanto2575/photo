import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { createUploadSignature, mediaFolder } from "@/lib/cloudinary";
import {
  config,
  isSupportedImageFormat,
  isSupportedVideoFormat,
} from "@/lib/config";

function extOf(name: string): string {
  const i = name.lastIndexOf(".");
  return i === -1 ? "" : name.slice(i + 1).toLowerCase();
}

export async function POST(request: Request) {
  let session;
  try {
    session = await auth.api.getSession({ headers: request.headers });
  } catch {
    return NextResponse.json({ error: "Failed to get session" }, { status: 401 });
  }
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const { originalName, size, count } = (body ?? {}) as {
    originalName?: unknown;
    size?: unknown;
    count?: unknown;
  };
  if (typeof originalName !== "string" || !originalName.trim()) {
    return NextResponse.json({ error: "originalName is required" }, { status: 400 });
  }
  if (typeof size !== "number" || !Number.isFinite(size) || size <= 0) {
    return NextResponse.json({ error: "size must be a positive number" }, { status: 400 });
  }
  if (typeof count !== "number" || !Number.isInteger(count) || count <= 0 || count > config.maxFilesPerBatch) {
    return NextResponse.json({ error: `count must be 1..${config.maxFilesPerBatch}` }, { status: 400 });
  }

  const resourceType = isSupportedImageFormat(extOf(originalName)) ? "image" : isSupportedVideoFormat(extOf(originalName)) ? "video" : null;
  if (!resourceType) {
    return NextResponse.json({ error: "Unsupported file type" }, { status: 415 });
  }
  const limit =
    resourceType === "image" ? config.maxImageSizeMb * 1024 ** 2 : config.maxVideoSizeMb * 1024 ** 2;
  if (size > limit) {
    return NextResponse.json({ error: `File exceeds ${config.maxImageSizeMb}` }, { status: 413 });
  }

  const publicId = `${session.user.id.slice(0, 8)}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  const folder = mediaFolder(session.user.id);
  const params = createUploadSignature({
    folder,
    resourceType,
    publicId,
  });

  return NextResponse.json({ signature: params });
}