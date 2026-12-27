import Stripe from "stripe";
import { getStoreData } from "@/lib/store";
import { recordCheckoutStarted } from "@/lib/analytics";
import type { CartItemInput } from "@/types/store";

export interface CheckoutResult {
  mode: "stripe" | "demo";
  url?: string;
  summary?: {
    items: Array<{
      name: string;
      quantity: number;
      unitPriceCents: number;
      lineTotalCents: number;
    }>;
    subtotalCents: number;
    shippingCents: number;
    totalCents: number;
  };
}

export async function createSecureCheckout(
  cartItems: CartItemInput[],
  origin: string
): Promise<CheckoutResult> {
  const store = await getStoreData();

  if (!store.settings.checkoutEnabled) {
    throw new Error(
      "Online checkout is currently in Catalog Mode. Enable Stripe Checkout in the Admin Dashboard to accept orders."
    );
  }

  if (!Array.isArray(cartItems) || cartItems.length === 0) {
    throw new Error("Your cart is empty.");
  }

  // Server-side price and stock verification (never trust client-submitted prices)
  const verifiedItems = cartItems.map((entry) => {
    const qty = Math.floor(Number(entry.quantity));
    if (!Number.isFinite(qty) || qty <= 0) {
      throw new Error("Invalid item quantity.");
    }
    const product = store.products.find(
      (p) => p.id === entry.productId && p.active
    );
    if (!product) {
      throw new Error("One or more items in your cart are no longer available.");
    }
    if (qty > product.stock) {
      throw new Error(
        `Only ${product.stock} left in stock for ${product.name}.`
      );
    }
    return {
      product,
      quantity: qty,
      lineTotalCents: product.priceCents * qty,
    };
  });

  const subtotalCents = verifiedItems.reduce(
    (sum, i) => sum + i.lineTotalCents,
    0
  );
  const qualifiesFreeShipping =
    store.settings.freeShippingThresholdCents > 0 &&
    subtotalCents >= store.settings.freeShippingThresholdCents;
  const shippingCents = qualifiesFreeShipping
    ? 0
    : store.settings.flatShippingCents;
  const totalCents = subtotalCents + shippingCents;

  // Track anonymous checkout start for conversion analytics
  await recordCheckoutStarted().catch(() => {});

  const stripeKey = process.env.STRIPE_SECRET_KEY;

  // Local demo fallback when Stripe keys are not yet configured
  if (!stripeKey) {
    return {
      mode: "demo",
      summary: {
        items: verifiedItems.map((i) => ({
          name: i.product.name,
          quantity: i.quantity,
          unitPriceCents: i.product.priceCents,
          lineTotalCents: i.lineTotalCents,
        })),
        subtotalCents,
        shippingCents,
        totalCents,
      },
    };
  }

  const stripe = new Stripe(stripeKey);

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    payment_method_types: ["card"],
    shipping_address_collection: {
      allowed_countries: ["US"],
    },
    shipping_options: [
      {
        shipping_rate_data: {
          type: "fixed_amount",
          fixed_amount: {
            amount: shippingCents,
            currency: "usd",
          },
          display_name: qualifiesFreeShipping
            ? "Free Insured US Shipping"
            : "Standard Insured US Shipping",
          delivery_estimate: {
            minimum: { unit: "business_day", value: 3 },
            maximum: { unit: "business_day", value: 6 },
          },
        },
      },
    ],
    line_items: verifiedItems.map((i) => ({
      quantity: i.quantity,
      price_data: {
        currency: "usd",
        unit_amount: i.product.priceCents,
        product_data: {
          name: i.product.name,
          description: i.product.shortSpecs || undefined,
        },
      },
    })),
    metadata: {
      // Compact item summary (stays under Stripe's 500-char metadata limit)
      items: JSON.stringify(
        verifiedItems.map((i) => ({
          id: i.product.id,
          n: i.product.name.slice(0, 40),
          q: i.quantity,
          t: i.lineTotalCents,
        }))
      ).slice(0, 490),
      // Compact fallback for stock deduction if items JSON exceeds 490 chars
      stock: verifiedItems
        .map((i) => `${i.product.id}:${i.quantity}`)
        .join(",")
        .slice(0, 500),
    },
    success_url: `${origin}/?checkout=success`,
    cancel_url: `${origin}/?checkout=cancelled`,
  });

  return {
    mode: "stripe",
    url: session.url ?? undefined,
  };
}
