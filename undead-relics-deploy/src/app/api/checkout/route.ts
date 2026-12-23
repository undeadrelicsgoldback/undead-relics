import { NextRequest, NextResponse } from "next/server";
import { createSecureCheckout } from "@/lib/stripe";
import type { CartItemInput } from "@/types/store";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as { items?: CartItemInput[] };
    const origin =
      process.env.NEXT_PUBLIC_SITE_URL ||
      request.headers.get("origin") ||
      "http://localhost:3000";

    const result = await createSecureCheckout(body.items ?? [], origin);
    return NextResponse.json(result);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unable to start checkout.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
