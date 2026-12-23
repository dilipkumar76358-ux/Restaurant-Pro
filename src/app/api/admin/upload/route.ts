import { NextResponse } from "next/server";
import { authorizeAdminRequest } from "@/lib/admin-helpers";
import { checkRateLimit } from "@/lib/rate-limit";

const ALLOWED_BUCKETS = new Set(["food-images", "promo-banners"]);
const ALLOWED_TYPES = new Map<string, string>([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
]);
const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

/**
 * Verifies actual file magic bytes so spoofed Content-Type headers cannot
 * upload non-image payloads into Supabase Storage.
 */
function matchesImageMagicBytes(
  buf: Buffer,
  expectedMime: string
): boolean {
  if (buf.length < 12) return false;

  if (expectedMime === "image/jpeg") {
    return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
  }

  if (expectedMime === "image/png") {
    return (
      buf[0] === 0x89 &&
      buf[1] === 0x50 &&
      buf[2] === 0x4e &&
      buf[3] === 0x47 &&
      buf[4] === 0x0d &&
      buf[5] === 0x0a &&
      buf[6] === 0x1a &&
      buf[7] === 0x0a
    );
  }

  if (expectedMime === "image/webp") {
    const riff = buf.subarray(0, 4).toString("ascii") === "RIFF";
    const webp = buf.subarray(8, 12).toString("ascii") === "WEBP";
    return riff && webp;
  }

  return false;
}

export async function POST(request: Request) {
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Invalid multipart form data." },
      { status: 400 }
    );
  }

  const bucket = String(formData.get("bucket") ?? "food-images");
  const restaurantId = String(formData.get("restaurantId") ?? "").trim() || null;
  const file = formData.get("file");

  if (!ALLOWED_BUCKETS.has(bucket)) {
    return NextResponse.json({ error: "Invalid storage bucket." }, { status: 400 });
  }

  const auth = await authorizeAdminRequest(restaurantId, [
    "restaurant_admin",
    "restaurant_manager",
  ]);
  if (!auth.ok) return auth.response;

  const rl = checkRateLimit(`admin_upload:${auth.ctx.userId}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Upload rate limit reached. Please wait a moment." },
      {
        status: 429,
        headers: { "Retry-After": String(rl.retryAfterSeconds) },
      }
    );
  }

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Image file is required." }, { status: 400 });
  }

  const ext = ALLOWED_TYPES.get(file.type);
  if (!ext) {
    return NextResponse.json(
      { error: "Only JPEG, PNG, and WebP images are permitted." },
      { status: 400 }
    );
  }

  if (file.size <= 0 || file.size > MAX_BYTES) {
    return NextResponse.json(
      { error: "Image must be smaller than 5 MB." },
      { status: 400 }
    );
  }

  const safeBase = file.name
    .toLowerCase()
    .replace(/\.[^.]+$/, "")
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40) || "dish";

  const objectPath = `${auth.restaurantId}/${Date.now()}-${safeBase}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  if (!matchesImageMagicBytes(buffer, file.type)) {
    return NextResponse.json(
      { error: "File contents do not match a valid JPEG, PNG, or WebP image." },
      { status: 400 }
    );
  }

  const { error: uploadError } = await auth.supabase.storage
    .from(bucket)
    .upload(objectPath, buffer, {
      contentType: file.type,
      upsert: false,
    });

  if (uploadError) {
    return NextResponse.json({ error: uploadError.message }, { status: 400 });
  }

  const { data } = auth.supabase.storage.from(bucket).getPublicUrl(objectPath);

  return NextResponse.json({
    publicUrl: data.publicUrl,
    path: objectPath,
    bucket,
  });
}
