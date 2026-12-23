"use client";

import { useMemo, useState } from "react";
import {
  BookOpen,
  ExternalLink,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import type { GoldbackLoreEntry } from "@/types/store";

interface GoldbackLoreSectionProps {
  entries: GoldbackLoreEntry[];
}

const DENOM_FILTERS = [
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
];

function getDenomValue(entry: GoldbackLoreEntry): string {
  if (entry.denomValue) return entry.denomValue;
  const m = entry.denomination.match(/\b(1\/4|1\/2|100|50|25|10|5|3|2|1)\b/);
  return m ? m[1] : "";
}

export function GoldbackLoreSection({ entries }: GoldbackLoreSectionProps) {
  const states = useMemo(
    () => [
      "All States",
      ...Array.from(new Set(entries.map((e) => e.state))).sort(),
    ],
    [entries]
  );

  const [selectedState, setSelectedState] = useState("All States");
  const [selectedDenom, setSelectedDenom] = useState("All");
  const [search, setSearch] = useState("");
  const [activeId, setActiveId] = useState(
    entries.find((e) => e.state === "Florida" && getDenomValue(e) === "5")
      ?.id ??
      entries[0]?.id ??
      ""
  );

  const visibleEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return entries.filter((e) => {
      if (selectedState !== "All States" && e.state !== selectedState) {
        return false;
      }
      if (selectedDenom !== "All" && getDenomValue(e) !== selectedDenom) {
        return false;
      }
      if (!q) return true;
      return (
        e.state.toLowerCase().includes(q) ||
        e.denomination.toLowerCase().includes(q) ||
        e.virtue.toLowerCase().includes(q) ||
        (e.principle ?? "").toLowerCase().includes(q) ||
        e.summary.toLowerCase().includes(q)
      );
    });
  }, [entries, selectedState, selectedDenom, search]);

  const activeEntry =
    visibleEntries.find((e) => e.id === activeId) ?? visibleEntries[0] ?? null;

  if (entries.length === 0) return null;

  return (
    <section
      id="lore"
      className="border-t border-relic-gold/15 bg-abyss-900/50 py-16"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-[0.22em] text-relic-gold uppercase">
              <BookOpen className="h-3.5 w-3.5" />
              Complete Archive • {entries.length} Official Goldbacks (1/4 to 100)
            </div>
            <h2 className="mt-1 font-display text-3xl font-bold tracking-wide text-relic-parchment sm:text-4xl">
              The Meaning Behind Each Goldback
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-relic-parchment/75">
              Browse every official Goldback series from 1/4 through 100 Goldbacks—
              each blending classical virtues, state history, and native wildlife
              in .9999 fine 24-karat gold artwork.
            </p>
          </div>

          <a
            href="https://www.goldback.com/the-goldback-safe/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 self-start rounded-xl border border-relic-gold/40 bg-relic-gold/10 px-4 py-2.5 text-xs font-bold text-relic-goldLight hover:bg-relic-gold/20 transition md:self-auto"
          >
            Open Official Goldback Safe
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>

        {/* Filters: State + Denomination + Search */}
        <div className="mt-8 space-y-3 rounded-2xl border border-relic-gold/15 bg-abyss-950/75 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {states.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setSelectedState(st)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    selectedState === st
                      ? "bg-relic-gold text-abyss-950 shadow-gold"
                      : "border border-white/10 bg-abyss-800/80 text-relic-parchment/80 hover:border-relic-gold/40 hover:text-relic-goldLight"
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-relic-parchment/40" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search virtue, state, lore..."
                className="w-full rounded-lg border border-white/10 bg-abyss-900 py-1.5 pl-8 pr-3 text-xs text-relic-parchment placeholder:text-relic-parchment/40 focus:border-relic-gold focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/5 pt-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[11px] font-semibold uppercase tracking-wider text-relic-parchment/55">
                Denomination:
              </span>
              {DENOM_FILTERS.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setSelectedDenom(d)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                    selectedDenom === d
                      ? "bg-relic-spectral/20 text-relic-spectral border border-relic-spectral/50"
                      : "border border-white/10 bg-abyss-900 text-relic-parchment/70 hover:border-relic-gold/35 hover:text-relic-goldLight"
                  }`}
                >
                  {d === "All" ? "All (1/4–100)" : `${d} GB`}
                </button>
              ))}
            </div>
            <span className="text-[11px] text-relic-parchment/55">
              Showing {visibleEntries.length} of {entries.length} Goldbacks
            </span>
          </div>
        </div>

        {/* Interactive Explorer */}
        {visibleEntries.length === 0 ? (
          <div className="mt-6 rounded-2xl border border-relic-gold/15 bg-abyss-950/60 p-10 text-center text-sm text-relic-parchment/65">
            No Goldbacks match that state/denomination filter. Try selecting{" "}
            <button
              type="button"
              onClick={() => {
                setSelectedState("All States");
                setSelectedDenom("All");
                setSearch("");
              }}
              className="font-semibold text-relic-goldLight underline"
            >
              All States &amp; Denominations
            </button>
            .
          </div>
        ) : (
          <div className="mt-6 grid gap-6 lg:grid-cols-12">
            {/* Scrollable List */}
            <div className="lg:col-span-5 max-h-[600px] overflow-y-auto pr-1 space-y-2.5">
              {visibleEntries.map((entry) => {
                const isSelected = activeEntry?.id === entry.id;
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => setActiveId(entry.id)}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl border p-3 text-left transition ${
                      isSelected
                        ? "border-relic-gold bg-relic-gold/12 shadow-gold"
                        : "border-white/10 bg-abyss-950/70 hover:border-relic-gold/35"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {entry.artworkUrl && (
                        <img
                          src={entry.artworkUrl}
                          alt={`${entry.state} ${entry.denomination} artwork`}
                          loading="lazy"
                          className="h-12 w-24 shrink-0 rounded-md border border-relic-gold/30 bg-abyss-950 object-contain p-0.5"
                        />
                      )}
                      <div className="min-w-0">
                        <div className="text-[11px] font-semibold tracking-wider text-relic-goldLight uppercase">
                          {entry.state} • {entry.denomination}
                        </div>
                        <div className="mt-0.5 truncate font-display text-sm font-bold text-relic-parchment">
                          {entry.virtue}
                        </div>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-md border border-relic-gold/25 bg-abyss-900 px-2 py-1 text-[10px] font-medium text-relic-parchment/75">
                      {entry.year}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Active Detail Card */}
            {activeEntry && (
              <div className="lg:col-span-7 relic-card flex flex-col justify-between rounded-2xl p-6 sm:p-8">
                <div>
                  {activeEntry.artworkUrl && (
                    <div className="mb-5 overflow-hidden rounded-xl border border-relic-gold/35 bg-gradient-to-b from-abyss-950 via-[#12100b] to-abyss-950 shadow-gold">
                      <div className="flex items-center justify-center p-4 sm:p-6">
                        <img
                          src={activeEntry.artworkUrl}
                          alt={`${activeEntry.state} ${activeEntry.denomination} — ${activeEntry.virtue}`}
                          className="max-h-72 w-full object-contain drop-shadow-[0_12px_28px_rgba(217,164,65,0.28)]"
                        />
                      </div>
                      <div className="flex items-center justify-between border-t border-relic-gold/15 bg-abyss-950/95 px-3.5 py-2 text-[11px] text-relic-parchment/60">
                        <span>
                          Official Goldback® Artwork ({activeEntry.state}{" "}
                          {activeEntry.denomination})
                        </span>
                        <span>Source: The Goldback Safe</span>
                      </div>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-relic-gold/35 bg-relic-gold/10 px-3 py-1 text-[11px] font-semibold tracking-wider text-relic-goldLight uppercase">
                      <Sparkles className="h-3.5 w-3.5" />
                      {activeEntry.state} • {activeEntry.denomination}
                    </span>
                    <span className="text-xs font-medium text-relic-spectral">
                      {activeEntry.goldWeight}
                    </span>
                  </div>

                  <h3 className="mt-4 font-display text-2xl font-bold text-relic-parchment sm:text-3xl">
                    {activeEntry.virtue}
                  </h3>

                  {activeEntry.principle && (
                    <p className="mt-1.5 font-display text-sm italic text-relic-goldLight">
                      &ldquo;{activeEntry.principle}&rdquo;
                    </p>
                  )}

                  <p className="mt-3 text-sm leading-relaxed text-relic-parchment/80 sm:text-base">
                    {activeEntry.summary}
                  </p>

                  {activeEntry.symbolism.length > 0 && (
                    <div className="mt-6">
                      <div className="text-xs font-semibold tracking-[0.18em] text-relic-gold uppercase">
                        Key Artwork &amp; Symbolic Details
                      </div>
                      <ul className="mt-3 space-y-2.5">
                        {activeEntry.symbolism.map((point) => (
                          <li
                            key={point}
                            className="flex items-start gap-2.5 text-sm text-relic-parchment/80"
                          >
                            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-relic-spectral" />
                            <span>{point}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5">
                  <span className="text-xs text-relic-parchment/60">
                    Cross-check official mintages, alpha releases &amp; security features:
                  </span>
                  <a
                    href={activeEntry.safeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-relic-goldLight hover:underline"
                  >
                    View in The Goldback Safe
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
