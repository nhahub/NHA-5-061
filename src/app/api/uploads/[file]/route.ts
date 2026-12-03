// GET /api/uploads/[file]: serve a stored donation photo from the uploads folder (outside public/).
// Only our own random file names are accepted (no paths, so no "../" tricks).
// Names never change, so browsers may cache a photo forever.
import { connection } from "next/server";
import { readPhoto } from "@/lib/uploads";

export async function GET(_request: Request, ctx: RouteContext<"/api/uploads/[file]">) {
  await connection();
  const photo = await readPhoto((await ctx.params).file);
  if (!photo) return new Response("Not found", { status: 404, headers: { "Content-Type": "text/plain" } });

  return new Response(new Uint8Array(photo.bytes), {
    headers: {
      "Content-Type": photo.mime,
      "Content-Length": String(photo.bytes.length),
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff", // the browser must not guess another type
      "Content-Security-Policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'",
    },
  });
}
