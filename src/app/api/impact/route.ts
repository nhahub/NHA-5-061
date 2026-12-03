// GET /api/impact: public impact numbers, all counted from the database (see lib/impact.ts).
import { NextResponse, connection } from "next/server";
import { handle } from "@/lib/api";
import { getImpact } from "@/lib/impact";

export const GET = handle(async () => {
  await connection(); // always fresh, never cached at build time
  return NextResponse.json(await getImpact());
});
