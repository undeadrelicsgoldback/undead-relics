"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  Lock,
  Minus,
  Package,
  Plus,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import type {
  GoldbackRateData,
  Product,
  StoreData,
  ThemePreset,
} from "@/types/store";
import { formatUsd } from "@/lib/format";
import { ProductVisual } from "@/components/ProductVisual";
import { GoldbackLoreSection } from "@/components/GoldbackLoreSection";
import { GoldbackExchangeWidget } from "@/components/GoldbackExchangeWidget";

interface StorefrontClientProps {
  initialData: StoreData;
  initialRate: GoldbackRateData;
}

interface CartLine {
  product: Product;
  quantity: number;
}

interface DemoSummary {
  items: Array<{
    name: string;
    quantity: number;
    unitPriceCents: number;
    lineTotalCents: number;
  }>;
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
}

const THEME_AURA: Record<ThemePreset, string> = {
  "pirate-gold":
    "bg-[radial-gradient(circle_at_70%_35%,rgba(57,255,106,0.08),transparent_40%),radial-gradient(circle_at_25%_20%,rgba(217,164,65,0.16),transparent_50%)]",
  "spectral-emerald":
    "bg-[radial-gradient(circle_at_68%_35%,rgba(57,255,106,0.16),transparent_45%),radial-gradient(circle_at_22%_25%,rgba(217,164,65,0.10),transparent_50%)]",
  "crimson-relic":
    "bg-[radial-gradient(circle_at_68%_35%,rgba(150,36,42,0.22),transparent_45%),radial-gradient(circle_at_25%_20%,rgba(217,164,65,0.14),transparent_50%)]",
};

