import { publishedAcquisitionVariants } from "@/lib/vigil/express/library";

export async function GET() {
  const variants = await publishedAcquisitionVariants();
  return Response.json(
    { version: 1, variants },
    { headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" } },
  );
}
