import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { recordCompletedPurchase } from "@/lib/analytics";

export async function POST(request: NextRequest) {
  const stripeKey = process.env.STRIPE_SECRET_KEY;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!stripeKey || !webhookSecret) {
    return NextResponse.json(
      { error: "Stripe webhook is not configured." },
      { status: 503 }
    );
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json(
      { error: "Missing stripe-signature header." },
      { status: 400 }
    );
  }

  const rawBody = await request.text();
  const stripe = new Stripe(stripeKey);

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Invalid webhook signature.";
    return NextResponse.json({ error: message }, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object as Stripe.Checkout.Session;

    let parsedItems: Array<{
      productId: string;
      name: string;
      quantity: number;
      lineTotalCents: number;
    }> = [];

    if (session.metadata?.items) {
      try {
        const raw = JSON.parse(session.metadata.items) as Array<{
          id: string;
          n: string;
          q: number;
          t: number;
        }>;
        parsedItems = raw.map((entry) => ({
          productId: String(entry.id),
          name: String(entry.n),
          quantity: Number(entry.q) || 1,
          lineTotalCents: Number(entry.t) || 0,
        }));
      } catch {
        // Ignore malformed metadata; still record aggregate totals
      }
    }

    const totalCents = session.amount_total ?? 0;
    const subtotalCents = session.amount_subtotal ?? totalCents;
    const shippingCents = session.total_details?.amount_shipping ?? 0;

    await recordCompletedPurchase({
      sessionId: session.id,
      items: parsedItems,
      subtotalCents,
      shippingCents,
      totalCents,
      mode: "stripe",
    });
  }

  return NextResponse.json({ received: true });
}
