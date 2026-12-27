import type { Product } from "@/types/store";

interface ProductVisualProps {
  product: Product;
  className?: string;
}

export function ProductVisual({ product, className = "" }: ProductVisualProps) {
  if (product.imageUrl) {
    const isBullionNote =
      product.category === "goldbacks" ||
      product.category === "silverbacks" ||
      product.imageUrl.includes("/images/lore/") ||
      product.imageUrl.includes("/images/goldbacks/") ||
      product.imageUrl.includes("goldback.com");
    return (
      <div
        className={`relative flex items-center justify-center overflow-hidden bg-abyss-950 ${
          isBullionNote ? "p-3" : ""
        } ${className}`}
      >
        <img
          src={product.imageUrl}
          alt={product.name}
          loading="lazy"
          className={`h-full w-full transition-transform duration-500 group-hover:scale-105 ${
            isBullionNote ? "object-contain" : "object-cover"
          }`}
        />
      </div>
    );
  }

  if (product.category === "silverbacks") {
    return (
      <div
        className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-[#131720] via-[#0c0f15] to-[#1a1f2c] p-5 ${className}`}
      >
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(226,232,240,0.2),transparent_55%)]" />
        <div className="relative flex h-full w-full max-w-[240px] flex-col justify-between rounded-md border border-slate-300/45 bg-gradient-to-br from-[#272f3d] via-[#5c687d] to-[#1d232e] p-3.5 shadow-[0_8px_28px_rgba(148,163,184,0.22)] transition-transform duration-500 group-hover:scale-[1.03]">
          <div className="flex items-center justify-between text-[10px] font-semibold tracking-[0.2em] text-slate-100/90 uppercase">
            <span>Valaurum</span>
            <span>.999 Silver</span>
          </div>
          <div className="my-2 flex flex-col items-center justify-center border-y border-slate-200/30 py-3">
            <span className="font-display text-2xl font-bold tracking-wider text-white drop-shadow">
              1 SILVERBACK
            </span>
            <span className="mt-0.5 text-[10px] tracking-[0.2em] text-slate-200/85 uppercase">
              {product.virtue || "Dragon Series"}
            </span>
          </div>
          <div className="flex items-center justify-between text-[9px] tracking-[0.14em] text-slate-200/80 uppercase">
            <span>1/1000 ozt Ag</span>
            <span>{product.condition || "Uncirculated"}</span>
          </div>
        </div>
      </div>
    );
  }

  if (product.category === "goldbacks") {
    return (
      <div
        className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-[#17130c] via-[#0e0c09] to-[#1a140a] p-5 ${className}`}
      >
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(242,203,114,0.18),transparent_55%)]" />
        {/* Stylized 24k Goldback Note */}
        <div className="relative flex h-full w-full max-w-[240px] flex-col justify-between rounded-md border border-relic-gold/50 bg-gradient-to-br from-[#3a2a0e] via-[#8c6320] to-[#2c1f0a] p-3.5 shadow-[0_8px_28px_rgba(217,164,65,0.22)] transition-transform duration-500 group-hover:scale-[1.03]">
          <div className="flex items-center justify-between text-[10px] font-semibold tracking-[0.2em] text-relic-goldLight/90 uppercase">
            <span>{product.stateSeries || "Goldback"}</span>
            <span>24K • .9999</span>
          </div>
          <div className="my-2 flex flex-col items-center justify-center border-y border-relic-goldLight/30 py-3">
            <span className="font-display text-3xl font-bold tracking-wider text-relic-goldLight drop-shadow">
              {product.denomination || "1"}
            </span>
            <span className="mt-0.5 font-display text-[11px] tracking-[0.28em] text-relic-parchment/90 uppercase">
              Goldback
            </span>
          </div>
          <div className="flex items-center justify-between text-[9px] tracking-[0.14em] text-relic-goldLight/80 uppercase">
            <span>Aurum Gold Note</span>
            <span>{product.condition || "Uncirculated"}</span>
          </div>
        </div>
      </div>
    );
  }

  if (product.category === "coins") {
    return (
      <div
        className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-[#11151d] via-[#0c0e13] to-[#171b24] p-5 ${className}`}
      >
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_35%_25%,rgba(226,232,240,0.16),transparent_55%)]" />
        {/* Stylized Silver Coin */}
        <div className="relative flex h-36 w-36 flex-col items-center justify-center rounded-full border-4 border-dashed border-slate-300/40 bg-gradient-to-br from-slate-200/30 via-slate-400/20 to-slate-700/40 p-3 text-center shadow-[0_0_30px_rgba(203,213,225,0.15)] transition-transform duration-500 group-hover:scale-105">
          <div className="flex h-full w-full flex-col items-center justify-center rounded-full border border-slate-200/40 bg-abyss-900/50 px-2">
            <span className="text-[9px] font-semibold tracking-[0.22em] text-slate-300 uppercase">
              Historic Coin
            </span>
            <span className="mt-1 font-display text-lg font-bold tracking-wide text-slate-100">
              U.S. Silver
            </span>
            <span className="mt-1 text-[9px] tracking-[0.16em] text-relic-goldLight uppercase">
              {product.condition || "Verified"}
            </span>
          </div>
        </div>
      </div>
    );
  }

  // Silver bar / bullion
  return (
    <div
      className={`relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-[#12161d] via-[#0c0e13] to-[#1a1f29] p-5 ${className}`}
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(203,213,225,0.18),transparent_55%)]" />
      <div className="relative flex h-36 w-28 flex-col items-center justify-between rounded-xl border border-slate-300/40 bg-gradient-to-b from-slate-300/30 via-slate-500/25 to-slate-800/50 p-3 text-center shadow-[0_8px_28px_rgba(148,163,184,0.18)] transition-transform duration-500 group-hover:scale-105">
        <span className="text-[9px] font-semibold tracking-[0.22em] text-slate-200 uppercase">
          .999 Fine
        </span>
        <div>
          <div className="font-display text-xl font-bold tracking-wider text-slate-100">
            SILVER
          </div>
          <div className="mt-0.5 text-[9px] tracking-[0.16em] text-relic-goldLight uppercase">
            UndeadRelics
          </div>
        </div>
        <span className="text-[9px] tracking-[0.15em] text-slate-300/90 uppercase">
          {product.condition || "Bullion"}
        </span>
      </div>
    </div>
  );
}
