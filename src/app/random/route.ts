import { getAllRefs } from "@/lib/archive";
import { workHref } from "@/lib/text";

export const dynamic = "force-dynamic";

export function GET() {
  const poems = getAllRefs().filter((r) => r.genre === "poem");
  const pick = poems[Math.floor(Math.random() * poems.length)];
  return new Response(null, {
    status: 307,
    headers: { Location: pick ? workHref(pick.author, pick.slug) : "/works", "Cache-Control": "no-store" },
  });
}
