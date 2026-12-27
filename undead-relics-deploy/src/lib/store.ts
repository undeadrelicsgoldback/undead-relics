import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import type {
  GoldbackLoreEntry,
  Product,
  StoreData,
  StoreSettings,
} from "@/types/store";
import {
  FULL_GOLDBACK_LORE,
  FULL_GOLDBACK_PRODUCTS,
  SILVERBACK_PRODUCTS,
} from "@/data/goldback-catalog";
import { HISTORICAL_GOLDBACK_PRODUCTS } from "@/data/historical-goldbacks";
import { getSupabaseAdmin, isSupabaseConfigured } from "@/lib/supabase";

const DATA_DIR = path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "store.json");

const DEFAULT_SETTINGS: StoreSettings = {
  checkoutEnabled: false,
  flatShippingCents: 595,
  freeShippingThresholdCents: 15000,
  announcementBanner:
    "Authorized Goldback Dealer • Live breaks & drops on Whatnot (@UndeadRelics) • US Shipping",
  whatnotUrl:
    "https://www.whatnot.com/user/undeadrelics?referringSource=autocomplete",
  tiktokUrl: "https://www.tiktok.com/@undead.relics",
  facebookUrl:
    "https://www.facebook.com/people/Undead-Relics/61585756603523/",
  contactEmail: "",
  aboutHeading: "Forged in Gold. Curated for Collectors.",
  aboutStory:
    "UndeadRelics started with a passion for real, tangible wealth—24-karat Goldbacks, Valaurum Silverbacks, historic U.S. coinage, and hand-picked fine silver. As an Authorized Goldback Dealer, every note, coin, and bar we list is verified authentic, carefully sleeved, and packed like treasure. Catch our live shows on Whatnot, follow our clips on TikTok & Facebook, or browse the vault right here.",
  logoUrl: "/images/undead-relics-logo.jpg",
  heroBadge: "Official Authorized Goldback Dealer",
  heroTitle: "Real 24k Goldbacks,",
  heroHighlight: "Silverbacks, Coins & Silver",
  heroSubtitle:
    "Welcome to the UndeadRelics vault. Browse every official 24-karat Goldback series (1/4 through 100), Valaurum Silverbacks, historic U.S. coinage, and fine .999 silver—or join us live on Whatnot, TikTok, and Facebook.",
  themePreset: "pirate-gold",
  showAnnouncement: true,
  showGoldbackExchange: true,
  showAuthorizedSection: true,
  showGoldbackLore: true,
  showAboutSection: true,
  showFaqSection: true,
  manualGoldbackRateUsd: 0,
  categories: [
    { id: "goldbacks", label: "Goldbacks" },
    { id: "silverbacks", label: "Silverbacks" },
    { id: "coins", label: "Coins" },
    { id: "silver", label: "Silver" },
  ],
  faqs: [
    {
      id: "faq-1",
      question: "What is a Goldback?",
      answer:
        "Goldbacks are voluntary local currencies made with real, spendable 24-karat (.9999 fine) gold vacuum-deposited between protective polymer layers. Denominations range from 1/4 Goldback (1/4000 ozt) up to 100 Goldbacks (1/10 ozt of 24k gold).",
    },
    {
      id: "faq-2",
      question: "What is a Silverback?",
      answer:
        "Silverbacks are collectible fractional bullion notes produced by Valaurum containing 1/1000 troy oz of .999 fine silver with anti-tarnish protection—famous for the Dragon series and limited low-serial variants.",
    },
    {
      id: "faq-3",
      question: "How do I know my Goldbacks and silver are authentic?",
      answer:
        "UndeadRelics is an Authorized Goldback Dealer. Every Goldback comes directly through authorized distribution channels and includes built-in anti-counterfeiting security features that can be cross-checked in The Goldback Safe. All U.S. coins and .999 silver bars are individually verified before listing.",
    },
    {
      id: "faq-4",
      question: "How does shipping work?",
      answer:
        "We currently ship across the United States. Every Goldback and Silverback ships flat in an archival currency sleeve inside rigid protective packaging, and all orders include tracking. Orders over our free-shipping threshold automatically ship free.",
    },
    {
      id: "faq-5",
      question: "How is my personal and payment information protected?",
      answer:
        "We never store your credit card numbers or sensitive payment details on this website. All online checkouts are processed through Stripe's PCI-DSS Level 1 hosted checkout, keeping your financial and shipping details encrypted end-to-end.",
    },
  ],
};

