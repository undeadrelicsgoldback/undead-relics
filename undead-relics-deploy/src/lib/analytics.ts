import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import type { AnalyticsData, RecentOrderMetric } from "@/types/store";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";

const DATA_DIR = path.join(process.cwd(), "data");
const ANALYTICS_FILE = path.join(DATA_DIR, "analytics.json");

function createEmptyAnalytics(): AnalyticsData {
  return {
    totalViews: 0,
    uniqueSessions: 0,
    dailyViews: {},
    productViews: {},
    outboundClicks: {
      whatnot: 0,
      tiktok: 0,
      facebook: 0,
      "goldback-safe": 0,
    },
    checkoutStarted: 0,
    totalOrders: 0,
    totalUnitsSold: 0,
    totalRevenueCents: 0,
    totalShippingCents: 0,
    dailySales: {},
    productSales: {},
    recentOrders: [],
    processedSessionIds: [],
    lastUpdated: new Date().toISOString(),
  };
}

function getTodayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

async function writeAnalytics(data: AnalyticsData): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseAdmin();
    const { error } = await supabase.from("site_documents").upsert(
      {
        key: "analytics",
        data,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "key" }
    );
    if (error) {
      throw new Error(`Supabase analytics write failed: ${error.message}`);
    }
    return;
  }

  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmpFile = path.join(
    DATA_DIR,
    `analytics.${crypto.randomBytes(6).toString("hex")}.tmp`
  );
  await fs.writeFile(tmpFile, JSON.stringify(data, null, 2), "utf-8");
  await fs.rename(tmpFile, ANALYTICS_FILE);
}

function hydrateAnalytics(parsed: Partial<AnalyticsData>): AnalyticsData {
  const base = createEmptyAnalytics();
  return {
    ...base,
    ...parsed,
    dailyViews: parsed.dailyViews ?? {},
    productViews: parsed.productViews ?? {},
    outboundClicks: {
      ...base.outboundClicks,
      ...(parsed.outboundClicks ?? {}),
    },
    dailySales: parsed.dailySales ?? {},
    productSales: parsed.productSales ?? {},
    recentOrders: Array.isArray(parsed.recentOrders) ? parsed.recentOrders : [],
    processedSessionIds: Array.isArray(parsed.processedSessionIds)
      ? parsed.processedSessionIds
      : [],
  };
}

export async function getAnalytics(): Promise<AnalyticsData> {
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("site_documents")
      .select("data")
      .eq("key", "analytics")
      .maybeSingle();

    if (error) {
      console.error("Supabase analytics read failed:", error.message);
      return createEmptyAnalytics();
    }

    if (!data?.data) {
      const empty = createEmptyAnalytics();
      await writeAnalytics(empty);
      return empty;
    }

    return hydrateAnalytics(data.data as Partial<AnalyticsData>);
  }

  try {
    const raw = await fs.readFile(ANALYTICS_FILE, "utf-8");
    const parsed = JSON.parse(raw) as Partial<AnalyticsData>;
    return hydrateAnalytics(parsed);
  } catch {
    const empty = createEmptyAnalytics();
    await writeAnalytics(empty);
    return empty;
  }
}

export async function recordPageView(isNewSession: boolean): Promise<void> {
  const data = await getAnalytics();
  const today = getTodayKey();
  const day = data.dailyViews[today] ?? { views: 0, sessions: 0 };

  data.totalViews += 1;
  day.views += 1;
  if (isNewSession) {
    data.uniqueSessions += 1;
    day.sessions += 1;
  }
  data.dailyViews[today] = day;

  const sortedDays = Object.keys(data.dailyViews).sort();
  if (sortedDays.length > 30) {
    for (const oldDay of sortedDays.slice(0, sortedDays.length - 30)) {
      delete data.dailyViews[oldDay];
    }
  }

  data.lastUpdated = new Date().toISOString();
  await writeAnalytics(data);
}

export async function recordProductView(
  productId: string,
  productName: string
): Promise<void> {
  const id = productId.trim().slice(0, 80);
  const name = productName.trim().slice(0, 140);
  if (!id || !name) return;

  const data = await getAnalytics();
  const existing = data.productViews[id] ?? { name, views: 0 };
  data.productViews[id] = { name, views: existing.views + 1 };
  data.lastUpdated = new Date().toISOString();
  await writeAnalytics(data);
}

export async function recordOutboundClick(target: string): Promise<void> {
  const allowed = ["whatnot", "tiktok", "facebook", "goldback-safe"];
  if (!allowed.includes(target)) return;

  const data = await getAnalytics();
  data.outboundClicks[target] = (data.outboundClicks[target] ?? 0) + 1;
  data.lastUpdated = new Date().toISOString();
  await writeAnalytics(data);
}

export async function recordCheckoutStarted(): Promise<void> {
  const data = await getAnalytics();
  data.checkoutStarted += 1;
  data.lastUpdated = new Date().toISOString();
  await writeAnalytics(data);
}

export interface PurchaseRecordInput {
  sessionId: string;
  items: Array<{
    productId: string;
    name: string;
    quantity: number;
    lineTotalCents: number;
  }>;
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
  mode: "stripe" | "demo";
}

export async function recordCompletedPurchase(
  input: PurchaseRecordInput
): Promise<boolean> {
  const data = await getAnalytics();

  // Idempotency check so Stripe webhook retries never double-count
  if (data.processedSessionIds.includes(input.sessionId)) {
    return false;
  }

  const today = getTodayKey();
  const unitCount = input.items.reduce((sum, i) => sum + i.quantity, 0);

  data.totalOrders += 1;
  data.totalUnitsSold += unitCount;
  data.totalRevenueCents += input.totalCents;
  data.totalShippingCents += input.shippingCents;

  const day = data.dailySales[today] ?? {
    orders: 0,
    units: 0,
    revenueCents: 0,
  };
  day.orders += 1;
  day.units += unitCount;
  day.revenueCents += input.totalCents;
  data.dailySales[today] = day;

  const sortedSaleDays = Object.keys(data.dailySales).sort();
  if (sortedSaleDays.length > 30) {
    for (const oldDay of sortedSaleDays.slice(0, sortedSaleDays.length - 30)) {
      delete data.dailySales[oldDay];
    }
  }

  for (const item of input.items) {
    const existing = data.productSales[item.productId] ?? {
      name: item.name,
      units: 0,
      revenueCents: 0,
    };
    data.productSales[item.productId] = {
      name: item.name,
      units: existing.units + item.quantity,
      revenueCents: existing.revenueCents + item.lineTotalCents,
    };
  }

  const orderEntry: RecentOrderMetric = {
    id: input.sessionId.slice(-10),
    date: new Date().toISOString(),
    itemCount: unitCount,
    subtotalCents: input.subtotalCents,
    shippingCents: input.shippingCents,
    totalCents: input.totalCents,
    mode: input.mode,
  };
  data.recentOrders = [orderEntry, ...data.recentOrders].slice(0, 12);
  data.processedSessionIds = [
    input.sessionId,
    ...data.processedSessionIds,
  ].slice(0, 200);
  data.lastUpdated = new Date().toISOString();

  await writeAnalytics(data);
  return true;
}

export async function resetAnalytics(): Promise<AnalyticsData> {
  const empty = createEmptyAnalytics();
  await writeAnalytics(empty);
  return empty;
}
