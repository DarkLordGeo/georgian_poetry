import { legacyRedirect } from "@/lib/legacy";

export async function GET(_: Request, { params }: { params: Promise<{ path?: string[] }> }) {
  return legacyRedirect((await params).path);
}
