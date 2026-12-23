"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  Check,
  Edit3,
  Eye,
  Lock,
  LogOut,
  Package,
  Palette,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Settings,
  ShieldCheck,
  Trash2,
  TrendingUp,
  Upload,
  X,
} from "lucide-react";
import type {
  AnalyticsData,
  GoldbackLoreEntry,
  GoldbackRateData,
  Product,
  StoreData,
  StoreSettings,
  ThemePreset,
} from "@/types/store";
import { formatUsd } from "@/lib/format";
import { ProductVisual } from "@/components/ProductVisual";

interface AdminDashboardClientProps {
  initialAuthenticated: boolean;
  initialData: StoreData | null;
  initialAnalytics: AnalyticsData | null;
  initialRate: GoldbackRateData | null;
}

const EMPTY_FORM = {
  id: "",
  name: "",
  category: "goldbacks",
  priceDollars: "10.00",
  stock: "1",
  shortSpecs: "",
  stateSeries: "Florida",
  denomination: "1",
  condition: "Uncirculated",
  virtue: "",
  goldWeight: "1/1000 troy oz 24k (.9999)",
  artworkMeaning: "",
  goldbackSafeUrl: "https://www.goldback.com/the-goldback-safe/",
  description: "",
  imageUrl: "",
  featured: false,
  active: true,
};

const EMPTY_LORE_FORM = {
  id: "",
  state: "Florida",
  denomination: "1 Goldback",
  virtue: "",
  principle: "",
  goldWeight: "1/1000 troy oz 24k (.9999)",
  year: "2026 Series",
  artworkUrl: "",
  summary: "",
  symbolismText: "",
  safeUrl: "https://www.goldback.com/the-goldback-safe/",
};

