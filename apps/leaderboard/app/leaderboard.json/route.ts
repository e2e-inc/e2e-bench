import { loadLeaderboard } from "@/lib/load";

export const dynamic = "force-static";

/** The published results, so other sites can load the same data. */
export async function GET() {
  return Response.json(await loadLeaderboard());
}
