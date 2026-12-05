
"use client";

import { useEffect, useState } from "react";

import {
  Activity,
  Droplets,
  Layers3,
  BarChart3,
  ShieldAlert,
  RefreshCw,
  ExternalLink,
  Info,
} from "lucide-react";

import type { LiquidityData } from "@/types/liquidity";

function usd(value: number | null) {
  if (value === null) return "—";

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    notation: "compact",
    maximumFractionDigits: 2,
  }).format(value);
}

function percentage(value: number | null) {
  return value === null ? "—" : `${value.toFixed(2)}%`;
}

export default function MarketIntelligence({
  id,
}: {
  id: string;
}) {
  const [data, setData] = useState<LiquidityData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [referenceOnly, setReferenceOnly] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadLiquidity() {
      setLoading(true);
      setError("");
      setData(null);

      try {
        const response = await fetch(
          `/api/stocks/${encodeURIComponent(id)}/liquidity`,
          { signal: controller.signal }
        );

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(
            result.error || "Unable to load liquidity data"
          );
        }

        if (!controller.signal.aborted) {
          setData(result.data);
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load market intelligence"
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadLiquidity();

    return () => controller.abort();
  }, [id, refreshKey]);

  const metrics = data
    ? [
        {
          label: "Tracked Liquidity",
          value: usd(data.totalLiquidity),
          icon: Droplets,
        },
        {
          label: "24h DEX Volume",
          value: usd(data.totalVolume24h),
          icon: BarChart3,
        },
        {
          label: "Tracked Pools",
          value: data.poolCount.toString(),
          icon: Layers3,
        },
        {
          label: "24h Pool Transactions",
          value: data.transactions24h.toLocaleString(),
          icon: Activity,
        },
      ]
    : [];

  const visiblePools = data?.pools.filter(
    (pool) => !referenceOnly || pool.referencePair
  ) ?? [];

  return (
    <section className="mt-8 space-y-6">

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Activity className="text-emerald-400" />

            <h2 className="text-2xl font-bold">
              Market Intelligence
            </h2>
          </div>

          <p className="mt-1 text-sm text-slate-400">
            Solana DEX liquidity and trading activity
          </p>
        </div>

        <button
          onClick={() => setRefreshKey((key) => key + 1)}
          disabled={loading}
          className="flex items-center gap-2 rounded-xl border border-slate-700 px-4 py-2 text-sm hover:bg-slate-800 disabled:opacity-50"
        >
          <RefreshCw
            size={16}
            className={loading ? "animate-spin" : ""}
          />
          Refresh
        </button>
      </div>

      {loading && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="h-32 animate-pulse rounded-2xl bg-slate-800"
            />
          ))}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-amber-900 bg-amber-950/20 p-5 text-amber-400">
          {error}
        </div>
      )}

      {!loading && data && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {metrics.map((metric) => {
              const Icon = metric.icon;

              return (
                <div
                  key={metric.label}
                  className="rounded-2xl border border-slate-800 bg-[#111827] p-5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm text-slate-400">
                      {metric.label}
                    </p>

                    <Icon
                      size={20}
                      className="text-emerald-400"
                    />
                  </div>

                  <p className="mt-4 text-2xl font-bold">
                    {metric.value}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="grid gap-6 lg:grid-cols-2">

            <div className="rounded-2xl border border-slate-800 bg-[#111827] p-6">
              <h3 className="text-lg font-semibold">
                DEX Liquidity Distribution
              </h3>

              <div className="mt-6 space-y-5">
                {data.dexDistribution.map((dex) => (
                  <div key={dex.dex}>
                    <div className="mb-2 flex justify-between gap-2 text-sm">
                      <span className="capitalize">
                        {dex.dex.replaceAll("-", " ")}
                      </span>

                      <span className="text-slate-400">
                        {usd(dex.liquidity)} ·{" "}
                        {percentage(dex.percentage)}
                      </span>
                    </div>

                    <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full rounded-full bg-emerald-500"
                        style={{
                          width: `${Math.min(
                            100,
                            Math.max(0, dex.percentage)
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-[#111827] p-6">
              <div className="flex items-center gap-2">
                <ShieldAlert className="text-amber-400" />

                <h3 className="text-lg font-semibold">
                  Market Risk Indicators
                </h3>
              </div>

              <div className="mt-6 space-y-4">

                <div className="rounded-xl bg-slate-900 p-4">
                  <p className="text-sm text-slate-400">
                    SOL / USDC Pair Reserve Share
                  </p>

                  <p className="mt-2 text-2xl font-bold">
                    {percentage(data.referencePairShare)}
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    {usd(data.referenceLiquidity)} in tracked
                    direct SOL and USDC pairs
                  </p>
                </div>

                <div className="rounded-xl bg-slate-900 p-4">
                  <p className="text-sm text-slate-400">
                    Largest Pool Concentration
                  </p>

                  <p className="mt-2 text-2xl font-bold">
                    {percentage(data.largestPoolShare)}
                  </p>
                </div>

                {data.indicators.map((indicator, index) => (
                  <div
                    key={index}
                    className={`rounded-xl border p-4 ${
                      indicator.severity === "caution"
                        ? "border-amber-900 bg-amber-950/20"
                        : "border-slate-700 bg-slate-900"
                    }`}
                  >
                    <p className="flex items-center gap-2 text-sm font-medium">
                      <Info size={16} />
                      {indicator.title}
                    </p>

                    <p className="mt-2 text-xs leading-relaxed text-slate-400">
                      {indicator.description}
                    </p>
                  </div>
                ))}

              </div>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-800 bg-[#111827]">

            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 p-6">
              <div>
                <h3 className="text-lg font-semibold">
                  Liquidity Pools
                </h3>

                <p className="mt-1 text-sm text-slate-400">
                  Showing {visiblePools.length} of{" "}
                  {data.poolCount} tracked pools
                </p>
              </div>

              <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-300">
                <input
                  type="checkbox"
                  checked={referenceOnly}
                  onChange={(event) =>
                    setReferenceOnly(event.target.checked)
                  }
                  className="accent-emerald-500"
                />
                SOL / USDC pairs only
              </label>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full whitespace-nowrap text-left">
                <thead className="border-b border-slate-800 text-xs text-slate-400">
                  <tr>
                    <th className="p-4">Pool</th>
                    <th className="p-4">DEX</th>
                    <th className="p-4">Liquidity</th>
                    <th className="p-4">24h Volume</th>
                    <th className="p-4">Transactions</th>
                    <th className="p-4">Pair Type</th>
                  </tr>
                </thead>

                <tbody>
                  {visiblePools.map((pool) => (
                    <tr
                      key={pool.id}
                      className="border-b border-slate-800 hover:bg-slate-800/40"
                    >
                      <td className="p-4 font-medium">
                        <a
                          href={`https://solscan.io/account/${pool.address}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-2 hover:text-emerald-400"
                        >
                          {pool.name}
                          <ExternalLink size={12} />
                        </a>
                      </td>

                      <td className="p-4 text-sm capitalize text-slate-400">
                        {pool.dex.replaceAll("-", " ")}
                      </td>

                      <td className="p-4">
                        {usd(pool.liquidity)}
                      </td>

                      <td className="p-4">
                        {usd(pool.volume24h)}
                      </td>

                      <td className="p-4 text-sm">
                        {pool.transactions24h?.toLocaleString() ?? "—"}
                      </td>

                      <td className="p-4">
                        <span
                          className={`rounded-lg px-2 py-1 text-xs ${
                            pool.referencePair
                              ? "bg-emerald-950 text-emerald-400"
                              : "bg-slate-800 text-slate-400"
                          }`}
                        >
                          {pool.referencePair
                            ? "SOL / USDC"
                            : "Alternative"}
                        </span>
                      </td>
                    </tr>
                  ))}

                  {visiblePools.length === 0 && (
                    <tr>
                      <td
                        colSpan={6}
                        className="p-8 text-center text-slate-400"
                      >
                        No matching pools available.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="space-y-1 text-center text-xs text-slate-500">
            <p>
              Data provided by CoinGecko Onchain API
            </p>

            <p>
              {data.coverage} · Fetched{" "}
              {new Date(data.fetchedAt).toLocaleString()}
            </p>

            <p>
              Reported reserves are not guaranteed
              executable liquidity. Risk indicators
              are informational, not safety ratings.
            </p>
          </div>
        </>
      )}
    </section>
  );
}