const COIN_AND_SILVER_PRODUCTS: Product[] = [
  {
    id: "coin-morgan-1921",
    slug: "1921-morgan-silver-dollar-bu",
    name: "1921 Morgan Silver Dollar — BU",
    category: "coins",
    priceCents: 4600,
    stock: 6,
    featured: true,
    active: true,
    imageUrl: "",
    shortSpecs: "90% Silver • 0.7734 ozt ASW • Brilliant Uncirculated",
    condition: "Brilliant Uncirculated",
    description:
      "Classic 1921 Morgan Silver Dollar with bright cartwheel luster and sharp Liberty strike. Ships in an airtight coin capsule.",
    updatedAt: "2026-12-22T00:00:00.000Z",
  },
  {
    id: "coin-peace-1923",
    slug: "1923-peace-silver-dollar-au",
    name: "1923 Peace Silver Dollar — AU/BU",
    category: "coins",
    priceCents: 3900,
    stock: 4,
    featured: false,
    active: true,
    imageUrl: "",
    shortSpecs: "90% Silver • 0.7734 ozt ASW • AU/BU",
    condition: "AU / BU",
    description:
      "Authentic 1923 Peace Silver Dollar with strong high-relief rays and clean fields. Verified weight and dimensions.",
    updatedAt: "2026-12-22T00:00:00.000Z",
  },
  {
    id: "silver-pirate-2oz",
    slug: "hand-poured-2oz-pirate-skull-silver-bar",
    name: "2 oz Hand-Poured Relic Silver Bar",
    category: "silver",
    priceCents: 8400,
    stock: 3,
    featured: true,
    active: true,
    imageUrl: "",
    shortSpecs: "2 troy oz • .999 Fine Silver • Antiqued Pour",
    condition: "Antiqued Finish",
    description:
      "Chunky 2 troy ounce .999 fine silver hand-poured bar with deep stamped relief and dark antiqued patina—straight out of the UndeadRelics chest.",
    updatedAt: "2026-12-22T00:00:00.000Z",
  },
  {
    id: "silver-ase-1oz",
    slug: "american-silver-eagle-1oz-bu",
    name: "American Silver Eagle — 1 oz .999",
    category: "silver",
    priceCents: 4200,
    stock: 12,
    featured: false,
    active: true,
    imageUrl: "",
    shortSpecs: "1 troy oz • .999 Fine Silver • U.S. Mint BU",
    condition: "Brilliant Uncirculated",
    description:
      "Official U.S. Mint 1 troy ounce .999 fine silver bullion coin in Brilliant Uncirculated condition. Shipped in a protective flip.",
    updatedAt: "2026-12-22T00:00:00.000Z",
  },
];

const DEFAULT_PRODUCTS: Product[] = [
  ...FULL_GOLDBACK_PRODUCTS,
  ...HISTORICAL_GOLDBACK_PRODUCTS,
  ...SILVERBACK_PRODUCTS,
  ...COIN_AND_SILVER_PRODUCTS,
];

const DEFAULT_DATA: StoreData = {
  settings: DEFAULT_SETTINGS,
  products: DEFAULT_PRODUCTS,
  goldbackLore: FULL_GOLDBACK_LORE,
};

