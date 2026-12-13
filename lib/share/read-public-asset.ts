import { readFile } from "node:fs/promises";
import path from "node:path";

const MAX_BYTES = 12_000_000;

/**
 * Directories under public/ that the server never needs on disk. Next.js and
 * Vercel would otherwise copy all of public/ (about 190 MB) into every server
 * function that reads a dynamic public path, which pushes the deployment past
 * the serverless function limit. next.config.ts excludes them from the trace,
 * and readPublicAsset() fetches them from the deployment itself instead.
 */
export const PUBLIC_GLOBS_SERVED_OVER_HTTP = [
  "talisbooks/**",
  "videos/**",
  "og/**",
  "hidden-bookshelf/**",
  "product-flipbook/**",
] as const;

function candidateOrigins(): string[] {
  const origins: string[] = [];
  if (process.env.VERCEL_URL) origins.push("https://" + process.env.VERCEL_URL);
  if (process.env.NEXT_PUBLIC_SITE_URL) origins.push(process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, ""));
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    origins.push("https://" + process.env.VERCEL_PROJECT_PRODUCTION_URL);
  }
  return [...new Set(origins)];
}

/**
 * Reads a file that ships in public/. Tries the local file first (dev, tests,
 * and assets that are traced into the function), then fetches it over HTTP
 * from the deployment. Returns null when neither works.
 */
export async function readPublicAsset(publicUrlPath: string): Promise<Buffer | null> {
  const relative = publicUrlPath.replace(/^\/+/, "");
  if (!relative || relative.includes("..")) return null;
  try {
    return await readFile(path.join(process.cwd(), "public", relative));
  } catch {
    // fall through to HTTP
  }
  for (const origin of candidateOrigins()) {
    try {
      const response = await fetch(origin + "/" + relative.split("/").map(encodeURIComponent).join("/"), {
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) continue;
      // A protected preview answers with an HTML sign-in page; never treat that as an image.
      if ((response.headers.get("content-type") || "").startsWith("text/html")) continue;
      const buffer = Buffer.from(await response.arrayBuffer());
      if (buffer.length > 0 && buffer.length <= MAX_BYTES) return buffer;
    } catch {
      // try the next origin
    }
  }
  return null;
}

/** Like readPublicAsset(), but throws when the file cannot be found. */
export async function requirePublicAsset(publicUrlPath: string): Promise<Buffer> {
  const buffer = await readPublicAsset(publicUrlPath);
  if (!buffer) throw new Error("Public asset not found: " + publicUrlPath);
  return buffer;
}
