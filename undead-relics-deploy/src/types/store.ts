export type ThemePreset = "pirate-gold" | "spectral-emerald" | "crimson-relic";

export interface CategoryOption {
  id: string;
  label: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface GoldbackLoreEntry {
  id: string;
  state: string;
  denomination: string;
  denomValue?: string;
  virtue: string;
  principle?: string;
  goldWeight: string;
  year: string;
  artworkUrl: string;
  summary: string;
  symbolism: string[];
  safeUrl: string;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  category: string;
  priceCents: number;
  stock: number;
  featured: boolean;
  active: boolean;
  imageUrl: string;
  shortSpecs: string;
  stateSeries?: string;
  seriesYear?: string;
  editionVariant?: string;
  denomination?: string;
  condition?: string;
  virtue?: string;
  goldWeight?: string;
  artworkMeaning?: string;
  goldbackSafeUrl?: string;
  description: string;
  updatedAt: string;
}

export interface StoreSettings {
  checkoutEnabled: boolean;
  flatShippingCents: number;
  freeShippingThresholdCents: number;
  announcementBanner: string;
  whatnotUrl: string;
  tiktokUrl: string;
  facebookUrl: string;
  contactEmail: string;
  aboutHeading: string;
  aboutStory: string;
  // Site Customizer fields
  logoUrl: string;
  heroBadge: string;
  heroTitle: string;
  heroHighlight: string;
  heroSubtitle: string;
  themePreset: ThemePreset;
  showAnnouncement: boolean;
  showGoldbackExchange: boolean;
  showAuthorizedSection: boolean;
  showGoldbackLore: boolean;
  showAboutSection: boolean;
  showFaqSection: boolean;
  manualGoldbackRateUsd: number;
  categories: CategoryOption[];
  faqs: FaqItem[];
}

export interface GoldbackRateData {
  rateUsd: number;
  updatedAt: string;
  source: string;
  isLive: boolean;
  isManualOverride: boolean;
}

export interface RecentOrderMetric {
  id: string;
  date: string;
  itemCount: number;
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
  mode: "stripe" | "demo";
}

export interface AnalyticsData {
  totalViews: number;
  uniqueSessions: number;
  dailyViews: Record<string, { views: number; sessions: number }>;
  productViews: Record<string, { name: string; views: number }>;
  outboundClicks: Record<string, number>;
  // Purchase & revenue metrics (anonymous — zero buyer PII stored)
  checkoutStarted: number;
  totalOrders: number;
  totalUnitsSold: number;
  totalRevenueCents: number;
  totalShippingCents: number;
  dailySales: Record<
    string,
    { orders: number; units: number; revenueCents: number }
  >;
  productSales: Record<
    string,
    { name: string; units: number; revenueCents: number }
  >;
  recentOrders: RecentOrderMetric[];
  processedSessionIds: string[];
  lastUpdated: string;
}

export interface StoreData {
  settings: StoreSettings;
  products: Product[];
  goldbackLore: GoldbackLoreEntry[];
}

export interface CartItemInput {
  productId: string;
  quantity: number;
}
