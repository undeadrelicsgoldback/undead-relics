import { NextRequest, NextResponse } from "next/server";
import {
  recordOutboundClick,
  recordPageView,
  recordProductView,
} from "@/lib/analytics";

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as {
      type?: string;
      isNewSession?: boolean;
      productId?: string;
      productName?: string;
      target?: string;
    };

    if (body.type === "pageview") {
      await recordPageView(Boolean(body.isNewSession));
      return NextResponse.json({ ok: true });
    }

    if (body.type === "product" && body.productId && body.productName) {
      await recordProductView(body.productId, body.productName);
      return NextResponse.json({ ok: true });
    }

    if (body.type === "outbound" && body.target) {
      await recordOutboundClick(body.target);
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Invalid event." }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "Tracking error." }, { status: 400 });
  }
}
