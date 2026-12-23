import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { getStoreData } from "@/lib/store";
import { recordCompletedPurchase } from "@/lib/analytics";
import type { CartItemInput } from "@/types/store";

export async function POST(request: NextRequest) {
  // Only enabled when running in local demo mode without live Stripe keys
  if (process.env.STRIPE_SECRET_KEY) {
    return NextResponse.json(
      { error: "Demo purchase recording is disabled when Stripe is active." },
      { status: 403 }
    );
  }

  try {
    const body = (await request.json()) as { items?: CartItemInput[] };
    const store = await getStoreData();
    const cartItems = body.items ?? [];

    if (!Array.isArray(cartItems) || cartItems.length === 0) {
      return NextResponse.json({ error: "Cart is empty." }, { status: 400 });
    }

    const verified = cartItems.map((entry) => {
      const qty = Math.max(1, Math.floor(Number(entry.quantity) || 1));
      const product = store.products.find(
        (p) => p.id === entry.productId && p.active
      );
      if (!product) {
        throw new Error("Item not found.");
      }
      return {
        productId: product.id,
        name: product.name,
        quantity: qty,
        lineTotalCents: product.priceCents * qty,
      };
    });

    const subtotalCents = verified.reduce((s, i) => s + i.lineTotalCents, 0);
    const freeShip =
      store.settings.freeShippingThresholdCents > 0 &&
      subtotalCents >= store.settings.freeShippingThresholdCents;
    const shippingCents = freeShip ? 0 : store.settings.flatShippingCents;
    const totalCents = subtotalCents + shippingCents;

    await recordCompletedPurchase({
      sessionId: `demo_${Date.now()}_${crypto.randomBytes(3).toString("hex")}`,
      items: verified,
      subtotalCents,
      shippingCents,
      totalCents,
      mode: "demo",
    });

    return NextResponse.json({ recorded: true });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to record demo purchase.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
