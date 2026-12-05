
"use client";
import TokenRiskIntelligence from "@/components/TokenRiskIntelligence";
import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  ExternalLink,
  Copy,
  Wallet,
  ShieldAlert,
} from "lucide-react";
import MarketIntelligence from "@/components/MarketIntelligence";
import PriceChart from "@/components/PriceChart";
import SwapPanel from "@/components/SwapPanel";

interface AssetDetails {
  id: string;
  name: string;
  symbol: string;
  image: {
    large: string;
  };
  platforms?: Record<string, string>;
  detail_platforms?: Record<
    string,
    {
      decimal_place: number | null;
      contract_address: string;
    }
  >;
  market_data: {
    current_price: { usd?: number };
    market_cap: { usd?: number };
    total_volume: { usd?: number };
    high_24h: { usd?: number };
    low_24h: { usd?: number };
    ath: { usd?: number };
    atl: { usd?: number };
    circulating_supply: number | null;
    price_change_percentage_24h: number | null;
  };
  last_updated: string;
}

const usd = (value?: number | null) =>
  value == null
    ? "—"
    : new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(value);

const compact = (value?: number | null) =>
  value == null
    ? "—"
    : new Intl.NumberFormat("en-US", {
      notation: "compact",
      maximumFractionDigits: 2,
    }).format(value);

