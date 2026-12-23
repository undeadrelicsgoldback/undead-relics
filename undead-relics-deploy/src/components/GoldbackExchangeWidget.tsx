"use client";

import { useState } from "react";
import { ArrowLeftRight, ExternalLink, RefreshCw, TrendingUp } from "lucide-react";
import type { GoldbackRateData } from "@/types/store";

interface GoldbackExchangeWidgetProps {
  initialRate: GoldbackRateData;
}

const DENOMINATIONS = [
  { label: "½ GB", value: 0.5 },
  { label: "1 GB", value: 1 },
  { label: "2 GB", value: 2 },
  { label: "5 GB", value: 5 },
  { label: "10 GB", value: 10 },
  { label: "25 GB", value: 25 },
  { label: "50 GB", value: 50 },
  { label: "100 GB", value: 100 },
];

export function GoldbackExchangeWidget({
  initialRate,
}: GoldbackExchangeWidgetProps) {
  const [rateData, setRateData] = useState<GoldbackRateData>(initialRate);
  const [gbInput, setGbInput] = useState<string>("5");
  const [usdInput, setUsdInput] = useState<string>(
    (5 * initialRate.rateUsd).toFixed(2)
  );
  const [refreshing, setRefreshing] = useState(false);

  const gbNumeric = Math.max(0, parseFloat(gbInput) || 0);
  const goldOzt = gbNumeric / 1000;

  function handleGbChange(val: string) {
    setGbInput(val);
    const num = parseFloat(val);
    if (Number.isFinite(num) && num >= 0) {
      setUsdInput((num * rateData.rateUsd).toFixed(2));
    } else {
      setUsdInput("");
    }
  }

  function handleUsdChange(val: string) {
    setUsdInput(val);
    const num = parseFloat(val);
    if (Number.isFinite(num) && num >= 0 && rateData.rateUsd > 0) {
      setGbInput((num / rateData.rateUsd).toFixed(2));
    } else {
      setGbInput("");
    }
  }

  function selectDenomination(val: number) {
    setGbInput(String(val));
    setUsdInput((val * rateData.rateUsd).toFixed(2));
  }

  async function refreshRate() {
    setRefreshing(true);
    try {
      const res = await fetch("/api/goldback-rate", { cache: "no-store" });
      if (res.ok) {
        const next = (await res.json()) as GoldbackRateData;
        setRateData(next);
        const num = parseFloat(gbInput);
        if (Number.isFinite(num) && num >= 0) {
          setUsdInput((num * next.rateUsd).toFixed(2));
        }
      }
    } finally {
      setRefreshing(false);
    }
  }

  return (
    <section
      id="exchange"
      className="border-b border-relic-gold/15 bg-abyss-900/60 py-10"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="relic-card rounded-2xl p-5 sm:p-6">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            {/* Left: Live Rate Header */}
            <div className="space-y-2 lg:max-w-sm">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-relic-spectral/35 bg-relic-spectral/10 px-2.5 py-0.5 text-[11px] font-semibold tracking-wider text-relic-spectral uppercase">
                  <span className="h-1.5 w-1.5 rounded-full bg-relic-spectral shadow-spectral" />
                  {rateData.isManualOverride
                    ? "Custom Store Rate"
                    : rateData.isLive
                    ? "Live Exchange Rate"
                    : "Reference Rate"}
                </span>
                <button
                  type="button"
                  onClick={refreshRate}
                  disabled={refreshing}
                  className="inline-flex items-center gap-1 text-[11px] text-relic-parchment/60 hover:text-relic-goldLight transition"
                  title="Refresh live rate"
                >
                  <RefreshCw
                    className={`h-3 w-3 ${refreshing ? "animate-spin" : ""}`}
                  />
                  Refresh
                </button>
              </div>

              <div className="flex items-baseline gap-2.5">
                <span className="font-display text-2xl font-bold text-relic-parchment sm:text-3xl">
                  1 Goldback
                </span>
                <span className="text-relic-parchment/50">=</span>
                <span className="font-display text-2xl font-extrabold gold-text sm:text-3xl">
                  ${rateData.rateUsd.toFixed(2)} USD
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-relic-parchment/60">
                <span className="inline-flex items-center gap-1">
                  <TrendingUp className="h-3.5 w-3.5 text-relic-gold" />
                  Source: {rateData.source}
                </span>
                <a
                  href="https://www.goldback.com/exchange-rates/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-relic-goldLight/90 hover:underline"
                >
                  Official Rate Chart
                  <ExternalLink className="h-3 w-3" />
                </a>
              </div>
            </div>

            {/* Right: Two-Way Calculator + Quick Denominations */}
            <div className="flex-1 lg:max-w-2xl space-y-3">
              <div className="grid items-center gap-3 sm:grid-cols-11">
                <div className="sm:col-span-5">
                  <label className="block text-[11px] font-semibold tracking-wider text-relic-goldLight/90 uppercase">
                    Goldbacks (GB)
                  </label>
                  <div className="relative mt-1">
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      value={gbInput}
                      onChange={(e) => handleGbChange(e.target.value)}
                      className="w-full rounded-xl border border-relic-gold/30 bg-abyss-950 px-3.5 py-2.5 pr-12 text-base font-bold text-relic-parchment focus:border-relic-gold focus:outline-none"
                    />
                    <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-relic-gold">
                      GB
                    </span>
                  </div>
                </div>

                <div className="hidden sm:flex sm:col-span-1 justify-center pt-5 text-relic-gold/70">
                  <ArrowLeftRight className="h-4 w-4" />
                </div>

                <div className="sm:col-span-5">
                  <label className="block text-[11px] font-semibold tracking-wider text-relic-goldLight/90 uppercase">
                    US Dollars (USD)
                  </label>
                  <div className="relative mt-1">
                    <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-base font-bold text-relic-gold">
                      $
                    </span>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={usdInput}
                      onChange={(e) => handleUsdChange(e.target.value)}
                      className="w-full rounded-xl border border-white/15 bg-abyss-950 py-2.5 pl-8 pr-12 text-base font-bold text-relic-parchment focus:border-relic-gold focus:outline-none"
                    />
                    <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-relic-parchment/50">
                      USD
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                <div className="flex flex-wrap gap-1.5">
                  {DENOMINATIONS.map((d) => {
                    const active = Math.abs(gbNumeric - d.value) < 0.001;
                    return (
                      <button
                        key={d.label}
                        type="button"
                        onClick={() => selectDenomination(d.value)}
                        className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold transition ${
                          active
                            ? "bg-relic-gold text-abyss-950"
                            : "border border-white/10 bg-abyss-950/80 text-relic-parchment/75 hover:border-relic-gold/40 hover:text-relic-goldLight"
                        }`}
                      >
                        {d.label}
                      </button>
                    );
                  })}
                </div>
                <span className="text-[11px] text-relic-spectral font-medium">
                  24k Gold Content: {goldOzt.toFixed(4)} ozt
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
