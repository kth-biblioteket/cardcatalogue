import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { DATA_DIR } from "@/lib/data-dir";
import { getCatalogueConfig, imageRelPath } from "@/lib/catalogues";
import { IMAGE_WIDTHS } from "@/lib/urls";

// GET /api/image/<catalogue>/<position>[?w=240|480|960|1600]
// Serves a card picture from DATA_DIR, optionally scaled down. Without ?w the original is returned.
export async function GET(req: Request, ctx: RouteContext<"/api/image/[catalogue]/[position]">) {
  const { catalogue, position } = await ctx.params;
  const cfg = getCatalogueConfig(catalogue);
  if (!cfg || !/^\d{1,8}$/.test(position)) return new Response("Not found", { status: 404 });

  const w = Number(new URL(req.url).searchParams.get("w") ?? 0);
  if (w !== 0 && !(IMAGE_WIDTHS as readonly number[]).includes(w)) {
    return new Response("Bad width", { status: 400 });
  }

  // cfg and the numeric position are validated above, so the path cannot leave DATA_DIR.
  const file = path.join(DATA_DIR, imageRelPath(cfg, Number(position)));
  let original: Buffer;
  try {
    original = await fs.readFile(file);
  } catch {
    return new Response("Not found", { status: 404 });
  }

  const body = w ? await sharp(original).resize({ width: w, withoutEnlargement: true }).jpeg({ quality: 82 }).toBuffer() : original;
  return new Response(new Uint8Array(body), {
    headers: {
      "Content-Type": "image/jpeg",
      // The pictures never change for a given URL (a re-scan would get a new data release).
      "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
    },
  });
}
