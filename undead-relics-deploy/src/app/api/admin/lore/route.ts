import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { upsertLoreEntry } from "@/lib/store";

export async function POST(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const state = String(body.state ?? "").trim().slice(0, 60);
    const denomination = String(body.denomination ?? "").trim().slice(0, 40);
    const virtue = String(body.virtue ?? "").trim().slice(0, 120);

    if (!state || !denomination || !virtue) {
      return NextResponse.json(
        { error: "State, denomination, and virtue are required." },
        { status: 400 }
      );
    }

    const rawSymbolism = Array.isArray(body.symbolism)
      ? body.symbolism.map((s) => String(s).trim()).filter(Boolean)
      : String(body.symbolism ?? "")
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean);

    const denomValueMatch = denomination.match(
      /\b(1\/4|1\/2|100|50|25|10|5|3|2|1)\b/
    );

    const saved = await upsertLoreEntry({
      id: typeof body.id === "string" && body.id ? body.id : undefined,
      state,
      denomination,
      denomValue:
        String(body.denomValue ?? "").trim() ||
        denomValueMatch?.[1] ||
        undefined,
      virtue,
      principle: String(body.principle ?? "").trim().slice(0, 200) || undefined,
      goldWeight:
        String(body.goldWeight ?? "").trim().slice(0, 80) ||
        "24k (.9999) Gold",
      year: String(body.year ?? "").trim().slice(0, 40) || "Official Series",
      artworkUrl: String(body.artworkUrl ?? "").trim().slice(0, 400),
      summary: String(body.summary ?? "").trim().slice(0, 1200),
      symbolism: rawSymbolism.slice(0, 8),
      safeUrl:
        String(body.safeUrl ?? "").trim().slice(0, 300) ||
        "https://www.goldback.com/the-goldback-safe/",
    });

    return NextResponse.json({ lore: saved });
  } catch (err) {
    console.error("Failed to save lore entry:", err);
    return NextResponse.json(
      { error: "Failed to save Goldback Lore entry." },
      { status: 500 }
    );
  }
}
