import { getStoreData } from "@/lib/store";
import type { GoldbackRateData } from "@/types/store";

const LIVE_FEED_URL = "https://api.staktrakr.com/data/v2/goldback/latest.json";
const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes
const FALLBACK_RATE_USD = 7.25;

let cachedRate: {
  data: GoldbackRateData;
  fetchedAt: number;
} | null = null;

export async function getGoldbackRate(): Promise<GoldbackRateData> {
  const store = await getStoreData();

  if (store.settings.manualGoldbackRateUsd > 0) {
    return {
      rateUsd: store.settings.manualGoldbackRateUsd,
      updatedAt: new Date().toISOString(),
      source: "Owner Manual Rate",
      isLive: false,
      isManualOverride: true,
    };
  }

  const now = Date.now();
  if (cachedRate && now - cachedRate.fetchedAt < CACHE_TTL_MS) {
    return cachedRate.data;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(LIVE_FEED_URL, {
      signal: controller.signal,
      cache: "no-store",
    });
    clearTimeout(timer);

    if (res.ok) {
      const json = (await res.json()) as {
        data?: { g1_usd?: number; t?: string; source?: string };
        generated_at?: string;
      };
      const rate = Number(json.data?.g1_usd);
      if (Number.isFinite(rate) && rate > 0) {
        const liveData: GoldbackRateData = {
          rateUsd: Number(rate.toFixed(2)),
          updatedAt:
            json.data?.t || json.generated_at || new Date().toISOString(),
          source: json.data?.source || "goldback.com",
          isLive: true,
          isManualOverride: false,
        };
        cachedRate = { data: liveData, fetchedAt: now };
        return liveData;
      }
    }
  } catch {
    // Fall back to previous cache or default rate if network is unavailable
  }

  if (cachedRate) {
    return cachedRate.data;
  }

  return {
    rateUsd: FALLBACK_RATE_USD,
    updatedAt: new Date().toISOString(),
    source: "goldback.com (cached fallback)",
    isLive: false,
    isManualOverride: false,
  };
}
