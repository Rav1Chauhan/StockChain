
"use client";

import Link from "next/link";

import {
  DollarSign,
  TrendingUp,
  Layers3,
  AlertTriangle,
  ExternalLink,
} from "lucide-react";

import PortfolioAllocation from "@/components/PortfolioAllocation";

import type {
  PortfolioValuation,
} from "@/types/portfolio";

function usd(value: number | null) {
  if (value === null) return "Unavailable";

  return value.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  });
}

export default function PortfolioIntelligence({
  valuation,
}: {
  valuation: PortfolioValuation;
}) {
  const metrics = [
    {
      label: "Total Tracked Value",
      value: usd(valuation.totalValue),
      icon: DollarSign,
    },
    {
      label: "xStocks Value",
      value: usd(valuation.xStocksValue),
      icon: TrendingUp,
    },
    {
      label: "Portfolio Assets",
      value: valuation.assets.length.toString(),
      icon: Layers3,
    },
  ];

  return (
    <div className="mt-8 space-y-8">

      <div className="grid gap-4 md:grid-cols-3">
        {metrics.map((metric) => {
          const Icon = metric.icon;

          return (
            <div
              key={metric.label}
              className="rounded-2xl border border-slate-800 bg-[#111827] p-6"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-400">
                  {metric.label}
                </p>

                <Icon
                  size={20}
                  className="text-emerald-400"
                />
              </div>

              <h2 className="mt-4 text-3xl font-bold">
                {metric.value}
              </h2>
            </div>
          );
        })}
      </div>

      {valuation.unpricedAssets > 0 && (
        <div className="flex items-center gap-3 rounded-xl border border-amber-900 bg-amber-950/20 p-4 text-sm text-amber-400">
          <AlertTriangle size={20} />

          {valuation.unpricedAssets} asset(s) have no
          available market price and are excluded from
          the tracked portfolio value.
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">

        <PortfolioAllocation
          allocation={valuation.allocation}
        />

        <section className="overflow-hidden rounded-2xl border border-slate-800 bg-[#111827] lg:col-span-2">
          <div className="border-b border-slate-800 p-6">
            <h2 className="text-xl font-semibold">
              Your Assets
            </h2>

            <p className="mt-1 text-sm text-slate-400">
              Wallet holdings with CoinGecko market data
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="border-b border-slate-800 text-xs text-slate-400">
                <tr>
                  <th className="p-4">Asset</th>
                  <th className="p-4">Balance</th>
                  <th className="p-4">Price</th>
                  <th className="p-4">24h</th>
                  <th className="p-4">Value</th>
                </tr>
              </thead>

              <tbody>
                {valuation.assets.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="p-12 text-center text-slate-400"
                    >
                      <Layers3
                        size={36}
                        className="mx-auto mb-4"
                      />

                      No assets in your wallet.

                      <div className="mt-4">
                        <Link
                          href="/"
                          className="text-emerald-400"
                        >
                          Explore Markets
                        </Link>
                      </div>
                    </td>
                  </tr>
                ) : (
                  valuation.assets.map((asset) => (
                    <tr
                      key={asset.mint ?? asset.id ?? "native"}
                      className="border-b border-slate-800 hover:bg-slate-800/40"
                    >
                      <td className="p-4">
                        <div className="flex items-center gap-3">

                          {asset.image ? (
                            <img
                              src={asset.image}
                              alt={asset.name}
                              className="h-10 w-10 rounded-full"
                            />
                          ) : (
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-700 font-bold">
                              {asset.symbol.slice(0, 1)}
                            </div>
                          )}

                          <div>
                            <p className="font-medium">
                              {asset.name}
                            </p>

                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-xs text-slate-400">
                                {asset.symbol}
                              </span>

                              {asset.isXStock && (
                                <span className="rounded bg-emerald-950 px-2 py-0.5 text-xs text-emerald-400">
                                  xStocks
                                </span>
                              )}

                              {asset.mint && (
                                <a
                                  href={`https://solscan.io/token/${asset.mint}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-slate-400"
                                  aria-label="View token on Solscan"
                                >
                                  <ExternalLink size={12} />
                                </a>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="p-4 text-sm">
                        {asset.amount.toLocaleString(
                          undefined,
                          { maximumFractionDigits: 9 }
                        )}
                      </td>

                      <td className="p-4 text-sm">
                        {usd(asset.price)}
                      </td>

                      <td
                        className={`p-4 text-sm ${
                          asset.change24h === null
                            ? "text-slate-400"
                            : asset.change24h >= 0
                              ? "text-emerald-400"
                              : "text-red-400"
                        }`}
                      >
                        {asset.change24h === null
                          ? "—"
                          : `${asset.change24h >= 0 ? "+" : ""}${asset.change24h.toFixed(2)}%`}
                      </td>

                      <td className="p-4 font-medium">
                        {usd(asset.value)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <p className="text-center text-xs text-slate-500">
        Market data by CoinGecko · On-chain balances via
        Helius. Valuations are estimates, not executable
        trading prices.
      </p>
    </div>
  );
}