function hydrateStoreData(raw: Partial<StoreData>): StoreData {
  const existingCategories =
    Array.isArray(raw.settings?.categories) &&
    raw.settings.categories.length > 0
      ? raw.settings.categories
      : DEFAULT_SETTINGS.categories;

  const hasSilverbacksCat = existingCategories.some(
    (c) => c.id === "silverbacks"
  );
  const categories = hasSilverbacksCat
    ? existingCategories
    : [
        existingCategories[0],
        { id: "silverbacks", label: "Silverbacks" },
        ...existingCategories.slice(1),
      ].filter(Boolean);

  const mergedSettings: StoreSettings = {
    ...DEFAULT_SETTINGS,
    ...(raw.settings ?? {}),
    categories,
    faqs:
      Array.isArray(raw.settings?.faqs) && raw.settings.faqs.length > 0
        ? raw.settings.faqs
        : DEFAULT_SETTINGS.faqs,
  };

  // Upgrade exact legacy default strings from "Seller" to "Dealer"
  if (
    mergedSettings.announcementBanner ===
    "Authorized Goldback Seller • Live breaks & drops on Whatnot (@UndeadRelics) • US Shipping"
  ) {
    mergedSettings.announcementBanner = DEFAULT_SETTINGS.announcementBanner;
  }
  if (mergedSettings.heroBadge === "Official Authorized Goldback Seller") {
    mergedSettings.heroBadge = DEFAULT_SETTINGS.heroBadge;
  }

  // Preserve owner edits while ensuring newly added official Goldbacks/Silverbacks exist if upgrading from the 10-item starter store
  const rawProducts = Array.isArray(raw.products) ? raw.products : [];
  let products: Product[];
  if (rawProducts.length < 20) {
    // Upgrade from starter seed to full 84-item catalog while keeping any custom items
    const starterIds = new Set([
      "gb-fl-1",
      "gb-fl-5",
      "gb-ut-1",
      "gb-nv-10",
      "gb-wy-25",
      "gb-sd-5",
      "coin-morgan-1921",
      "coin-peace-1923",
      "silver-pirate-2oz",
      "silver-ase-1oz",
    ]);
    const customOnly = rawProducts.filter((p) => !starterIds.has(p.id));
    products = [...customOnly, ...DEFAULT_PRODUCTS];
  } else {
    // Non-destructively append any newly added 2019-2024 historical Goldbacks not yet in store
    // and remap legacy Hera Silverback paths replaced by clean artwork
    const migratedExisting = rawProducts.map((p) => {
      if (p.imageUrl === "/images/silverbacks/hera-raw.png") {
        return { ...p, imageUrl: "/images/silverbacks/hera-raw.jpg" };
      }
      if (p.imageUrl === "/images/silverbacks/hera.png") {
        return { ...p, imageUrl: "/images/silverbacks/hera-graded.jpg" };
      }
      return p;
    });
    const existingIds = new Set(migratedExisting.map((p) => p.id));
    const missingHistorical = HISTORICAL_GOLDBACK_PRODUCTS.filter(
      (p) => !existingIds.has(p.id)
    );
    products =
      missingHistorical.length > 0
        ? [...migratedExisting, ...missingHistorical]
        : migratedExisting;
  }

  const rawLore = Array.isArray(raw.goldbackLore) ? raw.goldbackLore : [];
  const goldbackLore =
    rawLore.length >= 20 ? rawLore : FULL_GOLDBACK_LORE;

  return {
    settings: mergedSettings,
    products,
    goldbackLore,
  };
}

async function ensureStoreFile(): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    await fs.access(DATA_FILE);
  } catch {
    await writeStoreData(DEFAULT_DATA);
  }
}

export async function getStoreData(): Promise<StoreData> {
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from("site_documents")
      .select("data")
      .eq("key", "store")
      .maybeSingle();

    if (error) {
      console.error("Supabase store read failed:", error.message);
      return DEFAULT_DATA;
    }

    if (!data?.data) {
      await writeStoreData(DEFAULT_DATA);
      return DEFAULT_DATA;
    }

    return hydrateStoreData(data.data as Partial<StoreData>);
  }

  await ensureStoreFile();
  const raw = await fs.readFile(DATA_FILE, "utf-8");
  const parsed = JSON.parse(raw) as Partial<StoreData>;
  return hydrateStoreData(parsed);
}

export async function getPublicStoreData(): Promise<StoreData> {
  const data = await getStoreData();
  return {
    settings: data.settings,
    products: data.products.filter((p) => p.active),
    goldbackLore: data.goldbackLore,
  };
}

