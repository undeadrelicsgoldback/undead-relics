import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { getStoreData, upsertProduct } from "@/lib/store";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const data = await getStoreData();
  return NextResponse.json(data);
}

export async function POST(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const name = String(body.name ?? "").trim();
    const category = String(body.category ?? "goldbacks")
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .slice(0, 40);
    const priceCents = Math.round(Number(body.priceCents ?? 0));
    const stock = Math.max(0, Math.floor(Number(body.stock ?? 0)));

    if (!name || name.length > 140) {
      return NextResponse.json(
        { error: "Product name is required (max 140 chars)." },
        { status: 400 }
      );
    }
    if (!category) {
      return NextResponse.json({ error: "Category is required." }, { status: 400 });
    }
    if (!Number.isFinite(priceCents) || priceCents < 50) {
      return NextResponse.json(
        { error: "Price must be at least $0.50." },
        { status: 400 }
      );
    }

    const saved = await upsertProduct({
      id: typeof body.id === "string" && body.id ? body.id : undefined,
      name,
      category,
      priceCents,
      stock,
      featured: Boolean(body.featured),
      active: body.active !== false,
      imageUrl: String(body.imageUrl ?? "").trim(),
      shortSpecs: String(body.shortSpecs ?? "").trim().slice(0, 140),
      stateSeries:
        String(body.stateSeries ?? "").trim().slice(0, 60) || undefined,
      denomination:
        String(body.denomination ?? "").trim().slice(0, 30) || undefined,
      condition: String(body.condition ?? "").trim().slice(0, 60) || undefined,
      virtue: String(body.virtue ?? "").trim().slice(0, 100) || undefined,
      goldWeight:
        String(body.goldWeight ?? "").trim().slice(0, 60) || undefined,
      artworkMeaning:
        String(body.artworkMeaning ?? "").trim().slice(0, 600) || undefined,
      goldbackSafeUrl:
        String(body.goldbackSafeUrl ?? "").trim().slice(0, 300) || undefined,
      description: String(body.description ?? "").trim().slice(0, 1000),
    });

    return NextResponse.json({ product: saved });
  } catch (err) {
    console.error("Failed to save product:", err);
    return NextResponse.json(
      { error: "Failed to save product." },
      { status: 500 }
    );
  }
}