export function AdminDashboardClient({
  initialAuthenticated,
  initialData,
  initialAnalytics,
  initialRate,
}: AdminDashboardClientProps) {
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [username, setUsername] = useState("undeadrelics");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginLoading, setLoginLoading] = useState(false);

  const [products, setProducts] = useState<Product[]>(
    initialData?.products ?? []
  );
  const [loreEntries, setLoreEntries] = useState<GoldbackLoreEntry[]>(
    initialData?.goldbackLore ?? []
  );
  const [settings, setSettings] = useState<StoreSettings | null>(
    initialData?.settings ?? null
  );
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(
    initialAnalytics
  );
  const [rateData, setRateData] = useState<GoldbackRateData | null>(initialRate);
  const [refreshingStats, setRefreshingStats] = useState(false);

  const [tab, setTab] = useState<
    "inventory" | "lore" | "analytics" | "customize" | "settings"
  >("inventory");
  const [invSearch, setInvSearch] = useState("");
  const [invCategory, setInvCategory] = useState("all");
  const [loreSearch, setLoreSearch] = useState("");
  const [editingLore, setEditingLore] = useState<typeof EMPTY_LORE_FORM | null>(
    null
  );
  const [savingLore, setSavingLore] = useState(false);
  const [editing, setEditing] = useState<typeof EMPTY_FORM | null>(null);
  const [savingProduct, setSavingProduct] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [newCategoryLabel, setNewCategoryLabel] = useState("");
  const [toast, setToast] = useState<string | null>(null);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  }

  async function loadAdminData() {
    const [prodRes, statsRes, rateRes] = await Promise.all([
      fetch("/api/admin/products"),
      fetch("/api/admin/analytics"),
      fetch("/api/goldback-rate"),
    ]);
    if (prodRes.ok) {
      const data = (await prodRes.json()) as StoreData;
      setProducts(data.products);
      setLoreEntries(data.goldbackLore ?? []);
      setSettings(data.settings);
    }
    if (statsRes.ok) {
      const data = (await statsRes.json()) as { analytics: AnalyticsData };
      setAnalytics(data.analytics);
    }
    if (rateRes.ok) {
      const data = (await rateRes.json()) as GoldbackRateData;
      setRateData(data);
    }
  }

  async function refreshAnalytics() {
    setRefreshingStats(true);
    try {
      const res = await fetch("/api/admin/analytics", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { analytics: AnalyticsData };
        setAnalytics(data.analytics);
        showToast("Analytics refreshed.");
      }
    } finally {
      setRefreshingStats(false);
    }
  }

  async function handleResetAnalytics() {
    if (!confirm("Reset all site view and click counters to zero?")) return;
    const res = await fetch("/api/admin/analytics", { method: "DELETE" });
    if (res.ok) {
      const data = (await res.json()) as { analytics: AnalyticsData };
      setAnalytics(data.analytics);
      showToast("Analytics counters reset.");
    }
  }

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginError(null);
    setLoginLoading(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.error || "Invalid credentials.");
        return;
      }
      setAuthenticated(true);
      setPassword("");
      await loadAdminData();
    } catch {
      setLoginError("Unable to reach server.");
    } finally {
      setLoginLoading(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/admin/login", { method: "DELETE" });
    setAuthenticated(false);
    setProducts([]);
    setSettings(null);
  }

  function openNewProduct() {
    setEditing({ ...EMPTY_FORM });
  }

  function openEditProduct(p: Product) {
    setEditing({
      id: p.id,
      name: p.name,
      category: p.category,
      priceDollars: (p.priceCents / 100).toFixed(2),
      stock: String(p.stock),
      shortSpecs: p.shortSpecs,
      stateSeries: p.stateSeries ?? "",
      denomination: p.denomination ?? "",
      condition: p.condition ?? "",
      virtue: p.virtue ?? "",
      goldWeight: p.goldWeight ?? "",
      artworkMeaning: p.artworkMeaning ?? "",
      goldbackSafeUrl:
        p.goldbackSafeUrl ?? "https://www.goldback.com/the-goldback-safe/",
      description: p.description,
      imageUrl: p.imageUrl,
      featured: p.featured,
      active: p.active,
    });
  }

  async function handleImageUpload(file: File, target: "product" | "logo") {
    if (target === "product") setUploadingImage(true);
    else setUploadingLogo(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Image upload failed.");
        return;
      }
      if (target === "product") {
        setEditing((prev) =>
          prev ? { ...prev, imageUrl: data.imageUrl } : prev
        );
        showToast("Product photo uploaded.");
      } else if (settings) {
        setSettings({ ...settings, logoUrl: data.imageUrl });
        showToast("Logo uploaded — click Save Customizations to publish.");
      }
    } finally {
      if (target === "product") setUploadingImage(false);
      else setUploadingLogo(false);
    }
  }

  async function handleSaveProduct(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setSavingProduct(true);
    try {
      const priceCents = Math.round(parseFloat(editing.priceDollars) * 100);
      const res = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editing.id || undefined,
          name: editing.name,
          category: editing.category,
          priceCents,
          stock: parseInt(editing.stock, 10) || 0,
          shortSpecs: editing.shortSpecs,
          stateSeries: editing.stateSeries,
          denomination: editing.denomination,
          condition: editing.condition,
          virtue: editing.virtue,
          goldWeight: editing.goldWeight,
          artworkMeaning: editing.artworkMeaning,
          goldbackSafeUrl: editing.goldbackSafeUrl,
          description: editing.description,
          imageUrl: editing.imageUrl,
          featured: editing.featured,
          active: editing.active,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Failed to save item.");
        return;
      }
      await loadAdminData();
      setEditing(null);
      showToast(editing.id ? "Listing updated." : "New item added to the vault.");
    } finally {
      setSavingProduct(false);
    }
  }

  async function handleQuickStock(product: Product, delta: number) {
    const nextStock = Math.max(0, product.stock + delta);
    const res = await fetch("/api/admin/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...product, stock: nextStock }),
    });
    if (res.ok) {
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? { ...p, stock: nextStock } : p))
      );
    }
  }

  async function handleDeleteProduct(product: Product) {
    if (!confirm(`Delete "${product.name}" from the vault?`)) return;
    const res = await fetch(`/api/admin/products/${product.id}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setProducts((prev) => prev.filter((p) => p.id !== product.id));
      showToast("Item removed.");
    }
  }

  function openNewLore() {
    setEditingLore({ ...EMPTY_LORE_FORM });
  }

  function openEditLore(l: GoldbackLoreEntry) {
    setEditingLore({
      id: l.id,
      state: l.state,
      denomination: l.denomination,
      virtue: l.virtue,
      principle: l.principle ?? "",
      goldWeight: l.goldWeight,
      year: l.year,
      artworkUrl: l.artworkUrl,
      summary: l.summary,
      symbolismText: l.symbolism.join("\n"),
      safeUrl: l.safeUrl,
    });
  }

  async function handleSaveLore(e: React.FormEvent) {
    e.preventDefault();
    if (!editingLore) return;
    setSavingLore(true);
    try {
      const res = await fetch("/api/admin/lore", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingLore.id || undefined,
          state: editingLore.state,
          denomination: editingLore.denomination,
          virtue: editingLore.virtue,
          principle: editingLore.principle,
          goldWeight: editingLore.goldWeight,
          year: editingLore.year,
          artworkUrl: editingLore.artworkUrl,
          summary: editingLore.summary,
          symbolism: editingLore.symbolismText,
          safeUrl: editingLore.safeUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || "Failed to save Goldback Lore.");
        return;
      }
      await loadAdminData();
      setEditingLore(null);
      showToast(
        editingLore.id ? "Goldback Lore updated." : "New Goldback Lore added."
      );
    } finally {
      setSavingLore(false);
    }
  }

  async function handleDeleteLore(l: GoldbackLoreEntry) {
    if (!confirm(`Delete "${l.state} ${l.denomination}" from Goldback Lore?`)) {
      return;
    }
    const res = await fetch(`/api/admin/lore/${l.id}`, { method: "DELETE" });
    if (res.ok) {
      setLoreEntries((prev) => prev.filter((x) => x.id !== l.id));
      showToast("Lore entry removed.");
    }
  }

  async function handleSaveSettings(nextSettings: Partial<StoreSettings>) {
    setSavingSettings(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(nextSettings),
      });
      if (res.ok) {
        const data = (await res.json()) as { settings: StoreSettings };
        setSettings(data.settings);
        showToast("Changes saved to storefront.");
      }
    } finally {
      setSavingSettings(false);
    }
  }

  if (!authenticated) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-2xl border border-relic-gold/30 bg-abyss-900/95 p-8 shadow-2xl">
          <div className="flex flex-col items-center text-center">
            <img
              src="/images/undead-relics-logo.jpg"
              alt="UndeadRelics"
              className="h-16 w-16 rounded-full border border-relic-gold/50 object-cover shadow-gold"
            />
            <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.2em] text-relic-spectral uppercase">
              <Lock className="h-3.5 w-3.5" />
              Private Owner Access
            </div>
            <h1 className="mt-1 font-display text-2xl font-bold gold-text">
              UndeadRelics Vault Admin
            </h1>
          </div>

          <form onSubmit={handleLogin} className="mt-6 space-y-4">
            <div>
              <label className="block text-xs font-medium text-relic-parchment/80">
                Username
              </label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="mt-1 w-full rounded-lg border border-white/15 bg-abyss-950 px-3.5 py-2.5 text-sm text-relic-parchment focus:border-relic-gold focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-relic-parchment/80">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                className="mt-1 w-full rounded-lg border border-white/15 bg-abyss-950 px-3.5 py-2.5 text-sm text-relic-parchment focus:border-relic-gold focus:outline-none"
              />
            </div>

            {loginError && (
              <div className="rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-300">
                {loginError}
              </div>
            )}

            <button
              type="submit"
              disabled={loginLoading}
              className="w-full rounded-xl bg-gradient-to-r from-relic-goldDark via-relic-gold to-relic-goldLight py-2.5 text-sm font-bold text-abyss-950 shadow-gold hover:brightness-110 disabled:opacity-50"
            >
              {loginLoading ? "Unlocking Vault..." : "Sign In"}
            </button>
          </form>

          <div className="mt-5 text-center">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-xs text-relic-parchment/65 hover:text-relic-goldLight"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Storefront
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const totalUnits = products.reduce((s, p) => s + p.stock, 0);
  const todayKey = new Date().toISOString().slice(0, 10);
  const todayViews = analytics?.dailyViews[todayKey]?.views ?? 0;

  // Build 14-day chart series
  const last14Days = Array.from({ length: 14 }, (_, idx) => {
    const d = new Date();
    d.setDate(d.getDate() - (13 - idx));
    const key = d.toISOString().slice(0, 10);
    const entry = analytics?.dailyViews[key] ?? { views: 0, sessions: 0 };
    return {
      key,
      label: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      views: entry.views,
      sessions: entry.sessions,
    };
  });
  const last7DaysViews = last14Days
    .slice(-7)
    .reduce((sum, d) => sum + d.views, 0);
  const maxDailyViews = Math.max(1, ...last14Days.map((d) => d.views));
  const topProducts = Object.entries(analytics?.productViews ?? {})
    .map(([id, info]) => ({ id, ...info }))
    .sort((a, b) => b.views - a.views)
    .slice(0, 6);

  // Purchase & Revenue metrics
  const totalOrders = analytics?.totalOrders ?? 0;
  const totalRevenueCents = analytics?.totalRevenueCents ?? 0;
  const totalUnitsSold = analytics?.totalUnitsSold ?? 0;
  const checkoutStarted = analytics?.checkoutStarted ?? 0;
  const avgOrderCents =
    totalOrders > 0 ? Math.round(totalRevenueCents / totalOrders) : 0;
  const conversionRate =
    checkoutStarted > 0
      ? Math.min(100, Math.round((totalOrders / checkoutStarted) * 100))
      : 0;

  const last14Sales = last14Days.map((d) => {
    const sale = analytics?.dailySales[d.key] ?? {
      orders: 0,
      units: 0,
      revenueCents: 0,
    };
    return {
      ...d,
      orders: sale.orders,
      units: sale.units,
      revenueCents: sale.revenueCents,
    };
  });
  const maxDailyRevenue = Math.max(
    1,
    ...last14Sales.map((d) => d.revenueCents)
  );
  const topSellingProducts = Object.entries(analytics?.productSales ?? {})
    .map(([id, info]) => ({ id, ...info }))
    .sort((a, b) => b.revenueCents - a.revenueCents)
    .slice(0, 6);

  const filteredAdminProducts = products.filter((p) => {
    if (invCategory !== "all" && p.category !== invCategory) return false;
    const q = invSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.shortSpecs.toLowerCase().includes(q) ||
      (p.stateSeries ?? "").toLowerCase().includes(q)
    );
  });

  const filteredAdminLore = loreEntries.filter((l) => {
    const q = loreSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      l.state.toLowerCase().includes(q) ||
      l.denomination.toLowerCase().includes(q) ||
      l.virtue.toLowerCase().includes(q)
    );
  });

  return (
    <div className="min-h-screen bg-abyss-950 pb-16">
      {/* Admin Top Bar */}
      <header className="sticky top-0 z-30 border-b border-relic-gold/20 bg-abyss-900/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <img
              src={settings?.logoUrl || "/images/undead-relics-logo.jpg"}
              alt="UndeadRelics"
              className="h-9 w-9 rounded-full border border-relic-gold/40 object-cover"
            />
            <div>
              <h1 className="font-display text-base font-bold gold-text">
                UndeadRelics Owner Vault
              </h1>
              <p className="text-[11px] text-relic-parchment/60">
                Manage inventory, customize site &amp; toggle checkout
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-abyss-800 px-3 py-1.5 text-xs font-medium text-relic-parchment hover:border-relic-gold/40"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              View Storefront
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-medium text-red-300 hover:bg-red-500/20"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 pt-8 sm:px-6">
        {toast && (
          <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-xl border border-relic-spectral/40 bg-abyss-900 px-4 py-3 text-xs font-semibold text-relic-spectral shadow-2xl">
            <Check className="h-4 w-4" />
            {toast}
          </div>
        )}

        {/* Quick Stats & Checkout Mode Switch */}
        {settings && (
          <div className="grid gap-4 md:grid-cols-4">
            <div className="relic-card rounded-2xl p-4">
              <div className="flex items-center justify-between text-xs text-relic-parchment/60">
                <span>Site Views</span>
                <Eye className="h-3.5 w-3.5 text-relic-spectral" />
              </div>
              <div className="mt-1 font-display text-2xl font-bold text-relic-goldLight">
                {analytics?.totalViews ?? 0}
              </div>
              <div className="mt-0.5 text-[11px] text-relic-parchment/55">
                {todayViews} today • {analytics?.uniqueSessions ?? 0} sessions
              </div>
            </div>

            <div className="relic-card rounded-2xl p-4">
              <div className="text-xs text-relic-parchment/60">Total Listings</div>
              <div className="mt-1 font-display text-2xl font-bold text-relic-goldLight">
                {products.length}
              </div>
              <div className="mt-0.5 text-[11px] text-relic-parchment/55">
                {totalUnits} units • GB Rate: $
                {(rateData?.rateUsd ?? 7.25).toFixed(2)}
              </div>
            </div>

            <div className="relic-card rounded-2xl p-4 md:col-span-2 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-relic-parchment/75">
                  <ShieldCheck className="h-4 w-4 text-relic-spectral" />
                  Store Purchasing Mode
                </div>
                <p className="mt-1 text-xs text-relic-parchment/65">
                  {settings.checkoutEnabled
                    ? "Stripe Checkout Mode is ON — shoppers can add items to their chest and pay online."
                    : "Catalog Mode is ON — shoppers browse inventory and click through to Whatnot."}
                </p>
              </div>
              <button
                type="button"
                disabled={savingSettings}
                onClick={() =>
                  handleSaveSettings({
                    checkoutEnabled: !settings.checkoutEnabled,
                  })
                }
                className={`shrink-0 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                  settings.checkoutEnabled
                    ? "border border-relic-spectral/50 bg-relic-spectral/15 text-relic-spectral hover:bg-relic-spectral/25"
                    : "bg-gradient-to-r from-relic-goldDark via-relic-gold to-relic-goldLight text-abyss-950 shadow-gold hover:brightness-110"
                }`}
              >
                {settings.checkoutEnabled
                  ? "Checkout ON (Switch to Catalog)"
                  : "Enable Online Checkout"}
              </button>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setTab("inventory")}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
                tab === "inventory"
                  ? "bg-relic-gold text-abyss-950"
                  : "bg-abyss-800 text-relic-parchment/75 hover:text-relic-goldLight"
              }`}
            >
              <Package className="h-4 w-4" />
              Inventory ({products.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("lore")}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
                tab === "lore"
                  ? "bg-relic-gold text-abyss-950"
                  : "bg-abyss-800 text-relic-parchment/75 hover:text-relic-goldLight"
              }`}
            >
              <BookOpen className="h-4 w-4" />
              Goldback Lore ({loreEntries.length})
            </button>
            <button
              type="button"
              onClick={() => setTab("analytics")}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
                tab === "analytics"
                  ? "bg-relic-gold text-abyss-950"
                  : "bg-abyss-800 text-relic-parchment/75 hover:text-relic-goldLight"
              }`}
            >
              <BarChart3 className="h-4 w-4" />
              Analytics ({analytics?.totalViews ?? 0})
            </button>
            <button
              type="button"
              onClick={() => setTab("customize")}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
                tab === "customize"
                  ? "bg-relic-gold text-abyss-950"
                  : "bg-abyss-800 text-relic-parchment/75 hover:text-relic-goldLight"
              }`}
            >
              <Palette className="h-4 w-4" />
              Customize Site
            </button>
            <button
              type="button"
              onClick={() => setTab("settings")}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
                tab === "settings"
                  ? "bg-relic-gold text-abyss-950"
                  : "bg-abyss-800 text-relic-parchment/75 hover:text-relic-goldLight"
              }`}
            >
              <Settings className="h-4 w-4" />
              Shipping, Links &amp; About
            </button>
          </div>

          {tab === "inventory" && (
            <button
              type="button"
              onClick={openNewProduct}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-relic-goldDark via-relic-gold to-relic-goldLight px-4 py-2 text-xs font-bold text-abyss-950 shadow-gold hover:brightness-110"
            >
              <Plus className="h-4 w-4" />
              Add New Item
            </button>
          )}
          {tab === "lore" && (
            <button
              type="button"
              onClick={openNewLore}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-relic-goldDark via-relic-gold to-relic-goldLight px-4 py-2 text-xs font-bold text-abyss-950 shadow-gold hover:brightness-110"
            >
              <Plus className="h-4 w-4" />
              Add Goldback Lore
            </button>
          )}
        </div>

        {/* Inventory Tab */}
        {tab === "inventory" && (
          <div className="mt-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-abyss-900/70 p-3">
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setInvCategory("all")}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    invCategory === "all"
                      ? "bg-relic-gold text-abyss-950"
                      : "bg-abyss-800 text-relic-parchment/75"
                  }`}
                >
                  All ({products.length})
                </button>
                {(settings?.categories ?? []).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setInvCategory(c.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                      invCategory === c.id
                        ? "bg-relic-gold text-abyss-950"
                        : "bg-abyss-800 text-relic-parchment/75"
                    }`}
                  >
                    {c.label} (
                    {products.filter((p) => p.category === c.id).length})
                  </button>
                ))}
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-relic-parchment/40" />
                <input
                  type="text"
                  value={invSearch}
                  onChange={(e) => setInvSearch(e.target.value)}
                  placeholder="Filter inventory..."
                  className="w-full rounded-lg border border-white/15 bg-abyss-950 py-1.5 pl-8 pr-3 text-xs text-relic-parchment"
                />
              </div>
            </div>

            <div className="space-y-3">
              {filteredAdminProducts.map((product) => (
              <div
                key={product.id}
                className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-abyss-900/80 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <ProductVisual
                    product={product}
                    className="h-16 w-16 shrink-0 rounded-xl border border-relic-gold/25"
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate font-display text-sm font-bold text-relic-parchment">
                        {product.name}
                      </h3>
                      <span className="rounded bg-abyss-800 px-2 py-0.5 text-[10px] uppercase tracking-wider text-relic-goldLight">
                        {product.category}
                      </span>
                      {!product.active && (
                        <span className="rounded bg-red-500/20 px-2 py-0.5 text-[10px] text-red-300">
                          Hidden
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-xs text-relic-parchment/60">
                      {product.shortSpecs}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 sm:justify-end">
                  <div className="text-right">
                    <div className="text-base font-bold text-relic-goldLight">
                      {formatUsd(product.priceCents)}
                    </div>
                    <div className="mt-1 flex items-center gap-1.5 text-xs">
                      <button
                        type="button"
                        onClick={() => handleQuickStock(product, -1)}
                        className="rounded border border-white/10 bg-abyss-800 px-2 py-0.5 text-xs hover:border-relic-gold/40"
                      >
                        -
                      </button>
                      <span className="min-w-[54px] text-center text-relic-parchment/80">
                        {product.stock} qty
                      </span>
                      <button
                        type="button"
                        onClick={() => handleQuickStock(product, 1)}
                        className="rounded border border-white/10 bg-abyss-800 px-2 py-0.5 text-xs hover:border-relic-gold/40"
                      >
                        +
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEditProduct(product)}
                      className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-abyss-800 px-3 py-1.5 text-xs font-medium text-relic-parchment hover:border-relic-gold/40 hover:text-relic-goldLight"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteProduct(product)}
                      className="rounded-lg border border-red-500/20 bg-red-500/10 p-1.5 text-red-300 hover:bg-red-500/20"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
            </div>
          </div>
        )}

        {/* Goldback Lore Tab */}
        {tab === "lore" && (
          <div className="mt-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-abyss-900/70 p-3">
              <div className="text-xs text-relic-parchment/70">
                Showing <strong className="text-relic-goldLight">{filteredAdminLore.length}</strong> of {loreEntries.length} Goldback Lore entries. Add new state series or edit existing artwork &amp; meanings anytime.
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-relic-parchment/40" />
                <input
                  type="text"
                  value={loreSearch}
                  onChange={(e) => setLoreSearch(e.target.value)}
                  placeholder="Search state, denom, virtue..."
                  className="w-full rounded-lg border border-white/15 bg-abyss-950 py-1.5 pl-8 pr-3 text-xs text-relic-parchment"
                />
              </div>
            </div>

            <div className="space-y-2.5">
              {filteredAdminLore.map((entry) => (
                <div
                  key={entry.id}
                  className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-abyss-900/80 p-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    {entry.artworkUrl && (
                      <img
                        src={entry.artworkUrl}
                        alt={`${entry.state} ${entry.denomination}`}
                        loading="lazy"
                        className="h-12 w-24 shrink-0 rounded-md border border-relic-gold/30 bg-abyss-950 object-contain p-0.5"
                      />
                    )}
                    <div className="min-w-0">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-relic-goldLight">
                        {entry.state} • {entry.denomination} • {entry.year}
                      </div>
                      <div className="truncate font-display text-sm font-bold text-relic-parchment">
                        {entry.virtue}
                      </div>
                      <p className="truncate text-xs text-relic-parchment/55">
                        {entry.summary}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditLore(entry)}
                      className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-abyss-800 px-3 py-1.5 text-xs font-medium text-relic-parchment hover:border-relic-gold/40 hover:text-relic-goldLight"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteLore(entry)}
                      className="rounded-lg border border-red-500/20 bg-red-500/10 p-1.5 text-red-300 hover:bg-red-500/20"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Analytics Tab */}
        {tab === "analytics" && (
          <div className="mt-6 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-bold text-relic-goldLight">
                  Site Traffic &amp; Engagement
                </h2>
                <p className="text-xs text-relic-parchment/60">
                  Privacy-first anonymous view counter (zero IP addresses or personal buyer data stored).
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={refreshAnalytics}
                  disabled={refreshingStats}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-relic-gold/35 bg-abyss-800 px-3 py-1.5 text-xs font-semibold text-relic-goldLight hover:bg-abyss-700"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${refreshingStats ? "animate-spin" : ""}`}
                  />
                  Refresh
                </button>
                <button
                  type="button"
                  onClick={handleResetAnalytics}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-300 hover:bg-red-500/20"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset Stats
                </button>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="relic-card rounded-2xl p-5">
                <div className="text-xs text-relic-parchment/60">All-Time Views</div>
                <div className="mt-1 font-display text-3xl font-bold text-relic-goldLight">
                  {analytics?.totalViews ?? 0}
                </div>
              </div>
              <div className="relic-card rounded-2xl p-5">
                <div className="text-xs text-relic-parchment/60">Unique Sessions</div>
                <div className="mt-1 font-display text-3xl font-bold text-relic-spectral">
                  {analytics?.uniqueSessions ?? 0}
                </div>
              </div>
              <div className="relic-card rounded-2xl p-5">
                <div className="text-xs text-relic-parchment/60">Views Today</div>
                <div className="mt-1 font-display text-3xl font-bold text-relic-parchment">
                  {todayViews}
                </div>
              </div>
              <div className="relic-card rounded-2xl p-5">
                <div className="text-xs text-relic-parchment/60">Last 7 Days</div>
                <div className="mt-1 font-display text-3xl font-bold text-relic-parchment">
                  {last7DaysViews}
                </div>
              </div>
            </div>

            {/* 14-Day Bar Chart */}
            <div className="relic-card rounded-2xl p-6">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-bold text-relic-goldLight">
                  Daily Views (Last 14 Days)
                </h3>
                <span className="text-[11px] text-relic-parchment/55">
                  UTC daily buckets
                </span>
              </div>
              <div className="mt-6 flex h-44 items-end gap-2">
                {last14Days.map((day) => {
                  const pct = Math.max(
                    day.views > 0 ? 10 : 3,
                    Math.round((day.views / maxDailyViews) * 100)
                  );
                  return (
                    <div
                      key={day.key}
                      className="flex flex-1 flex-col items-center gap-1.5"
                      title={`${day.label}: ${day.views} views (${day.sessions} sessions)`}
                    >
                      <span className="text-[10px] font-semibold text-relic-goldLight">
                        {day.views > 0 ? day.views : ""}
                      </span>
                      <div className="flex h-32 w-full items-end">
                        <div
                          style={{ height: `${pct}%` }}
                          className={`w-full rounded-t-md transition-all ${
                            day.views > 0
                              ? "bg-gradient-to-t from-relic-goldDark via-relic-gold to-relic-goldLight"
                              : "bg-white/5"
                          }`}
                        />
                      </div>
                      <span className="text-[9px] text-relic-parchment/50 truncate max-w-full">
                        {day.label.split(" ")[1]}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Top Viewed Relics & Social Clicks */}
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="relic-card rounded-2xl p-6">
                <h3 className="font-display text-base font-bold text-relic-goldLight">
                  Most Viewed Relics
                </h3>
                {topProducts.length === 0 ? (
                  <p className="mt-4 text-xs text-relic-parchment/55">
                    No item detail views recorded yet. Views appear here when shoppers click an item.
                  </p>
                ) : (
                  <div className="mt-4 space-y-2.5">
                    {topProducts.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between rounded-xl border border-white/10 bg-abyss-950/75 px-3.5 py-2.5 text-xs"
                      >
                        <span className="truncate font-medium text-relic-parchment pr-3">
                          {item.name}
                        </span>
                        <span className="shrink-0 font-bold text-relic-goldLight">
                          {item.views} {item.views === 1 ? "view" : "views"}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="relic-card rounded-2xl p-6">
                <h3 className="font-display text-base font-bold text-relic-goldLight">
                  Social &amp; External Link Clicks
                </h3>
                <div className="mt-4 space-y-2.5">
                  {(
                    [
                      ["whatnot", "Whatnot (@UndeadRelics)"],
                      ["tiktok", "TikTok (@undead.relics)"],
                      ["facebook", "Facebook (Undead Relics)"],
                      ["goldback-safe", "The Goldback Safe"],
                    ] as const
                  ).map(([key, label]) => (
                    <div
                      key={key}
                      className="flex items-center justify-between rounded-xl border border-white/10 bg-abyss-950/75 px-3.5 py-2.5 text-xs"
                    >
                      <span className="text-relic-parchment/85">{label}</span>
                      <span className="font-bold text-relic-spectral">
                        {analytics?.outboundClicks[key] ?? 0} clicks
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Purchase & Revenue Analytics */}
            <div className="border-t border-relic-gold/20 pt-6 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-bold text-relic-goldLight">
                    Sales &amp; Purchase Analytics
                  </h2>
                  <p className="text-xs text-relic-parchment/60">
                    Tracks completed orders, revenue, conversion &amp; best-sellers automatically via Stripe webhooks (zero buyer PII stored).
                  </p>
                </div>
                <span className="rounded-full border border-relic-gold/30 bg-abyss-900 px-3 py-1 text-[11px] text-relic-parchment/75">
                  Webhook: <code className="text-relic-goldLight">/api/webhooks/stripe</code>
                </span>
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="relic-card rounded-2xl p-5">
                  <div className="text-xs text-relic-parchment/60">Gross Revenue</div>
                  <div className="mt-1 font-display text-3xl font-bold gold-text">
                    {formatUsd(totalRevenueCents)}
                  </div>
                  <div className="mt-0.5 text-[11px] text-relic-parchment/50">
                    Includes {formatUsd(analytics?.totalShippingCents ?? 0)} shipping
                  </div>
                </div>
                <div className="relic-card rounded-2xl p-5">
                  <div className="text-xs text-relic-parchment/60">Completed Orders</div>
                  <div className="mt-1 font-display text-3xl font-bold text-relic-spectral">
                    {totalOrders}
                  </div>
                  <div className="mt-0.5 text-[11px] text-relic-parchment/50">
                    {totalUnitsSold} total items sold
                  </div>
                </div>
                <div className="relic-card rounded-2xl p-5">
                  <div className="text-xs text-relic-parchment/60">Avg. Order Value</div>
                  <div className="mt-1 font-display text-3xl font-bold text-relic-parchment">
                    {formatUsd(avgOrderCents)}
                  </div>
                  <div className="mt-0.5 text-[11px] text-relic-parchment/50">
                    Across completed checkouts
                  </div>
                </div>
                <div className="relic-card rounded-2xl p-5">
                  <div className="text-xs text-relic-parchment/60">Checkout Conversion</div>
                  <div className="mt-1 font-display text-3xl font-bold text-relic-parchment">
                    {conversionRate}%
                  </div>
                  <div className="mt-0.5 text-[11px] text-relic-parchment/50">
                    {totalOrders} paid / {checkoutStarted} started
                  </div>
                </div>
              </div>

              {/* 14-Day Revenue Bar Chart */}
              <div className="relic-card rounded-2xl p-6">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-base font-bold text-relic-goldLight">
                    Daily Revenue (Last 14 Days)
                  </h3>
                  <span className="text-[11px] text-relic-parchment/55">
                    Completed Stripe &amp; demo orders
                  </span>
                </div>
                <div className="mt-6 flex h-44 items-end gap-2">
                  {last14Sales.map((day) => {
                    const pct = Math.max(
                      day.revenueCents > 0 ? 12 : 3,
                      Math.round((day.revenueCents / maxDailyRevenue) * 100)
                    );
                    return (
                      <div
                        key={day.key}
                        className="flex flex-1 flex-col items-center gap-1.5"
                        title={`${day.label}: ${formatUsd(day.revenueCents)} (${day.orders} orders)`}
                      >
                        <span className="text-[10px] font-semibold text-relic-spectral">
                          {day.revenueCents > 0
                            ? `$${Math.round(day.revenueCents / 100)}`
                            : ""}
                        </span>
                        <div className="flex h-32 w-full items-end">
                          <div
                            style={{ height: `${pct}%` }}
                            className={`w-full rounded-t-md transition-all ${
                              day.revenueCents > 0
                                ? "bg-gradient-to-t from-relic-spectralDim to-relic-spectral"
                                : "bg-white/5"
                            }`}
                          />
                        </div>
                        <span className="text-[9px] text-relic-parchment/50 truncate max-w-full">
                          {day.label.split(" ")[1]}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Best-Selling Relics & Recent Anonymous Orders */}
              <div className="grid gap-6 lg:grid-cols-2">
                <div className="relic-card rounded-2xl p-6">
                  <h3 className="font-display text-base font-bold text-relic-goldLight">
                    Best-Selling Relics
                  </h3>
                  {topSellingProducts.length === 0 ? (
                    <p className="mt-4 text-xs text-relic-parchment/55">
                      No purchases recorded yet. Enable Online Checkout and run a demo purchase (or connect Stripe) to see top sellers here.
                    </p>
                  ) : (
                    <div className="mt-4 space-y-2.5">
                      {topSellingProducts.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center justify-between rounded-xl border border-white/10 bg-abyss-950/75 px-3.5 py-2.5 text-xs"
                        >
                          <div className="min-w-0 pr-3">
                            <div className="truncate font-medium text-relic-parchment">
                              {item.name}
                            </div>
                            <div className="text-[11px] text-relic-parchment/55">
                              {item.units} {item.units === 1 ? "unit" : "units"} sold
                            </div>
                          </div>
                          <span className="shrink-0 font-bold text-relic-goldLight">
                            {formatUsd(item.revenueCents)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="relic-card rounded-2xl p-6">
                  <h3 className="font-display text-base font-bold text-relic-goldLight">
                    Recent Orders (Anonymous Log)
                  </h3>
                  {(analytics?.recentOrders ?? []).length === 0 ? (
                    <p className="mt-4 text-xs text-relic-parchment/55">
                      Completed orders appear here with totals &amp; item counts only. Buyer names and shipping addresses remain strictly inside Stripe.
                    </p>
                  ) : (
                    <div className="mt-4 space-y-2.5">
                      {(analytics?.recentOrders ?? []).map((order) => (
                        <div
                          key={order.id}
                          className="flex items-center justify-between rounded-xl border border-white/10 bg-abyss-950/75 px-3.5 py-2.5 text-xs"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-semibold text-relic-parchment">
                                {order.itemCount}{" "}
                                {order.itemCount === 1 ? "item" : "items"}
                              </span>
                              <span
                                className={`rounded px-1.5 py-0.5 text-[10px] uppercase font-semibold ${
                                  order.mode === "stripe"
                                    ? "bg-relic-spectral/15 text-relic-spectral"
                                    : "bg-relic-gold/15 text-relic-goldLight"
                                }`}
                              >
                                {order.mode}
                              </span>
                            </div>
                            <div className="mt-0.5 text-[11px] text-relic-parchment/50">
                              {new Date(order.date).toLocaleString()}
                            </div>
                          </div>
                          <span className="font-bold text-relic-goldLight">
                            {formatUsd(order.totalCents)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Customize Site Tab */}
        {tab === "customize" && settings && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSaveSettings(settings);
            }}
            className="mt-6 space-y-6"
          >
            <div className="grid gap-6 lg:grid-cols-2">
              {/* Hero & Branding */}
              <div className="relic-card rounded-2xl p-6 space-y-4">
                <h2 className="font-display text-lg font-bold text-relic-goldLight">
                  Hero &amp; Branding
                </h2>

                <div>
                  <label className="block text-xs text-relic-parchment/75">
                    Site Logo / Hero Emblem
                  </label>
                  <div className="mt-2 flex items-center gap-4">
                    <img
                      src={settings.logoUrl || "/images/undead-relics-logo.jpg"}
                      alt="Logo preview"
                      className="h-14 w-14 rounded-xl border border-relic-gold/40 object-cover"
                    />
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-relic-gold/35 bg-abyss-800 px-3.5 py-2 text-xs font-semibold text-relic-goldLight hover:bg-abyss-700">
                      <Upload className="h-4 w-4" />
                      {uploadingLogo ? "Uploading..." : "Upload New Logo"}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleImageUpload(file, "logo");
                        }}
                      />
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-relic-parchment/75">
                    Hero Badge Text
                  </label>
                  <input
                    type="text"
                    value={settings.heroBadge}
                    onChange={(e) =>
                      setSettings({ ...settings, heroBadge: e.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-white/15 bg-abyss-950 px-3 py-2 text-sm text-relic-parchment"
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs text-relic-parchment/75">
                      Hero Title (Line 1)
                    </label>
                    <input
                      type="text"
                      value={settings.heroTitle}
                      onChange={(e) =>
                        setSettings({ ...settings, heroTitle: e.target.value })
                      }
                      className="mt-1 w-full rounded-lg border border-white/15 bg-abyss-950 px-3 py-2 text-sm text-relic-parchment"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-relic-parchment/75">
                      Gold Highlight Text
                    </label>
                    <input
                      type="text"
                      value={settings.heroHighlight}
                      onChange={(e) =>
                        setSettings({
                          ...settings,
                          heroHighlight: e.target.value,
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-white/15 bg-abyss-950 px-3 py-2 text-sm text-relic-parchment"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs text-relic-parchment/75">
                    Hero Subtitle
                  </label>
                  <textarea
                    rows={3}
                    value={settings.heroSubtitle}
                    onChange={(e) =>
                      setSettings({ ...settings, heroSubtitle: e.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-white/15 bg-abyss-950 px-3 py-2 text-sm text-relic-parchment"
                  />
                </div>
              </div>

              {/* Theme & Section Visibility */}
              <div className="relic-card rounded-2xl p-6 space-y-5">
                <div>
                  <h2 className="font-display text-lg font-bold text-relic-goldLight">
                    Atmosphere Preset
                  </h2>
                  <div className="mt-3 grid grid-cols-3 gap-2.5">
                    {(
                      [
                        { id: "pirate-gold", label: "Pirate Gold" },
                        { id: "spectral-emerald", label: "Spectral Glow" },
                        { id: "crimson-relic", label: "Crimson Relic" },
                      ] as Array<{ id: ThemePreset; label: string }>
                    ).map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() =>
                          setSettings({ ...settings, themePreset: preset.id })
                        }
                        className={`rounded-xl border px-3 py-2.5 text-xs font-semibold transition ${
                          settings.themePreset === preset.id
                            ? "border-relic-gold bg-relic-gold/15 text-relic-goldLight"
                            : "border-white/10 bg-abyss-950 text-relic-parchment/75 hover:border-white/30"
                        }`}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <h2 className="font-display text-lg font-bold text-relic-goldLight">
                    Show / Hide Sections
                  </h2>
                  <div className="mt-3 space-y-2.5 text-xs">
                    {(
                      [
                        ["showAnnouncement", "Top Announcement Bar"],
                        ["showGoldbackExchange", "Live Goldback-to-USD Exchange Calculator"],
                        ["showGoldbackLore", "Goldback Artwork & Lore Explorer"],
                        ["showAuthorizedSection", "Authorized Goldback Seller Section"],
                        ["showAboutSection", "About UndeadRelics & Social Cards"],
                        ["showFaqSection", "Frequently Asked Questions (FAQ)"],
                      ] as const
                    ).map(([key, label]) => (
                      <label
                        key={key}
                        className="flex cursor-pointer items-center justify-between rounded-lg border border-white/10 bg-abyss-950/70 px-3.5 py-2.5"
                      >
                        <span>{label}</span>
                        <input
                          type="checkbox"
                          checked={settings[key]}
                          onChange={(e) =>
                            setSettings({ ...settings, [key]: e.target.checked })
                          }
                          className="h-4 w-4 accent-relic-gold"
                        />
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Custom Categories */}
            <div className="relic-card rounded-2xl p-6">
              <h2 className="font-display text-lg font-bold text-relic-goldLight">
                Storefront Categories
              </h2>
              <p className="mt-1 text-xs text-relic-parchment/65">
                Add or remove category filter tabs (e.g., Graded Slabs, Mystery Packs).
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                {settings.categories.map((cat) => (
                  <span
                    key={cat.id}
                    className="inline-flex items-center gap-2 rounded-lg border border-relic-gold/30 bg-abyss-950 px-3 py-1.5 text-xs text-relic-parchment"
                  >
                    {cat.label}
                    {settings.categories.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setSettings({
                            ...settings,
                            categories: settings.categories.filter(
                              (c) => c.id !== cat.id
                            ),
                          })
                        }
                        className="text-relic-parchment/50 hover:text-red-400"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </span>
                ))}
              </div>

              <div className="mt-4 flex gap-2 max-w-md">
                <input
                  type="text"
                  value={newCategoryLabel}
                  onChange={(e) => setNewCategoryLabel(e.target.value)}
                  placeholder="New category (e.g. Graded Slabs)"
                  className="flex-1 rounded-lg border border-white/15 bg-abyss-950 px-3 py-2 text-xs text-relic-parchment"
                />
                <button
                  type="button"
                  onClick={() => {
                    const label = newCategoryLabel.trim();
                    if (!label) return;
                    const id = label
                      .toLowerCase()
                      .replace(/[^a-z0-9]+/g, "-")
                      .replace(/(^-|-$)/g, "");
                    if (!id || settings.categories.some((c) => c.id === id)) {
                      return;
                    }
                    setSettings({
                      ...settings,
                      categories: [...settings.categories, { id, label }],
                    });
                    setNewCategoryLabel("");
                  }}
                  className="rounded-lg border border-relic-gold/40 bg-relic-gold/15 px-3.5 py-2 text-xs font-semibold text-relic-goldLight hover:bg-relic-gold/25"
                >
                  Add
                </button>
              </div>
            </div>

            {/* Editable FAQs */}
            <div className="relic-card rounded-2xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display text-lg font-bold text-relic-goldLight">
                    Editable FAQ Items
                  </h2>
                  <p className="text-xs text-relic-parchment/65">
                    Add, edit, or delete questions shown in the FAQ section.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setSettings({
                      ...settings,
                      faqs: [
                        ...settings.faqs,
                        {
                          id: `faq-${Date.now()}`,
                          question: "New Question",
                          answer: "Answer goes here...",
                        },
                      ],
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-relic-gold/40 bg-relic-gold/15 px-3 py-1.5 text-xs font-semibold text-relic-goldLight hover:bg-relic-gold/25"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add FAQ
                </button>
              </div>

              <div className="space-y-3">
                {settings.faqs.map((faq, idx) => (
                  <div
                    key={faq.id}
                    className="rounded-xl border border-white/10 bg-abyss-950/75 p-4 space-y-2.5"
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={faq.question}
                        onChange={(e) => {
                          const next = [...settings.faqs];
                          next[idx] = { ...faq, question: e.target.value };
                          setSettings({ ...settings, faqs: next });
                        }}
                        className="flex-1 rounded-lg border border-white/15 bg-abyss-900 px-3 py-1.5 text-xs font-semibold text-relic-parchment"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setSettings({
                            ...settings,
                            faqs: settings.faqs.filter((f) => f.id !== faq.id),
                          })
                        }
                        className="rounded-lg p-1.5 text-red-300 hover:bg-red-500/15"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                    <textarea
                      rows={2}
                      value={faq.answer}
                      onChange={(e) => {
                        const next = [...settings.faqs];
                        next[idx] = { ...faq, answer: e.target.value };
                        setSettings({ ...settings, faqs: next });
                      }}
                      className="w-full rounded-lg border border-white/15 bg-abyss-900 px-3 py-1.5 text-xs text-relic-parchment/85"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingSettings}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-relic-goldDark via-relic-gold to-relic-goldLight px-6 py-3 text-sm font-bold text-abyss-950 shadow-gold hover:brightness-110 disabled:opacity-50"
              >
                <Save className="h-4 w-4" />
                {savingSettings ? "Saving..." : "Save Customizations"}
              </button>
            </div>
          </form>
        )}

        {/* Settings Tab */}
        {tab === "settings" && settings && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSaveSettings(settings);
            }}
            className="mt-6 grid gap-6 lg:grid-cols-2"
          >
            <div className="relic-card rounded-2xl p-6 space-y-4">
              <h2 className="font-display text-lg font-bold text-relic-goldLight">
                Shipping &amp; Social Links
              </h2>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs text-relic-parchment/75">
                    US Flat-Rate Shipping ($)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={(settings.flatShippingCents / 100).toFixed(2)}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        flatShippingCents: Math.round(
                          (parseFloat(e.target.value) || 0) * 100
                        ),
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-white/15 bg-abyss-950 px-3 py-2 text-sm text-relic-parchment"
                  />
                </div>
                <div>
                  <label className="block text-xs text-relic-parchment/75">
                    Free Shipping Over ($)
                  </label>
                  <input
                    type="number"
                    step="1"
                    min="0"
                    value={(settings.freeShippingThresholdCents / 100).toFixed(0)}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        freeShippingThresholdCents: Math.round(
                          (parseFloat(e.target.value) || 0) * 100
                        ),
                      })
                    }
                    className="mt-1 w-full rounded-lg border border-white/15 bg-abyss-950 px-3 py-2 text-sm text-relic-parchment"
                  />
                </div>
              </div>

              <div>
                <label className="flex items-center justify-between text-xs text-relic-parchment/75">
                  <span>Manual Goldback Rate Override (USD)</span>
                  <span className="inline-flex items-center gap-1 text-[11px] text-relic-spectral">
                    <TrendingUp className="h-3 w-3" />
                    Current: ${(rateData?.rateUsd ?? 7.25).toFixed(2)}
                  </span>
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={settings.manualGoldbackRateUsd || ""}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      manualGoldbackRateUsd: parseFloat(e.target.value) || 0,
                    })
                  }
                  placeholder="0 = Automatic live rate from goldback.com"
                  className="mt-1 w-full rounded-lg border border-white/15 bg-abyss-950 px-3 py-2 text-sm text-relic-parchment"
                />
                <p className="mt-1 text-[11px] text-relic-parchment/50">
                  Leave blank or 0 to automatically sync the live Goldback exchange rate every 15 minutes.
                </p>
              </div>

              <div>
                <label className="block text-xs text-relic-parchment/75">
                  Top Announcement Banner
                </label>
                <input
                  type="text"
                  value={settings.announcementBanner}
                  onChange={(e) =>
                    setSettings({ ...settings, announcementBanner: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-white/15 bg-abyss-950 px-3 py-2 text-sm text-relic-parchment"
                />
              </div>

              <div>
                <label className="block text-xs text-relic-parchment/75">
                  Whatnot URL
                </label>
                <input
                  type="url"
                  value={settings.whatnotUrl}
                  onChange={(e) =>
                    setSettings({ ...settings, whatnotUrl: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-white/15 bg-abyss-950 px-3 py-2 text-sm text-relic-parchment"
                />
              </div>

              <div>
                <label className="block text-xs text-relic-parchment/75">
                  TikTok URL
                </label>
                <input
                  type="url"
                  value={settings.tiktokUrl}
                  onChange={(e) =>
                    setSettings({ ...settings, tiktokUrl: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-white/15 bg-abyss-950 px-3 py-2 text-sm text-relic-parchment"
                />
              </div>

              <div>
                <label className="block text-xs text-relic-parchment/75">
                  Facebook URL
                </label>
                <input
                  type="url"
                  value={settings.facebookUrl}
                  onChange={(e) =>
                    setSettings({ ...settings, facebookUrl: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-white/15 bg-abyss-950 px-3 py-2 text-sm text-relic-parchment"
                />
              </div>

              <div>
                <label className="block text-xs text-relic-parchment/75">
                  Business Contact Email (optional)
                </label>
                <input
                  type="email"
                  value={settings.contactEmail}
                  onChange={(e) =>
                    setSettings({ ...settings, contactEmail: e.target.value })
                  }
                  placeholder="sales@undeadrelics.com"
                  className="mt-1 w-full rounded-lg border border-white/15 bg-abyss-950 px-3 py-2 text-sm text-relic-parchment"
                />
              </div>
            </div>

            <div className="relic-card rounded-2xl p-6 flex flex-col space-y-4">
              <h2 className="font-display text-lg font-bold text-relic-goldLight">
                About UndeadRelics Copy
              </h2>

              <div>
                <label className="block text-xs text-relic-parchment/75">
                  Section Heading
                </label>
                <input
                  type="text"
                  value={settings.aboutHeading}
                  onChange={(e) =>
                    setSettings({ ...settings, aboutHeading: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-white/15 bg-abyss-950 px-3 py-2 text-sm text-relic-parchment"
                />
              </div>

              <div className="flex-1">
                <label className="block text-xs text-relic-parchment/75">
                  Your Story
                </label>
                <textarea
                  rows={8}
                  value={settings.aboutStory}
                  onChange={(e) =>
                    setSettings({ ...settings, aboutStory: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-white/15 bg-abyss-950 px-3 py-2 text-sm text-relic-parchment"
                />
              </div>

              <button
                type="submit"
                disabled={savingSettings}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-relic-goldDark via-relic-gold to-relic-goldLight py-3 text-sm font-bold text-abyss-950 shadow-gold hover:brightness-110 disabled:opacity-50"
              >
                <Save className="h-4 w-4" />
                {savingSettings ? "Saving..." : "Save Store Settings"}
              </button>
            </div>
          </form>
        )}
      </div>

      {/* Add/Edit Product Modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setEditing(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-relic-gold/30 bg-abyss-900 p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h2 className="font-display text-lg font-bold text-relic-goldLight">
                {editing.id ? "Edit Listing" : "Add New Relic"}
              </h2>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="rounded-lg p-1 text-relic-parchment/70 hover:text-relic-goldLight"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs text-relic-parchment/75">
                  Item Name *
                </label>
                <input
                  type="text"
                  required
                  value={editing.name}
                  onChange={(e) =>
                    setEditing({ ...editing, name: e.target.value })
                  }
                  placeholder="e.g. Florida 5 Goldback — Alpha Series"
                  className="mt-1 w-full rounded-lg border border-white/15 bg-abyss-950 px-3 py-2 text-sm text-relic-parchment"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-xs text-relic-parchment/75">
                    Category
                  </label>
                  <select
                    value={editing.category}
                    onChange={(e) =>
                      setEditing({ ...editing, category: e.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-white/15 bg-abyss-950 px-3 py-2 text-sm text-relic-parchment"
                  >
                    {(settings?.categories ?? [
                      { id: "goldbacks", label: "Goldbacks" },
                      { id: "coins", label: "Coins" },
                      { id: "silver", label: "Silver" },
                    ]).map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-relic-parchment/75">
                    Price (USD) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.50"
                    required
                    value={editing.priceDollars}
                    onChange={(e) =>
                      setEditing({ ...editing, priceDollars: e.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-white/15 bg-abyss-950 px-3 py-2 text-sm text-relic-parchment"
                  />
                </div>

                <div>
                  <label className="block text-xs text-relic-parchment/75">
                    Stock Qty *
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={editing.stock}
                    onChange={(e) =>
                      setEditing({ ...editing, stock: e.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-white/15 bg-abyss-950 px-3 py-2 text-sm text-relic-parchment"
                  />
                </div>
              </div>

              {editing.category === "goldbacks" && (
                <div className="rounded-xl border border-relic-gold/20 bg-abyss-950/60 p-3.5 space-y-3">
                  <div className="text-[11px] font-semibold tracking-wider text-relic-goldLight uppercase">
                    Goldback Details &amp; Artwork Meaning
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs text-relic-parchment/75">
                        State Series
                      </label>
                      <input
                        type="text"
                        value={editing.stateSeries}
                        onChange={(e) =>
                          setEditing({ ...editing, stateSeries: e.target.value })
                        }
                        placeholder="Florida, Utah, Nevada..."
                        className="mt-1 w-full rounded-lg border border-white/15 bg-abyss-900 px-3 py-1.5 text-sm text-relic-parchment"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-relic-parchment/75">
                        Denomination
                      </label>
                      <input
                        type="text"
                        value={editing.denomination}
                        onChange={(e) =>
                          setEditing({
                            ...editing,
                            denomination: e.target.value,
                          })
                        }
                        placeholder="1/2, 1, 2, 5, 10, 25, 50"
                        className="mt-1 w-full rounded-lg border border-white/15 bg-abyss-900 px-3 py-1.5 text-sm text-relic-parchment"
                      />
                    </div>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs text-relic-parchment/75">
                        Virtue / Theme
                      </label>
                      <input
                        type="text"
                        value={editing.virtue}
                        onChange={(e) =>
                          setEditing({ ...editing, virtue: e.target.value })
                        }
                        placeholder="e.g. Prudentia (Prudence)"
                        className="mt-1 w-full rounded-lg border border-white/15 bg-abyss-900 px-3 py-1.5 text-sm text-relic-parchment"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-relic-parchment/75">
                        24k Gold Weight
                      </label>
                      <input
                        type="text"
                        value={editing.goldWeight}
                        onChange={(e) =>
                          setEditing({ ...editing, goldWeight: e.target.value })
                        }
                        placeholder="1/1000 troy oz 24k (.9999)"
                        className="mt-1 w-full rounded-lg border border-white/15 bg-abyss-900 px-3 py-1.5 text-sm text-relic-parchment"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-relic-parchment/75">
                      Artwork Meaning &amp; Symbolism
                    </label>
                    <textarea
                      rows={2}
                      value={editing.artworkMeaning}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          artworkMeaning: e.target.value,
                        })
                      }
                      placeholder="Explain the historical symbolism, virtue, and state imagery..."
                      className="mt-1 w-full rounded-lg border border-white/15 bg-abyss-900 px-3 py-1.5 text-sm text-relic-parchment"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-relic-parchment/75">
                      Goldback Safe Verification Link
                    </label>
                    <input
                      type="url"
                      value={editing.goldbackSafeUrl}
                      onChange={(e) =>
                        setEditing({
                          ...editing,
                          goldbackSafeUrl: e.target.value,
                        })
                      }
                      className="mt-1 w-full rounded-lg border border-white/15 bg-abyss-900 px-3 py-1.5 text-xs text-relic-parchment"
                    />
                  </div>
                </div>
              )}

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs text-relic-parchment/75">
                    Short Specs Line
                  </label>
                  <input
                    type="text"
                    value={editing.shortSpecs}
                    onChange={(e) =>
                      setEditing({ ...editing, shortSpecs: e.target.value })
                    }
                    placeholder="Florida • 1 Goldback • 1/1000 ozt 24k"
                    className="mt-1 w-full rounded-lg border border-white/15 bg-abyss-950 px-3 py-2 text-sm text-relic-parchment"
                  />
                </div>
                <div>
                  <label className="block text-xs text-relic-parchment/75">
                    Condition / Grade
                  </label>
                  <input
                    type="text"
                    value={editing.condition}
                    onChange={(e) =>
                      setEditing({ ...editing, condition: e.target.value })
                    }
                    placeholder="Uncirculated, Alpha, PMG 70..."
                    className="mt-1 w-full rounded-lg border border-white/15 bg-abyss-950 px-3 py-2 text-sm text-relic-parchment"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-relic-parchment/75">
                  Product Photo (Upload JPG/PNG/WebP or paste Image URL)
                </label>
                <div className="mt-1 flex flex-wrap items-center gap-3">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-relic-gold/35 bg-abyss-800 px-3.5 py-2 text-xs font-semibold text-relic-goldLight hover:bg-abyss-700">
                    <Upload className="h-4 w-4" />
                    {uploadingImage ? "Uploading..." : "Upload Photo"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleImageUpload(file, "product");
                      }}
                    />
                  </label>
                  <input
                    type="text"
                    value={editing.imageUrl}
                    onChange={(e) =>
                      setEditing({ ...editing, imageUrl: e.target.value })
                    }
                    placeholder="Or paste https://... image URL"
                    className="flex-1 min-w-[200px] rounded-lg border border-white/15 bg-abyss-950 px-3 py-2 text-xs text-relic-parchment"
                  />
                  {editing.imageUrl && (
                    <button
                      type="button"
                      onClick={() => setEditing({ ...editing, imageUrl: "" })}
                      className="text-xs text-red-300 hover:underline"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs text-relic-parchment/75">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={editing.description}
                  onChange={(e) =>
                    setEditing({ ...editing, description: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-white/15 bg-abyss-950 px-3 py-2 text-sm text-relic-parchment"
                />
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-1 text-xs">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editing.featured}
                    onChange={(e) =>
                      setEditing({ ...editing, featured: e.target.checked })
                    }
                    className="h-4 w-4 accent-relic-gold"
                  />
                  Featured badge
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editing.active}
                    onChange={(e) =>
                      setEditing({ ...editing, active: e.target.checked })
                    }
                    className="h-4 w-4 accent-relic-gold"
                  />
                  Visible on storefront
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="rounded-xl border border-white/15 px-4 py-2 text-xs font-semibold text-relic-parchment/80 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProduct}
                  className="rounded-xl bg-gradient-to-r from-relic-goldDark via-relic-gold to-relic-goldLight px-5 py-2 text-xs font-bold text-abyss-950 shadow-gold hover:brightness-110 disabled:opacity-50"
                >
                  {savingProduct ? "Saving..." : "Save Item"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add/Edit Goldback Lore Modal */}
      {editingLore && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setEditingLore(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-relic-gold/30 bg-abyss-900 p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h2 className="font-display text-lg font-bold text-relic-goldLight">
                {editingLore.id ? "Edit Goldback Lore" : "Add Goldback Lore"}
              </h2>
              <button
                type="button"
                onClick={() => setEditingLore(null)}
                className="rounded-lg p-1 text-relic-parchment/70 hover:text-relic-goldLight"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveLore} className="mt-4 space-y-4">
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-xs text-relic-parchment/75">
                    State / Series *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingLore.state}
                    onChange={(e) =>
                      setEditingLore({ ...editingLore, state: e.target.value })
                    }
                    placeholder="Florida, Texas..."
                    className="mt-1 w-full rounded-lg border border-white/15 bg-abyss-950 px-3 py-2 text-sm text-relic-parchment"
                  />
                </div>
                <div>
                  <label className="block text-xs text-relic-parchment/75">
                    Denomination *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingLore.denomination}
                    onChange={(e) =>
                      setEditingLore({
                        ...editingLore,
                        denomination: e.target.value,
                      })
                    }
                    placeholder="1/4 Goldback, 5 Goldbacks..."
                    className="mt-1 w-full rounded-lg border border-white/15 bg-abyss-950 px-3 py-2 text-sm text-relic-parchment"
                  />
                </div>
                <div>
                  <label className="block text-xs text-relic-parchment/75">
                    Year / Series
                  </label>
                  <input
                    type="text"
                    value={editingLore.year}
                    onChange={(e) =>
                      setEditingLore({ ...editingLore, year: e.target.value })
                    }
                    placeholder="2026 Series"
                    className="mt-1 w-full rounded-lg border border-white/15 bg-abyss-950 px-3 py-2 text-sm text-relic-parchment"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs text-relic-parchment/75">
                    Virtue *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingLore.virtue}
                    onChange={(e) =>
                      setEditingLore({ ...editingLore, virtue: e.target.value })
                    }
                    placeholder="e.g. Audax (Daring)"
                    className="mt-1 w-full rounded-lg border border-white/15 bg-abyss-950 px-3 py-2 text-sm text-relic-parchment"
                  />
                </div>
                <div>
                  <label className="block text-xs text-relic-parchment/75">
                    24k Gold Weight
                  </label>
                  <input
                    type="text"
                    value={editingLore.goldWeight}
                    onChange={(e) =>
                      setEditingLore({
                        ...editingLore,
                        goldWeight: e.target.value,
                      })
                    }
                    placeholder="1/200 troy oz 24k (.9999)"
                    className="mt-1 w-full rounded-lg border border-white/15 bg-abyss-950 px-3 py-2 text-sm text-relic-parchment"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-relic-parchment/75">
                  Guiding Principle (optional)
                </label>
                <input
                  type="text"
                  value={editingLore.principle}
                  onChange={(e) =>
                    setEditingLore({
                      ...editingLore,
                      principle: e.target.value,
                    })
                  }
                  placeholder="e.g. Bravery conquers the unknown."
                  className="mt-1 w-full rounded-lg border border-white/15 bg-abyss-950 px-3 py-2 text-sm text-relic-parchment"
                />
              </div>

              <div>
                <label className="block text-xs text-relic-parchment/75">
                  Official Artwork Image URL
                </label>
                <input
                  type="text"
                  value={editingLore.artworkUrl}
                  onChange={(e) =>
                    setEditingLore({
                      ...editingLore,
                      artworkUrl: e.target.value,
                    })
                  }
                  placeholder="https://www.goldback.com/wp-content/uploads/..."
                  className="mt-1 w-full rounded-lg border border-white/15 bg-abyss-950 px-3 py-2 text-xs text-relic-parchment"
                />
              </div>

              <div>
                <label className="block text-xs text-relic-parchment/75">
                  Artwork Summary
                </label>
                <textarea
                  rows={3}
                  value={editingLore.summary}
                  onChange={(e) =>
                    setEditingLore({ ...editingLore, summary: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-white/15 bg-abyss-950 px-3 py-2 text-sm text-relic-parchment"
                />
              </div>

              <div>
                <label className="block text-xs text-relic-parchment/75">
                  Symbolism Bullet Points (one per line)
                </label>
                <textarea
                  rows={3}
                  value={editingLore.symbolismText}
                  onChange={(e) =>
                    setEditingLore({
                      ...editingLore,
                      symbolismText: e.target.value,
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-white/15 bg-abyss-950 px-3 py-2 text-xs text-relic-parchment"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setEditingLore(null)}
                  className="rounded-xl border border-white/15 px-4 py-2 text-xs font-semibold text-relic-parchment/80 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingLore}
                  className="rounded-xl bg-gradient-to-r from-relic-goldDark via-relic-gold to-relic-goldLight px-5 py-2 text-xs font-bold text-abyss-950 shadow-gold hover:brightness-110 disabled:opacity-50"
                >
                  {savingLore ? "Saving..." : "Save Lore"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