export async function writeStoreData(data: StoreData): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = getSupabaseAdmin();
    const { error } = await supabase.from("site_documents").upsert(
      {
        key: "store",
        data,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "key" }
    );
    if (error) {
      throw new Error(`Supabase store write failed: ${error.message}`);
    }
    return;
  }

  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmpFile = path.join(
    DATA_DIR,
    `store.${crypto.randomBytes(6).toString("hex")}.tmp`
  );
  await fs.writeFile(tmpFile, JSON.stringify(data, null, 2), "utf-8");
  await fs.rename(tmpFile, DATA_FILE);
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 80);
}

export async function upsertProduct(
  input: Omit<Product, "id" | "slug" | "updatedAt"> & { id?: string }
): Promise<Product> {
  const data = await getStoreData();
  const now = new Date().toISOString();

  if (input.id) {
    const idx = data.products.findIndex((p) => p.id === input.id);
    if (idx !== -1) {
      const updated: Product = {
        ...data.products[idx],
        ...input,
        id: data.products[idx].id,
        slug: slugify(input.name) || data.products[idx].slug,
        updatedAt: now,
      };
      data.products[idx] = updated;
      await writeStoreData(data);
      return updated;
    }
  }

  const id = `item-${crypto.randomBytes(4).toString("hex")}`;
  const created: Product = {
    ...input,
    id,
    slug: `${slugify(input.name) || id}-${id.slice(-4)}`,
    updatedAt: now,
  };
  data.products.unshift(created);
  await writeStoreData(data);
  return created;
}

export async function deleteProduct(id: string): Promise<boolean> {
  const data = await getStoreData();
  const before = data.products.length;
  data.products = data.products.filter((p) => p.id !== id);
  if (data.products.length === before) return false;
  await writeStoreData(data);
  return true;
}

export async function upsertLoreEntry(
  input: Omit<GoldbackLoreEntry, "id"> & { id?: string }
): Promise<GoldbackLoreEntry> {
  const data = await getStoreData();

  if (input.id) {
    const idx = data.goldbackLore.findIndex((l) => l.id === input.id);
    if (idx !== -1) {
      const updated: GoldbackLoreEntry = {
        ...data.goldbackLore[idx],
        ...input,
        id: data.goldbackLore[idx].id,
      };
      data.goldbackLore[idx] = updated;
      await writeStoreData(data);
      return updated;
    }
  }

  const id = `lore-${slugify(`${input.state}-${input.denomination}`)}-${crypto
    .randomBytes(2)
    .toString("hex")}`;
  const created: GoldbackLoreEntry = {
    ...input,
    id,
  };
  data.goldbackLore.unshift(created);
  await writeStoreData(data);
  return created;
}

export async function deleteLoreEntry(id: string): Promise<boolean> {
  const data = await getStoreData();
  const before = data.goldbackLore.length;
  data.goldbackLore = data.goldbackLore.filter((l) => l.id !== id);
  if (data.goldbackLore.length === before) return false;
  await writeStoreData(data);
  return true;
}

export async function updateSettings(
  partial: Partial<StoreSettings>
): Promise<StoreSettings> {
  const data = await getStoreData();
  data.settings = {
    ...data.settings,
    ...partial,
  };
  await writeStoreData(data);
  return data.settings;
}

export async function decrementProductStock(
  items: Array<{ productId: string; quantity: number }>
): Promise<void> {
  if (!Array.isArray(items) || items.length === 0) return;

  const qtyById = new Map<string, number>();
  for (const item of items) {
    const qty = Math.floor(Number(item.quantity));
    if (!item.productId || !Number.isFinite(qty) || qty <= 0) continue;
    qtyById.set(item.productId, (qtyById.get(item.productId) ?? 0) + qty);
  }
  if (qtyById.size === 0) return;

  const data = await getStoreData();
  const now = new Date().toISOString();
  let changed = false;

  data.products = data.products.map((product) => {
    const purchased = qtyById.get(product.id);
    if (!purchased) return product;
    const nextStock = Math.max(0, product.stock - purchased);
    if (nextStock === product.stock) return product;
    changed = true;
    return {
      ...product,
      stock: nextStock,
      updatedAt: now,
    };
  });

  if (changed) {
    await writeStoreData(data);
  }
}