export function StorefrontClient({
  initialData,
  initialRate,
}: StorefrontClientProps) {
  const { settings, products, goldbackLore } = initialData;

  useEffect(() => {
    try {
      const seen = sessionStorage.getItem("ur_session_counted");
      const isNewSession = !seen;
      if (isNewSession) {
        sessionStorage.setItem("ur_session_counted", "1");
      }
      fetch("/api/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "pageview", isNewSession }),
        keepalive: true,
      }).catch(() => {});
    } catch {
      // Ignore storage/network errors
    }
  }, []);

  function trackProductView(product: Product) {
    setSelectedProduct(product);
    fetch("/api/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "product",
        productId: product.id,
        productName: product.name,
      }),
      keepalive: true,
    }).catch(() => {});
  }

  function trackOutbound(target: "whatnot" | "tiktok" | "facebook" | "goldback-safe") {
    fetch("/api/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "outbound", target }),
      keepalive: true,
    }).catch(() => {});
  }

  const [category, setCategory] = useState<string>("all");
  const [stateFilter, setStateFilter] = useState<string>("All States");
  const [yearFilter, setYearFilter] = useState<string>("All Years");
  const [editionFilter, setEditionFilter] = useState<string>("All");
  const [denomFilter, setDenomFilter] = useState<string>("All");
  const [visibleCount, setVisibleCount] = useState<number>(16);
  const [search, setSearch] = useState("");
  const [inStockOnly, setInStockOnly] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [cart, setCart] = useState<CartLine[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [checkoutNotice, setCheckoutNotice] = useState<
    "success" | "cancelled" | null
  >(null);
  const [demoSummary, setDemoSummary] = useState<DemoSummary | null>(null);
  const [demoRecording, setDemoRecording] = useState(false);
  const [demoRecorded, setDemoRecorded] = useState(false);

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const status = params.get("checkout");
      if (status === "success" || status === "cancelled") {
        setCheckoutNotice(status);
        if (status === "success") {
          setCart([]);
          setCartOpen(false);
        }
        params.delete("checkout");
        const nextQuery = params.toString();
        const nextUrl = `${window.location.pathname}${
          nextQuery ? `?${nextQuery}` : ""
        }${window.location.hash}`;
        window.history.replaceState({}, "", nextUrl);
      }
    } catch {
      // Ignore URL parsing errors
    }
  }, []);

  const logoSrc = settings.logoUrl || "/images/undead-relics-logo.jpg";

  const goldbackStates = useMemo(
    () => [
      "All States",
      ...Array.from(
        new Set(
          products
            .filter((p) => p.category === "goldbacks" && p.stateSeries)
            .map((p) => p.stateSeries as string)
        )
      ).sort(),
    ],
    [products]
  );

  const goldbackYears = useMemo(() => {
    const years = new Set<string>();
    for (const p of products) {
      if (p.category !== "goldbacks") continue;
      if (p.seriesYear) years.add(p.seriesYear);
      else {
        const m = `${p.shortSpecs} ${p.description}`.match(/\b(2019|2020|2021|2022|2023|2024|2025|2026)\b/);
        if (m) years.add(m[1]);
      }
    }
    return ["All Years", ...Array.from(years).sort((a, b) => b.localeCompare(a))];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (category !== "all" && p.category !== category) return false;
      if (
        (category === "all" || category === "goldbacks") &&
        stateFilter !== "All States" &&
        p.stateSeries !== stateFilter
      ) {
        return false;
      }
      if (
        (category === "all" || category === "goldbacks") &&
        yearFilter !== "All Years"
      ) {
        const itemYear =
          p.seriesYear ||
          (`${p.shortSpecs} ${p.description}`.match(/\b(2019|2020|2021|2022|2023|2024|2025|2026)\b/)?.[1] ?? "");
        if (itemYear !== yearFilter) return false;
      }
      if (
        (category === "all" || category === "goldbacks") &&
        editionFilter !== "All"
      ) {
        const isAlpha =
          p.editionVariant === "Alpha" ||
          /alpha/i.test(`${p.name} ${p.condition ?? ""} ${p.shortSpecs}`);
        if (editionFilter === "Alpha" && !isAlpha) return false;
        if (editionFilter === "Standard" && isAlpha) return false;
      }
      if (
        (category === "all" || category === "goldbacks") &&
        denomFilter !== "All" &&
        p.denomination !== denomFilter
      ) {
        return false;
      }
      if (inStockOnly && p.stock <= 0) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.shortSpecs.toLowerCase().includes(q) ||
        (p.stateSeries ?? "").toLowerCase().includes(q) ||
        (p.seriesYear ?? "").toLowerCase().includes(q) ||
        (p.virtue ?? "").toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q)
      );
    });
  }, [products, category, stateFilter, yearFilter, editionFilter, denomFilter, search, inStockOnly]);

  const displayedProducts = filteredProducts.slice(0, visibleCount);

  const cartCount = cart.reduce((sum, l) => sum + l.quantity, 0);
  const subtotalCents = cart.reduce(
    (sum, l) => sum + l.product.priceCents * l.quantity,
    0
  );
  const qualifiesFreeShipping =
    settings.freeShippingThresholdCents > 0 &&
    subtotalCents >= settings.freeShippingThresholdCents;
  const shippingCents =
    cart.length === 0
      ? 0
      : qualifiesFreeShipping
      ? 0
      : settings.flatShippingCents;
  const totalCents = subtotalCents + shippingCents;
  const remainingForFreeShipping = Math.max(
    0,
    settings.freeShippingThresholdCents - subtotalCents
  );

  function addToCart(product: Product) {
    if (product.stock <= 0) return;
    setCart((prev) => {
      const existing = prev.find((l) => l.product.id === product.id);
      if (existing) {
        const nextQty = Math.min(product.stock, existing.quantity + 1);
        return prev.map((l) =>
          l.product.id === product.id ? { ...l, quantity: nextQty } : l
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
    setCartOpen(true);
  }

  function updateQty(productId: string, delta: number) {
    setCart((prev) =>
      prev
        .map((l) => {
          if (l.product.id !== productId) return l;
          const next = Math.min(l.product.stock, l.quantity + delta);
          return next <= 0 ? null : { ...l, quantity: next };
        })
        .filter((x): x is CartLine => x !== null)
    );
  }

  function removeFromCart(productId: string) {
    setCart((prev) => prev.filter((l) => l.product.id !== productId));
  }

  async function handleCheckout() {
    setCheckoutError(null);
    setCheckoutLoading(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cart.map((l) => ({
            productId: l.product.id,
            quantity: l.quantity,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCheckoutError(data.error || "Unable to start checkout.");
        return;
      }
      if (data.mode === "stripe" && data.url) {
        window.location.href = data.url;
        return;
      }
      if (data.mode === "demo" && data.summary) {
        setDemoRecorded(false);
        setDemoSummary(data.summary);
        setCartOpen(false);
      }
    } catch {
      setCheckoutError("Network error starting checkout. Please try again.");
    } finally {
      setCheckoutLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Announcement Bar */}
      {settings.showAnnouncement && settings.announcementBanner && (
        <div className="border-b border-relic-gold/20 bg-abyss-950/95 px-4 py-2 text-center text-xs tracking-wide text-relic-parchment/90">
          <span>{settings.announcementBanner}</span>
        </div>
      )}

      {/* Sticky Header */}
      <header className="sticky top-0 z-40 border-b border-relic-gold/15 bg-abyss-950/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <a href="#top" className="flex items-center gap-3 group">
            <img
              src="/images/undead-relics-skull.png"
              alt="UndeadRelics"
              className="h-11 w-11 rounded-full border border-relic-gold/50 object-cover shadow-gold transition-transform group-hover:scale-105"
            />
            <div>
              <div className="font-display text-lg font-bold tracking-wider gold-text">
                UNDEAD RELICS
              </div>
              <div className="text-[10px] font-medium tracking-[0.2em] text-relic-spectral uppercase">
                Authorized Goldback Dealer
              </div>
            </div>
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-relic-parchment/80">
            <a href="#vault" className="hover:text-relic-goldLight transition-colors">
              The Vault
            </a>
            {settings.showGoldbackExchange && (
              <a href="#exchange" className="hover:text-relic-goldLight transition-colors">
                Live Rate
              </a>
            )}
            {settings.showGoldbackLore && (
              <a href="#lore" className="hover:text-relic-goldLight transition-colors">
                Goldback Lore
              </a>
            )}
            {settings.showAuthorizedSection && (
              <a href="#authorized" className="hover:text-relic-goldLight transition-colors">
                Authenticity
              </a>
            )}
            {settings.showAboutSection && (
              <a href="#about" className="hover:text-relic-goldLight transition-colors">
                About
              </a>
            )}
            {settings.showFaqSection && (
              <a href="#faq" className="hover:text-relic-goldLight transition-colors">
                FAQ
              </a>
            )}
          </nav>

          <div className="flex items-center gap-2">
            <a
              href={settings.whatnotUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-relic-gold/30 bg-abyss-800/80 px-3 py-1.5 text-xs font-semibold text-relic-goldLight hover:border-relic-gold hover:bg-abyss-700 transition-colors"
            >
              Whatnot
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            {settings.facebookUrl && (
              <a
                href={settings.facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden xl:inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-abyss-800/80 px-3 py-1.5 text-xs font-semibold text-relic-parchment/90 hover:border-white/30 hover:bg-abyss-700 transition-colors"
              >
                Facebook
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}

            {settings.checkoutEnabled ? (
              <button
                onClick={() => setCartOpen(true)}
                className="relative inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-relic-goldDark via-relic-gold to-relic-goldLight px-3.5 py-2 text-xs font-bold text-abyss-950 shadow-gold hover:brightness-110 transition"
              >
                <ShoppingBag className="h-4 w-4" />
                <span>Chest</span>
                {cartCount > 0 && (
                  <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-abyss-950 px-1.5 text-[11px] font-bold text-relic-goldLight">
                    {cartCount}
                  </span>
                )}
              </button>
            ) : (
              <a
                href={settings.whatnotUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-relic-goldDark via-relic-gold to-relic-goldLight px-3.5 py-2 text-xs font-bold text-abyss-950 shadow-gold hover:brightness-110 transition"
              >
                <Sparkles className="h-3.5 w-3.5" />
                Shop Live
              </a>
            )}
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {checkoutNotice && (
          <div className="mx-auto max-w-7xl px-4 pt-5 sm:px-6 lg:px-8">
            <div
              role="status"
              className={`flex items-start justify-between gap-4 rounded-2xl border px-5 py-4 shadow-lg ${
                checkoutNotice === "success"
                  ? "border-relic-spectral/45 bg-relic-spectral/10 text-relic-parchment"
                  : "border-relic-gold/45 bg-relic-gold/10 text-relic-parchment"
              }`}
            >
              <div className="flex items-start gap-3">
                {checkoutNotice === "success" ? (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-relic-spectral" />
                ) : (
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-relic-goldLight" />
                )}
                <div>
                  <div
                    className={`font-display text-sm font-bold tracking-wide ${
                      checkoutNotice === "success"
                        ? "text-relic-spectral"
                        : "text-relic-goldLight"
                    }`}
                  >
                    {checkoutNotice === "success"
                      ? "Order Confirmed — Thank You for Your Purchase!"
                      : "Checkout Cancelled"}
                  </div>
                  <p className="mt-0.5 text-xs text-relic-parchment/80">
                    {checkoutNotice === "success"
                      ? "Your payment was processed securely through Stripe. Watch your email for your Stripe receipt and insured US shipping confirmation."
                      : "No charge was made. Your relics remain available in the vault whenever you're ready to check out."}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCheckoutNotice(null)}
                aria-label="Dismiss checkout notice"
                className="rounded-lg p-1 text-relic-parchment/70 hover:bg-white/10 hover:text-relic-parchment transition"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* Hero Section */}
        <section className="relative overflow-hidden border-b border-relic-gold/15">
          <div
            className={`pointer-events-none absolute inset-0 ${
              THEME_AURA[settings.themePreset] || THEME_AURA["pirate-gold"]
            }`}
          />
          <div className="mx-auto grid max-w-7xl items-start gap-8 px-4 py-8 sm:px-6 sm:py-10 lg:grid-cols-12 lg:gap-10 lg:py-12 lg:px-8">
            <div className="lg:col-span-7 space-y-4">
              {settings.heroBadge && (
                <div className="inline-flex items-center gap-2 rounded-full border border-relic-spectral/30 bg-relic-spectral/10 px-3.5 py-1 text-xs font-semibold tracking-wider text-relic-spectral uppercase">
                  <Award className="h-3.5 w-3.5" />
                  {settings.heroBadge}
                </div>
              )}

              <h1 className="font-display text-3xl font-extrabold leading-[1.12] tracking-wide text-relic-parchment sm:text-5xl lg:text-[3.25rem]">
                {settings.heroTitle}{" "}
                <span className="gold-text">{settings.heroHighlight}</span>
              </h1>

              <p className="max-w-2xl text-sm leading-relaxed text-relic-parchment/75 sm:text-base lg:text-[1.0625rem]">
                {settings.heroSubtitle}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-0.5">
                <a
                  href="#vault"
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-relic-goldDark via-relic-gold to-relic-goldLight px-6 py-3 text-sm font-bold text-abyss-950 shadow-gold hover:brightness-110 transition"
                >
                  Browse the Vault
                </a>
                <a
                  href={settings.whatnotUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackOutbound("whatnot")}
                  className="inline-flex items-center gap-2 rounded-xl border border-relic-gold/40 bg-abyss-800/90 px-4 py-3 text-sm font-semibold text-relic-goldLight hover:border-relic-gold hover:bg-abyss-700 transition"
                >
                  Whatnot
                  <ExternalLink className="h-4 w-4" />
                </a>
                <a
                  href={settings.tiktokUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => trackOutbound("tiktok")}
                  className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-abyss-800/80 px-4 py-3 text-sm font-semibold text-relic-parchment hover:border-white/35 hover:bg-abyss-700 transition"
                >
                  TikTok
                  <ExternalLink className="h-4 w-4" />
                </a>
                {settings.facebookUrl && (
                  <a
                    href={settings.facebookUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => trackOutbound("facebook")}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-abyss-800/80 px-4 py-3 text-sm font-semibold text-relic-parchment hover:border-white/35 hover:bg-abyss-700 transition"
                  >
                    Facebook
                    <ExternalLink className="h-4 w-4" />
                  </a>
                )}
              </div>

              <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-3">
                <div className="rounded-xl border border-relic-gold/15 bg-abyss-900/70 px-4 py-2.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-relic-goldLight">
                    <ShieldCheck className="h-4 w-4 text-relic-spectral" />
                    Verified Authentic
                  </div>
                  <p className="mt-1 text-xs text-relic-parchment/65">
                    Authorized Goldback distributor &amp; tested bullion.
                  </p>
                </div>
                <div className="rounded-xl border border-relic-gold/15 bg-abyss-900/70 px-4 py-2.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-relic-goldLight">
                    <Truck className="h-4 w-4 text-relic-gold" />
                    US Insured Shipping
                  </div>
                  <p className="mt-1 text-xs text-relic-parchment/65">
                    Flat {formatUsd(settings.flatShippingCents)} or free over{" "}
                    {formatUsd(settings.freeShippingThresholdCents)}.
                  </p>
                </div>
                <div className="rounded-xl border border-relic-gold/15 bg-abyss-900/70 px-4 py-2.5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-relic-goldLight">
                    <Lock className="h-4 w-4 text-relic-spectral" />
                    Encrypted Checkout
                  </div>
                  <p className="mt-1 text-xs text-relic-parchment/65">
                    PCI-compliant Stripe checkout protects buyer details.
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 flex justify-center lg:justify-end lg:pt-1">
              <div className="relative">
                <div className="pointer-events-none absolute -inset-5 rounded-3xl bg-gradient-to-tr from-relic-gold/20 via-relic-spectral/10 to-relic-goldDark/15 blur-2xl" />
                <div className="relative overflow-hidden rounded-3xl border border-[rgba(212,175,55,0.3)] bg-abyss-950/60 shadow-[0_24px_60px_rgba(0,0,0,0.75),0_0_36px_rgba(212,175,55,0.12)]">
                  <img
                    src={logoSrc}
                    alt="UndeadRelics Emblem"
                    className="h-72 w-72 object-cover sm:h-96 sm:w-96"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Live Goldback-to-USD Exchange Calculator */}
        {settings.showGoldbackExchange && (
          <GoldbackExchangeWidget initialRate={initialRate} />
        )}

        {/* Storefront / Vault Inventory Section */}
        <section id="vault" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <div className="text-xs font-semibold tracking-[0.22em] text-relic-gold uppercase">
                Current Inventory
              </div>
              <h2 className="mt-1 font-display text-3xl font-bold tracking-wide text-relic-parchment sm:text-4xl">
                Explore the Vault
              </h2>
            </div>

            <div className="inline-flex items-center gap-2 self-start rounded-full border border-relic-gold/25 bg-abyss-900/90 px-3.5 py-1.5 text-xs text-relic-parchment/85 md:self-auto">
              <span
                className={`h-2 w-2 rounded-full ${
                  settings.checkoutEnabled
                    ? "bg-relic-spectral shadow-spectral"
                    : "bg-relic-gold"
                }`}
              />
              {settings.checkoutEnabled
                ? "Online Checkout Active (US Shipping)"
                : "Catalog Preview Mode — Buy Live on Whatnot"}
            </div>
          </div>

          {/* Filters & Search */}
          <div className="mt-8 space-y-3 rounded-2xl border border-relic-gold/15 bg-abyss-900/75 p-4">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => {
                    setCategory("all");
                    setVisibleCount(16);
                  }}
                  className={`rounded-lg px-4 py-2 text-xs font-semibold tracking-wide transition ${
                    category === "all"
                      ? "bg-relic-gold text-abyss-950 shadow-gold"
                      : "border border-white/10 bg-abyss-800/80 text-relic-parchment/80 hover:border-relic-gold/40 hover:text-relic-goldLight"
                  }`}
                >
                  All Relics ({products.length})
                </button>
                {settings.categories.map((tab) => {
                  const count = products.filter(
                    (p) => p.category === tab.id
                  ).length;
                  return (
                    <button
                      key={tab.id}
                      onClick={() => {
                        setCategory(tab.id);
                        setStateFilter("All States");
                        setYearFilter("All Years");
                        setEditionFilter("All");
                        setDenomFilter("All");
                        setVisibleCount(16);
                      }}
                      className={`rounded-lg px-4 py-2 text-xs font-semibold tracking-wide transition ${
                        category === tab.id
                          ? "bg-relic-gold text-abyss-950 shadow-gold"
                          : "border border-white/10 bg-abyss-800/80 text-relic-parchment/80 hover:border-relic-gold/40 hover:text-relic-goldLight"
                      }`}
                    >
                      {tab.label} ({count})
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="relative flex-1 sm:w-64 sm:flex-none">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-relic-parchment/40" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => {
                      setSearch(e.target.value);
                      setVisibleCount(16);
                    }}
                    placeholder="Search state, virtue, silverback..."
                    className="w-full rounded-lg border border-white/10 bg-abyss-950 py-2 pl-9 pr-3 text-sm text-relic-parchment placeholder:text-relic-parchment/40 focus:border-relic-gold focus:outline-none"
                  />
                </div>

                <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-relic-parchment/80">
                  <input
                    type="checkbox"
                    checked={inStockOnly}
                    onChange={(e) => setInStockOnly(e.target.checked)}
                    className="h-4 w-4 rounded border-relic-gold/40 bg-abyss-950 accent-relic-gold"
                  />
                  In stock only
                </label>
              </div>
            </div>

            {(category === "all" || category === "goldbacks") &&
              goldbackStates.length > 1 && (
                <div className="flex flex-wrap items-center gap-3 border-t border-white/5 pt-3 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-relic-parchment/55">
                      State:
                    </span>
                    <select
                      value={stateFilter}
                      onChange={(e) => {
                        setStateFilter(e.target.value);
                        setVisibleCount(24);
                      }}
                      className="rounded-lg border border-white/15 bg-abyss-950 px-2.5 py-1.5 text-xs text-relic-parchment focus:border-relic-gold focus:outline-none"
                    >
                      {goldbackStates.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>

                  {goldbackYears.length > 1 && (
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-relic-parchment/55">
                        Year:
                      </span>
                      <select
                        value={yearFilter}
                        onChange={(e) => {
                          setYearFilter(e.target.value);
                          setVisibleCount(24);
                        }}
                        className="rounded-lg border border-white/15 bg-abyss-950 px-2.5 py-1.5 text-xs text-relic-parchment focus:border-relic-gold focus:outline-none"
                      >
                        {goldbackYears.map((yr) => (
                          <option key={yr} value={yr}>
                            {yr}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-relic-parchment/55">
                      Edition:
                    </span>
                    <select
                      value={editionFilter}
                      onChange={(e) => {
                        setEditionFilter(e.target.value);
                        setVisibleCount(24);
                      }}
                      className="rounded-lg border border-white/15 bg-abyss-950 px-2.5 py-1.5 text-xs text-relic-parchment focus:border-relic-gold focus:outline-none"
                    >
                      <option value="All">All Editions</option>
                      <option value="Standard">Standard</option>
                      <option value="Alpha">Alpha</option>
                    </select>
                  </div>

                  <div className="flex flex-wrap items-center gap-1">
                    <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-relic-parchment/55">
                      Denom:
                    </span>
                    {[
                      "All",
                      "1/4",
                      "1/2",
                      "1",
                      "2",
                      "3",
                      "5",
                      "10",
                      "25",
                      "50",
                      "100",
                    ].map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => {
                          setDenomFilter(d);
                          setVisibleCount(24);
                        }}
                        className={`rounded-md px-2 py-1 text-[11px] font-semibold transition ${
                          denomFilter === d
                            ? "bg-relic-spectral/20 text-relic-spectral border border-relic-spectral/50"
                            : "border border-white/10 bg-abyss-950 text-relic-parchment/70 hover:border-relic-gold/40"
                        }`}
                      >
                        {d}
                      </button>
                    ))}
                  </div>
                </div>
              )}
          </div>

          {/* Product Grid */}
          {filteredProducts.length === 0 ? (
            <div className="mt-10 rounded-2xl border border-relic-gold/15 bg-abyss-900/60 p-12 text-center">
              <p className="font-display text-lg text-relic-goldLight">
                No relics match your filter.
              </p>
              <p className="mt-1 text-sm text-relic-parchment/60">
                Try clearing your search or switching categories.
              </p>
            </div>
          ) : (
            <>
              <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {displayedProducts.map((product) => {
                const outOfStock = product.stock <= 0;
                const lowStock = product.stock > 0 && product.stock <= 3;

                return (
                  <article
                    key={product.id}
                    className="group relic-card flex flex-col overflow-hidden rounded-2xl transition-all duration-300"
                  >
                    <button
                      type="button"
                      onClick={() => trackProductView(product)}
                      className="relative block h-52 w-full text-left focus:outline-none"
                    >
                      <ProductVisual product={product} className="h-full w-full" />
                      <div className="absolute left-3 top-3 flex items-center gap-1.5">
                        <span className="rounded-md border border-relic-gold/30 bg-abyss-950/85 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-relic-goldLight uppercase backdrop-blur">
                          {product.category}
                        </span>
                        {product.featured && (
                          <span className="rounded-md border border-relic-spectral/30 bg-abyss-950/85 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-relic-spectral uppercase backdrop-blur">
                            Featured
                          </span>
                        )}
                      </div>
                    </button>

                    <div className="flex flex-1 flex-col p-4">
                      <button
                        type="button"
                        onClick={() => trackProductView(product)}
                        className="text-left"
                      >
                        <h3 className="font-display text-base font-bold leading-snug text-relic-parchment group-hover:text-relic-goldLight transition-colors">
                          {product.name}
                        </h3>
                      </button>
                      <p className="mt-1 text-xs text-relic-parchment/65">
                        {product.shortSpecs}
                      </p>
                      {product.virtue && (
                        <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-relic-goldLight/90">
                          <BookOpen className="h-3 w-3" />
                          Virtue: {product.virtue}
                        </p>
                      )}

                      <div className="mt-auto pt-4">
                        <div className="flex items-center justify-between">
                          <span className="text-xl font-bold text-relic-goldLight">
                            {formatUsd(product.priceCents)}
                          </span>
                          <span
                            className={`inline-flex items-center gap-1.5 text-[11px] font-medium ${
                              outOfStock
                                ? "text-red-400"
                                : lowStock
                                ? "text-amber-300"
                                : "text-relic-spectral"
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                outOfStock
                                  ? "bg-red-400"
                                  : lowStock
                                  ? "bg-amber-300"
                                  : "bg-relic-spectral"
                              }`}
                            />
                            {outOfStock
                              ? "Sold Out"
                              : lowStock
                              ? `Only ${product.stock} left`
                              : `${product.stock} in stock`}
                          </span>
                        </div>

                        <div className="mt-3 flex gap-2">
                          {settings.checkoutEnabled ? (
                            <button
                              type="button"
                              disabled={outOfStock}
                              onClick={() => addToCart(product)}
                              className="flex-1 rounded-lg bg-gradient-to-r from-relic-goldDark via-relic-gold to-relic-goldLight py-2 text-xs font-bold text-abyss-950 hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40 transition"
                            >
                              {outOfStock ? "Out of Stock" : "Add to Chest"}
                            </button>
                          ) : (
                            <a
                              href={settings.whatnotUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-relic-gold/40 bg-relic-gold/10 py-2 text-xs font-semibold text-relic-goldLight hover:bg-relic-gold/20 transition"
                            >
                              Shop on Whatnot
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => trackProductView(product)}
                            className="rounded-lg border border-white/10 bg-abyss-800 px-3 py-2 text-xs font-medium text-relic-parchment/85 hover:border-relic-gold/40 hover:text-relic-goldLight transition"
                          >
                            Details
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
              </div>

              {filteredProducts.length > visibleCount && (
                <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((c) => c + 16)}
                    className="rounded-xl border border-relic-gold/40 bg-relic-gold/10 px-6 py-2.5 text-xs font-bold text-relic-goldLight hover:bg-relic-gold/20 transition"
                  >
                    Load More ({filteredProducts.length - visibleCount} remaining)
                  </button>
                  <button
                    type="button"
                    onClick={() => setVisibleCount(filteredProducts.length)}
                    className="rounded-xl border border-white/15 bg-abyss-800 px-5 py-2.5 text-xs font-semibold text-relic-parchment/80 hover:border-white/35 transition"
                  >
                    Show All {filteredProducts.length}
                  </button>
                </div>
              )}
            </>
          )}
        </section>

        {/* Goldback Artwork & Lore Explorer (Inspired by The Goldback Safe) */}
        {settings.showGoldbackLore && (
          <GoldbackLoreSection entries={goldbackLore} />
        )}

        {/* Authorized Seller & Security Section */}
        {settings.showAuthorizedSection && (
          <section
            id="authorized"
            className="border-y border-relic-gold/15 bg-abyss-900/55 py-16"
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="max-w-2xl">
                <div className="text-xs font-semibold tracking-[0.22em] text-relic-spectral uppercase">
                  Trust &amp; Authenticity
                </div>
                <h2 className="mt-1 font-display text-3xl font-bold tracking-wide text-relic-parchment">
                  Authorized Goldback Dealer. Built for Collector Peace of Mind.
                </h2>
              </div>

              <div className="mt-10 grid gap-6 md:grid-cols-3">
                <div className="relic-card rounded-2xl p-6">
                  <Award className="h-8 w-8 text-relic-gold" />
                  <h3 className="mt-4 font-display text-lg font-bold text-relic-goldLight">
                    Genuine 24k Goldbacks
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-relic-parchment/75">
                    Sourced through authorized Goldback distribution—never third-party
                    guesswork. Every note contains verifiable .9999 fine 24-karat gold
                    with built-in anti-counterfeit features.
                  </p>
                </div>

                <div className="relic-card rounded-2xl p-6">
                  <Package className="h-8 w-8 text-relic-gold" />
                  <h3 className="mt-4 font-display text-lg font-bold text-relic-goldLight">
                    Collector-Grade Packaging
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-relic-parchment/75">
                    Goldbacks ship flat in archival currency sleeves and rigid mailers.
                    Coins and silver bars ship encapsulated or individually wrapped with
                    discreet, tracked U.S. shipping.
                  </p>
                </div>

                <div className="relic-card rounded-2xl p-6">
                  <Lock className="h-8 w-8 text-relic-spectral" />
                  <h3 className="mt-4 font-display text-lg font-bold text-relic-goldLight">
                    Privacy-First Security
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-relic-parchment/75">
                    No buyer credit cards or sensitive personal details are stored on our
                    servers. Online payments run exclusively through Stripe&apos;s
                    PCI-compliant hosted checkout with server-verified pricing.
                  </p>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* About UndeadRelics Section */}
        {settings.showAboutSection && (
          <section id="about" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
            <div className="grid items-center gap-10 lg:grid-cols-12">
              <div className="lg:col-span-7 space-y-4">
                <div className="text-xs font-semibold tracking-[0.22em] text-relic-gold uppercase">
                  About UndeadRelics
                </div>
                <h2 className="font-display text-3xl font-bold tracking-wide text-relic-parchment sm:text-4xl">
                  {settings.aboutHeading}
                </h2>
                <p className="text-base leading-relaxed text-relic-parchment/80 whitespace-pre-line">
                  {settings.aboutStory}
                </p>
                {settings.contactEmail && (
                  <p className="text-sm text-relic-parchment/70">
                    Questions or bulk Goldback requests? Reach out at{" "}
                    <a
                      href={`mailto:${settings.contactEmail}`}
                      className="font-semibold text-relic-goldLight underline underline-offset-4"
                    >
                      {settings.contactEmail}
                    </a>
                  </p>
                )}
              </div>

              <div className="lg:col-span-5 space-y-3.5">
                <a
                  href={settings.whatnotUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="relic-card flex items-center justify-between rounded-2xl p-4.5 p-5 transition hover:border-relic-gold"
                >
                  <div>
                    <div className="text-xs font-semibold tracking-wider text-relic-spectral uppercase">
                      Live Auctions &amp; Drops
                    </div>
                    <div className="mt-1 font-display text-lg font-bold text-relic-parchment">
                      Whatnot — @UndeadRelics
                    </div>
                    <p className="mt-1 text-xs text-relic-parchment/65">
                      Bookmark upcoming shows, grab Goldbacks live, and check buyer feedback.
                    </p>
                  </div>
                  <ExternalLink className="h-5 w-5 shrink-0 text-relic-goldLight" />
                </a>

                <a
                  href={settings.tiktokUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="relic-card flex items-center justify-between rounded-2xl p-5 transition hover:border-relic-gold"
                >
                  <div>
                    <div className="text-xs font-semibold tracking-wider text-relic-gold uppercase">
                      Showcases &amp; Unboxings
                    </div>
                    <div className="mt-1 font-display text-lg font-bold text-relic-parchment">
                      TikTok — @undead.relics
                    </div>
                    <p className="mt-1 text-xs text-relic-parchment/65">
                      Close-up looks at new Goldback series, silver pours, and coin finds.
                    </p>
                  </div>
                  <ExternalLink className="h-5 w-5 shrink-0 text-relic-goldLight" />
                </a>

                {settings.facebookUrl && (
                  <a
                    href={settings.facebookUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="relic-card flex items-center justify-between rounded-2xl p-5 transition hover:border-relic-gold"
                  >
                    <div>
                      <div className="text-xs font-semibold tracking-wider text-sky-400 uppercase">
                        Community &amp; Updates
                      </div>
                      <div className="mt-1 font-display text-lg font-bold text-relic-parchment">
                        Facebook — Undead Relics
                      </div>
                      <p className="mt-1 text-xs text-relic-parchment/65">
                        Follow show schedules, new arrivals, and collector updates.
                      </p>
                    </div>
                    <ExternalLink className="h-5 w-5 shrink-0 text-relic-goldLight" />
                  </a>
                )}
              </div>
            </div>
          </section>
        )}

        {/* Goldback FAQ */}
        {settings.showFaqSection && settings.faqs.length > 0 && (
          <section
            id="faq"
            className="border-t border-relic-gold/15 bg-abyss-900/45 py-16"
          >
            <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
              <div className="text-center">
                <div className="text-xs font-semibold tracking-[0.22em] text-relic-gold uppercase">
                  New to Goldbacks?
                </div>
                <h2 className="mt-1 font-display text-3xl font-bold tracking-wide text-relic-parchment">
                  Frequently Asked Questions
                </h2>
              </div>

              <div className="mt-8 space-y-3">
                {settings.faqs.map((item, idx) => {
                  const isOpen = openFaq === idx;
                  return (
                    <div
                      key={item.id}
                      className="overflow-hidden rounded-xl border border-relic-gold/15 bg-abyss-900/80"
                    >
                      <button
                        type="button"
                        onClick={() => setOpenFaq(isOpen ? null : idx)}
                        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                      >
                        <span className="font-display text-sm font-semibold text-relic-parchment sm:text-base">
                          {item.question}
                        </span>
                        <ChevronDown
                          className={`h-4 w-4 shrink-0 text-relic-gold transition-transform ${
                            isOpen ? "rotate-180" : ""
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <div className="border-t border-white/5 px-5 py-4 text-sm leading-relaxed text-relic-parchment/75">
                          {item.answer}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-relic-gold/15 bg-abyss-950 py-10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 px-4 text-center sm:flex-row sm:text-left sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <img
              src={logoSrc}
              alt="UndeadRelics"
              className="h-9 w-9 rounded-full border border-relic-gold/40 object-cover"
            />
            <div>
              <div className="font-display text-sm font-bold tracking-wider gold-text">
                UNDEAD RELICS
              </div>
              <div className="text-xs text-relic-parchment/55">
                Authorized Goldback Dealer • Goldbacks, Coins &amp; Silver
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-5 text-xs text-relic-parchment/70">
            <a
              href={settings.whatnotUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-relic-goldLight"
            >
              Whatnot
            </a>
            <a
              href={settings.tiktokUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-relic-goldLight"
            >
              TikTok
            </a>
            {settings.facebookUrl && (
              <a
                href={settings.facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-relic-goldLight"
              >
                Facebook
              </a>
            )}
            <a
              href="https://www.goldback.com/the-goldback-safe/"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-relic-goldLight"
            >
              Goldback Safe
            </a>
            <Link
              href="/admin"
              className="inline-flex items-center gap-1 text-relic-parchment/50 hover:text-relic-goldLight"
            >
              <Lock className="h-3 w-3" />
              Owner Vault
            </Link>
          </div>
        </div>
      </footer>

      {/* Product Detail Modal */}
      {selectedProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setSelectedProduct(null)}
        >
          <div
            className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-relic-gold/30 bg-abyss-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setSelectedProduct(null)}
              className="absolute right-4 top-4 z-10 rounded-full bg-abyss-950/80 p-2 text-relic-parchment/80 hover:text-relic-goldLight"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="grid sm:grid-cols-2">
              <ProductVisual
                product={selectedProduct}
                className="h-64 sm:h-full min-h-[260px]"
              />
              <div className="flex flex-col p-6">
                <span className="text-[11px] font-semibold tracking-[0.2em] text-relic-gold uppercase">
                  {selectedProduct.category}
                  {selectedProduct.condition ? ` • ${selectedProduct.condition}` : ""}
                </span>
                <h3 className="mt-1 font-display text-2xl font-bold text-relic-parchment">
                  {selectedProduct.name}
                </h3>
                <p className="mt-1 text-xs text-relic-parchment/65">
                  {selectedProduct.shortSpecs}
                </p>

                <div className="mt-4 text-2xl font-bold text-relic-goldLight">
                  {formatUsd(selectedProduct.priceCents)}
                </div>

                <p className="mt-3 text-sm leading-relaxed text-relic-parchment/80">
                  {selectedProduct.description}
                </p>

                {/* Goldback Artwork & Meaning Box */}
                {(selectedProduct.virtue || selectedProduct.artworkMeaning) && (
                  <div className="mt-4 rounded-xl border border-relic-gold/25 bg-abyss-950/80 p-3.5 text-xs">
                    <div className="flex items-center gap-1.5 font-semibold text-relic-goldLight uppercase tracking-wider">
                      <BookOpen className="h-3.5 w-3.5" />
                      Artwork &amp; Meaning
                    </div>
                    {selectedProduct.virtue && (
                      <div className="mt-1 font-medium text-relic-parchment">
                        Virtue: {selectedProduct.virtue}
                      </div>
                    )}
                    {selectedProduct.goldWeight && (
                      <div className="mt-0.5 text-relic-spectral">
                        Gold Content: {selectedProduct.goldWeight}
                      </div>
                    )}
                    {selectedProduct.artworkMeaning && (
                      <p className="mt-1.5 leading-relaxed text-relic-parchment/75">
                        {selectedProduct.artworkMeaning}
                      </p>
                    )}
                    {selectedProduct.goldbackSafeUrl && (
                      <a
                        href={selectedProduct.goldbackSafeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 inline-flex items-center gap-1 font-semibold text-relic-goldLight hover:underline"
                      >
                        Verify in The Goldback Safe
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                )}

                <div className="mt-auto pt-5 space-y-3">
                  <div className="flex items-center gap-2 text-xs text-relic-spectral">
                    <CheckCircle2 className="h-4 w-4" />
                    {selectedProduct.stock > 0
                      ? `${selectedProduct.stock} available in the vault`
                      : "Currently sold out"}
                  </div>

                  {settings.checkoutEnabled ? (
                    <button
                      type="button"
                      disabled={selectedProduct.stock <= 0}
                      onClick={() => {
                        addToCart(selectedProduct);
                        setSelectedProduct(null);
                      }}
                      className="w-full rounded-xl bg-gradient-to-r from-relic-goldDark via-relic-gold to-relic-goldLight py-3 text-sm font-bold text-abyss-950 shadow-gold hover:brightness-110 disabled:opacity-40"
                    >
                      {selectedProduct.stock > 0 ? "Add to Chest" : "Sold Out"}
                    </button>
                  ) : (
                    <a
                      href={settings.whatnotUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-relic-goldDark via-relic-gold to-relic-goldLight py-3 text-sm font-bold text-abyss-950 shadow-gold hover:brightness-110"
                    >
                      Claim on Whatnot
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Slide-out Cart Drawer */}
      {cartOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm"
          onClick={() => setCartOpen(false)}
        >
          <div
            className="flex h-full w-full max-w-md flex-col border-l border-relic-gold/25 bg-abyss-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-relic-gold/15 px-5 py-4">
              <div className="flex items-center gap-2">
                <ShoppingBag className="h-5 w-5 text-relic-gold" />
                <h3 className="font-display text-lg font-bold text-relic-parchment">
                  Your Treasure Chest ({cartCount})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setCartOpen(false)}
                className="rounded-lg p-1.5 text-relic-parchment/70 hover:text-relic-goldLight"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {cart.length > 0 && settings.freeShippingThresholdCents > 0 && (
              <div className="border-b border-white/5 bg-abyss-950/70 px-5 py-2.5 text-xs text-relic-parchment/80">
                {qualifiesFreeShipping ? (
                  <span className="text-relic-spectral font-medium">
                    You unlocked FREE insured US shipping!
                  </span>
                ) : (
                  <span>
                    Add{" "}
                    <strong className="text-relic-goldLight">
                      {formatUsd(remainingForFreeShipping)}
                    </strong>{" "}
                    more for FREE insured US shipping.
                  </span>
                )}
              </div>
            )}

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {cart.length === 0 ? (
                <div className="py-16 text-center text-sm text-relic-parchment/60">
                  Your chest is empty. Add Goldbacks, coins, or silver from the vault.
                </div>
              ) : (
                cart.map(({ product, quantity }) => (
                  <div
                    key={product.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-abyss-950/70 p-3.5"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="truncate font-display text-sm font-semibold text-relic-parchment">
                        {product.name}
                      </div>
                      <div className="mt-0.5 text-xs text-relic-goldLight">
                        {formatUsd(product.priceCents)} each
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => updateQty(product.id, -1)}
                        className="rounded-md border border-white/10 bg-abyss-800 p-1 text-relic-parchment hover:border-relic-gold/40"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-6 text-center text-xs font-semibold">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQty(product.id, 1)}
                        disabled={quantity >= product.stock}
                        className="rounded-md border border-white/10 bg-abyss-800 p-1 text-relic-parchment hover:border-relic-gold/40 disabled:opacity-35"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeFromCart(product.id)}
                        className="ml-1 rounded-md p-1 text-relic-parchment/50 hover:text-red-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="border-t border-relic-gold/15 bg-abyss-950/90 p-5 space-y-3">
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between text-relic-parchment/75">
                  <span>Subtotal</span>
                  <span>{formatUsd(subtotalCents)}</span>
                </div>
                <div className="flex justify-between text-relic-parchment/75">
                  <span>Insured US Shipping</span>
                  <span>
                    {cart.length === 0
                      ? "$0.00"
                      : shippingCents === 0
                      ? "FREE"
                      : formatUsd(shippingCents)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-white/10 pt-2 text-base font-bold text-relic-goldLight">
                  <span>Estimated Total</span>
                  <span>{formatUsd(totalCents)}</span>
                </div>
              </div>

              {checkoutError && (
                <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                  {checkoutError}
                </div>
              )}

              <button
                type="button"
                disabled={cart.length === 0 || checkoutLoading}
                onClick={handleCheckout}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-relic-goldDark via-relic-gold to-relic-goldLight py-3 text-sm font-bold text-abyss-950 shadow-gold hover:brightness-110 disabled:opacity-40"
              >
                <Lock className="h-4 w-4" />
                {checkoutLoading
                  ? "Verifying with Server..."
                  : "Proceed to Stripe Checkout"}
              </button>
              <p className="text-center text-[11px] text-relic-parchment/50">
                US shipping only. Payments &amp; buyer details handled securely by Stripe.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Local Demo Checkout Modal */}
      {demoSummary && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setDemoSummary(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-relic-spectral/40 bg-abyss-900 p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2 text-relic-spectral">
              <CheckCircle2 className="h-5 w-5" />
              <span className="text-xs font-semibold tracking-wider uppercase">
                Local Checkout Preview
              </span>
            </div>
            <h3 className="mt-2 font-display text-xl font-bold text-relic-parchment">
              Server-Verified Order Summary
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-relic-parchment/70">
              Your cart passed server-side price &amp; stock verification. Once{" "}
              <code className="text-relic-goldLight">STRIPE_SECRET_KEY</code> is added
              to <code className="text-relic-goldLight">.env.local</code>, this button
              redirects directly to Stripe&apos;s hosted payment page.
            </p>

            <div className="mt-4 space-y-2 rounded-xl border border-white/10 bg-abyss-950 p-4 text-xs">
              {demoSummary.items.map((item) => (
                <div key={item.name} className="flex justify-between gap-2">
                  <span className="text-relic-parchment/85">
                    {item.quantity}x {item.name}
                  </span>
                  <span className="font-semibold text-relic-goldLight">
                    {formatUsd(item.lineTotalCents)}
                  </span>
                </div>
              ))}
              <div className="flex justify-between border-t border-white/10 pt-2 text-relic-parchment/70">
                <span>US Shipping</span>
                <span>
                  {demoSummary.shippingCents === 0
                    ? "FREE"
                    : formatUsd(demoSummary.shippingCents)}
                </span>
              </div>
              <div className="flex justify-between text-sm font-bold text-relic-goldLight">
                <span>Verified Total</span>
                <span>{formatUsd(demoSummary.totalCents)}</span>
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-2.5">
              {demoRecorded ? (
                <div className="rounded-xl border border-relic-spectral/40 bg-relic-spectral/10 px-4 py-2.5 text-center text-xs font-semibold text-relic-spectral">
                  Demo order recorded! Check /admin → Analytics to see it live.
                </div>
              ) : (
                <button
                  type="button"
                  disabled={demoRecording}
                  onClick={async () => {
                    setDemoRecording(true);
                    try {
                      const res = await fetch("/api/checkout/demo-complete", {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                          items: cart.map((l) => ({
                            productId: l.product.id,
                            quantity: l.quantity,
                          })),
                        }),
                      });
                      if (res.ok) {
                        setDemoRecorded(true);
                        setCart([]);
                      }
                    } finally {
                      setDemoRecording(false);
                    }
                  }}
                  className="w-full rounded-xl border border-relic-spectral/50 bg-relic-spectral/15 py-2.5 text-xs font-bold text-relic-spectral hover:bg-relic-spectral/25 disabled:opacity-50"
                >
                  {demoRecording
                    ? "Recording Demo Sale..."
                    : "Simulate Completed Purchase (Test Analytics)"}
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setDemoSummary(null);
                  setDemoRecorded(false);
                  setCart([]);
                }}
                className="w-full rounded-xl bg-relic-gold py-2.5 text-sm font-bold text-abyss-950 hover:brightness-110"
              >
                Done &amp; Clear Demo Cart
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
