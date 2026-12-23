import { NextRequest, NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import path from "path";
import { getClientIp, rateLimit } from "@/lib/rate-limit";

// The extension decides how the file is served, so it comes from the content and never from the client.
const FILE_TYPES: { extension: string; type: string; matches: (bytes: Buffer) => boolean }[] = [
  { extension: ".jpg", type: "image/jpeg", matches: (b) => b.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])) },
  { extension: ".png", type: "image/png", matches: (b) => b.toString("latin1", 1, 4) === "PNG" && b[0] === 0x89 },
  { extension: ".gif", type: "image/gif", matches: (b) => /^GIF8[79]a/.test(b.toString("latin1", 0, 6)) },
  {
    extension: ".webp",
    type: "image/webp",
    matches: (b) => b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP",
  },
  { extension: ".pdf", type: "application/pdf", matches: (b) => b.toString("latin1", 0, 5) === "%PDF-" }, // Resumes
];

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB

export async function POST(req: NextRequest) {
  try {
    // Basic rate limit for public uploads
    const ip = getClientIp(req.headers);
    const { success } = rateLimit(ip, "upload");
    
    if (!success) {
      return NextResponse.json(
        { success: false, error: "Too many upload requests" },
        { status: 429 }
      );
    }

    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file || typeof file === "string") {
      return NextResponse.json(
        { success: false, error: "No file provided" },
        { status: 400 }
      );
    }

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        {
          success: false,
          error: `File too large. Maximum size is ${MAX_FILE_SIZE / 1024 / 1024}MB`,
        },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const fileType = FILE_TYPES.find(({ type, matches }) => type === file.type && matches(buffer));
    if (!fileType) {
      return NextResponse.json(
        { success: false, error: "Invalid file. Allowed: jpg, png, webp, gif, pdf" },
        { status: 400 }
      );
    }

    // Build a unique filename
    const baseName = path
      .basename(file.name, path.extname(file.name))
      .replace(/[^a-zA-Z0-9_-]/g, "_")
      .slice(0, 50);
    const uniqueName = `${baseName}-${Date.now()}${fileType.extension}`;

    // Ensure upload directory exists
    const uploadDir = path.join(process.cwd(), "public", "uploads");
    await mkdir(uploadDir, { recursive: true });

    // Write file to disk
    const filePath = path.join(uploadDir, uniqueName);
    await writeFile(filePath, buffer);

    // Return the public URL path
    const url = `/uploads/${uniqueName}`;

    return NextResponse.json({
      success: true,
      data: { url, name: uniqueName, size: file.size },
    });
  } catch (error) {
    console.error("Upload error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to upload file" },
      { status: 500 }
    );
  }
}