function StockDetails() {
  const { id } = useParams<{ id: string }>();

  const [asset, setAsset] = useState<AssetDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadAsset() {
      setLoading(true);
      setError("");
      setAsset(null);

      try {
        const response = await fetch(
          `/api/stocks/${encodeURIComponent(id)}`,
          { signal: controller.signal }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error("Failed to fetch asset");
        }

        if (!controller.signal.aborted) {
          setAsset(result.data);
        }
      } catch {
        if (!controller.signal.aborted) {
          setError("Unable to load asset details.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadAsset();

    return () => controller.abort();
  }, [id]);

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#090e17] text-slate-400">
        Loading asset details...
      </main>
    );
  }

  if (error || !asset) {
    return (
      <main className="min-h-screen bg-[#090e17] p-10 text-white">
        <p className="text-red-400">
          {error || "Asset not found"}
        </p>
        <Link href="/" className="mt-4 inline-block text-emerald-400">
          Back to markets
        </Link>
      </main>
    );
  }

  const market = asset.market_data;
  const change = market.price_change_percentage_24h;
  const mint = asset.platforms?.solana;
  const decimals =
    asset.detail_platforms?.solana?.decimal_place;

  const stats = [
    {
      label: "Market Cap",
      value: market.market_cap.usd == null
        ? "—"
        : `$${compact(market.market_cap.usd)}`,
    },
    {
      label: "24h Trading Volume",
      value: market.total_volume.usd == null
        ? "—"
        : `$${compact(market.total_volume.usd)}`,
    },
    {
      label: "24h High",
      value: usd(market.high_24h.usd),
    },
    {
      label: "24h Low",
      value: usd(market.low_24h.usd),
    },
    {
      label: "All-Time High",
      value: usd(market.ath.usd),
    },
    {
      label: "All-Time Low",
      value: usd(market.atl.usd),
    },
    {
      label: "Circulating Supply",
      value: compact(market.circulating_supply),
    },
  ];

  return (
    <main className="min-h-screen bg-[#090e17] text-white">
      <div className="mx-auto max-w-7xl px-5 py-8">
        <Link
          href="/"
          className="mb-8 inline-flex items-center gap-2 text-sm text-slate-400 hover:text-white"
        >
          <ArrowLeft size={18} />
          Back to Markets
        </Link>

        <div className="mb-8 flex items-center gap-4">
          <img
            src={asset.image.large}
            alt={asset.name}
            className="h-16 w-16 rounded-2xl bg-white object-contain"
          />

          <div>
            <h1 className="text-3xl font-bold">
              {asset.name}
            </h1>

            <p className="uppercase text-slate-400">
              {asset.symbol} / USD
            </p>
          </div>
        </div>

        <div className="mb-8">
          <h2 className="text-5xl font-bold">
            {usd(market.current_price.usd)}
          </h2>

          <p
            className={`mt-3 font-medium ${change == null
              ? "text-slate-400"
              : change >= 0
                ? "text-emerald-400"
                : "text-red-400"
              }`}
          >
            {change == null
              ? "24h change unavailable"
              : `${change > 0 ? "+" : ""}${change.toFixed(2)}% (24h)`}
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-6 lg:col-span-2">
            <PriceChart id={asset.id} />

            <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
              {stats.map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-xl border border-slate-800 bg-slate-900/40 p-5"
                >
                  <p className="text-sm text-slate-400">
                    {stat.label}
                  </p>

                  <p className="mt-2 text-xl font-semibold">
                    {stat.value}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <aside className="space-y-5">
            <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-5">
              <h3 className="text-lg font-semibold">
                Solana Asset
              </h3>

              {mint ? (
                <>
                  <p className="mt-3 text-sm text-emerald-400">
                    Solana address available
                  </p>

                  <p className="mt-4 text-xs text-slate-400">
                    Token Mint Address
                  </p>

                  <div className="mt-2 flex items-center gap-2">
                    <code className="min-w-0 flex-1 truncate rounded-lg bg-slate-800 p-3 text-xs">
                      {mint}
                    </code>

                    <button
                      aria-label="Copy mint address"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(mint);
                          setCopied(true);
                        } catch {
                          setCopied(false);
                        }
                      }}
                      className="rounded-lg bg-slate-800 p-3"
                    >
                      <Copy size={16} />
                    </button>
                  </div>

                  {copied && (
                    <p className="mt-2 text-xs text-emerald-400">
                      Address copied
                    </p>
                  )}

                  <p className="mt-4 text-sm text-slate-400">
                    Decimals: {decimals ?? "Unknown"}
                  </p>

                  <a
                    href={`https://solscan.io/token/${encodeURIComponent(mint)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-4 flex items-center gap-2 text-sm text-emerald-400"
                  >
                    View on Solscan
                    <ExternalLink size={14} />
                  </a>
                </>
              ) : (
                <p className="mt-3 text-sm text-slate-400">
                  No Solana mint reported by CoinGecko.
                </p>
              )}
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-5">
              <h3 className="text-lg font-semibold">
                <SwapPanel
                  key={id}
                  assetId={id}
                  symbol={asset.symbol}
                />
              </h3>

              <button
                disabled
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-slate-800 py-3 font-semibold text-slate-400"
              >
                <Wallet size={18} />
                Wallet — Coming soon
              </button>
            </div>

            <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
              <div className="flex items-center gap-2 text-amber-400">
                <ShieldAlert size={18} />
                <h3 className="font-medium">
                  Risk Disclosure
                </h3>
              </div>

              <p className="mt-3 text-xs leading-relaxed text-slate-400">
                Tokenized assets carry market, issuer,
                liquidity and smart contract risks.
                They are not necessarily equivalent to
                direct ownership of underlying shares.
                Trading eligibility may vary by region.
              </p>
            </div>
          </aside>
        </div>
        <MarketIntelligence id={id} />

        <TokenRiskIntelligence key={id} id={id} /><MarketIntelligence id={id} />
        <footer className="mt-10 border-t border-slate-800 pt-5 text-xs text-slate-500">
          <a
            href="https://www.coingecko.com/en/api"
            target="_blank"
            rel="noopener noreferrer"
            className="text-emerald-400"
          >
            Data provided by CoinGecko
          </a>

          <p className="mt-2">
            Last updated:{" "}
            {new Date(asset.last_updated).toLocaleString()}
          </p>
        </footer>
      </div>
    </main>
  );
}
export default function StockDetailsPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-screen items-center justify-center bg-[#090e17] text-slate-400">
          Loading asset details...
        </main>
      }
    >
      <StockDetails />
    </Suspense>
  );
}