import { NextRequest, NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/auth";
import { updateSettings } from "@/lib/store";
import type { CategoryOption, FaqItem, ThemePreset } from "@/types/store";

const VALID_THEMES: ThemePreset[] = [
  "pirate-gold",
  "spectral-emerald",
  "crimson-relic",
];

export async function PATCH(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as Record<string, unknown>;

    const categories: CategoryOption[] | undefined = Array.isArray(
      body.categories
    )
      ? body.categories
          .map((c) => {
            const item = c as { id?: string; label?: string };
            const label = String(item.label ?? "").trim().slice(0, 40);
            const id =
              String(item.id ?? label)
                .trim()
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, "-")
                .replace(/(^-|-$)/g, "")
                .slice(0, 40) || "";
            return id && label ? { id, label } : null;
          })
          .filter((x): x is CategoryOption => x !== null)
      : undefined;

    const faqs: FaqItem[] | undefined = Array.isArray(body.faqs)
      ? body.faqs
          .map((f, i) => {
            const item = f as {
              id?: string;
              question?: string;
              answer?: string;
            };
            const question = String(item.question ?? "").trim().slice(0, 200);
            const answer = String(item.answer ?? "").trim().slice(0, 1200);
            return question && answer
              ? { id: String(item.id || `faq-${i + 1}`), question, answer }
              : null;
          })
          .filter((x): x is FaqItem => x !== null)
      : undefined;

    const updated = await updateSettings({
      ...(typeof body.checkoutEnabled === "boolean"
        ? { checkoutEnabled: body.checkoutEnabled }
        : {}),
      ...(typeof body.flatShippingCents === "number" &&
      body.flatShippingCents >= 0
        ? { flatShippingCents: Math.round(body.flatShippingCents) }
        : {}),
      ...(typeof body.freeShippingThresholdCents === "number" &&
      body.freeShippingThresholdCents >= 0
        ? {
            freeShippingThresholdCents: Math.round(
              body.freeShippingThresholdCents
            ),
          }
        : {}),
      ...(typeof body.announcementBanner === "string"
        ? { announcementBanner: body.announcementBanner.trim().slice(0, 200) }
        : {}),
      ...(typeof body.whatnotUrl === "string"
        ? { whatnotUrl: body.whatnotUrl.trim().slice(0, 300) }
        : {}),
      ...(typeof body.tiktokUrl === "string"
        ? { tiktokUrl: body.tiktokUrl.trim().slice(0, 300) }
        : {}),
      ...(typeof body.facebookUrl === "string"
        ? { facebookUrl: body.facebookUrl.trim().slice(0, 300) }
        : {}),
      ...(typeof body.contactEmail === "string"
        ? { contactEmail: body.contactEmail.trim().slice(0, 120) }
        : {}),
      ...(typeof body.aboutHeading === "string"
        ? { aboutHeading: body.aboutHeading.trim().slice(0, 140) }
        : {}),
      ...(typeof body.aboutStory === "string"
        ? { aboutStory: body.aboutStory.trim().slice(0, 2000) }
        : {}),
      ...(typeof body.logoUrl === "string" && body.logoUrl.trim()
        ? { logoUrl: body.logoUrl.trim().slice(0, 300) }
        : {}),
      ...(typeof body.heroBadge === "string"
        ? { heroBadge: body.heroBadge.trim().slice(0, 100) }
        : {}),
      ...(typeof body.heroTitle === "string"
        ? { heroTitle: body.heroTitle.trim().slice(0, 140) }
        : {}),
      ...(typeof body.heroHighlight === "string"
        ? { heroHighlight: body.heroHighlight.trim().slice(0, 140) }
        : {}),
      ...(typeof body.heroSubtitle === "string"
        ? { heroSubtitle: body.heroSubtitle.trim().slice(0, 600) }
        : {}),
      ...(typeof body.themePreset === "string" &&
      VALID_THEMES.includes(body.themePreset as ThemePreset)
        ? { themePreset: body.themePreset as ThemePreset }
        : {}),
      ...(typeof body.showAnnouncement === "boolean"
        ? { showAnnouncement: body.showAnnouncement }
        : {}),
      ...(typeof body.showGoldbackExchange === "boolean"
        ? { showGoldbackExchange: body.showGoldbackExchange }
        : {}),
      ...(typeof body.manualGoldbackRateUsd === "number" &&
      body.manualGoldbackRateUsd >= 0
        ? {
            manualGoldbackRateUsd: Number(
              body.manualGoldbackRateUsd.toFixed(2)
            ),
          }
        : {}),
      ...(typeof body.showAuthorizedSection === "boolean"
        ? { showAuthorizedSection: body.showAuthorizedSection }
        : {}),
      ...(typeof body.showGoldbackLore === "boolean"
        ? { showGoldbackLore: body.showGoldbackLore }
        : {}),
      ...(typeof body.showAboutSection === "boolean"
        ? { showAboutSection: body.showAboutSection }
        : {}),
      ...(typeof body.showFaqSection === "boolean"
        ? { showFaqSection: body.showFaqSection }
        : {}),
      ...(categories && categories.length > 0 ? { categories } : {}),
      ...(faqs ? { faqs } : {}),
    });

    return NextResponse.json({ settings: updated });
  } catch (err) {
    console.error("Failed to update settings:", err);
    return NextResponse.json(
      { error: "Failed to update store settings." },
      { status: 500 }
    );
  }
}
