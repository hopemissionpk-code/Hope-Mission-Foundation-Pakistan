import { ObjectId, type Binary } from "mongodb";
import { db } from "@/lib/db";

// Serves an image uploaded from the admin panel. Each upload gets a new id, so it can be cached forever.
export async function GET(_req: Request, { params }: RouteContext<"/api/images/[id]">) {
  const { id } = await params;
  if (!ObjectId.isValid(id)) return new Response(null, { status: 404 });
  const img = await (await db()).collection<{ data: Binary; type: string }>("images").findOne({ _id: new ObjectId(id) });
  if (!img) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(img.data.buffer), { headers: { "content-type": img.type, "cache-control": "public, max-age=31536000, immutable" } });
}
