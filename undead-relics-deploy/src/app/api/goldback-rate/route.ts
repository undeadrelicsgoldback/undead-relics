import { NextResponse } from "next/server";
import { getGoldbackRate } from "@/lib/goldback-rate";

export const dynamic = "force-dynamic";

export async function GET() {
  const rate = await getGoldbackRate();
  return NextResponse.json(rate);
}
