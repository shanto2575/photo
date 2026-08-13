import "server-only";
import { v2 as cloudinary } from "cloudinary";

function getConfig(): { cloudName: string; apiKey: string; apiSecret: string } {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error("Cloudinary env vars missing (CLOUDINARY_CLOUD_NAME/API_KEY/API_SECRET)");
  }
  return { cloudName, apiKey, apiSecret };
}

const { cloudName, apiKey, apiSecret } = getConfig();

cloudinary.config({
  cloud_name: cloudName,
  api_key: apiKey,
  api_secret: apiSecret,
  secure: true,
});

export const CLOUDINARY_CLOUD_NAME = cloudName;
export const CLOUDINARY_API_KEY = apiKey;

/** Folder convention per PRD: media-vault/<userId>/ */
export function mediaFolder(userId: string): string {
  return `media-vault/${userId}`;
}

export interface UploadSignatureParams {
  folder: string;
  resourceType: "image" | "video";
  publicId: string;
  eager?: string;
}

/**
 * Params for the browser's direct Cloudinary upload.
 * Browser must not choose paths: publicId always originates here.
 */
export function createUploadSignature({
  folder,
  resourceType,
  publicId,
  eager,
}: UploadSignatureParams): Record<string, string> {
  // Cloudinary upload signing: sign all request params EXCEPT api_key,
  // cloud_name, file, resource_type and signature itself.
  const params: Record<string, string> = {
    timestamp: String(Math.floor(Date.now() / 1000)),
    folder,
    public_id: publicId,
    type: "authenticated",
  };
  if (eager) params.eager = eager;
  const signed = cloudinary.utils.sign_request(params, {
    signature_algorithm: "sha256",
  }) as Record<string, string>;
  return {
    cloud_name: cloudName,
    api_key: signed.api_key ?? "",
    timestamp: signed.timestamp ?? params.timestamp,
    signature: signed.signature,
    folder,
    public_id: publicId,
    resource_type: resourceType,
    type: "authenticated",
    ...(eager ? { eager } : {}),
  };
}

export interface CloudinaryResourceInfo {
  publicId: string;
  bytes: number;
  format: string;
  width: number | null;
  height: number | null;
  duration: number | null;
  resourceType: string;
  type: string;
  createdAt: string;
  url: string;
  secureUrl: string;
}

/** Authoritative metadata via the admin API (never trust the client). */
export async function fetchResource(
  publicId: string,
  resourceType: "image" | "video",
): Promise<CloudinaryResourceInfo> {
  const res = await cloudinary.api.resource(publicId, {
    resource_type: resourceType,
    // All app assets are uploaded with type=authenticated (PRD Architecture
    // Decisions); the default "upload" type lookup would 404 every asset.
    type: "authenticated",
    // media_metadata is required for video `duration` — verified against the
    // real account (absent without it).
    media_metadata: true,
    image_metadata: false,
    colors: false,
    faces: false,
  });
  return {
    publicId: res.public_id,
    bytes: res.bytes,
    format: res.format,
    width: res.width ?? null,
    height: res.height ?? null,
    duration: res.duration ?? null,
    resourceType: res.resource_type,
    type: res.type,
    createdAt: res.created_at,
    url: res.url,
    secureUrl: res.secure_url,
  };
}

export const IMAGE_THUMB_TRANSFORM = "w_400,c_fill,q_auto,f_auto";
export const VIDEO_POSTER_TRANSFORM = "w_400,c_fill,so_0.5";

export function imageThumbUrl(publicId: string, expiresInSeconds = 30 * 24 * 3600): string {
  return getSignedMediaUrl(publicId, {
    resourceType: "image",
    transformation: IMAGE_THUMB_TRANSFORM,
    expiresIn: expiresInSeconds,
  });
}

export function videoPosterUrl(publicId: string, expiresInSeconds = 30 * 24 * 3600): string {
  return getSignedMediaUrl(publicId, {
    resourceType: "video",
    transformation: VIDEO_POSTER_TRANSFORM,
    expiresIn: expiresInSeconds,
  });
}

export interface SignedUrlOptions {
  resourceType: "image" | "video";
  transformation?: string;
  /** e.g. ["attachment:myfile.png"] for a download-as URL */
  flags?: string[];
  expiresIn?: number;
}

/**
 * Signed authenticated-delivery URL; ~30-day default, regenerated per fetch.
 * All app assets are uploaded with type=authenticated, so delivery must use
 * the /authenticated/ segment — /upload/ URLs for such assets 404.
 */
export function getSignedMediaUrl(
  publicId: string,
  { resourceType, transformation, flags, expiresIn = 30 * 24 * 3600 }: SignedUrlOptions,
): string {
  const expiresAt = Math.floor(Date.now() / 1000) + expiresIn;
  return cloudinary.url(publicId, {
    resource_type: resourceType,
    type: "authenticated",
    // raw_transformation (not `transformation`): a plain string passed to
    // `transformation` is treated as a NAMED transform (t_... prefix in the
    // URL) and 400s — verified against the real account.
    raw_transformation: transformation,
    flags,
    sign_url: true,
    expires_at: expiresAt,
    secure: true,
  });
}

/** Permanent deletion (trash empty / media delete). */
export async function destroyAsset(
  publicId: string,
  resourceType: "image" | "video",
): Promise<void> {
  // Without type: "authenticated", the SDK targets the "upload" type and
  // silently returns { result: "not found" } — the bytes would never be
  // deleted. Verified against the real account.
  await cloudinary.uploader.destroy(publicId, {
    resource_type: resourceType,
    type: "authenticated",
  });
}